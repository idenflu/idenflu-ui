import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { Icon, IconButton } = await import('../dist/index.js');
const { generateIcons } = await import('../scripts/generate-icons.mjs');
const { act, createElement: h } = React;
after(() => dom.window.close());

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const parse = text => new JSDOM(text, { contentType: 'image/svg+xml' }).window.document;
const outline = new Map([...parse(await read('../assets/icons/icons.svg')).documentElement.children].map(symbol => [symbol.id, symbol]));
const fill = [...parse(await read('../assets/icons/icons-fill.svg')).documentElement.children];
const css = await read('../src/components/icon/icon.css');
const names = await read('../src/icons/icon-names.ts');
const span = element => parse(`<root>${renderToStaticMarkup(element)}</root>`).documentElement.firstElementChild;
const ruleFor = selector => css.split('\n').find(line => line.startsWith(`${selector} {`));
const maskOf = rule => parse(decodeURIComponent(rule.match(/data:image\/svg\+xml,([^" ]+)/)[1])).documentElement;

// The issue's list in its order: selection toggles, filter, menus, results and work states.
const fillNames = ['bookmark', 'star', 'heart', 'pin', 'filter', 'home', 'dashboard', 'grid', 'folder', 'clock',
  'calendar', 'user', 'shield-check', 'settings', 'bell', 'info', 'check-circle', 'warning', 'x-circle',
  'pause-circle', 'minus-circle', 'ban'];

test('the 22 Fill drawings match the FillIconName type and the generated masks', () => {
  assert.equal(new Set(fillNames).size, 22);
  assert.deepEqual(fill.map(symbol => symbol.id).sort(), [...fillNames].sort());
  const typed = names.match(/export type FillIconName = ([^;]+);/)[1].split(' | ').map(value => JSON.parse(value));
  assert.deepEqual(typed, [...fillNames].sort());
  // The outline catalog keeps its 205 names, and Fill adds no new name.
  assert.equal(outline.size, 205);
  assert.equal(names.match(/export type IconName = ([^;]+);/)[1].split(' | ').length, 205);
  assert.equal(css.split('\n').filter(line => line.startsWith('.idsIcon-fill.')).length, 22);
  for (const symbol of fill) {
    const rule = ruleFor(`.idsIcon-fill.icon-${symbol.id}`);
    assert.ok(rule, symbol.id);
    assert.equal(maskOf(rule).querySelectorAll('*').length, symbol.querySelectorAll('*').length, symbol.id);
    // The outline rule stays for the default call.
    assert.ok(ruleFor(`.icon-${symbol.id}`), symbol.id);
  }
  for (const name of ['circle-dashed', 'circle-dot', 'bell-dot', 'search']) assert.equal(ruleFor(`.idsIcon-fill.icon-${name}`), undefined, name);
  // Each Fill rule sits right after its outline rule; the compound selector wins only together with idsIcon-fill.
  const lines = css.split('\n');
  for (const name of fillNames) {
    const index = lines.findIndex(line => line.startsWith(`.icon-${name} {`));
    assert.ok(lines[index + 1].startsWith(`.idsIcon-fill.icon-${name} {`), name);
  }
});

test('Fill drawings keep the outline grid, stroke settings and silhouette while differing from the outline', () => {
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
    const shape = fill.find(symbol => symbol.id === name).querySelector('[mask]');
    assert.ok(shape, name);
    assert.equal(shape.getAttribute('fill'), 'currentColor', name);
  }
});

test('Icon keeps the outline output by default and adds idsIcon-fill only for variant fill', async () => {
  const outlineSpan = span(h(Icon, { name: 'bookmark' }));
  assert.equal(outlineSpan.getAttribute('class'), 'idsIcon-root idsIcon icon-bookmark');
  assert.equal(outlineSpan.getAttribute('aria-hidden'), 'true');
  assert.equal(outlineSpan.getAttribute('style'), null);
  assert.equal(span(h(Icon, { name: 'bookmark', variant: 'outline' })).getAttribute('class'), 'idsIcon-root idsIcon icon-bookmark');
  assert.equal(span(h(Icon, { name: 'bookmark', className: 'app-icon' })).getAttribute('class'), 'idsIcon-root idsIcon icon-bookmark app-icon');
  const fillSpan = span(h(Icon, { name: 'bookmark', variant: 'fill', size: 24, className: 'app-icon', style: { color: 'red' }, 'data-test': 'one' }));
  assert.equal(fillSpan.getAttribute('class'), 'idsIcon-root idsIcon idsIcon-fill icon-bookmark app-icon');
  assert.equal(fillSpan.getAttribute('aria-hidden'), 'true');
  assert.equal(fillSpan.getAttribute('data-test'), 'one');
  assert.match(fillSpan.getAttribute('style'), /width:24px;height:24px;color:red/);
  // Untyped callers passing fill for another name still get the outline mask because no fill rule exists.
  assert.equal(span(h(Icon, { name: 'search', variant: 'fill' })).getAttribute('class'), 'idsIcon-root idsIcon idsIcon-fill icon-search');
  assert.equal(ruleFor('.idsIcon-fill.icon-search'), undefined);
  const ref = React.createRef();
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    await act(async () => root.render(h(Icon, { ref, name: 'star', variant: 'fill' })));
    assert.equal(ref.current, container.firstElementChild);
  } finally {
    await act(async () => root.unmount());
  }
});

test('the built stylesheet ships the Fill masks next to the outline masks', async () => {
  const styles = await read('../dist/styles.css');
  for (const name of fillNames) assert.match(styles, new RegExp(`\\.idsIcon-fill\\.icon-${name}\\s*\\{`), name);
  assert.match(styles, /\.icon-bookmark\s*\{/);
});

test('a bookmark IconButton switches its drawing with aria-pressed while keeping its name', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  function Bookmark() {
    const [bookmarked, setBookmarked] = React.useState(false);
    return h(React.Fragment, null,
      h(IconButton, { label: '북마크', variant: 'outline', 'aria-pressed': bookmarked, onClick: () => setBookmarked(value => !value) },
        h(Icon, { name: 'bookmark', variant: bookmarked ? 'fill' : 'outline' })),
      h(IconButton, { label: '북마크 초기화', onClick: () => setBookmarked(false) }, h(Icon, { name: 'rotate' })));
  }
  try {
    await act(async () => root.render(h(Bookmark)));
    const [bookmark, reset] = container.querySelectorAll('button');
    const icon = () => bookmark.querySelector('.idsIcon-root');
    const state = () => [bookmark.getAttribute('aria-pressed'), icon().classList.contains('idsIcon-fill'), bookmark.getAttribute('aria-label')];
    assert.deepEqual(state(), ['false', false, '북마크']);
    await act(async () => bookmark.click());
    assert.deepEqual(state(), ['true', true, '북마크']);
    assert.ok(icon().closest('[aria-hidden="true"]'));
    await act(async () => bookmark.click());
    assert.deepEqual(state(), ['false', false, '북마크']);
    await act(async () => bookmark.click());
    await act(async () => reset.click());
    assert.deepEqual(state(), ['false', false, '북마크']);
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

test('the generator validates Fill drawings against the outline names', () => {
  const svg = body => `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const base = svg('<symbol id="x" viewBox="0 0 24 24"><path d="M4 4h16"/></symbol>');
  assert.match(generateIcons(base).get('../icon-names.ts'), /export type FillIconName = never;/);
  const files = generateIcons(base, svg('<symbol id="x" viewBox="0 0 24 24"><path d="M4 4h16" fill="currentColor"/></symbol>'));
  assert.match(files.get('../icon-names.ts'), /export type FillIconName = "x";/);
  assert.match(files.get('../../components/icon/icon.css'), /^\.idsIcon-fill\.icon-x \{ --icon: url\("data:image\/svg\+xml,/m);
  // Fill drawings do not create components.
  assert.deepEqual([...files.keys()].filter(file => file.endsWith('.tsx')), ['XIcon.tsx']);
  assert.throws(() => generateIcons(base, svg('<symbol id="y"><path d="M1 1"/></symbol>')), /Fill symbol without an outline icon: y/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"/><symbol id="x"/>')), /duplicate fill symbol/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><path mask="url(#missing)"/></symbol>')), /Missing ID missing in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><use href="other.svg#x"/></symbol>')), /External reference in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><path onload="x()"/></symbol>')), /Unsupported attribute onload in x fill/);
  assert.throws(() => generateIcons(base, svg('<symbol id="x"><text>x</text></symbol>')), /Unsupported SVG element text in x fill/);
  // The same validation still guards outline symbols.
  assert.throws(() => generateIcons(svg('<symbol id="x"><text>x</text></symbol>')), /Unsupported SVG element text in x$/);
});

test('public types keep IconProps extensible, accept Fill prop objects and reject Fill for literal names without a drawing', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./icon-variant.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
