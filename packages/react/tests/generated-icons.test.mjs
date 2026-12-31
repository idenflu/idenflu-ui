import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import { generateIcons } from '../scripts/generate-icons.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = (await import('react')).default;
const { hydrateRoot } = await import('react-dom/client');
const { renderToStaticMarkup, renderToString } = await import('react-dom/server');
const icons = await import('../dist/icons/index.js');
const { Icon } = await import('../dist/icons/dynamic.js');
const { fillIconNames, iconNames } = await import('../dist/icons/names.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const require = createRequire(import.meta.url);
const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const sprite = await read('../assets/icons/icons.svg');
const fillSprite = await read('../assets/icons/icons-fill.svg');
const parse = text => new JSDOM(text, { contentType: 'image/svg+xml' }).window.document;
const symbolsOf = text => [...parse(text).documentElement.children];
const nameOf = id => id.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('') + 'Icon';
const fillNameOf = id => nameOf(`${id}-fill`);
const svgOf = element => parse(renderToStaticMarkup(element)).documentElement;
const drawings = [...symbolsOf(sprite).map(symbol => [nameOf(symbol.id), symbol]), ...symbolsOf(fillSprite).map(symbol => [fillNameOf(symbol.id), symbol])];
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

test('every symbol produces a component preserving drawing elements and attributes', () => {
  assert.equal(drawings.length, 281);
  assert.deepEqual(Object.keys(icons).sort(), drawings.map(([name]) => name).sort());
  for (const [name, symbol] of drawings) {
    const component = icons[name];
    assert.ok(component, name);
    const rendered = parse(renderToStaticMarkup(React.createElement(component))).documentElement;
    const originalNodes = [symbol, ...symbol.querySelectorAll('*')];
    const renderedNodes = [rendered, ...rendered.querySelectorAll('*')];
    assert.equal(originalNodes.length, renderedNodes.length, name);
    originalNodes.forEach((node, index) => {
      const result = renderedNodes[index];
      if (index) assert.equal(result.localName, node.localName, name);
      for (const attr of node.attributes) {
        if (index === 0 && attr.name === 'id') continue;
        const actual = result.getAttribute(attr.name);
        if (attr.name === 'id') assert.ok(actual.endsWith('-' + attr.value), name);
        else if (attr.value.includes('url(#')) assert.ok(actual.includes('-' + attr.value.slice(5)), name);
        else assert.equal(actual, attr.value, `${name}: ${attr.name}`);
      }
    });
  }
});

test('the component sprite contains outline symbols with the common stroke settings', () => {
  const symbols = [...parse(sprite).documentElement.children];
  assert.ok(symbols.length > 0);
  for (const symbol of symbols) {
    assert.doesNotMatch(symbol.id, /-fill$/);
    for (const [name, value] of Object.entries({viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', 'stroke-width':'1.5', 'stroke-linecap':'square', 'stroke-linejoin':'miter'})) {
      assert.equal(symbol.getAttribute(name), value, `${symbol.id}: ${name}`);
    }
  }
});

test('size, accessible label and color inheritance work', () => {
  const doc = parse(`<root>${renderToStaticMarkup(React.createElement(React.Fragment, null,
    React.createElement(icons.PinOffIcon, { size: 20, label: '고정 해제', 'data-test': 'one' }),
    React.createElement(icons.PinOffIcon), React.createElement(icons.PlusIcon)))}</root>`);
  const [first, second, add] = doc.documentElement.children;
  assert.equal(first.getAttribute('width'), '20');
  assert.equal(first.getAttribute('aria-label'), '고정 해제');
  assert.equal(first.getAttribute('role'), 'img');
  assert.equal(first.getAttribute('data-test'), 'one');
  assert.equal(second.getAttribute('aria-hidden'), 'true');
  assert.equal(add.getAttribute('stroke'), 'currentColor');
  assert.notEqual(first.querySelector('mask').id, second.querySelector('mask').id);
  for (const icon of [first, second, add]) assert.equal(icon.getAttribute('class'), 'idsIcon-root');
  assert.equal(svgOf(h(icons.PlusIcon, { className: 'app-icon' })).getAttribute('class'), 'idsIcon-root app-icon');
});

// Drawings with a mask or clip path refer to an element by ID, which has to stay unique in the page.
const withIds = drawings.filter(([, symbol]) => symbol.querySelector('[id]'));
const repeated = () => h('div', null,
  [0, 1].map(copy => withIds.map(([name]) => h(icons[name], { key: `${name}-${copy}` }))),
  [0, 1].map(copy => iconNames.map(name => h(Icon, { key: `${name}-${copy}`, name, variant: copy ? 'fill' : 'outline' }))));
function assertIsolatedIds(root) {
  const ids = [...root.querySelectorAll('[id]')].map(node => node.id);
  assert.ok(ids.length > withIds.length * 2);
  assert.equal(new Set(ids).size, ids.length, 'every drawing ID is unique in the page');
  for (const icon of root.querySelectorAll('svg')) {
    for (const node of icon.querySelectorAll('[mask]')) {
      const id = node.getAttribute('mask').match(/^url\(#(.+)\)$/)?.[1];
      assert.ok([...icon.querySelectorAll('mask')].some(mask => mask.id === id), `${id} points into its own icon`);
    }
  }
}

test('drawings that use IDs stay separate when repeated, server rendered and hydrated', async () => {
  assert.deepEqual(withIds.map(([name]) => name).filter(name => !name.endsWith('FillIcon')).sort(),
    ['BellCheckIcon', 'BellDotIcon', 'BellOffIcon', 'FaultIcon', 'LinkOffIcon', 'PinOffIcon', 'ShieldOffIcon', 'WifiOffIcon']);
  assert.equal(withIds.length, 19);
  const container = document.createElement('div');
  container.innerHTML = renderToString(repeated());
  assertIsolatedIds(container);
  const markup = container.innerHTML, errors = [], consoleError = console.error;
  console.error = (...args) => errors.push(args);
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, repeated(), { onRecoverableError: error => errors.push(error) }); });
    assert.deepEqual(errors, []);
    assert.equal(container.innerHTML, markup);
    assertIsolatedIds(container);
  } finally {
    console.error = consoleError;
    await act(async () => root?.unmount());
  }
});

test('generator rejects unresolved references and duplicate names', () => {
  assert.throws(() => generateIcons(svg('<symbol id="x"><path mask="url(#missing)"/></symbol>')), /Missing ID/);
  assert.throws(() => generateIcons(svg('<symbol id="x"/><symbol id="x"/>')), /duplicate symbol/);
  assert.throws(() => generateIcons(svg('<symbol id="x"><text>x</text></symbol>')), /Unsupported SVG element text in x$/);
  assert.throws(() => generateIcons(svg('<symbol id="x"><path d="~"/></symbol>')), /Unsupported character ~ in x$/);
  // The renderer keeps one copy of the <svg> attributes.
  assert.throws(() => generateIcons(svg('<symbol id="x" viewBox="0 0 24 24"/><symbol id="y" viewBox="0 0 16 16"/>')), /attributes differ from the other icons: y/);
});

async function bundle(contents) {
  const result = await build({
    absWorkingDir: packageRoot,
    stdin: { contents, resolveDir: packageRoot, loader: 'ts' },
    bundle: true, write: false, treeShaking: true, metafile: true, format: 'esm',
    target: 'es2022', platform: 'browser', external: ['react', 'react-dom'],
  });
  const output = Object.values(result.metafile.outputs)[0];
  return {
    text: result.outputFiles[0].text,
    inputs: Object.keys(output.inputs).filter(file => file !== '<stdin>'),
    imports: [...new Set(output.imports.map(item => item.path))],
    files: result.outputFiles.length,
  };
}

test('a single icon import excludes unrelated drawings', async () => {
  const outline = await bundle("export { PlusIcon } from '@idenflu/idf-ui-react/icons'");
  assert.match(outline.text, /M5 12h14/);
  assert.doesNotMatch(outline.text, /BookmarkIcon|PinOffIcon|FillIcon/);
  // Unused icons must not leave their own React import behind either.
  assert.deepEqual([...outline.imports].sort(), ['react', 'react/jsx-runtime']);
  const fill = await bundle("export { BellFillIcon } from '@idenflu/idf-ui-react/icons'");
  assert.doesNotMatch(fill.text, /BellIcon|BookmarkFillIcon|PinOffIcon/);
});

test('the names entry carries only data', async () => {
  for (const file of ['names.js', 'names.cjs']) assert.doesNotMatch(await read(`../dist/icons/${file}`), /\brequire\(|^import\b|\bfrom ['"]|use client|viewBox/m, file);
  const names = await bundle("export { iconNames, fillIconNames } from '@idenflu/idf-ui-react/icons/names'");
  assert.deepEqual([names.imports, names.inputs, names.files], [[], ['dist/icons/names.js'], 1]);
  assert.match(names.text, /conveyor-junction/);
  const types = await bundle("import type { IconName } from '@idenflu/idf-ui-react/icons/names'; import type { IconProps } from '@idenflu/idf-ui-react/icons/dynamic'; export type Item = { icon: IconName; props: IconProps };");
  assert.deepEqual([types.imports, types.inputs, types.text.trim()], [[], [], '']);
});

test('the dynamic Icon and the name lists stay out of the other entries', async () => {
  const dynamic = await bundle("export { Icon } from '@idenflu/idf-ui-react/icons/dynamic'");
  assert.doesNotMatch(dynamic.text, /iconNames|FillIcon\b/);
  assert.ok(!dynamic.inputs.some(file => file.endsWith('dist/index.js') || file.endsWith('icons/index.js') || file.endsWith('names.js')));
  assert.deepEqual(Object.keys(await import('../dist/icons/dynamic.js')), ['Icon']);
  assert.deepEqual(Object.keys(await import('../dist/icons/names.js')).sort(), ['fillIconNames', 'iconNames']);
  const main = await import('../dist/index.js');
  for (const entry of [main, icons]) for (const name of ['Icon', 'iconNames', 'fillIconNames']) assert.equal(entry[name], undefined, name);
  for (const entry of ['@idenflu/idf-ui-react', '@idenflu/idf-ui-react/icons']) {
    const { inputs } = await bundle(`export * from '${entry}'`);
    assert.ok(!inputs.some(file => /icons\/(dynamic|names)\.js$/.test(file)), entry);
  }
  for (const file of ['index.js', 'index.cjs', 'icons/index.js', 'icons/index.cjs']) {
    assert.doesNotMatch(await read(`../dist/${file}`), /\b(fillIconShapes|iconNames)\b/, file);
  }
});

test('CommonJS consumers get the same names and drawings', () => {
  const names = require('@idenflu/idf-ui-react/icons/names');
  assert.deepEqual([names.iconNames, names.fillIconNames], [iconNames, fillIconNames]);
  const dynamic = require('@idenflu/idf-ui-react/icons/dynamic');
  assert.deepEqual(Object.keys(dynamic), ['Icon']);
  assert.equal(renderToStaticMarkup(h(dynamic.Icon, { name: 'plus' })), renderToStaticMarkup(h(icons.PlusIcon)));
  assert.deepEqual(Object.keys(require('@idenflu/idf-ui-react/icons')).sort(), Object.keys(icons).sort());
});

test('iconNames and fillIconNames list every public name once in alphabetical order', async () => {
  const ids = text => symbolsOf(text).map(symbol => symbol.id).sort();
  assert.deepEqual(iconNames, ids(sprite));
  assert.deepEqual(fillIconNames, ids(fillSprite));
  assert.deepEqual([iconNames.length, fillIconNames.length], [259, 22]);
  for (const list of [iconNames, fillIconNames]) assert.equal(new Set(list).size, list.length);
  assert.ok(fillIconNames.every(name => iconNames.includes(name)));
  // The icons entry keeps exporting components only, so apps can still iterate over it.
  assert.deepEqual(Object.keys(icons).sort(), [...iconNames.map(nameOf), ...fillIconNames.map(fillNameOf)].sort());
  const source = await read('../src/icons/names.ts');
  const typed = type => source.match(new RegExp(`export type ${type} = ([^;]+);`))[1].split(' | ').map(value => JSON.parse(value));
  assert.deepEqual(typed('IconName'), iconNames);
  assert.deepEqual(typed('FillIconName'), fillIconNames);
  const empty = generateIcons(svg('<symbol id="b"/><symbol id="a"/>')).get('../names.ts');
  assert.match(empty, /export const iconNames: readonly IconName\[\] = \["a", "b"\];/);
  assert.match(empty, /export const fillIconNames: readonly FillIconName\[\] = \[\];/);
});

test('the dynamic Icon draws every name exactly like its component', () => {
  // Instance IDs differ between two renders of the same drawing.
  const markup = element => { let ids = 0; const seen = new Map(); return renderToStaticMarkup(element).replace(/(id="|url\(#)([^")]+)/g, (_, before, id) => {
    if (!seen.has(id)) seen.set(id, `id-${ids++}`);
    return before + seen.get(id);
  }); };
  for (const props of [{}, { size: 24, label: '이름', className: 'app-icon', style: { color: 'red' }, 'data-test': 'one', strokeWidth: 2 }]) {
    for (const name of iconNames) assert.equal(markup(h(Icon, { ...props, name })), markup(h(icons[nameOf(name)], props)), name);
    for (const name of fillIconNames) assert.equal(markup(h(Icon, { ...props, name, variant: 'fill' })), markup(h(icons[fillNameOf(name)], props)), `${name} fill`);
  }
});

test('the package CSS has no icon masks or name classes', async () => {
  const styles = await read('../dist/styles.css');
  assert.match(styles, /\.idsIcon-root \{/);
  assert.doesNotMatch(styles, /\.icon-[a-z]|--icon\s*:|var\(--icon\)|\.idsIcon-fill/);
});

test('renamed and removed icons expose only their intended component names', () => {
  for (const name of ['ReceiptIcon', 'CreditCardIcon', 'CsvIcon', 'PdfIcon', 'PlusIcon', 'XIcon', 'XCircleIcon', 'VisibilityOffIcon', 'ExcelIcon', 'RotateIcon', 'MinusIcon', 'TrashIcon', 'UserIcon', 'ArrowRightLeftIcon', 'AsteriskSquareIcon', 'CalendarClockIcon', 'CropIcon', 'FilePenIcon', 'FolderInputIcon', 'FolderOutputIcon', 'LineHeightIcon', 'ListIcon', 'PenLineIcon', 'PlayDisabledIcon', 'RestartIcon', 'RotateAsteriskIcon', 'TableIcon', 'Table2Icon', 'TextIcon', 'TreeIcon']) assert.ok(icons[name], name);
  for (const name of ['AddIcon', 'CloseIcon', 'CloseCircleIcon', 'ErrorCircleIcon', 'EyeOffIcon', 'MicrosoftExcelIcon', 'RefreshIcon', 'RemoveIcon', 'Trash2Icon', 'BriefcaseIcon', 'CartIcon', 'CrownIcon', 'IdCardIcon', 'PersonIcon']) assert.equal(icons[name], undefined, name);
});

test('equipment and logistics icons are public by name and as components with readable small shapes', () => {
  const added = ['motor', 'sensor', 'roller', 'gear', 'valve', 'pump', 'robot-arm', 'agv', 'amr', 'lift', 'sorter',
    'conveyor-belt', 'conveyor-roller', 'conveyor-chain', 'conveyor-curve', 'conveyor-junction',
    'forklift', 'pallet', 'storage-rack', 'platform-cart', 'cargo-container',
    'inbound', 'outbound', 'picking', 'sorting', 'packing', 'returns',
    'emergency-stop', 'preventive-maintenance', 'fault', 'vibration', 'pressure'];
  assert.equal(new Set(added).size, 32);
  const symbols = new Map([...parse(sprite).documentElement.children].map(symbol => [symbol.id, symbol]));
  const seen = new Set();
  // Existing names and public paths stay available next to the new detailed variants.
  for (const name of ['conveyor', 'package', 'barcode', 'qr-code', 'scan-line', 'truck', 'warehouse', 'wrench']) {
    assert.ok(symbols.has(name), name);
    assert.ok(icons[nameOf(name)], name);
  }
  for (const name of added) {
    const symbol = symbols.get(name);
    assert.ok(symbol, name);
    assert.ok(iconNames.includes(name), name);
    const component = icons[nameOf(name)];
    assert.ok(component, nameOf(name));
    const decorative = parse(renderToStaticMarkup(React.createElement(component))).documentElement;
    assert.equal(decorative.getAttribute('aria-hidden'), 'true', name);
    assert.equal(decorative.getAttribute('width'), '16', name);
    const labelled = parse(renderToStaticMarkup(React.createElement(component, { size: 24, label: name }))).documentElement;
    assert.equal(labelled.getAttribute('role'), 'img', name);
    assert.equal(labelled.getAttribute('aria-label'), name);
    assert.equal(labelled.getAttribute('width'), '24', name);
    // A drawing must not reuse another icon's shapes, so similar pairs such as agv/amr stay distinct.
    const drawing = symbol.innerHTML.replace(/\s+/g, ' ').trim();
    assert.ok(!seen.has(drawing), name);
    seen.add(drawing);
    for (const node of symbol.querySelectorAll('*')) {
      for (const attr of ['stroke-width']) if (node.hasAttribute(attr) && node.closest('mask') === null) assert.equal(node.getAttribute(attr), '1.5', `${name}: ${attr}`);
      // Every drawing stays inside the 24×24 canvas including the 1.5px stroke.
      for (const attr of ['x', 'cx']) if (node.hasAttribute(attr) && node.closest('mask') === null) assert.ok(Number(node.getAttribute(attr)) >= 0.75, `${name}: ${attr}`);
    }
  }
  for (const [first, second] of [['agv', 'amr'], ['inbound', 'outbound'], ['conveyor-belt', 'conveyor-chain'], ['conveyor-belt', 'conveyor'], ['packing', 'package'], ['sorter', 'sorting']]) {
    assert.notEqual(symbols.get(first).innerHTML.replace(/\s+/g, ''), symbols.get(second).innerHTML.replace(/\s+/g, ''), `${first}/${second}`);
  }
});
