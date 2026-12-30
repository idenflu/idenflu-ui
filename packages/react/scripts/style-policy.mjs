import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { animationNames, cssBlocks, cssClasses, selectorWeights } from './style-css.mjs';
import { checkDependencies, componentOf, runtimeGraph } from './style-imports.mjs';
import { checkExceptions } from './style-exceptions.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const exceptions = new URL('./style-exceptions.json', import.meta.url);
const normalize = name => name.replaceAll('-', '').toLowerCase();
const common = new Set(['Control', 'Field', 'Icon']);
const textProperties = new Set(['font-size', 'line-height', 'font-weight', 'text-align', 'word-break', 'overflow-wrap']);
const families = {
  badge: ['BadgeAnchor'],
  chart: ['BarChart', 'ChartMarker', 'ComboChart', 'GaugeChart', 'LineChart', 'PieChart', 'ProportionBar', 'Sparkline', 'WaterfallChart'],
  list: ['SelectableList'],
  progress: ['CircleProgress', 'SegmentedProgress'],
  selection: ['SelectionGroup'],
  toast: ['ToastRegion'],
  typography: ['Heading', 'Text', 'Caption'],
};

// Sources without their own sheet still have an explicit style contract.
const delegated = {
  box: 'layout only, forwards app styles',
  locale: 'context provider without DOM',
  'text-field': 'idsField-root',
};

function owns(component, prefix) {
  return normalize(component) === normalize(prefix) || families[component]?.includes(prefix);
}

function selectorPath(block, text) {
  const parts = [text];
  for (let current = block.parent; current; current = current.parent) parts.unshift(current.header);
  return parts.join(' / ').replace(/\s+/g, ' ');
}

function location(file, text) {
  const lines = ts.computeLineStarts(text);
  return offset => ({ file, line: ts.computeLineOfPosition(lines, offset) + 1 });
}

function* literals(source) {
  function* visit(node) {
    if (ts.isTypeNode(node)) return;
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) yield node;
    else {
      const children = [];
      ts.forEachChild(node, child => { children.push(child); });
      for (const child of children) yield* visit(child);
    }
  }
  yield* visit(source);
}

function isClassLiteral(node) {
  const parent = node.parent;
  return ((ts.isJsxAttribute(parent) || ts.isPropertyAssignment(parent)) &&
      parent.name.getText() === 'className') ||
    (ts.isCallExpression(parent) && parent.expression.getText() === 'cva' && parent.arguments[0] === node);
}

function isEffect(node, name) {
  for (let parent = node.parent; parent && !ts.isStatement(parent); parent = parent.parent) {
    if (ts.isPropertyAssignment(parent) && parent.name.getText() === 'animation') return true;
    if (ts.isConditionalExpression(parent) && /\banimation\b/.test(parent.condition.getText()))
      return ![parent.whenTrue, parent.whenFalse].every(branch => branch.getText().includes(name));
  }
  return false;
}

export function inspectStyles(files, tokens = []) {
  const findings = [];
  const report = (rule, file, line, detail) => findings.push({ rule, file, line, detail });
  const fail = (rule, { file, line }, detail) => report(rule, file, line, detail);
  const sources = new Map(), css = new Map(), code = new Map();
  const declarations = new Set(), shared = new Set(), roots = new Set(), components = new Set();
  const keyframes = new Map(), animations = [], variables = [], rootClasses = new Map();
  const record = (map, name, at) => { if (!map.has(name)) map.set(name, at); };

  function checkClass(name, at, effect = false, block) {
    const prefix = name.match(/^ids([A-Z]\w*)-/)?.[1];
    if (effect || /-(?:motion-|pulse$|wave$|bounce$)/.test(name)) {
      if (!/^ids[A-Z]\w*-motion-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name))
        fail('motion-class', at, name);
    } else if (name !== 'idsControl' && !/^ids[A-Z][a-zA-Z0-9]*-[a-z][a-zA-Z0-9]*$/.test(name)) {
      fail(name.startsWith('icon-') ? 'icon-mask' : 'class-name', at, name);
    }
    if (/^ids\w+-(?:open|loading|interactive|selected|disabled|readonly|checked)$/.test(name))
      fail('state-class', at, name);
    const owner = componentOf(at.file);
    if (!prefix || common.has(prefix) || (owner && owns(owner, prefix))) return;
    if (at.file === 'src/components/typography/typography.css' &&
        block.declarations.length && block.declarations.every(d => textProperties.has(d.name))) return;
    if (owner || at.file.startsWith('src/shared/'))
      fail('foreign-class', at, block ? selectorPath(block, block.header) : name);
  }

  function checkCss(file, text) {
    const at = location(file, text);
    const owner = componentOf(file);
    if (owner) {
      components.add(owner);
      if (!/\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.css$/.test(file)) fail('css-file', at(0), file);
    }
    for (const block of cssBlocks(text)) {
      const { header, offset } = block;
      const frame = header.match(/^@(?:-webkit-)?keyframes\s+['"]?([\w-]+)/i)?.[1];
      if (frame) {
        if (!/^ids-motion-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(frame) ||
            (owner && !frame.startsWith('ids-motion-' + owner + '-')))
          fail('keyframe-name', at(offset), frame);
        if (keyframes.has(frame)) fail('duplicate-keyframe', at(offset), frame);
        keyframes.set(frame, at(offset));
      }
      if (/^@layer\b/i.test(header)) fail('layer', at(offset), header);
      if ((!header.startsWith('@') || /^@scope\b/.test(header)) && !block.keyframes) {
        const defaults = file === 'src/styles/shared.css' &&
          block.declarations.some(d => d.name === 'box-sizing' && d.value === 'border-box') &&
          block.declarations.some(d => d.name === 'font-family' || d.name === 'font');
        for (const match of cssClasses(header)) {
          const name = match[1], where = at(offset + match.index);
          checkClass(name, where, false, block);
          record(css, name, where);
          if (defaults) roots.add(name);
        }
        if (!header.startsWith('@')) for (const option of selectorWeights(block)) {
          if (option.weight > option.limit && /\.ids[A-Z]/.test(selectorPath(block, option.text))) {
            // Approval for a label color does not grant extra weight to layout.
            const properties = block.declarations.map(d => d.name).sort().join(', ');
            fail('specificity', at(option.offset), selectorPath(block, option.text) + ' { ' + properties + ' }');
          }
        }
      }
      for (const declaration of block.declarations) {
        const { name, value, valueOffset } = declaration;
        if (name.startsWith('--')) {
          declarations.add(name);
          variables.push({ name, at: at(declaration.offset) });
          if (owner && !name.startsWith('--_')) fail('public-declaration', at(declaration.offset), name);
          if (file.startsWith('src/styles/')) {
            shared.add(name);
            if (/^(?:[\d.]+m?s|ease(?:-(?:in|out|in-out))?|linear|cubic-bezier\(.*\))$/.test(value) &&
                !name.startsWith('--ids-motion-')) fail('motion-token', at(declaration.offset), name);
          }
        }
        for (const match of value.matchAll(/var\(\s*(--[\w-]+)/g))
          variables.push({ name: match[1], at: at(valueOffset + match.index) });
        for (const animation of animationNames(declaration))
          animations.push({ name: animation.name, at: at(animation.offset) });
      }
    }
  }

  function checkCode(file, source) {
    const at = location(file, source.text);
    // CodeBlock maps the keys of tokenGroups to the classes it renders.
    if (file === 'src/components/code-block/highlight-code.tsx' && source.text.includes('idsCodeBlock-${group}')) {
      for (const statement of source.statements.filter(ts.isVariableStatement)) {
        for (const item of statement.declarationList.declarations) {
          if (item.name.getText() !== 'tokenGroups' || !ts.isObjectLiteralExpression(item.initializer)) continue;
          for (const prop of item.initializer.properties)
            record(code, 'idsCodeBlock-' + prop.name.getText(), at(prop.getStart()));
        }
      }
    }
    for (const node of literals(source)) {
      const start = node.getStart() + 1;
      const pattern = isClassLiteral(node) ? /[\w-]+/g : /\bids[A-Z][\w-]*/g;
      for (const match of node.text.matchAll(pattern)) {
        const name = match[0], where = at(start + match.index);
        if (name.endsWith('-') && ts.isTemplateLiteralToken(node)) continue;
        checkClass(name, where, isEffect(node, name));
        if (node.text[match.index - 1] === '.') continue; // a DOM query does not render the class
        record(code, name, where);
        if (name.endsWith('-root')) record(rootClasses, name, { ...where, peers: node.text.split(/\s+/) });
      }
      for (const match of node.text.matchAll(/--[\w-]+/g)) {
        const name = match[0];
        // A computed prefix and an example in a validation message are not
        // property names. Keep checking complete names and var() references.
        if (name.endsWith('-') && ts.isBinaryExpression(node.parent) &&
            node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken && node.parent.left === node) continue;
        const reference = /var\(\s*$/.test(node.text.slice(0, match.index));
        if (node.text !== name && !reference && !/^\s*:/.test(node.text.slice(match.index + name.length))) continue;
        if (reference && !/^\s*[,)]/.test(node.text.slice(match.index + name.length))) continue;
        const dynamic = name.endsWith('-') && ts.isTemplateLiteralToken(node);
        variables.push({ name, at: at(start + match.index), runtime: true, dynamic });
      }
    }
  }

  for (const { file, text } of files) {
    if (file.endsWith('.css')) checkCss(file, text);
    if (/\.tsx?$/.test(file)) {
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
      sources.set(file, source);
      checkCode(file, source);
    }
    if (file === 'src/tokens.json') {
      const at = location(file, text);
      for (const match of text.matchAll(/--_[\w-]+|\.ids[A-Z][\w-]*/g))
        fail('private-json', at(match.index), match[0]);
    }
  }
  for (const { name, at } of animations)
    if (!keyframes.has(name)) fail('missing-keyframe', at, name);
  for (const [name, at] of css)
    if (name.startsWith('ids') && !code.has(name)) fail('css-only', at, name);
  for (const [name, at] of code) if (!css.has(name)) fail('tsx-only', at, name);
  for (const [name, at] of rootClasses) {
    // Grid is transparent, icons and markers are SVG, inline links inherit the surrounding text.
    if (['idsGrid-root', 'idsIcon-root', 'idsChartMarker-root', 'idsLink-root'].includes(name)) continue;
    if (!at.peers.some(peer => roots.has(peer))) fail('missing-root', at, name);
  }

  const graph = runtimeGraph(sources);
  checkDependencies(graph, report);
  const coverage = new Map();
  const seen = new Set();
  function exportsOf(file) {
    if (seen.has(file)) return;
    seen.add(file);
    for (const { target, line, exported } of graph.get(file) ?? []) {
      if (!exported) continue;
      const owner = componentOf(target);
      if (owner && !coverage.has(owner)) {
        const style = components.has(owner) ? owner : delegated[owner];
        if (!style) report('missing-style', file, line, target);
        coverage.set(owner, style);
      }
      exportsOf(target);
    }
  }
  exportsOf('src/index.ts');

  const prefixes = [...components].sort((a, b) => b.length - a.length);
  for (const { name, at, runtime, dynamic } of variables) {
    // The scroll lock writes two document measurements used only by host styles.
    if (dynamic && at.file === 'src/shared/dialog-scroll-lock.ts' && name === '--ids-scroll-lock-') continue;
    const fullName = dynamic ? name + '1' : name;
    if (!/^--_?ids-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(fullName)) fail('variable-name', at, name);
    if (runtime && !declarations.has(fullName) &&
        !tokens.some(entry => entry.names?.includes(fullName) || entry.pattern?.test(fullName)))
      fail('runtime-token', at, name);
    if (!name.startsWith('--_') || shared.has(name)) continue;
    const rest = name.replace(/^--_(?:ids-)?/, '');
    const prefix = prefixes.find(prefix => rest.startsWith(prefix + '-'));
    if (prefix && prefix !== componentOf(at.file)) fail('foreign-variable', at, name);
  }
  return { findings, coverage: Object.fromEntries(coverage) };
}

export async function readStyleSources(directory = root) {
  const src = resolve(directory, 'src');
  const paths = (await readdir(src, { recursive: true }))
    .filter(path => /\.tsx?$|\.css$|^tokens\.json$/.test(path) && path !== 'styles/normalize.css').sort();
  return Promise.all(paths.map(async path => ({
    file: 'src/' + path.replaceAll('\\', '/'), text: await readFile(resolve(src, path), 'utf8'),
  })));
}

export async function checkStylePolicy(tokens, options = {}) {
  const result = inspectStyles(await readStyleSources(), tokens);
  await checkExceptions(result.findings, exceptions, options);
  return result;
}
