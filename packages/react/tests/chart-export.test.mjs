import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// The export button of a chart: what a CSV file holds, file names, states and errors. jsdom has no layout and no
// canvas, so tests/chart-export.spec.js saves the images in a browser.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() {
  return this.classList.contains('idsChart-ruler') ? 12 : this.classList.contains('idsLineChart-ends') ? 80 : 640;
} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { BarChart, ComboChart, LineChart, LocaleProvider, PieChart, ProportionBar, Sparkline } = await import('../dist/index.js');
const { act, createElement: h } = React;

/** Files that were saved, and the addresses that were released. */
let saved, revoked, failing;
/** Never starts over, because an address of an earlier test may still be released in a later one. */
let made = 0;
beforeEach(() => { saved = []; revoked = []; failing = false; });
URL.createObjectURL = blob => {
  if (failing) throw new Error('blocked');
  const url = `blob:chart-${++made}`;
  saved.push({ blob, url });
  return url;
};
URL.revokeObjectURL = url => { revoked.push(url); };
dom.window.HTMLAnchorElement.prototype.click = function click() { Object.assign(saved.at(-1), { name: this.download, href: this.href }); };

async function mount(element) {
  const container = document.body.appendChild(document.createElement('div')), root = createRoot(container);
  const render = async next => { await act(async () => root.render(next)); };
  await render(element);
  const find = selector => container.querySelector(selector);
  const button = () => find('.idsChart-exportButton');
  const press = async node => { await act(async () => node.click()); };
  return {
    container, render, find, button, press,
    items: () => [...container.querySelectorAll('[role="menuitem"]')],
    async save(format) {
      await press(button());
      await press(this.items().find(item => item.textContent === format));
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const bytes = async file => Buffer.from(await file.blob.arrayBuffer());
const csv = async file => (await bytes(file)).toString('utf8').replace(/^\uFEFF/, '').split('\r\n');

const data = [
  { id: 'w1', name: '2026년 1주', web: 1200.5, phone: 0, secret: 'internal-1' },
  { id: 'w2', name: '2026년 2주', web: null, phone: -3, secret: 'internal-2' },
  { id: 'w3', name: '2026년 3주', web: 17, phone: 12, secret: 'internal-3' },
];
const base = {
  label: '채널별 접수', data, categoryKey: 'id', motion: false, exportable: true, formatCategory: row => row.name, formatCategoryTick: row => row.id,
  formatValue: value => `${value.toLocaleString('ko')}건`, series: [{ key: 'web', label: '홈페이지' }, { key: 'phone', label: '전화' }],
};
const mixed = base.series.map((item, index) => ({ ...item, type: index ? 'line' : 'bar', axis: index ? 'right' : 'left' }));
const parts = [{ id: 'a', label: '홈페이지', value: 30 }, { id: 'b', label: '전화', value: 0 }];

test('charts have no export button and pass on no props of it until they are asked to', async () => {
  const { exportable, ...plain } = base;
  for (const element of [
    h(BarChart, plain), h(LineChart, plain), h(ComboChart, { ...plain, series: mixed }), h(PieChart, { label: '비중', items: parts }),
    h(BarChart, { ...base, exportFormats: [] }), h(BarChart, { ...base, exportFormats: ['pdf'] }), h(BarChart, { ...plain, exportFormats: ['csv'], exportFileName: 'a' }),
  ]) {
    const view = await mount(element);
    assert.equal(view.find('.idsChart-export'), null);
    assert.equal(view.find('.idsDropdownMenu-root'), null);
    assert.deepEqual(view.find('.idsChart-root').getAttributeNames().filter(name => /export/i.test(name)), []);
    await view.dispose();
  }
  // Small charts inside a text or a table row stay without controls.
  const small = renderToString(h('div', null, h(Sparkline, { label: '추이', data: [1, 2] }), h(ProportionBar, { label: '비중', items: parts })));
  assert.doesNotMatch(small, /export/i);
});

test('a CSV file has the full names and the raw numbers of what is shown', async () => {
  for (const [Chart, series] of [[BarChart, base.series], [LineChart, base.series], [ComboChart, mixed]]) {
    const view = await mount(h(Chart, { ...base, series }));
    await view.save('CSV');
    const [file] = saved;
    assert.equal(file.name, 'chart.csv');
    assert.equal(file.blob.type, 'text/csv;charset=utf-8');
    assert.deepEqual([...(await bytes(file)).subarray(0, 3)], [0xef, 0xbb, 0xbf], 'Excel reads Korean with a BOM');
    // 0 is a number and null is an empty cell. Neither the unit nor the grouping of the page is in it.
    assert.deepEqual(await csv(file), ['항목,홈페이지,전화', '2026년 1주,1200.5,0', '2026년 2주,,-3', '2026년 3주,17,12', '']);
    assert.doesNotMatch((await csv(file)).join(), /internal|secret|web|w1/);
    saved = [];
    // Only the shown range and series are left, however they were chosen.
    await view.render(h(Chart, { ...base, series, hiddenSeries: ['web'], range: { start: 'w2', end: 'w3' } }));
    await view.save('CSV');
    assert.deepEqual(await csv(saved[0]), ['항목,전화', '2026년 2주,-3', '2026년 3주,12', '']);
    saved = [];
    await view.dispose();
  }
});

test('a pie saves its items, and a horizontal bar all of its rows', async () => {
  const pie = await mount(h(PieChart, { label: '비중', items: parts, variant: 'donut', exportable: true, formatValue: value => `${value}건`, legend: 'none' }));
  await pie.save('CSV');
  assert.deepEqual(await csv(saved[0]), ['항목,값', '홈페이지,30', '전화,0', '']);
  await pie.dispose();
  const across = await mount(h(BarChart, { ...base, orientation: 'horizontal', stacked: true }));
  await across.save('CSV');
  assert.equal((await csv(saved[1])).length, 5);
  await across.dispose();
});

test('names cannot run as a formula or break the rows of a file', async () => {
  const names = ['=1+1', ' @cmd', '-5도', '가,나', '큰 "따옴표"', '첫 줄\n둘째 줄'];
  const view = await mount(h(BarChart, { ...base, data: names.map((id, index) => ({ id, web: -index })), formatCategory: undefined, series: [{ key: 'web', label: '+접수' }] }));
  await view.save('CSV');
  assert.deepEqual((await csv(saved[0])), [`항목,'+접수`, `'=1+1,0`, `' @cmd,-1`, `'-5도,-2`, '"가,나",-3', '"큰 ""따옴표""",-4', '"첫 줄\n둘째 줄",-5', '']);
  await view.dispose();
});

test('formats keep the order of the app and the file name gets one extension', async () => {
  const view = await mount(h(BarChart, { ...base, exportFormats: ['csv', 'png', 'csv', 'pdf'] }));
  assert.deepEqual(view.items().map(item => item.textContent), ['CSV', 'PNG']);
  for (const [given, expected] of [
    ['주간 접수', '주간 접수.csv'], ['주간 접수.PNG', '주간 접수.csv'], ['보고서.v2', '보고서.v2.csv'], [' a/b:c*?.svg ', 'a_b_c__.csv'], ['', 'chart.csv'], ['.csv', 'chart.csv'],
  ]) {
    await view.render(h(BarChart, { ...base, exportFormats: ['csv'], exportFileName: given }));
    await view.save('CSV');
    assert.equal(saved.at(-1).name, expected, given);
  }
  await view.dispose();
});

test('the button is named after its chart, opens a menu and takes the focus back', async () => {
  const view = await mount(h(BarChart, base)), button = view.button();
  assert.equal(button.textContent, '내보내기');
  assert.equal(button.getAttribute('aria-label'), '채널별 접수, 내보내기');
  assert.equal(button.type, 'button');
  assert.equal(button.getAttribute('aria-haspopup'), 'menu');
  await act(async () => button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
  assert.deepEqual(view.items().map(item => item.textContent), ['PNG', 'SVG', 'CSV']);
  assert.equal(document.activeElement, view.items()[0]);
  await view.press(view.items()[2]);
  assert.equal(document.activeElement, button);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  await view.dispose();

  const english = await mount(h(LocaleProvider, { locale: 'en' }, h(PieChart, { label: 'Channels', items: parts, exportable: true })));
  assert.equal(english.button().getAttribute('aria-label'), 'Channels, Export');
  await english.save('CSV');
  assert.equal((await csv(saved.at(-1)))[0], 'Item,Value');
  await english.dispose();
});

test('there is nothing to save without data or with every series hidden, and the button stays', async () => {
  const view = await mount(h(LineChart, { ...base, legendToggle: true })), button = view.button();
  button.focus();
  for (const props of [{ data: [] }, { series: [] }, { hiddenSeries: ['web', 'phone'] }]) {
    await view.render(h(LineChart, { ...base, legendToggle: true, ...props }));
    assert.equal(view.button(), button, 'the same button');
    assert.equal(document.activeElement, button);
    assert.equal(button.getAttribute('aria-disabled'), 'true');
    await view.press(button);
    await act(async () => button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
    assert.equal(button.getAttribute('aria-expanded'), 'false');
  }
  await view.render(h(LineChart, { ...base, legendToggle: true }));
  assert.equal(button.hasAttribute('aria-disabled'), false);
  await view.save('CSV');
  assert.equal(saved.length, 1);
  await view.dispose();
  for (const items of [[], [{ id: 'a', label: '가', value: 0 }]]) {
    const pie = await mount(h(PieChart, { label: '비중', items, exportable: true }));
    assert.equal(pie.button().getAttribute('aria-disabled'), 'true');
    await pie.dispose();
  }
});

test('a file that cannot be saved is announced until the next try', async () => {
  const view = await mount(h(BarChart, base));
  failing = true;
  await view.save('CSV');
  assert.equal(view.find('[role="alert"]').textContent, 'CSV 파일을 저장하지 못했습니다. 다시 시도해주세요.');
  assert.equal(view.button().hasAttribute('aria-disabled'), false);
  failing = false;
  await view.save('CSV');
  assert.equal(view.find('[role="alert"]'), null);
  assert.equal(saved.length, 1);
  // Without a layout there is no image to draw, which ends like any other error.
  await view.save('PNG');
  for (let wait = 0; wait < 50 && !view.find('[role="alert"]'); wait++) await act(async () => new Promise(done => setTimeout(done, 20)));
  assert.equal(view.find('[role="alert"]').textContent, 'PNG 파일을 저장하지 못했습니다. 다시 시도해주세요.');
  assert.equal(view.button().hasAttribute('aria-busy'), false);
  assert.equal(saved.length, 1);
  await view.dispose();
});

test('the link of a file is removed and its address released', async t => {
  const view = await mount(h(BarChart, base));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await view.save('CSV');
  const { url, href } = saved[0], released = () => revoked.filter(item => item === url).length;
  assert.equal(href, url);
  assert.equal(document.querySelector('a[download]'), null);
  t.mock.timers.tick(999);
  assert.equal(released(), 0);
  t.mock.timers.tick(1);
  assert.equal(released(), 1);
  t.mock.timers.tick(5000);
  assert.equal(released(), 1);
  t.mock.timers.reset();
  await view.dispose();
});

test('saving keeps the chosen item, and the ref is still the chart', async () => {
  const ref = React.createRef(), changes = [];
  const view = await mount(h(BarChart, { ...base, ref, defaultValue: 'w2', onValueChange: value => changes.push(value) }));
  await view.save('CSV');
  assert.equal(ref.current, view.find('.idsChart-root'));
  assert.equal(view.find('[role="slider"]').getAttribute('aria-valuenow'), '2');
  assert.deepEqual(changes, []);
  await view.dispose();
});

test('server markup has the button and hydrates without a warning', async t => {
  const element = h(LineChart, base), container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(element);
  assert.ok(container.querySelector('.idsChart-exportButton'));
  const errors = t.mock.method(console, 'error', () => {});
  let root;
  await act(async () => { root = hydrateRoot(container, element); });
  assert.equal(errors.mock.callCount(), 0);
  await act(async () => root.unmount());
  container.remove();
});

test('the code that draws images loads only when one is saved', async () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { metafile } = await build({
    stdin: { contents: `import {BarChart} from './dist/index.js'; globalThis.app = BarChart;`, resolveDir: root },
    absWorkingDir: root, bundle: true, splitting: true, write: false, metafile: true, minify: true, format: 'esm', target: 'es2022', outdir: 'size', external: ['react', 'react-dom'], logLevel: 'silent',
  });
  const outputs = Object.entries(metafile.outputs), entry = outputs.find(([, output]) => output.entryPoint === '<stdin>')[1];
  const image = Object.keys(metafile.inputs).filter(file => /chart-image/.test(file));
  assert.equal(image.length, 1);
  const chunk = outputs.find(([, output]) => image[0] in output.inputs && output.inputs[image[0]].bytesInOutput > 0);
  assert.notEqual(chunk[1], entry);
  assert.deepEqual(entry.imports.filter(item => item.path === chunk[0]).map(item => item.kind), ['dynamic-import']);
});
