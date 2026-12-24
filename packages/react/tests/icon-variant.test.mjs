import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { generateIcons } from '../scripts/generate-icons.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const icons = await import('../dist/icons/index.js');
const { Icon } = await import('../dist/icons/dynamic.js');
const { IconButton } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const require = createRequire(import.meta.url);
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const parse = text => new JSDOM(text, { contentType: 'image/svg+xml' }).window.document;
const symbolsOf = text => [...parse(text).documentElement.children];
const svgOf = element => parse(renderToStaticMarkup(element)).documentElement;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const sprite = await read('../assets/icons/icons.svg');
const fillSprite = await read('../assets/icons/icons-fill.svg');

// The issue's list in its order: selection toggles, filter, menus, results and work states.
const fillNames = ['bookmark', 'star', 'heart', 'pin', 'filter', 'home', 'dashboard', 'grid', 'folder', 'clock',
  'calendar', 'user', 'shield-check', 'settings', 'bell', 'info', 'check-circle', 'warning', 'x-circle',
  'pause-circle', 'minus-circle', 'ban'];

test('the 22 supported names provide a Fill component and a dynamic Fill variant', () => {
  assert.deepEqual(symbolsOf(fillSprite).map(symbol => symbol.id).sort(), [...fillNames].sort());
  assert.deepEqual(Object.keys(icons).filter(name => name.endsWith('FillIcon')).length, 22);
  for (const name of fillNames) {
    const [outline, fill] = ['outline', 'fill'].map(variant => svgOf(h(Icon, { name, variant })));
    assert.equal(renderToStaticMarkup(h(Icon, { name })), renderToStaticMarkup(h(Icon, { name, variant: 'outline' })), name);
    assert.notEqual(outline.innerHTML, fill.innerHTML, name);
    assert.ok([...fill.querySelectorAll('[fill="currentColor"]')].some(node => !node.closest('mask')), name);
    for (const icon of [outline, fill]) assert.equal(icon.getAttribute('class'), 'idsIcon-root', name);
  }
  for (const name of ['CircleDashedFillIcon', 'CircleDotFillIcon', 'BellDotFillIcon', 'SearchFillIcon']) assert.equal(icons[name], undefined, name);
});

test('the generator validates Fill drawings against the outline names', () => {
  const base = svg('<symbol id="x" viewBox="0 0 24 24"><path d="M4 4h16"/></symbol>');
  assert.match(generateIcons(base).get('../names.ts'), /export type FillIconName = never;/);
  const files = generateIcons(base, svg('<symbol id="x" viewBox="0 0 24 24"><path d="M4 4h16" fill="currentColor"/></symbol>'));
  assert.match(files.get('../names.ts'), /export type FillIconName = "x";/);
  assert.match(files.get('../shapes.ts'), /^ {2}"x": \[\["path",\{"d":"M4 4h16","fill":"currentColor"\}\]\],$/m);
  assert.deepEqual([...files.keys()].filter(file => file.endsWith('Icon.ts')), ['XIcon.ts', 'XFillIcon.ts']);
  assert.ok(![...files.keys()].some(file => file.endsWith('.css')), 'the generator no longer writes CSS');
  assert.throws(() => generateIcons(base, svg('<symbol id="y" viewBox="0 0 24 24"><path d="M1 1"/></symbol>')), /Fill symbol without an outline icon: y/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x" viewBox="0 0 24 24"/><symbol id="x" viewBox="0 0 24 24"/>')), /duplicate fill symbol/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><path mask="url(#missing)"/></symbol>')), /Missing ID missing in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><use href="other.svg#x"/></symbol>')), /External reference in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><path onload="x()"/></symbol>')), /Unsupported attribute onload in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><text>x</text></symbol>')), /Unsupported SVG element text in x fill/);
  // An outline icon named x-fill would take the name of the Fill component.
  assert.throws(() => generateIcons(svg('<symbol id="x"/><symbol id="x-fill"/>'), svg('<symbol id="x"/>')), /Component name collision: XFillIcon/);
});

async function bundle(contents) {
  const result = await build({ stdin: { contents, resolveDir: packageRoot, loader: 'ts' }, bundle: true, write: false, metafile: true, format: 'esm', logLevel: 'error', external: ['react', 'react-dom', 'react/jsx-runtime'] });
  const [output] = Object.values(result.metafile.outputs);
  return { text: result.outputFiles[0].text, imports: output.imports.map(item => item.path), files: result.outputFiles.length,
    inputs: Object.keys(result.metafile.inputs).filter(file => file !== '<stdin>') };
}

test('Fill drawings keep the outline grid and stroke settings while differing from the outline', () => {
  const outline = new Map(symbolsOf(sprite).map(symbol => [symbol.id, symbol]));
  const fill = symbolsOf(fillSprite);
  for (const symbol of fill) {
    const base = outline.get(symbol.id);
    for (const attr of ['viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) {
      assert.equal(symbol.getAttribute(attr), base.getAttribute(attr), `${symbol.id}: ${attr}`);
    }
    const filled = [...symbol.querySelectorAll('[fill="currentColor"]')].filter(node => !node.closest('mask'));
    assert.ok(filled.length > 0, `${symbol.id} has a filled shape`);
    assert.notEqual(symbol.innerHTML.replace(/\s+/g, ''), base.innerHTML.replace(/\s+/g, ''), symbol.id);
    // Mask cut-outs keep the 1.5 line width of the outline symbol, so inner marks stay as thick as before.
    for (const node of symbol.querySelectorAll('mask [stroke="black"]')) assert.equal(node.getAttribute('stroke-width'), null, symbol.id);
    for (const mask of symbol.querySelectorAll('mask')) assert.equal(mask.id, `${symbol.id}-fill-cut`);
  }
  // Inner marks are cut out of the filled shape instead of being covered by it.
  for (const name of ['clock', 'shield-check', 'info', 'check-circle', 'warning', 'x-circle', 'pause-circle', 'minus-circle', 'ban', 'settings', 'calendar']) {
    assert.equal(fill.find(symbol => symbol.id === name).querySelector('[mask]')?.getAttribute('fill'), 'currentColor', name);
  }
});

test('the dynamic Icon separates a missing Fill drawing from an unknown name', async () => {
  const outline = renderToStaticMarkup(h(Icon, { name: 'search' }));
  for (const variant of ['outline', 'fill', undefined, 'solid']) assert.equal(renderToStaticMarkup(h(Icon, { name: 'search', variant })), outline, String(variant));
  // Unknown input keeps the space and the accessible name but draws nothing, without throwing.
  for (const name of ['unknown', '', 'constructor', '__proto__', 'toString', 'plus ', undefined, null, 0]) for (const variant of ['outline', 'fill']) {
    const empty = svgOf(h(Icon, { name, variant, size: 20, label: '저장' }));
    assert.deepEqual([empty.localName, empty.childNodes.length, empty.getAttribute('width'), empty.getAttribute('viewBox')], ['svg', 0, '20', '0 0 24 24'], String(name));
    assert.deepEqual([empty.getAttribute('role'), empty.getAttribute('aria-label'), empty.hasAttribute('name')], ['img', '저장', false], String(name));
  }
  const container = document.createElement('div'), root = createRoot(container), ref = React.createRef();
  const show = name => act(async () => root.render(h(IconButton, { label: '메뉴 열기' }, h(Icon, { ref, name, variant: 'fill' }))));
  try {
    for (const [name, drawn] of [['unknown', false], ['bell', true], ['', false], ['search', true]]) {
      await show(name);
      const button = container.querySelector('button');
      assert.equal(button.getAttribute('aria-label'), '메뉴 열기', name);
      assert.equal(ref.current, button.querySelector('svg.idsIcon-root'), name);
      assert.equal(ref.current.namespaceURI, 'http://www.w3.org/2000/svg');
      assert.equal(ref.current.childNodes.length > 0, drawn, name);
      assert.equal(ref.current.getAttribute('aria-hidden'), 'true');
    }
  } finally {
    await act(async () => root.unmount());
  }
});

test('a bookmark IconButton switches its drawing with aria-pressed while keeping its name', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  function Bookmark() {
    const [bookmarked, setBookmarked] = React.useState(false);
    return h(IconButton, { label: '북마크', variant: 'outline', 'aria-pressed': bookmarked, onClick: () => setBookmarked(value => !value) },
      h(bookmarked ? icons.BookmarkFillIcon : icons.BookmarkIcon));
  }
  try {
    await act(async () => root.render(h(Bookmark)));
    const button = container.querySelector('button');
    const state = () => [button.getAttribute('aria-pressed'), Boolean(button.querySelector('svg [fill="currentColor"]')), button.getAttribute('aria-label')];
    assert.deepEqual(state(), ['false', false, '북마크']);
    await act(async () => button.click());
    assert.deepEqual(state(), ['true', true, '북마크']);
    assert.ok(button.querySelector('svg').closest('[aria-hidden="true"]'));
    await act(async () => button.click());
    assert.deepEqual(state(), ['false', false, '북마크']);
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

test('public types keep IconProps extensible, accept Fill prop objects and reject Fill for literal names without a drawing', () => {
  const ts = require('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./icon-variant.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
