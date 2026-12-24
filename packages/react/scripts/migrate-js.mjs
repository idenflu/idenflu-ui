// JS·JSX·TS·TSX를 TypeScript Compiler API로 읽고, 바꿀 범위만 편집합니다.
// TypeScript는 호출하는 쪽이 불러와 ts로 넘깁니다.
import { PACKAGE, decideToken, internalClassReason, lineOf } from './migrate-shared.mjs';

const nameExports = new Set(['iconNames', 'fillIconNames', 'IconName', 'FillIconName']);
const typeExports = new Set(['IconName', 'FillIconName', 'IconProps', 'IconVariant']);
const dynamicExports = new Set(['Icon', 'IconProps', 'IconVariant']);
const movedTarget = name => nameExports.has(name) ? `${PACKAGE}/icons/names` : dynamicExports.has(name) ? `${PACKAGE}/icons/dynamic` : null;

function parse(text, file, ts) {
  const extension = /\.(?:[cm]?[jt]s|[jt]sx)$/i.exec(file)?.[0].toLowerCase();
  if (!extension) throw new Error(`지원하지 않는 파일 형식: ${file}`);
  const virtual = `/idf-migrate/input${extension}`;
  const kind = extension === '.tsx' ? ts.ScriptKind.TSX
    : extension.endsWith('ts') ? ts.ScriptKind.TS : ts.ScriptKind.JSX;
  const source = ts.createSourceFile(virtual, text, ts.ScriptTarget.Latest, true, kind);
  const host = {
    getSourceFile: name => name === virtual ? source : undefined,
    getDefaultLibFileName: () => 'lib.d.ts',
    writeFile: () => {},
    getCurrentDirectory: () => '/idf-migrate',
    getCanonicalFileName: name => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: name => name === virtual,
    readFile: name => name === virtual ? text : undefined,
  };
  const program = ts.createProgram([virtual], { allowJs: true, noLib: true, noResolve: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.Latest }, host);
  const [error] = program.getSyntacticDiagnostics(source);
  if (error) {
    throw new Error(`구문 오류 ${lineOf(text, error.start ?? 0)}번째 줄: ${ts.flattenDiagnosticMessageText(error.messageText, '\n')}`);
  }
  return { source, checker: program.getTypeChecker() };
}

export function migrateScript(text, options) {
  const { ts, file, map } = options;
  const { source, checker } = parse(text, file, ts);
  const edits = [], findings = [];
  const report = (node, reason, kind = 'manual') => findings.push({ line: lineOf(text, node.getStart(source)), kind, reason });
  const replace = (node, value) => edits.push({ start: node.getStart(source), end: node.end, text: value });
  const eol = text.includes('\r\n') ? '\r\n' : '\n';

  const nodes = [];
  (function visit(node) { nodes.push(node); ts.forEachChild(node, visit); })(source);
  const identifiers = nodes.filter(ts.isIdentifier);
  const usedNames = new Set(identifiers.map(node => node.text));
  const moduleName = node => node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : null;
  const imports = source.statements.filter(ts.isImportDeclaration);
  const named = declaration => declaration.importClause?.namedBindings && ts.isNamedImports(declaration.importClause.namedBindings)
    ? declaration.importClause.namedBindings.elements : [];
  const originalName = specifier => (specifier.propertyName ?? specifier.name).text;

  // ---- 아이콘 ----
  const rootImports = imports.filter(node => moduleName(node) === PACKAGE);
  const iconBindings = new Map(); // symbol -> { specifier, keep }
  const namespaces = new Set();
  let usesSizedComponents = false;
  for (const declaration of rootImports) {
    const bindings = declaration.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(checker.getSymbolAtLocation(bindings.name));
    for (const specifier of named(declaration)) {
      const name = originalName(specifier);
      if (name === 'Badge' || name === 'Chip') usesSizedComponents = true;
      if (name === 'Icon') iconBindings.set(checker.getSymbolAtLocation(specifier.name), { specifier, keep: false });
      if (name === 'IconProps') report(specifier, 'IconProps가 SVG 속성 기준으로 바뀝니다. 타입 확장, ref와 이벤트 타입을 확인하세요.', 'warning');
    }
  }

  // 새로 가져올 SVG 컴포넌트의 지역 이름을 정합니다.
  const declarationCount = name => identifiers.filter(node => node.text === name && node.parent.name === node
    && !ts.isPropertyAccessExpression(node.parent) && !ts.isPropertyAssignment(node.parent)
    && !ts.isJsxAttribute(node.parent)).length;
  const existingComponents = new Map();
  for (const declaration of imports.filter(node => moduleName(node) === `${PACKAGE}/icons` && !node.importClause?.isTypeOnly)) {
    for (const specifier of named(declaration)) {
      if (!specifier.isTypeOnly && declarationCount(specifier.name.text) === 1) existingComponents.set(originalName(specifier), specifier.name.text);
    }
  }
  const addedComponents = new Map();
  const componentLocal = (component, node) => {
    if (existingComponents.has(component)) return existingComponents.get(component);
    if (!addedComponents.has(component)) {
      let local = component;
      for (let n = 1; usedNames.has(local); n += 1) local = `Ids${component}${n === 1 ? '' : n}`;
      if (local !== component) report(node, `${component} 이름이 이미 있어 ${local}(으)로 가져옵니다.`, 'warning');
      usedNames.add(local);
      addedComponents.set(component, local);
    }
    return addedComponents.get(component);
  };

  const literalValue = attribute => {
    let value = attribute.initializer;
    if (value && ts.isJsxExpression(value)) value = value.expression;
    return value && ts.isStringLiteralLike(value) ? value.text : null;
  };
  const removeAttribute = attribute => {
    let start = attribute.getStart(source);
    const end = attribute.end;
    // 뒤에 줄바꿈이 있을 때만 앞의 줄바꿈까지 지워, 앞줄의 // 주석이 코드를 삼키지 않게 합니다.
    const space = text[end] === '\n' || text[end] === '\r' ? /\s/ : /[ \t]/;
    while (space.test(text[start - 1])) start -= 1;
    edits.push({ start, end, text: '' });
  };

  const convertElement = element => {
    const attributes = element.attributes.properties;
    if (attributes.some(ts.isJsxSpreadAttribute)) {
      report(element, '펼친 속성의 name·ref를 확정할 수 없어 /icons/dynamic의 Icon을 유지합니다. 속성과 SVG 타입을 확인하세요.');
      return false;
    }
    const find = name => attributes.find(attribute => attribute.name.getText(source) === name);
    if (find('ref') || attributes.some(attribute => /^on[A-Z]/.test(attribute.name.getText(source)))) {
      report(element, 'ref·이벤트 대상이 span에서 svg로 바뀝니다. /icons/dynamic의 Icon을 유지하니 타입을 확인하세요.');
      return false;
    }
    const nameAttribute = find('name'), variantAttribute = find('variant');
    const name = nameAttribute && literalValue(nameAttribute);
    if (name === null || name === undefined) return false;
    if (!Object.hasOwn(map.icons, name)) {
      report(element, `알 수 없는 아이콘 이름 "${name}"입니다. 이름을 확인하세요.`);
      return false;
    }
    const variant = variantAttribute ? literalValue(variantAttribute) : 'outline';
    if (variant !== 'outline' && variant !== 'fill') return false;
    let component = map.icons[name];
    if (variant === 'fill') {
      if (Object.hasOwn(map.fill, name)) component = map.fill[name];
      else report(element, `"${name}"에는 Fill 도형이 없어 기존 표시와 같은 Outline 컴포넌트를 사용합니다.`, 'warning');
    }
    const local = componentLocal(component, element);
    replace(element.tagName, local);
    if (ts.isJsxOpeningElement(element)) replace(element.parent.closingElement.tagName, local);
    removeAttribute(nameAttribute);
    if (variantAttribute) removeAttribute(variantAttribute);
    return true;
  };

  for (const node of identifiers) {
    const parent = node.parent;
    if (ts.isImportSpecifier(parent) || ts.isJsxClosingElement(parent)) continue;
    let symbol;
    if (ts.isShorthandPropertyAssignment(parent) && parent.name === node) symbol = checker.getShorthandAssignmentValueSymbol(parent);
    else if (ts.isExportSpecifier(parent)) {
      if (parent.parent.parent.moduleSpecifier || node !== (parent.propertyName ?? parent.name)) continue;
      symbol = checker.getExportSpecifierLocalTargetSymbol(parent);
    } else symbol = checker.getSymbolAtLocation(node);
    const binding = symbol && iconBindings.get(symbol);
    if (!binding) continue;
    const isTag = (ts.isJsxOpeningElement(parent) || ts.isJsxSelfClosingElement(parent)) && parent.tagName === node;
    if (isTag && convertElement(parent)) continue;
    binding.keep = true;
    if (!isTag) report(node, 'JSX가 아닌 Icon 사용은 /icons/dynamic의 Icon을 유지합니다. ref와 타입을 확인하세요.', 'warning');
  }

  for (const node of nodes) {
    const access = ts.isPropertyAccessExpression(node) ? [node.expression, node.name] : ts.isQualifiedName(node) ? [node.left, node.right] : null;
    if (access && namespaces.has(checker.getSymbolAtLocation(access[0])) && movedTarget(access[1].text)) {
      report(node, `namespace import의 ${access[1].text}은(는) ${movedTarget(access[1].text)}에서 직접 가져오세요.`);
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === 'require')
      && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0]) && node.arguments[0].text === PACKAGE
      && [...usedNames].some(movedTarget)) {
      report(node, 'require·동적 import의 아이콘은 /icons, /icons/dynamic, /icons/names로 직접 나눠 주세요.');
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && node.argument.literal.text === PACKAGE && node.qualifier) {
      let first = node.qualifier;
      while (ts.isQualifiedName(first)) first = first.left;
      const target = movedTarget(first.text);
      if (target) {
        const quote = text[node.argument.literal.getStart(source)];
        replace(node.argument.literal, `${quote}${target}${quote}`);
      }
    }
  }

  // ---- import·재수출 선언 다시 쓰기 ----
  const rewrite = (declaration, keyword, specifiers, defaultName) => {
    const moved = specifiers.filter(specifier => movedTarget(originalName(specifier)));
    if (!moved.length) return;
    const clauseType = keyword === 'import' ? declaration.importClause.isTypeOnly : declaration.isTypeOnly;
    const quote = text[declaration.moduleSpecifier.getStart(source)];
    const original = declaration.getText(source);
    const semi = original.endsWith(';') ? ';' : '';
    const start = declaration.getStart(source);
    const indent = /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', start - 1) + 1, start))[0];
    const statement = (entries, path, prefix) => {
      const allTypes = clauseType || (!prefix && entries.every(entry => entry.type));
      const items = entries.map(entry => `${entry.type && !allTypes ? 'type ' : ''}${entry.text}`);
      const braces = !items.length ? '' : items.length > 1 && original.includes('\n')
        ? `{${eol}${items.map(item => `${indent}  ${item},`).join(eol)}${eol}${indent}}` : `{ ${items.join(', ')} }`;
      return `${keyword} ${allTypes ? 'type ' : ''}${[prefix, braces].filter(Boolean).join(', ')} from ${quote}${path}${quote}${semi}`;
    };
    const entry = specifier => {
      const name = originalName(specifier), local = specifier.name.text;
      return { text: name === local ? name : `${name} as ${local}`, type: specifier.isTypeOnly || typeExports.has(name) };
    };
    const statements = [];
    const rest = specifiers.filter(specifier => !moved.includes(specifier))
      .map(specifier => ({
        text: specifier.isTypeOnly ? specifier.getText(source).replace(/^type\s+/, '') : specifier.getText(source),
        type: specifier.isTypeOnly,
      }));
    if (rest.length || defaultName) statements.push(statement(rest, PACKAGE, defaultName));
    for (const path of [`${PACKAGE}/icons/names`, `${PACKAGE}/icons/dynamic`]) {
      const entries = moved.filter(specifier => movedTarget(originalName(specifier)) === path)
        .filter(specifier => {
          if (keyword !== 'import' || originalName(specifier) !== 'Icon') return true;
          return iconBindings.get(checker.getSymbolAtLocation(specifier.name)).keep;
        }).map(entry);
      if (entries.length) statements.push(statement(entries, path));
    }
    // 중괄호 안에 있던 주석은 새 선언 위에 남깁니다.
    const comments = [];
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, original);
    for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
      if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) comments.push(scanner.getTokenText());
    }
    return { declaration, lines: [...comments, ...statements], indent };
  };

  const rewrites = [];
  for (const declaration of rootImports) {
    rewrites.push(rewrite(declaration, 'import', [...named(declaration)], declaration.importClause?.name?.text));
  }
  for (const declaration of source.statements.filter(node => ts.isExportDeclaration(node) && moduleName(node) === PACKAGE)) {
    if (declaration.exportClause && ts.isNamedExports(declaration.exportClause)) {
      rewrites.push(rewrite(declaration, 'export', [...declaration.exportClause.elements]));
    } else report(declaration, 'export *로는 Icon과 이름 목록이 더 이상 재수출되지 않습니다. 필요한 항목을 새 경로에서 재수출하세요.');
  }
  const pending = rewrites.filter(Boolean);
  if (addedComponents.size) {
    // SVG 컴포넌트 import는 Icon을 가져오던 선언 자리에 둡니다.
    const target = pending.find(item => ts.isImportDeclaration(item.declaration)
      && named(item.declaration).some(specifier => originalName(specifier) === 'Icon'));
    const original = target.declaration.getText(source);
    const quote = text[target.declaration.moduleSpecifier.getStart(source)];
    const items = [...addedComponents].map(([component, local]) => component === local ? component : `${component} as ${local}`);
    target.lines.push(`import { ${items.join(', ')} } from ${quote}${PACKAGE}/icons${quote}${original.endsWith(';') ? ';' : ''}`);
  }
  for (const { declaration, lines, indent } of pending) {
    let start = declaration.getStart(source), end = declaration.end;
    if (!lines.length) {
      start -= indent.length;
      if (text[end] === '\r') end += 1;
      if (text[end] === '\n') end += 1;
    }
    edits.push({ start, end, text: lines.join(eol + indent) });
  }

  // ---- CSS 변수: 정적인 style 키와 값 ----
  const handled = new Set();
  const visitedStyles = new Set();
  const cssType = type => type && /\bCSSProperties\b/.test(type.getText(source));
  const varPattern = /(var\(\s*)(--[-_a-zA-Z0-9]+)(?![-_a-zA-Z0-9]|\$\{)/g;
  const dynamicVar = /var\(\s*(?:--[-_a-zA-Z0-9]*)?$/;

  const literalParts = node => ts.isTemplateExpression(node) ? [node.head, ...node.templateSpans.map(span => span.literal)] : [node];
  const convertString = part => {
    handled.add(part);
    const start = part.getStart(source), raw = text.slice(start, part.end);
    const substituted = part.kind === ts.SyntaxKind.TemplateHead || part.kind === ts.SyntaxKind.TemplateMiddle;
    if ((substituted && dynamicVar.test(part.text)) || (!substituted && /var\(\s*--[-_a-zA-Z0-9]*-$|var\(\s*--$/.test(part.text))) {
      report(part, '실행 중에 만드는 CSS 변수 이름은 직접 바꾸세요.');
    }
    for (const match of raw.matchAll(varPattern)) {
      const decision = decideToken(match[2], options);
      if (!decision) continue;
      const at = start + match.index + match[1].length;
      if (decision.to) edits.push({ start: at, end: at + match[2].length, text: decision.to });
      else report(part, decision.reason);
    }
  };
  const convertName = node => {
    handled.add(node);
    if (!node.text.startsWith('--')) return;
    const decision = decideToken(node.text, options);
    if (!decision) return;
    if (!decision.to) return report(node, decision.reason);
    const start = node.getStart(source) + 1;
    if (text.slice(start, node.end - 1) !== node.text) return report(node, `${node.text}: 이스케이프한 이름은 직접 바꾸세요.`);
    edits.push({ start, end: node.end - 1, text: decision.to });
  };
  const unwrap = node => {
    while (node && (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)
      || ts.isNonNullExpression(node) || ts.isTypeAssertionExpression(node))) node = node.expression;
    return node;
  };
  const styleValue = node => {
    node = unwrap(node);
    if (!node) return;
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) literalParts(node).forEach(convertString);
    if (ts.isTemplateExpression(node)) node.templateSpans.forEach(span => styleValue(span.expression));
    else if (ts.isConditionalExpression(node)) { styleValue(node.whenTrue); styleValue(node.whenFalse); }
    else if (ts.isBinaryExpression(node)) { styleValue(node.left); styleValue(node.right); }
  };
  const styleObject = node => {
    node = unwrap(node);
    if (!node || visitedStyles.has(node)) return;
    visitedStyles.add(node);
    if (ts.isObjectLiteralExpression(node)) {
      for (const property of node.properties) {
        if (ts.isSpreadAssignment(property)) styleObject(property.expression);
        if (!ts.isPropertyAssignment(property)) continue;
        const key = ts.isComputedPropertyName(property.name) ? unwrap(property.name.expression) : property.name;
        if (ts.isStringLiteralLike(key)) convertName(key);
        styleValue(property.initializer);
      }
    } else if (ts.isConditionalExpression(node)) { styleObject(node.whenTrue); styleObject(node.whenFalse); }
    else if (ts.isBinaryExpression(node)) { styleObject(node.left); styleObject(node.right); }
    else if (ts.isArrayLiteralExpression(node)) node.elements.forEach(styleObject);
    else if (ts.isIdentifier(node)) {
      const declaration = checker.getSymbolAtLocation(node)?.valueDeclaration;
      if (declaration && ts.isVariableDeclaration(declaration)) styleObject(declaration.initializer);
    }
  };
  for (const node of nodes) {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === 'style' && node.initializer && ts.isJsxExpression(node.initializer)) {
      styleObject(node.initializer.expression);
    } else if (ts.isVariableDeclaration(node) && cssType(node.type)) styleObject(node.initializer);
    else if ((ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) && cssType(node.type)) styleObject(node.expression);
    else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text, target = node.expression.expression.getText(source);
      if (!['setProperty', 'getPropertyValue', 'removeProperty'].includes(method)) continue;
      if (!/(?:\.style|^getComputedStyle\(.*\))$/s.test(target)) continue;
      if (node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) convertName(node.arguments[0]);
      if (method === 'setProperty') styleValue(node.arguments[1]);
    }
  }

  // ---- 자동으로 바꾸지 않는 문자열과 사용처 ----
  const inClassName = node => {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (ts.isJsxAttribute(parent)) return /^(?:className|classNames|class)$/.test(parent.name.getText(source));
    }
    return false;
  };
  const isModulePath = node => ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent) || ts.isLiteralTypeNode(node.parent);
  for (const node of nodes) {
    const isLiteral = ts.isStringLiteralLike(node) || [ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail].includes(node.kind);
    if (!isLiteral || handled.has(node) || isModulePath(node)) continue;
    const names = new Set([...node.text.matchAll(/var\(\s*(--[-_a-zA-Z0-9]+)/g)].map(match => match[1]));
    if (node.text.startsWith('--')) names.add(node.text);
    for (const match of node.text.matchAll(/(?:^|[;{]\s*)(--[-_a-zA-Z0-9]+)\s*:/g)) names.add(match[1]);
    for (const name of names) {
      const decision = decideToken(name, options);
      if (decision) report(node, `${name}: 정적인 style 객체 밖의 문자열이라 바꾸지 않았습니다.${decision.to ? ` 디자인 시스템 변수라면 ${decision.to}을(를) 사용하세요.` : ` ${decision.reason}`}`);
    }
    const classes = inClassName(node) ? /(?:^|[\s.])(ids[A-Z][\w-]*|icon-[a-z0-9-]+)/g : /\.(ids[A-Z][\w-]*|icon-[a-z0-9-]+)/g;
    for (const match of node.text.matchAll(classes)) {
      const reason = internalClassReason(match[1], options);
      if (reason) report(node, reason);
    }
  }

  if (text.includes(`${PACKAGE}/tokens.json`)) {
    for (const node of nodes) {
      if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && node.text === 'scoped') {
        report(node, 'tokens.json의 scoped가 없어졌습니다. control.sizes를 읽으세요.');
      }
    }
  }
  if (usesSizedComponents) {
    for (const node of nodes) {
      if (ts.isJsxAttribute(node) && node.name.getText(source) === 'data-size' && /^[a-z]/.test(node.parent.parent.tagName.getText(source))) {
        report(node, '일반 영역의 data-size는 Badge·Chip 크기를 정하지 않습니다. 각 컴포넌트의 size를 지정하세요.');
      }
    }
  }
  return { edits, findings };
}
