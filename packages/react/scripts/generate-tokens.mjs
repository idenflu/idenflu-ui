// Generates tokens.json, the defaults of styles.css for code that cannot read CSS
// variables, such as canvas or chart rendering, and for the documentation's token pages.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { evaluateToken, readStyleInputs, rootFontSize, rootSelectorNames, rootTokens, themes } from './css-tokens.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const tokenJsonPath = 'src/tokens.json';
const displayPath = `packages/react/${tokenJsonPath}`;
// Adding categories or fields keeps the version; renaming, removing or reshaping a field raises it.
export const schemaVersion = 1;

/**
 * Root token categories, each taken from one styles.css input. A token joins the first
 * category that includes it, so the --control-* colors that alias color tokens stay in
 * color and control keeps the size inputs. Private --_ values are never published.
 */
const categories = [
  { name: 'color', path: 'src/styles/colors.css', expect: () => 'color', include: name => !name.startsWith('--shadow-') },
  { name: 'space', path: 'src/styles/space.css', expect: () => 'math', include: () => true },
  { name: 'typography', path: 'src/styles/fonts.css', expect: name => name.startsWith('--font-family-') ? 'fontFamily' : 'math', include: () => true },
  { name: 'control', path: 'src/styles/shared.css', expect: () => 'length', include: name => name.startsWith('--control-') },
  { name: 'elevation', path: 'src/styles/colors.css', expect: () => 'shadow', include: name => name.startsWith('--shadow-') },
  { name: 'motion', path: 'src/styles/shared.css', expect: name => name.startsWith('--motion-easing') ? 'easing' : 'duration', include: name => name.startsWith('--motion-') },
  { name: 'layer', path: 'src/styles/shared.css', expect: () => 'number', include: name => name.startsWith('--z-') },
];
// Values that a component selector computes, such as the control height of each size.
const scopedCategory = 'scoped';

const isPrivate = name => name.startsWith('--_');

/**
 * Top-level rules of the shared style inputs that declare public custom properties on a
 * component selector instead of the root, such as .idsControl[data-size="sm"].
 * Returns one entry per selector with its declarations in source order.
 */
export function scopedRules(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  for (const match of source.matchAll(/^([^{}\n@]+?)\s*\{([^{}]*)\}/gm)) {
    const declarations = new Map([...match[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(item => [item[1], item[2].trim()]));
    for (const selector of match[1].split(',').map(item => item.trim())) {
      if (rootSelectorNames.has(selector) || !declarations.size) continue;
      rules.push({ selector, declarations });
    }
  }
  return rules;
}

/** The component class and the data-* state that select a scoped rule. */
function describeSelector(selector) {
  const component = selector.match(/\.(ids[A-Z][\w-]*)/)?.[1] ?? null;
  const state = Object.fromEntries([...selector.matchAll(/\[data-([\w-]+)="([^"]*)"\]/g)].map(match => [match[1], match[2]]));
  return { component, state };
}

/** Both themes of one evaluation, with a single type that every theme must agree on. */
function themedToken(name, evaluate) {
  const entries = Object.fromEntries(themes.map(theme => [theme, evaluate(theme)]));
  const types = [...new Set(themes.map(theme => entries[theme].type).filter(Boolean))];
  if (types.length > 1) throw new Error(`테마마다 값의 종류가 다릅니다: ${name} (${types.join(', ')})`);
  const themed = {};
  for (const theme of themes) {
    const { type, ...entry } = entries[theme];
    themed[theme] = entry;
  }
  return { type: types[0] ?? null, themed };
}

/**
 * Build the token document from the styles.css inputs ({ path, css } in bundle order).
 * Values are the root defaults of each theme; `css` and `references` show how a value
 * is derived, so an app knows which of its overrides would change it.
 */
export function createTokenJson(inputs) {
  const tokens = rootTokens(inputs.map(input => input.css).join('\n'));
  const owner = new Map();
  for (const { path, css } of inputs) {
    const declared = rootTokens(css);
    for (const name of new Set([...declared.light.keys(), ...declared.dark.keys()])) if (!owner.has(name)) owner.set(name, path);
  }
  for (const name of tokens.dark.keys()) {
    if (!tokens.light.has(name)) throw new Error(`라이트 테마에 없는 토큰입니다: ${name}`);
  }
  const document = {
    schemaVersion,
    source: '@idenflu/idf-ui-react/styles.css',
    themes: { light: ':root', dark: '[data-theme="dark"]' },
    units: { dimension: 'px', duration: 'ms', rootFontSize },
  };
  const placed = new Set();
  for (const category of categories) {
    if (!inputs.some(input => input.path === category.path)) throw new Error(`토큰 원본이 styles.css 입력에 없습니다: ${category.path}`);
    const names = [...tokens.light.keys()].filter(name =>
      owner.get(name) === category.path && !placed.has(name) && !isPrivate(name) && category.include(name));
    // Color roles declared with other shared values, such as --control-border, alias a color token.
    // Private --_ values, such as the field boundary defaults, are not part of the document.
    if (category.name === 'color') {
      for (const name of tokens.light.keys()) {
        if (owner.get(name) === category.path || isPrivate(name)) continue;
        const aliases = themes.map(theme => tokens[theme].get(name).match(/^var\((--[\w-]+)\)$/)?.[1]);
        if (aliases.every(alias => alias && names.includes(alias))) names.push(name);
      }
    }
    if (!names.length) throw new Error(`${category.name} 토큰이 없습니다.`);
    document[category.name] = Object.fromEntries(names.map(name => {
      placed.add(name);
      const { type, themed } = themedToken(name, theme => evaluateToken(tokens[theme], name, category.expect(name)));
      return [name, { type, ...themed }];
    }));
  }
  // A new public root token must be given a category, so it never silently stays CSS-only.
  const unplaced = [...tokens.light.keys()].filter(name => !isPrivate(name) && !placed.has(name));
  if (unplaced.length) throw new Error(`분류하지 않은 공개 토큰입니다: ${unplaced.join(', ')}`);

  // Selector-scoped values resolve against the root tokens and the rule's own declarations.
  const scoped = {};
  for (const { css } of inputs) {
    for (const { selector, declarations } of scopedRules(css)) {
      for (const name of declarations.keys()) {
        if (isPrivate(name)) continue;
        const { type, themed } = themedToken(name, theme =>
          evaluateToken(new Map([...tokens[theme], ...declarations]), name, 'math'));
        const token = scoped[name] ??= { type, variants: [] };
        if (token.type !== type) throw new Error(`선택자마다 값의 종류가 다릅니다: ${name} (${token.type}, ${type})`);
        token.variants.push({ selector, ...describeSelector(selector), ...themed });
      }
    }
  }
  if (Object.keys(scoped).length) document[scopedCategory] = scoped;
  return document;
}

export const categoryNames = [...categories.map(category => category.name), scopedCategory];

// One line per theme keeps the file short and shows a changed value as a one-line diff.
const inline = value => Array.isArray(value) ? `[${value.map(inline).join(', ')}]`
  : value && typeof value === 'object' ? `{ ${Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${inline(item)}`).join(', ')} }`
  : JSON.stringify(value);

// Scoped variants list one field per line, like the root tokens.
const variantLines = variants => `[\n${variants.map(variant => [
  '        {',
  Object.entries(variant).map(([field, item]) => `          ${JSON.stringify(field)}: ${inline(item)}`).join(',\n'),
  '        }',
].join('\n')).join(',\n')}\n      ]`;

export function formatTokenJson(document) {
  const members = Object.entries(document).map(([key, value]) => {
    if (!categoryNames.includes(key)) return `  ${JSON.stringify(key)}: ${JSON.stringify(value, null, 2).replaceAll('\n', '\n  ')}`;
    const tokens = Object.entries(value).map(([name, token]) => [
      `    ${JSON.stringify(name)}: {`,
      Object.entries(token).map(([field, item]) => `      ${JSON.stringify(field)}: ${field === 'variants' ? variantLines(item) : inline(item)}`).join(',\n'),
      '    }',
    ].join('\n'));
    return `  ${JSON.stringify(key)}: {\n${tokens.join(',\n')}\n  }`;
  });
  return `{\n${members.join(',\n')}\n}\n`;
}

export const renderTokenJson = inputs => formatTokenJson(createTokenJson(inputs));

/** Token names that differ between two token documents, grouped as added, removed and changed. */
export function diffTokenJson(previous, next) {
  const changes = { added: [], removed: [], changed: [] };
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (categoryNames.includes(key)) continue;
    if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) changes.changed.push(key);
  }
  for (const category of categoryNames) {
    const before = previous[category] ?? {}, after = next[category] ?? {};
    for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (!(name in before)) changes.added.push(name);
      else if (!(name in after)) changes.removed.push(name);
      else if (JSON.stringify(before[name]) !== JSON.stringify(after[name])) changes.changed.push(name);
    }
  }
  return changes;
}

export function describeTokenChanges(changes) {
  return [['변경', changes.changed], ['추가', changes.added], ['삭제', changes.removed]]
    .filter(([, names]) => names.length).map(([label, names]) => `${label}: ${names.join(', ')}`).join(' / ');
}

/** Compare the committed tokens.json with the styles.css inputs and throw with the changed names. */
export function checkTokenJson(inputs, text) {
  const expected = renderTokenJson(inputs);
  if (text === expected) return;
  let previous;
  try { previous = JSON.parse(text); } catch { previous = null; }
  const detail = previous && typeof previous === 'object' ? describeTokenChanges(diffTokenJson(previous, JSON.parse(expected))) : '';
  throw new Error(`${displayPath}이 공개 스타일과 다릅니다${detail ? ` (${detail})` : ''}. `
    + '저장소 루트에서 npm run docs:tokens 또는 packages/react에서 npm run generate:tokens로 갱신하세요.');
}

/** Write or check the committed tokens.json. Returns the token names that changed. */
export async function syncTokenJson({ check = false, packageDirectory = packageRoot } = {}) {
  const inputs = await readStyleInputs(packageDirectory);
  const file = resolve(packageDirectory, tokenJsonPath);
  const current = await readFile(file, 'utf8').catch(() => null);
  if (check) {
    if (current === null) throw new Error(`${displayPath}이 없습니다. packages/react에서 npm run generate:tokens로 생성하세요.`);
    checkTokenJson(inputs, current);
    return { added: [], removed: [], changed: [] };
  }
  const next = renderTokenJson(inputs);
  if (current === next) return { added: [], removed: [], changed: [] };
  await writeFile(file, next);
  let previous = {};
  try { previous = JSON.parse(current ?? '{}'); } catch { /* replaced as a whole */ }
  return diffTokenJson(previous, JSON.parse(next));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const check = process.argv.includes('--check');
  try {
    const changes = await syncTokenJson({ check });
    const detail = describeTokenChanges(changes);
    console.log(`${displayPath}을 ${check ? '확인' : '갱신'}했습니다${detail ? ` (${detail})` : ''}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
