// Generates tokens.json, the defaults of styles.css for code that cannot read CSS
// variables, such as canvas or chart rendering, and for the documentation's token pages.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { evaluateToken, readStyleInputs, rootFontSize, rootSelectorNames, rootTokens, themes, topLevelRules } from './css-tokens.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const tokenJsonPath = 'src/tokens.json';
const displayPath = `packages/react/${tokenJsonPath}`;
// Adding categories or fields keeps the version; renaming, removing or reshaping a field raises it.
export const schemaVersion = 2;

/**
 * Root token categories, each taken from one styles.css input. A token joins the first
 * category that includes it, so the --ids-control-* colors that alias color tokens stay in
 * color and control keeps the size inputs. Private --_ids-* values are never published.
 */
const categories = [
  { name: 'color', path: 'src/styles/colors.css', expect: () => 'color', include: name => !name.startsWith('--ids-shadow-') },
  { name: 'space', path: 'src/styles/space.css', expect: () => 'math', include: () => true },
  { name: 'typography', path: 'src/styles/fonts.css', expect: name => name.startsWith('--ids-font-family-') ? 'fontFamily' : 'math', include: () => true },
  { name: 'control', path: 'src/styles/shared.css', expect: () => 'length', include: name => name.startsWith('--ids-control-') },
  { name: 'elevation', path: 'src/styles/colors.css', expect: () => 'shadow', include: name => name.startsWith('--ids-shadow-') },
  { name: 'motion', path: 'src/styles/shared.css', expect: name => name.startsWith('--ids-motion-easing') ? 'easing' : 'duration', include: name => name.startsWith('--ids-motion-') },
  { name: 'layer', path: 'src/styles/shared.css', expect: () => 'number', include: name => name.startsWith('--ids-z-') },
];
export const categoryNames = categories.map(category => category.name);

/**
 * Control sizes are published by name under control.sizes. shared.css computes them in private
 * variables on the control, so the JSON names neither the variables nor their selector.
 */
export const controlSizes = ['sm', 'md', 'lg'];
const controlSizeFields = { height: '--_ids-control-height', paddingInline: '--_ids-control-padding-inline' };
const controlSizeSelector = /^\.idsControl:where\(\[data-size="([\w-]+)"\]\)$/;
/** Every control.sizes path a document must have, such as control.sizes.sm.height. */
export const controlSizePaths = controlSizes.flatMap(size => Object.keys(controlSizeFields).map(field => `control.sizes.${size}.${field}`));

const isPrivate = name => name.startsWith('--_');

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
  for (const name of tokens.light.keys()) {
    if (!tokens.dark.has(name)) throw new Error(`다크 테마에 없는 토큰입니다: ${name}`);
  }
  const document = {
    schemaVersion,
    source: '@idenflu/idf-ui-react/styles.css',
    themes: { light: ':root, [data-theme="light"]', dark: '[data-theme="dark"]' },
    units: { dimension: 'px', duration: 'ms', rootFontSize },
  };
  const placed = new Set();
  for (const category of categories) {
    if (!inputs.some(input => input.path === category.path)) throw new Error(`토큰 원본이 styles.css 입력에 없습니다: ${category.path}`);
    const names = [...tokens.light.keys()].filter(name =>
      owner.get(name) === category.path && !placed.has(name) && !isPrivate(name) && category.include(name));
    // Color roles declared with other shared values, such as --ids-control-border, alias a color token.
    // Private --_ids-* values, such as the field boundary defaults, are not part of the document.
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

  document.control.sizes = createControlSizes(inputs, tokens);
  const problems = tokenJsonProblems(document);
  if (problems.length) throw new Error(`tokens.json 형식이 맞지 않습니다: ${problems.join(' / ')}`);
  return document;
}

/** Height and inline padding of each control size, evaluated with the root tokens they read. */
function createControlSizes(inputs, tokens) {
  const rules = new Map();
  for (const { path, css } of inputs) {
    for (const { selectors, declarations } of topLevelRules(css)) {
      for (const selector of selectors) {
        // A public value outside the root would be missing from the document without a word.
        // A motion scope may override the documented durations, never define a new token.
        const motionScope = /^:where\(\[data-motion="(?:smooth|quick|none)"\]\)$/.test(selector);
        const stray = rootSelectorNames.has(selector) ? undefined : [...declarations.keys()].find(name =>
          !isPrivate(name) && !(motionScope && tokens.light.has(name) && /^--ids-motion-(fast|normal|slow)$/.test(name)));
        if (stray) throw new Error(`공개 토큰은 루트와 테마 영역에만 선언합니다: ${path}의 ${selector} → ${stray}`);
        const size = selector.match(controlSizeSelector)?.[1];
        if (!size) continue;
        if (!controlSizes.includes(size)) throw new Error(`tokens.json에 없는 컨트롤 크기입니다: ${selector}`);
        rules.set(size, new Map([...(rules.get(size) ?? []), ...declarations]));
      }
    }
  }
  return Object.fromEntries(controlSizes.map(size => {
    const declarations = rules.get(size) ?? new Map();
    // A missing declaration leaves its path out, which tokenJsonProblems reports.
    const fields = Object.entries(controlSizeFields).filter(([, variable]) => declarations.has(variable));
    return [size, Object.fromEntries(fields.map(([field, variable]) => {
      const { type, themed } = themedToken(`control.sizes.${size}.${field}`, theme =>
        evaluateToken(new Map([...tokens[theme], ...declarations]), variable, 'length'));
      return [field, { type, ...themed }];
    }))];
  }));
}

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isToken = value => isObject(value) && 'type' in value && themes.every(theme => theme in value);

/** Every token by the name a reader looks it up with: a CSS variable, or a path such as control.sizes.sm.height. */
export function tokenEntries(document) {
  const entries = new Map();
  for (const category of categoryNames) {
    for (const [name, token] of Object.entries(document[category] ?? {})) {
      if (category !== 'control' || name !== 'sizes') { entries.set(name, token); continue; }
      for (const [size, fields] of Object.entries(token ?? {})) {
        for (const [field, value] of Object.entries(fields ?? {})) entries.set(`control.sizes.${size}.${field}`, value);
      }
    }
  }
  return entries;
}

/**
 * What breaks the published format: a control size path that is missing, unknown or not a px
 * length, a private name anywhere, or a reference that is not a token of the document.
 */
export function tokenJsonProblems(document) {
  const problems = [];
  if (document.schemaVersion !== schemaVersion) problems.push(`schemaVersion: ${schemaVersion}이어야 합니다`);
  if ('scoped' in document) problems.push('scoped 대신 control.sizes를 사용합니다');
  const entries = tokenEntries(document);
  const expressions = Object.fromEntries(themes.map(theme => [theme,
    new Map([...entries].map(([name, token]) => [name, token?.[theme]?.css])),
  ]));
  for (const path of controlSizePaths) if (!entries.has(path)) problems.push(`${path}: 값이 없습니다`);
  for (const [name, token] of entries) {
    const sized = name.startsWith('control.');
    if (sized ? !controlSizePaths.includes(name) : !name.startsWith('--ids-')) problems.push(`${name}: 공개하지 않는 이름입니다`);
    if (!isToken(token)) { problems.push(`${name}: type, ${themes.join(', ')}가 필요합니다`); continue; }
    if (sized && token.type !== 'dimension') problems.push(`${name}: type은 dimension이어야 합니다`);
    for (const key of ['selector', 'component', 'state']) {
      if (key in token) problems.push(`${name}.${key}: 공개하지 않는 필드입니다`);
    }
    for (const theme of themes) {
      const { value, css, references } = token[theme] ?? {};
      if (sized && !Number.isFinite(value)) problems.push(`${name}.${theme}: value는 px 숫자여야 합니다`);
      if (typeof css !== 'string' || !Array.isArray(references)) { problems.push(`${name}.${theme}: css와 references가 필요합니다`); continue; }
      const internal = css.match(/--_[\w-]+/)?.[0];
      if (internal) { problems.push(`${name}.${theme}: 내부 변수를 읽습니다 (${internal})`); continue; }
      for (const reference of references) {
        if (typeof reference !== 'string' || !reference.startsWith('--ids-') || !entries.has(reference)) problems.push(`${name}.${theme}: 공개 토큰이 아닌 참조입니다 (${reference})`);
      }
      // A fallback may keep a deleted input computable but cannot preserve its public contract.
      for (const [, variable] of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (!entries.has(variable)) problems.push(`${name}.${theme}: 정의하지 않은 토큰입니다 (${variable})`);
      }
      try {
        const computed = evaluateToken(expressions[theme], name, sized ? 'length' : token.type);
        if (computed.references.length !== references.length || computed.references.some((item, i) => item !== references[i])) {
          problems.push(`${name}.${theme}: CSS 식과 references가 다릅니다`);
        }
        if (sized && (computed.type !== 'dimension' || computed.value !== value)) problems.push(`${name}.${theme}: CSS 식과 px 값이 다릅니다`);
      } catch (error) {
        problems.push(`${name}.${theme}: ${error.message}`);
      }
    }
  }
  return problems;
}

// One line per theme keeps the file short and shows a changed value as a one-line diff.
const inline = value => Array.isArray(value) ? `[${value.map(inline).join(', ')}]`
  : isObject(value) ? `{ ${Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${inline(item)}`).join(', ')} }`
  : JSON.stringify(value);

function block(value, indent = '') {
  if (!isObject(value)) return inline(value);
  const child = `${indent}  `;
  const format = isToken(value) ? inline : item => block(item, child);
  return `{\n${Object.entries(value).map(([key, item]) => `${child}${JSON.stringify(key)}: ${format(item)}`).join(',\n')}\n${indent}}`;
}

export const formatTokenJson = document => `${block(document)}\n`;

export const renderTokenJson = inputs => formatTokenJson(createTokenJson(inputs));

/** Token names, size paths and metadata fields that differ between two documents, as added, removed and changed. */
export function diffTokenJson(previous, next) {
  const changes = { added: [], removed: [], changed: [] };
  const compare = (before, after) => {
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      if (!before.has(name)) changes.added.push(name);
      else if (!after.has(name)) changes.removed.push(name);
      else if (JSON.stringify(before.get(name)) !== JSON.stringify(after.get(name))) changes.changed.push(name);
    }
  };
  const metadata = document => new Map(Object.entries(document).filter(([key]) => !categoryNames.includes(key)));
  compare(metadata(previous), metadata(next));
  compare(tokenEntries(previous), tokenEntries(next));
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
