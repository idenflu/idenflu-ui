import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// The parts of a chart image that need no layout. tests/chart-image.spec.js draws and opens the files in a browser.
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('tsup'))('esbuild');
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/components/chart/chart-image.ts', import.meta.url))],
  bundle: true, write: false, format: 'esm', target: 'es2020',
});
const { chartImage, over, tag, toColor } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

test('an SVG tag escapes what the app wrote and leaves empty attributes out', () => {
  assert.equal(tag('text', { x: 1.23456, fill: '"><script>', y: undefined, rx: null, id: '' }), '<text x="1.23" fill="&quot;&gt;&lt;script&gt;"/>');
  assert.equal(tag('g', { opacity: 0 }, '<path/>'), '<g opacity="0"><path/></g>');
  assert.equal(tag('text', { 'font-family': 'A\u0000\u0008B\uffff & C' }), '<text font-family="AB &amp; C"/>');
});

test('computed colors become sRGB with their transparency', () => {
  assert.deepEqual(toColor('rgb(67, 138, 245)', null), ['#438af5', 1]);
  assert.deepEqual(toColor('rgba(0, 0, 0, 0)', null), ['#000000', 0]);
  assert.deepEqual(toColor('rgb(255 0 0 / 0.5)', null), ['#ff0000', 0.5]);
  assert.deepEqual(toColor('color(srgb 1 0.5 0 / 0.13)', null), ['#ff8000', 0.13]);
  // Outside of sRGB, which has no closer color.
  assert.deepEqual(toColor('color(srgb 1.2 -0.1 0)', null), ['#ff0000', 1]);
  assert.equal(over(['#000000', 0.5], '#ffffff'), '#808080');
  assert.equal(over(['#123456', 1], '#ffffff'), '#123456');
});

test('other color spaces are read from a pixel', () => {
  const context = { clearRect() {}, fillRect() {}, getImageData: () => ({ data: [255, 0, 0, 51] }) };
  assert.deepEqual(toColor('oklch(0.6 0.2 30 / 0.2)', context), ['#ff0000', 0.2]);
  assert.equal(context.fillStyle, 'oklch(0.6 0.2 30 / 0.2)');
});

test('a chart without a plot rejects instead of throwing', async () => {
  const root = { ownerDocument: { defaultView: {} }, querySelector: () => null, getBoundingClientRect: () => ({ width: 0 }) };
  const result = chartImage(root, 'svg', '차트');
  await assert.rejects(result, /화면에 없습니다/);
});
