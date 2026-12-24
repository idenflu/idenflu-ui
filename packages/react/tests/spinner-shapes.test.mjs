import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// #140: each shape is a component of its own, and Spinner keeps choosing one by variant.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const UI = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const shapes = { ring: 'RingSpinner', dual: 'DualRingSpinner', dots: 'DotsSpinner', bars: 'BarsSpinner' };
const options = ['thickness', 'track', 'arcLength', 'gap', 'count', 'dotSize', 'animation', 'barWidth', 'radius', 'size', 'color', 'speed', 'delay', 'label', 'variant'];

function element(name, props) {
  const template = document.createElement('template');
  template.innerHTML = renderToStaticMarkup(h(UI[name], props));
  return template.content.firstElementChild;
}
const value = (root, name) => root.style.getPropertyValue(`--_ids-spinner-${name}`);
const marks = root => root.querySelectorAll('.idsSpinner-mark').length;

test('each shape renders the same markup as Spinner with that variant', () => {
  for (const [variant, name] of Object.entries(shapes)) {
    for (const common of [
      {},
      ...['sm', 'md', 'lg', 'xl'].map(size => ({ size })),
      ...['primary', 'neutral', 'inverse', 'inherit'].map(color => ({ color })),
      { size: 'lg', speed: 700, delay: 200, label: '조회 중', className: 'app', id: 'spinner', 'aria-hidden': true, style: { margin: 4 } },
    ]) {
      const markup = renderToStaticMarkup(h(UI[name], common));
      assert.equal(markup, renderToStaticMarkup(h(UI.Spinner, { ...common, variant })), `${name} ${JSON.stringify(common)}`);
      if (variant === 'ring') assert.equal(markup, renderToStaticMarkup(h(UI.Spinner, common)), 'ring stays the default');
    }
    assert.doesNotMatch(renderToStaticMarkup(h(UI[name])), /style=/, `${name} leaves its default sizes to styles.css`);
  }
  for (const props of [{ thickness: 3 }, { thickness: 80, size: 'sm' }, { track: true }, { track: false }]) {
    for (const variant of ['ring', 'dual']) {
      assert.equal(renderToStaticMarkup(h(UI[shapes[variant]], props)), renderToStaticMarkup(h(UI.Spinner, { ...props, variant })));
    }
  }
});

test('shared behavior: status role, localized label, delay and no option attributes', () => {
  const own = {
    RingSpinner: { thickness: 3, track: true, arcLength: 40 },
    DualRingSpinner: { thickness: 3, track: true, gap: 4 },
    DotsSpinner: { count: 5, dotSize: 4, gap: 2, animation: 'bounce' },
    BarsSpinner: { count: 5, barWidth: 4, gap: 2, radius: 1 },
  };
  for (const [name, props] of Object.entries(own)) {
    const root = element(name, { ...props, size: 'lg', color: 'neutral', speed: 900, delay: 300, 'data-part': 'x' });
    assert.equal(root.tagName, 'SPAN');
    assert.equal(root.getAttribute('role'), 'status');
    assert.equal(root.getAttribute('aria-label'), '로딩 중');
    assert.equal(root.getAttribute('data-part'), 'x');
    assert.equal(root.dataset.delayed, 'true');
    assert.equal(root.style.animationDelay, '300ms');
    assert.equal(root.style.getPropertyValue('--ids-spinner-duration'), '900ms');
    for (const option of options) assert.equal(root.hasAttribute(option), false, `${name} ${option}`);
    assert.ok([...root.children].every(child => child.getAttribute('aria-hidden') === 'true'), `${name} announces only its label`);
    const english = renderToStaticMarkup(h(UI.LocaleProvider, { locale: 'en-US' }, h(UI[name])));
    assert.match(english, /aria-label="Loading"/, name);
  }
});

test('arcLength and gap move the arcs without touching the default motion', () => {
  const ring = element('RingSpinner', { arcLength: 34 });
  assert.deepEqual(['arc', 'arc-short', 'arc-long', 'arc-shift'].map(name => value(ring, name)), ['16 84', '9 91', '34 66', '12.5']);
  for (const [arcLength, longest] of [[0, '10 90'], [100, '80 20'], [68, '68 32']]) assert.equal(value(element('RingSpinner', { arcLength }), 'arc-long'), longest);
  for (const arcLength of [undefined, NaN, Infinity, -1]) assert.equal(value(element('RingSpinner', { arcLength }), 'arc-long'), '');

  // The gap is the empty length between the round caps, along the middle of the stroke.
  const circumference = Math.PI * (32 - 3);
  const gapOf = props => {
    const root = element('DualRingSpinner', { size: 'lg', ...props });
    const start = -Number(value(root, 'trail'));
    assert.ok(Math.abs(-Number(value(root, 'trail-far')) - start - 8) < 0.02);
    return (start - 32) / 100 * circumference - 3;
  };
  for (const gap of [0, 4, 10]) assert.ok(Math.abs(gapOf({ gap }) - gap) < 0.02, `gap ${gap}`);
  // At the limit the second arc still ends before the first one, caps included.
  for (const size of ['sm', 'md', 'lg', 'xl']) for (const thickness of [undefined, 100]) {
    const root = element('DualRingSpinner', { size, thickness, gap: 1000 });
    const stroke = Number(root.querySelector('svg').getAttribute('stroke-width'));
    const cap = stroke * 100 / (Math.PI * ({ sm: 16, md: 24, lg: 32, xl: 48 }[size] - stroke));
    const end = -Number(value(root, 'trail-far')) + 24;
    assert.ok(end + cap < 100 && end + cap > 97, `${size} ${thickness}: ${end + cap}`);
    assert.ok(-Number(value(root, 'trail')) > 32 + cap, `${size} ${thickness} keeps a gap before the second arc`);
  }
  for (const gap of [undefined, NaN, Infinity, -1]) assert.equal(value(element('DualRingSpinner', { gap }), 'trail'), '');
});

test('dots and bars limit count and sizes to the documented ranges', () => {
  for (const name of ['DotsSpinner', 'BarsSpinner']) {
    for (const [count, expected] of [[undefined, 3], [2, 2], [5, 5], [4.9, 4], [0, 2], [1, 2], [100, 8], [-1, 3], [NaN, 3], [Infinity, 3]]) {
      const root = element(name, { count });
      assert.equal(marks(root), expected, `${name} count ${count}`);
      assert.equal(value(root, 'count'), expected === 3 ? '' : String(expected));
    }
    for (const [gap, expected] of [[0, '0px'], [6, '6px'], [100, '8px'], [-1, ''], [NaN, '']]) assert.equal(value(element(name, { gap }), 'gap'), expected);
  }
  for (const [name, prop, variable] of [['DotsSpinner', 'dotSize', 'dot'], ['BarsSpinner', 'barWidth', 'bar']]) {
    for (const [size, third] of [['sm', 5.33], ['md', 8], ['lg', 10.67], ['xl', 16]]) {
      const root = element(name, { size, count: 100, [prop]: 100, gap: 100 });
      assert.equal(value(root, variable), `${third}px`);
      assert.equal(value(root, 'gap'), `${third}px`, 'eight marks and seven gaps stay within five times the height');
    }
    assert.equal(value(element(name, { [prop]: 0 }), variable), '1px');
    assert.equal(value(element(name, { [prop]: -1 }), variable), '');
  }
  assert.equal(value(element('BarsSpinner', { radius: 0 }), 'radius'), '0px');
  assert.equal(value(element('BarsSpinner', {}), 'radius'), '');
  assert.equal(element('DotsSpinner', { animation: 'bounce', className: 'app' }).className, 'idsSpinner-root idsSpinner-md idsSpinner-primary idsSpinner-dots idsSpinner-motion-bounce app');
  assert.equal(element('DotsSpinner', { animation: 'pulse' }).className, element('DotsSpinner', {}).className);
});

test('changing the Spinner variant keeps the status element and its ref', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const ref = React.createRef();
  await act(async () => root.render(h(UI.Spinner, { ref, delay: 200 })));
  const status = ref.current;
  for (const variant of ['dots', 'bars', 'dual', 'ring']) {
    await act(async () => root.render(h(UI.Spinner, { ref, delay: 200, variant, thickness: 3, track: true })));
    assert.ok(ref.current === status && container.firstElementChild === status, `${variant} does not restart the delay`);
    assert.ok(status.classList.contains(`idsSpinner-${variant}`));
    assert.equal(marks(status), variant === 'dots' || variant === 'bars' ? 3 : 0);
    assert.equal(status.matches('[thickness],[track]'), false);
  }
  await act(async () => root.unmount());
});

test('Button and DataGrid loading states add no second status', () => {
  const button = element('Button', { loading: true, children: '저장' });
  assert.equal(button.querySelectorAll('[role="status"]').length, 0);
  assert.equal(button.querySelector('.idsSpinner-root').getAttribute('aria-hidden'), 'true');
  assert.equal(button.querySelector('.idsButton-loadingLabel').textContent, '저장');
  const grid = element('DataGrid', { label: '사용자', rows: [], columns: [{ id: 'name', header: '이름', accessor: row => row.name }], getRowId: row => row.id, loading: true });
  const ring = grid.querySelector('.idsSpinner-root');
  assert.equal(ring.getAttribute('aria-hidden'), 'true');
  assert.equal(ring.hasAttribute('role'), false);
  assert.equal(ring.className, 'idsSpinner-root idsSpinner-md idsSpinner-primary idsSpinner-ring');
});

test('spinner.css staggers every mark count allows', async () => {
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  const start = css.indexOf('.idsSpinner-mark {');
  const rule = css.slice(start, css.indexOf('\n}', start));
  const offsets = [...rule.matchAll(/animation-delay: calc\(var\(--_ids-spinner-duration\) \* (-[\d.]+)\)/g)].map(match => Number(match[1]));
  assert.equal(offsets.length, 8);
  // One step of 0.15 cycles per mark; a negative offset never delays the first frame.
  offsets.forEach((offset, index) => {
    const cycles = offset - (-0.5 + 0.15 * index);
    assert.ok(offset < 0 && Math.abs(cycles - Math.round(cycles)) < 1e-9, `mark ${index + 1}: ${offset}`);
  });
});

test('unsupported options are rejected by the published types', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./spinner-shapes.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});

test('an app that imports one shape leaves the other shapes out of its bundle', async () => {
  const resolveDir = fileURLToPath(new URL('..', import.meta.url));
  // Same conditions as the size budget samples in bundle-size.mjs.
  const bundle = async name => {
    const result = await build({
      stdin: { contents: `import { ${name} } from './dist/index.js';\nimport { createElement } from 'react';\nglobalThis.app = createElement(${name});`, resolveDir, loader: 'js' },
      bundle: true, write: false, minify: true, treeShaking: true, format: 'esm', target: 'es2022', platform: 'browser', external: ['react', 'react-dom'], logLevel: 'silent',
    });
    const code = result.outputFiles[0].text;
    return { gzip: gzipSync(code).length, components: new Set(code.match(/\bids[A-Z][A-Za-z]*/g)), parts: new Set(code.match(/(?<=\bidsSpinner-)(?:ring|dual|dots|bars|motion-bounce|arc|wheel|track|mark)\b/g)) };
  };
  const expected = {
    RingSpinner: ['arc', 'ring', 'track', 'wheel'],
    DualRingSpinner: ['arc', 'dual', 'track', 'wheel'],
    DotsSpinner: ['dots', 'mark', 'motion-bounce'],
    BarsSpinner: ['bars', 'mark'],
    Button: ['arc', 'ring', 'track', 'wheel'],
  };
  const all = await bundle('Spinner');
  assert.deepEqual([...all.parts].sort(), ['arc', 'bars', 'dots', 'dual', 'mark', 'motion-bounce', 'ring', 'track', 'wheel']);
  const sizes = [`Spinner ${all.gzip} B`];
  for (const [name, parts] of Object.entries(expected)) {
    const result = await bundle(name);
    assert.deepEqual([...result.parts].sort(), parts, name);
    if (name === 'Button') continue;
    assert.deepEqual([...result.components], ['idsSpinner'], name);
    assert.ok(result.gzip < all.gzip, `${name} ${result.gzip} B stays below Spinner ${all.gzip} B`);
    sizes.push(`${name} ${result.gzip} B`);
  }
  console.log(`spinner JS gzip: ${sizes.join(', ')}`);
});
