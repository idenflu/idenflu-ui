// Reads the public surface of a built package directory and compares two of them.
// The previous release and the candidate go through the same functions, so a
// difference in the report comes from the packages, not from how they were read.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rootSelectorNames } from '../packages/react/scripts/css-tokens.mjs';
import { compareTargets, targetSnapshot } from './release-compat-targets.mjs';

const toolPackage = resolve(dirname(fileURLToPath(import.meta.url)), '../packages/react');
const toolModules = resolve(toolPackage, 'node_modules');
let typescript;
// TypeScript and the React types come from the repository's React package, never from the analysed folder.
const loadTypeScript = () => typescript ??= createRequire(resolve(toolPackage, 'package.json'))('typescript');

export const sections = ['slots', 'states', 'behavior', 'exports', 'types', 'tokens', 'styles'];
const isPrivate = name => name.startsWith('--_');
const toPosix = path => path.split('\\').join('/');
const byName = (left, right) => left.localeCompare(right, 'en');

// ---------------------------------------------------------------------------
// package.json exports

const legacyFields = ['main', 'module', 'types'];

/**
 * One entry per public subpath and condition, such as "." with "import.types".
 * A null target excludes a subpath, so it is not public. The legacy main,
 * module and types fields appear as "(main)", "(module)" and "(types)".
 */
export function packageEntries(manifest) {
  const entries = [];
  const add = (subpath, value, conditions) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'string') entries.push({ subpath, condition: conditions.join('.') || 'default', target: value });
    else if (Array.isArray(value)) value.forEach((item, index) => add(subpath, item, [...conditions, String(index)]));
    else for (const [key, item] of Object.entries(value)) add(subpath, item, [...conditions, key]);
  };
  const { exports } = manifest;
  const keys = exports && typeof exports === 'object' && !Array.isArray(exports) ? Object.keys(exports) : [];
  if (keys.length && keys.every(key => key.startsWith('.'))) for (const key of keys) add(key, exports[key], []);
  else add('.', exports, []);
  for (const field of legacyFields) {
    if (typeof manifest[field] === 'string') entries.push({ subpath: `(${field})`, condition: 'field', target: manifest[field] });
  }
  return entries;
}

function* walk(folder) {
  if (!existsSync(folder)) return;
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

/** Files a wildcard export such as "./assets/*" makes importable, keyed by the import subpath. */
function wildcardFiles(directory, subpath, target) {
  const [prefix, suffix = ''] = target.split('*');
  const [subPrefix, subSuffix = ''] = subpath.split('*');
  const files = {};
  for (const file of walk(resolve(directory, prefix.slice(0, prefix.lastIndexOf('/') + 1)))) {
    const path = `./${toPosix(relative(directory, file))}`;
    if (path.length < prefix.length + suffix.length || !path.startsWith(prefix) || !path.endsWith(suffix)) continue;
    files[subPrefix + path.slice(prefix.length, path.length - suffix.length) + subSuffix] = path;
  }
  return files;
}

function exportSnapshot(directory, manifest) {
  const paths = {};
  for (const { subpath, condition, target } of packageEntries(manifest)) {
    const path = paths[subpath] ??= { conditions: {}, files: {} };
    if (target.includes('*')) {
      path.conditions[condition] = { target };
      path.files = { ...wildcardFiles(directory, subpath, target), ...path.files };
    } else path.conditions[condition] = { target, exists: existsSync(resolve(directory, target)) };
  }
  return paths;
}

const fileOf = target => toPosix(target).replace(/^\.\//, '');

// ---------------------------------------------------------------------------
// Public types

const typesConditions = ['types', 'import.types', 'default.types', 'field'];

function typesTarget(subpath, conditions) {
  if (subpath.includes('*')) return undefined;
  if (subpath.startsWith('(') && subpath !== '(types)') return undefined;
  const names = Object.keys(conditions);
  const name = typesConditions.find(item => names.includes(item)) ?? names.find(item => item.endsWith('.types'));
  const entry = name && conditions[name];
  return entry?.exists && /\.d\.[cm]?ts$/.test(entry.target) ? entry.target : undefined;
}

function compilerOptions(ts, directory) {
  return {
    strict: true, noEmit: true, skipLibCheck: true, types: [],
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    resolveJsonModule: true, baseUrl: directory,
    paths: {
      react: [join(toolModules, '@types/react')],
      'react/*': [join(toolModules, '@types/react/*')],
      'react-dom': [join(toolModules, '@types/react-dom')],
      'react-dom/*': [join(toolModules, '@types/react-dom/*')],
    },
  };
}

/**
 * Declaration bundlers rename private types (Size$1) and printers may qualify a
 * name with its file. Neither changes what an app can pass, so both are removed.
 */
export function normalizeTypeText(text) {
  return text.replace(/import\("[^"]*"\)\./g, '')
    .replace(/([A-Za-z_][\w]*)\$\d+(?![\w$])/g, '$1')
    .replace(/\s+/g, ' ').trim();
}

const canonicalCache = new Map();

/** Sort nested unions so "a" | "b" and "b" | "a" print the same. */
function canonicalType(ts, text, lowerCaseReact) {
  const key = lowerCaseReact ? 'react:' + text : text;
  if (canonicalCache.has(key)) return canonicalCache.get(key);
  const file = ts.createSourceFile('compat-type.ts', `type T = ${text};`, ts.ScriptTarget.Latest, true);
  const statement = file.statements[0];
  let result = text;
  if (file.statements.length === 1 && ts.isTypeAliasDeclaration(statement)) {
    const printer = ts.createPrinter({ removeComments: true });
    const print = node => printer.printNode(ts.EmitHint.Unspecified, node, file);
    const transformed = ts.transform(statement.type, [context => root => {
      const visit = node => {
        // The declaration bundler chooses either React or react for the same namespace.
        // Only rewrite qualified types, never user strings or unrelated identifiers.
        if (lowerCaseReact && ts.isQualifiedName(node) && ts.isIdentifier(node.left) && node.left.text === 'react') {
          return ts.factory.updateQualifiedName(node, ts.factory.createIdentifier('React'), node.right);
        }
        const next = ts.visitEachChild(node, visit, context);
        if (!ts.isUnionTypeNode(next)) return next;
        const types = [...next.types].sort((left, right) => byName(print(left), print(right)));
        return ts.factory.updateUnionTypeNode(next, ts.factory.createNodeArray(types));
      };
      return ts.visitNode(root, visit);
    }]);
    result = print(transformed.transformed[0]).replace(/\s+/g, ' ').trim();
    transformed.dispose();
  }
  canonicalCache.set(key, result);
  return result;
}

function typeReader(ts, program, exportedNames) {
  const checker = program.getTypeChecker();
  const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
    | ts.TypeFormatFlags.WriteArrowStyleSignature;
  const rendered = new Map();
  const described = new Map();
  let location, lowerCaseReact;

  const isPackage = symbol => Boolean(symbol?.declarations?.some(declaration =>
    !toPosix(declaration.getSourceFile().fileName).includes('/node_modules/')));
  // A private alias prints as its structure, so a narrowed `type Size` is not hidden behind its name.
  const isPrivateAlias = type => type.aliasSymbol && isPackage(type.aliasSymbol) && !exportedNames.has(type.aliasSymbol.name);

  function render(type) {
    if (rendered.has(type)) return rendered.get(type);
    const text = checker.typeToString(type, location, isPrivateAlias(type) ? flags | ts.TypeFormatFlags.InTypeAlias : flags);
    const result = canonicalType(ts, normalizeTypeText(text), lowerCaseReact);
    rendered.set(type, result);
    return result;
  }

  /**
   * The values a property or alias accepts. Unions are split so that removing one
   * literal reads as narrowing; aliases declared outside the package, such as
   * React.ReactNode, stay whole. An optional property's undefined is implied.
   */
  function membersOf(type, optional) {
    const split = type.isUnion() && !(type.aliasSymbol && !isPackage(type.aliasSymbol));
    const parts = split ? type.types : [type];
    const texts = parts.filter(part => !(optional && part.flags & ts.TypeFlags.Undefined)).map(render);
    return [...new Set(texts)].sort(byName);
  }

  const objectLike = type => Boolean(type.flags & ts.TypeFlags.Object || type.flags & ts.TypeFlags.Intersection);

  /** Members of a package-declared object type that apps cannot import by name, one level deep. */
  function nestedMembers(type, optional, depth) {
    if (depth > 0) return undefined;
    const parts = type.isUnion() ? type.types.filter(part => !(optional && part.flags & ts.TypeFlags.Undefined)) : [type];
    if (parts.length !== 1 || !objectLike(parts[0]) || parts[0].getCallSignatures().length) return undefined;
    const symbol = parts[0].aliasSymbol ?? parts[0].getSymbol();
    if (!isPackage(symbol) || exportedNames.has(symbol.name)) return undefined;
    return describeMembers(parts[0], depth + 1) ?? undefined;
  }

  /** Properties of an object type, or null for primitives and other non-object types. */
  function describeMembers(type, depth = 0) {
    const key = `${depth}`;
    const cache = described.get(type) ?? new Map();
    described.set(type, cache);
    if (cache.has(key)) return cache.get(key);
    const parts = type.isUnion() ? type.types.filter(part => !(part.flags & ts.TypeFlags.Undefined)) : [type];
    let members = null;
    if (parts.length && parts.every(objectLike)) {
      const merged = new Map();
      for (const part of parts) {
        for (const property of checker.getPropertiesOfType(part)) {
          if (property.name.startsWith('__@')) continue;
          merged.set(property.name, [...merged.get(property.name) ?? [], property]);
        }
      }
      if (merged.size) {
        members = {};
        for (const name of [...merged.keys()].sort(byName)) {
          const properties = merged.get(name);
          // A member missing from one branch of a union is optional for the app.
          const optional = properties.length < parts.length || properties.some(property => property.flags & ts.SymbolFlags.Optional);
          const types = properties.map(property => checker.getTypeOfSymbolAtLocation(property, location));
          const entry = { optional, members: [...new Set(types.flatMap(item => membersOf(item, optional)))].sort(byName) };
          const nested = types.length === 1 ? nestedMembers(types[0], optional, depth) : undefined;
          if (nested) entry.nested = nested;
          members[name] = entry;
        }
      }
    }
    cache.set(key, members);
    return members;
  }

  // A type parameter without a default must be written by the app, so adding one breaks callers.
  const typeParameters = nodes => nodes.map(node => ({ text: normalizeTypeText(node.getText()), required: !node.default }));
  const declaredParameters = symbol => typeParameters(symbol.declarations?.find(item => item.typeParameters)?.typeParameters ?? []);
  const signatureParameters = signature => typeParameters((signature.getTypeParameters() ?? [])
    .map(parameter => parameter.getSymbol()?.declarations?.find(ts.isTypeParameterDeclaration)).filter(Boolean));

  function requiredArguments(signature) {
    return signature.getParameters().filter(parameter => {
      const declaration = parameter.valueDeclaration;
      return declaration && ts.isParameter(declaration) && !declaration.dotDotDotToken && !checker.isOptionalParameter(declaration);
    }).length;
  }

  function describeValue(name, symbol) {
    const type = checker.getTypeOfSymbolAtLocation(symbol, location);
    const signatures = type.getCallSignatures();
    if (!signatures.length) return { kind: 'value', members: membersOf(type, false) };
    const [first] = signatures[0].getParameters();
    // Components take one props object; their props are compared instead of the signature text.
    if (/^[A-Z]/.test(name) && first) {
      const input = checker.getTypeOfSymbolAtLocation(first, location);
      const props = describeMembers(input);
      if (props) {
        const component = { kind: 'component', props, typeParameters: signatureParameters(signatures[0]) };
        // Also resolve exported, inherited and mapped slot types (Pick, Omit).
        const classes = input.getProperty('classNames');
        if (classes) {
          const slots = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(classes, location));
          component.slots = Object.fromEntries(slots.getProperties().map(slot =>
            [slot.name, ts.displayPartsToString(slot.getDocumentationComment(checker))]));
        }
        return component;
      }
    }
    return {
      kind: 'function',
      signatures: signatures.map(signature => canonicalType(ts, normalizeTypeText(checker.signatureToString(signature, location, flags)), lowerCaseReact)).sort(byName),
      required: Math.min(...signatures.map(requiredArguments)),
    };
  }

  function describeType(symbol) {
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const parameters = declaredParameters(symbol);
    const members = symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Class)
      ? describeMembers(type) : null;
    if (members) return { kind: 'object', typeParameters: parameters, members };
    // The declared alias itself is split even when private, so its literals are compared one by one.
    const parts = type.isUnion() ? type.types : [type];
    return { kind: 'alias', typeParameters: parameters, members: [...new Set(parts.map(render))].sort(byName) };
  }

  function describeModule(file) {
    location = program.getSourceFile(file);
    const module = location && checker.getSymbolAtLocation(location);
    const symbols = {};
    if (!module) return symbols;
    lowerCaseReact = location.statements.some(node => {
      if (!ts.isImportDeclaration(node) || node.moduleSpecifier.text !== 'react') return false;
      const binding = node.importClause?.namedBindings;
      return binding && ts.isNamespaceImport(binding) && binding.name.text === 'react';
    });
    for (const exported of checker.getExportsOfModule(module)) {
      const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      const entry = {};
      if (target.flags & ts.SymbolFlags.Value) entry.value = describeValue(exported.name, target);
      if (target.flags & ts.SymbolFlags.Type) entry.type = describeType(target);
      symbols[exported.name] = entry;
    }
    return symbols;
  }

  return { describeModule };
}

const librarySources = new Map();

/** Both snapshots read the same TypeScript lib and React declarations, so parse them once. */
function compilerHost(ts, options) {
  const host = ts.createCompilerHost(options, true);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, language, onError, fresh) => {
    if (fresh || !toPosix(fileName).includes('/node_modules/')) return read(fileName, language, onError, fresh);
    const key = [fileName, language?.languageVersion ?? language, language?.impliedNodeFormat].join('\0');
    if (!librarySources.has(key)) librarySources.set(key, read(fileName, language, onError, fresh));
    return librarySources.get(key);
  };
  return host;
}

function typeSnapshot(directory, paths) {
  const targets = Object.entries(paths)
    .map(([subpath, { conditions }]) => [subpath, typesTarget(subpath, conditions)])
    .filter(([subpath, target]) => target && (subpath !== '(types)' || !paths['.']));
  if (!targets.length) return {};
  const ts = loadTypeScript();
  const files = targets.map(([, target]) => resolve(directory, target));
  const options = compilerOptions(ts, directory);
  const program = ts.createProgram(files, options, compilerHost(ts, options));
  const checker = program.getTypeChecker();
  const exportedNames = new Set();
  for (const file of files) {
    const source = program.getSourceFile(file);
    const module = source && checker.getSymbolAtLocation(source);
    if (module) for (const symbol of checker.getExportsOfModule(module)) exportedNames.add(symbol.name);
  }
  const reader = typeReader(ts, program, exportedNames);
  return Object.fromEntries(targets.map(([subpath, target], index) => [subpath, {
    file: fileOf(target),
    symbols: reader.describeModule(files[index]),
  }]));
}

// ---------------------------------------------------------------------------
// tokens.json

const isTokenGroup = value => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length > 0 && Object.keys(value).every(key => key.startsWith('--'));

function themesOf(token) {
  const themes = {};
  for (const [key, value] of Object.entries(token)) {
    if (value && typeof value === 'object' && !Array.isArray(value) && 'value' in value) {
      themes[key] = { value: value.value ?? null, css: value.css ?? null };
    }
  }
  return themes;
}

function tokenSnapshot(directory, paths) {
  const entry = paths['./tokens.json'] && Object.values(paths['./tokens.json'].conditions).find(item => item.exists);
  if (!entry) return { present: false };
  const document = JSON.parse(readFileSync(resolve(directory, entry.target), 'utf8'));
  const meta = {};
  const tokens = {};
  for (const [key, group] of Object.entries(document)) {
    let value = group;
    // v2 mixes CSS variables and named size paths in the same control group.
    if (key === 'control' && group) {
      const { sizes = {}, ...variables } = group;
      for (const [size, fields] of Object.entries(sizes)) {
        for (const [field, token] of Object.entries(fields)) {
          if (!isPrivate(field)) tokens[`control.sizes.${size}.${field}`] = { type: token.type ?? null, themes: themesOf(token) };
        }
      }
      value = variables;
      if (!Object.keys(value).length) continue;
    }
    if (!isTokenGroup(value)) {
      meta[key] = value;
      continue;
    }
    for (const [name, token] of Object.entries(value)) {
      if (isPrivate(name)) continue;
      if (Array.isArray(token.variants)) {
        for (const variant of token.variants) tokens[`${key} › ${name} [${variant.selector}]`] = { type: token.type ?? null, themes: themesOf(variant) };
      } else tokens[`${key} › ${name}`] = { type: token.type ?? null, themes: themesOf(token) };
    }
  }
  return { present: true, file: fileOf(entry.target), meta, tokens };
}

// ---------------------------------------------------------------------------
// CSS variables

const covers = (entry, name) => entry.names ? entry.names.includes(name) : Boolean(entry.pattern?.test(name));

/**
 * Custom properties a stylesheet exposes. Declarations on the document root are
 * the public tokens; other declarations are component values; variables read
 * without a declaration are override hooks that apps set. Private --_ names and
 * values that components write at run time (`internal`) are left out.
 */
export function cssVariables(css, internal = []) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const variables = {};
  const declared = new Set([...source.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]));
  for (const match of source.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(';').at(-1).split(',').map(selector => selector.trim());
    if (!selectors.some(selector => rootSelectorNames.has(selector))) continue;
    for (const declaration of match[2].matchAll(/(--[\w-]+)\s*:/g)) variables[declaration[1]] = 'root';
  }
  for (const name of declared) variables[name] ??= 'component';
  for (const match of source.matchAll(/var\(\s*(--[\w-]+)/g)) variables[match[1]] ??= 'hook';
  for (const name of Object.keys(variables)) {
    if (isPrivate(name) || internal.some(entry => covers(entry, name))) delete variables[name];
  }
  return variables;
}

function styleSnapshot(directory, paths, internal) {
  const sheets = {};
  for (const [subpath, { conditions }] of Object.entries(paths)) {
    if (subpath.includes('*') || subpath.startsWith('(')) continue;
    const entry = Object.values(conditions).find(item => item.exists && item.target.endsWith('.css'));
    if (!entry) continue;
    sheets[subpath] = { file: fileOf(entry.target), variables: cssVariables(readFileSync(resolve(directory, entry.target), 'utf8'), internal) };
  }
  return sheets;
}

/**
 * The public surface of a built package: package.json exports, the declarations
 * each types condition points to, rendered public slots and states, tokens.json
 * and exported CSS properties. `root` locates each checkout's documentation.
 * `internal` lists run-time variables in the shape of
 * check-styles.mjs undeclaredTokens entries ({ names } or { pattern }).
 */
export function snapshotPackage(directory, { internal = [], root = resolve(directory, '../..') } = {}) {
  const manifestPath = resolve(directory, 'package.json');
  if (!existsSync(manifestPath)) throw new Error(`${manifestPath}을 찾을 수 없습니다.`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const exports = exportSnapshot(directory, manifest);
  const types = typeSnapshot(directory, exports);
  return {
    name: manifest.name,
    version: manifest.version,
    exports,
    types,
    targets: targetSnapshot(directory, root, types['.'], exports['.']?.conditions, loadTypeScript),
    tokens: tokenSnapshot(directory, exports),
    styles: styleSnapshot(directory, exports, internal),
  };
}

// ---------------------------------------------------------------------------
// Comparison

const stable = value => JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => byName(left, right))) : item);
const union = (...lists) => [...new Set(lists.flat())].sort(byName);
const keysOf = (...objects) => union(...objects.map(object => Object.keys(object ?? {})));
const formatMembers = members => {
  const list = members.includes('true') && members.includes('false')
    ? ['boolean', ...members.filter(member => member !== 'true' && member !== 'false')] : members;
  return list.join(' | ') || 'never';
};
const quoteList = list => list.map(item => `\`${item}\``).join(', ');

function compareExports(before, after, push) {
  for (const subpath of keysOf(before, after)) {
    const left = before[subpath], right = after[subpath];
    if (!right) {
      push('removed', 'breaking', 'package.json', subpath, '공개 경로 제거');
      continue;
    }
    if (!left) push('added', 'compatible', 'package.json', subpath, '공개 경로 추가');
    for (const condition of keysOf(left?.conditions, right.conditions)) {
      const old = left?.conditions[condition], next = right.conditions[condition];
      if (left && !next) push('removed', 'breaking', 'package.json', subpath, `조건 제거: ${condition}`);
      else if (left && !old) push('added', 'compatible', 'package.json', subpath, `조건 추가: ${condition}`);
      else if (old && old.target !== next.target) push('changed', 'compatible', 'package.json', subpath, `대상 변경 (${condition}): ${old.target} → ${next.target}`);
      // The candidate must ship every file it exports.
      if (next?.exists === false) push('removed', 'breaking', fileOf(next.target), subpath, `대상 파일 없음 (${condition})`);
    }
    if (!left) continue;
    for (const file of keysOf(left.files, right.files)) {
      if (!right.files[file]) push('removed', 'breaking', fileOf(left.files[file]), file, `파일 제거 (${subpath})`);
      else if (!left.files[file]) push('added', 'compatible', fileOf(right.files[file]), file, `파일 추가 (${subpath})`);
    }
  }
}

/** Members are what an app passes, so narrowing them or adding a required one breaks callers. */
function compareMembers(before, after, path, push) {
  for (const name of keysOf(before, after)) {
    const old = before[name], next = after[name], item = `${path}.${name}`;
    if (!next) {
      push('removed', 'breaking', item, '속성 제거');
      continue;
    }
    if (!old) {
      push('added', next.optional ? 'compatible' : 'breaking', item, next.optional ? '선택 속성 추가' : '필수 속성 추가');
      continue;
    }
    if (old.optional && !next.optional) push('changed', 'breaking', item, '선택 → 필수');
    else if (!old.optional && next.optional) push('changed', 'compatible', item, '필수 → 선택');
    // A private object type is compared member by member instead of by its name.
    if (old.nested && next.nested) {
      compareMembers(old.nested, next.nested, item, push);
      continue;
    }
    compareUnion(old.members, next.members, item, push);
  }
}

function compareUnion(before, after, item, push) {
  const removed = before.filter(member => !after.includes(member));
  const added = after.filter(member => !before.includes(member));
  if (!removed.length && !added.length) return;
  if (!added.length) push('changed', 'breaking', item, `타입 축소: ${quoteList(removed)} 제거`);
  else if (!removed.length) push('changed', 'compatible', item, `타입 확장: ${quoteList(added)} 추가`);
  else push('changed', 'review', item, `타입 변경: \`${formatMembers(before)}\` → \`${formatMembers(after)}\``);
}

function compareTypeParameters(before = [], after = [], item, push) {
  if (stable(before) === stable(after)) return;
  const required = list => list.filter(parameter => parameter.required).length;
  const text = list => `<${list.map(parameter => parameter.text).join(', ')}>`;
  push('changed', required(after) > required(before) ? 'breaking' : 'review', item,
    `타입 매개변수 변경: \`${text(before)}\` → \`${text(after)}\``);
}

function compareValue(name, before, after, push) {
  if (before.kind !== after.kind) {
    push('changed', 'review', name, `값의 종류 변경: ${before.kind} → ${after.kind}`);
    return;
  }
  if (before.kind === 'component') {
    compareTypeParameters(before.typeParameters, after.typeParameters, name, push);
    compareMembers(before.props, after.props, name, push);
  } else if (before.kind === 'function') {
    if (after.required > before.required) push('changed', 'breaking', name, `필수 인수 증가: ${before.required} → ${after.required}`);
    else if (stable(before.signatures) !== stable(after.signatures)) {
      push('changed', 'review', name, `시그니처 변경: \`${before.signatures.join(' / ')}\` → \`${after.signatures.join(' / ')}\``);
    }
  } else compareUnion(before.members, after.members, name, push);
}

function compareType(name, before, after, push) {
  compareTypeParameters(before.typeParameters, after.typeParameters, name, push);
  if (before.kind !== after.kind) push('changed', 'review', name, `타입 형태 변경: ${before.kind} → ${after.kind}`);
  else if (before.kind === 'object') compareMembers(before.members, after.members, name, push);
  else compareUnion(before.members, after.members, name, push);
}

// A props type named after an exported component (ButtonProps for Button) is reported through the component's props.
const componentProps = (name, symbols) => /^[A-Z]\w*Props$/.test(name) && symbols[name.slice(0, -5)]?.value?.kind === 'component';

function compareTypes(before, after, push) {
  for (const subpath of keysOf(before, after)) {
    const left = before[subpath], right = after[subpath];
    // A removed entry point is reported once as a removed public path.
    if (!right) continue;
    const file = right.file;
    if (!left) {
      push('added', 'compatible', file, subpath, `신규 진입점 (내보내기 ${Object.keys(right.symbols).length}개)`);
      continue;
    }
    for (const name of keysOf(left.symbols, right.symbols)) {
      const old = left.symbols[name], next = right.symbols[name];
      const add = (change, impact, item, detail) => push(change, impact, file, item, detail);
      if (!next) add('removed', 'breaking', name, '내보내기 제거');
      else if (!old) add('added', 'compatible', name, '내보내기 추가');
      else {
        if (old.value && !next.value) add('removed', 'breaking', name, '값 내보내기 제거 (타입만 남음)');
        else if (!old.value && next.value) add('added', 'compatible', name, '값 내보내기 추가');
        else if (old.value) compareValue(name, old.value, next.value, add);
        if (old.type && !next.type) add('removed', 'breaking', name, '타입 내보내기 제거');
        else if (!old.type && next.type) add('added', 'compatible', name, '타입 내보내기 추가');
        else if (old.type && !(componentProps(name, left.symbols) && componentProps(name, right.symbols))) compareType(name, old.type, next.type, add);
      }
    }
  }
}

function compareTokens(before, after, push) {
  if (!before.present && !after.present) return;
  if (!before.present) {
    push('added', 'compatible', after.file, 'tokens.json', `신규 경로 (토큰 ${Object.keys(after.tokens).length}개, 기준 버전에 없음)`);
    return;
  }
  if (!after.present) {
    push('removed', 'breaking', before.file, 'tokens.json', `파일 삭제 (토큰 ${Object.keys(before.tokens).length}개)`);
    return;
  }
  const file = after.file;
  for (const key of keysOf(before.meta, after.meta)) {
    if (stable(before.meta[key]) === stable(after.meta[key])) continue;
    const detail = `\`${stable(before.meta[key]) ?? '없음'}\` → \`${stable(after.meta[key]) ?? '없음'}\``;
    push('changed', key === 'schemaVersion' ? 'breaking' : 'review', file, key, `메타데이터 변경: ${detail}`);
  }
  for (const key of keysOf(before.tokens, after.tokens)) {
    const old = before.tokens[key], next = after.tokens[key];
    if (!next) push('removed', 'breaking', file, key, '토큰 삭제');
    else if (!old) push('added', 'compatible', file, key, '토큰 추가');
    else if (old.type !== next.type) push('changed', 'breaking', file, key, `형식 변경: ${old.type} → ${next.type}`);
    else {
      const themes = keysOf(old.themes, next.themes);
      if (themes.some(theme => !old.themes[theme] || !next.themes[theme])) {
        push('changed', 'review', file, key, `테마 변경: ${Object.keys(old.themes).join(', ')} → ${Object.keys(next.themes).join(', ')}`);
        continue;
      }
      const describe = field => themes.filter(theme => stable(old.themes[theme][field]) !== stable(next.themes[theme][field]))
        .map(theme => `${theme} \`${stable(old.themes[theme][field])}\` → \`${stable(next.themes[theme][field])}\``);
      const values = describe('value');
      if (values.length) push('changed', 'compatible', file, key, `값 변경: ${values.join(', ')}`);
      else {
        const expressions = describe('css');
        if (expressions.length) push('changed', 'compatible', file, key, `식 변경: ${expressions.join(', ')}`);
      }
    }
  }
}

const scopeLabels = { root: '공개 변수', component: '컴포넌트 변수', hook: '재정의 변수' };

function compareStyles(before, after, push) {
  for (const subpath of keysOf(before, after)) {
    const left = before[subpath], right = after[subpath];
    if (!right) continue;
    if (!left) {
      push('added', 'compatible', right.file, subpath, `신규 스타일시트 (변수 ${Object.keys(right.variables).length}개)`);
      continue;
    }
    for (const name of keysOf(left.variables, right.variables)) {
      const old = left.variables[name], next = right.variables[name];
      // Component values may be internal state, so their removal needs a reviewer.
      if (!next) push('removed', old === 'component' ? 'review' : 'breaking', right.file, name, `${scopeLabels[old]} 제거`);
      else if (!old) push('added', 'compatible', right.file, name, `${scopeLabels[next]} 추가`);
      else if (old !== next) push('changed', 'review', right.file, name, `범위 변경: ${scopeLabels[old]} → ${scopeLabels[next]}`);
    }
  }
}

/**
 * Items with the same change on many components that share one props type, such
 * as every icon, become one item that lists the other components.
 */
function groupShared(items) {
  const groups = new Map();
  const result = [];
  for (const item of items) {
    const dot = item.section === 'types' ? item.item.indexOf('.') : -1;
    if (dot < 0) {
      result.push(item);
      continue;
    }
    const key = stable([item.section, item.file, item.change, item.impact, item.detail, item.item.slice(dot)]);
    const group = groups.get(key);
    if (group) group.more.push(item.item.slice(0, dot));
    else {
      const entry = { ...item, more: [] };
      groups.set(key, entry);
      result.push(entry);
    }
  }
  for (const item of result) if (item.more?.length === 0) delete item.more;
  return result;
}

const impacts = ['breaking', 'review', 'compatible'];

/**
 * Differences between two snapshots. Each item has the section, the kind of
 * change (added, removed, changed), the impact on apps (breaking, review or
 * compatible), the file in the package, the public item and a description.
 */
export function compareSnapshots(before, after) {
  const items = [];
  const into = section => (change, impact, file, item, detail) => items.push({ section, change, impact, file, item, detail });
  compareExports(before.exports, after.exports, into('exports'));
  compareTargets(before.targets, after.targets, into);
  compareTypes(before.types, after.types, into('types'));
  compareTokens(before.tokens, after.tokens, into('tokens'));
  compareStyles(before.styles, after.styles, into('styles'));
  items.sort((left, right) => sections.indexOf(left.section) - sections.indexOf(right.section)
    || impacts.indexOf(left.impact) - impacts.indexOf(right.impact)
    || byName(left.file, right.file) || byName(left.item, right.item) || byName(left.detail, right.detail));
  return groupShared(items);
}
