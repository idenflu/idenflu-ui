import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// #266, #277, #278, #286: which series and categories a chart shows. jsdom has no layout, so the plot is 640px wide
// and every ruler 12px. tests/chart-view.spec.js drags and presses in a browser.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() {
  return this.classList.contains('idsChart-ruler') ? 12 : this.classList.contains('idsLineChart-ends') ? 80 : 640;
} });
dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 200 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { BarChart, ComboChart, LineChart } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const require = createRequire(import.meta.url), ts = require('typescript');
const { build } = createRequire(require.resolve('tsup'))('esbuild');
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/components/chart/chart-math.ts', import.meta.url))],
  bundle: true, write: false, format: 'esm', target: 'es2020',
});
const math = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const find = selector => container.querySelector(selector);
  const plot = () => find('[role="slider"]');
  return {
    container, render, find, plot,
    all: selector => [...container.querySelectorAll(selector)],
    text: selector => [...container.querySelectorAll(selector)].map(node => node.textContent),
    toggles: () => [...container.querySelectorAll('button[aria-pressed]')],
    button: name => [...container.querySelectorAll('button')].find(node => node.textContent === name),
    click: node => act(async () => node.click()),
    async pick(end, index) {
      const select = container.querySelectorAll('select')[end === 'start' ? 0 : 1];
      await act(async () => { select.value = String(index); select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
    },
    shown: () => [...container.querySelectorAll('select')].map(node => node.selectedOptions[0].textContent),
    async key(key) {
      const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      await act(async () => plot().dispatchEvent(event));
      return event;
    },
    async pointer(type, x, { y = 80, button = 0, id = 1 } = {}) {
      const event = new dom.window.MouseEvent({ leave: 'pointerout' }[type] ?? `pointer${type}`, { bubbles: true, clientX: x, clientY: y, button });
      Object.defineProperties(event, { pointerType: { value: 'mouse' }, pointerId: { value: id } });
      await act(async () => plot().dispatchEvent(event));
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

const channels = [
  { key: 'web', label: '홈페이지' }, { key: 'phone', label: '전화' }, { key: 'mail', label: '이메일' }, { key: 'visit', label: '방문' },
];
const counts = { web: [15, 19, 17, 23, 18, 21, 24, 28], phone: [11, 13, 0, 13, null, 13, 12, 15], mail: [7, 8, 7, 9, 8, 12, 7, 10], visit: [3, 4, 4, 4, 4, 5, 4, 5] };
const data = counts.web.map((_, index) => ({ id: `w${index + 1}`, name: `${index + 1}주`, ...Object.fromEntries(channels.map(({ key }) => [key, counts[key][index]])) }));
const base = { label: '채널별 접수', data, categoryKey: 'id', formatCategory: row => row.name, formatValue: value => `${value}건`, series: channels, motion: false };
const line = props => h(LineChart, { ...base, ...props });
const bar = props => h(BarChart, { ...base, ...props });
/** The same channels as bars and lines together. */
const combo = props => h(ComboChart, { ...base, series: channels.map((item, index) => ({ ...item, type: index % 2 ? 'line' : 'bar' })), ...props });
const looks = view => Object.fromEntries(view.all('.idsLineChart-line').map(({ parentElement: { dataset } }) => [dataset.series, dataset.slot]));
const barSlots = view => Object.fromEntries(view.all('.idsBarChart-bar[data-series]').map(({ dataset }) => [dataset.series, dataset.slot]));
const comboSlots = view => ({ ...barSlots(view), ...looks(view) });
/** Everything a chart draws and says, without the ids that differ per mount and the order attributes were set in. */
const markup = view => view.all('*').map(node => [
  node.tagName, ...[...node.attributes].filter(({ name, value }) => name !== 'style' || value).map(({ name, value }) => `${name}=${value}`).sort(), node.childElementCount ? '' : node.textContent,
].join(' ')).join('\n').replace(/_r_\w+_/g, 'id');
/** The middle of an item in a plot of the given items. */
const middle = (view, count, index) => {
  const guide = view.find('.idsChart-baseline'), left = Number(guide.getAttribute('x1')), right = Number(guide.getAttribute('x2'));
  return view.find('.idsBarChart-root, .idsComboChart-root') ? left + ((index + 0.5) * (right - left)) / count : left + (index * (right - left)) / (count - 1);
};

test('ranges take their ends by key in either order and need both of them', () => {
  const ids = data.map(({ id }) => id);
  assert.deepEqual(math.rangeIndexes(ids, { start: 'w3', end: 'w6' }), [2, 5]);
  assert.deepEqual(math.rangeIndexes(ids, { start: 'w6', end: 'w3' }), [2, 5]);
  assert.deepEqual(math.rangeIndexes(ids, { start: 'w4', end: 'w4' }), [3, 3]);
  for (const range of [null, undefined, { start: 'w3', end: 'w9' }, { start: 'x', end: 'w3' }]) assert.equal(math.rangeIndexes(ids, range), null);
  assert.equal(math.rangeIndexes([], { start: 'w1', end: 'w1' }), null);
});

test('a chart without the options has neither buttons nor range controls, and a full view draws the same shapes', async () => {
  for (const chart of [line, bar, combo]) {
    const view = await fixture(chart()), plain = markup(view);
    try {
      assert.equal(view.all('button, select, [role="status"], [role="group"]').length, 0);
      assert.equal(view.plot().hasAttribute('aria-describedby'), false);
      await view.render(chart({ hiddenSeries: [], range: null }));
      assert.equal(markup(view), plain);
      await view.render(chart({ range: { start: 'w1', end: 'w8' } }));
      assert.equal(markup(view), plain, 'the whole span is not a zoom');
    } finally { await view.dispose(); }
  }
});

/** Which series the legend points to, and which it does not. */
const marks = view => Object.fromEntries(view.all('.idsChart-plot [data-series]').map(node =>
  [node.dataset.series, node.dataset.highlighted ? 'highlighted' : node.dataset.dimmed ? 'dimmed' : 'plain']));

test('the legend hides and restores a series, and the others keep their look', async () => {
  const changes = [];
  for (const [chart, slots] of [[line, looks], [bar, barSlots], [combo, comboSlots]]) {
    const view = await fixture(chart({ legendToggle: true, defaultValue: 'w1', onHiddenSeriesChange: keys => changes.push(keys) }));
    try {
      const first = markup(view), before = slots(view);
      assert.equal(view.find('[role="group"]').getAttribute('aria-label'), '채널별 접수, 표시할 계열');
      assert.deepEqual(view.toggles().map(node => node.getAttribute('aria-pressed')), ['true', 'true', 'true', 'true']);
      await view.click(view.toggles()[1]);
      assert.deepEqual(changes.pop(), ['phone']);
      assert.equal(view.toggles()[1].getAttribute('aria-pressed'), 'false');
      const { phone: _phone, ...rest } = before;
      assert.deepEqual(slots(view), rest);
      assert.match(view.plot().getAttribute('aria-valuetext'), /^1주, 홈페이지 15건, 이메일 7건, 방문 3건$/);
      await view.key('Home');
      assert.deepEqual(view.text('.idsChart-tooltipRow span'), ['홈페이지', '이메일', '방문']);
      await view.click(view.button('모두 표시'));
      assert.deepEqual(changes.pop(), []);
      assert.equal(document.activeElement, view.toggles()[1], 'the focus moves to a series that is back');
      // While the focus is on its button, the series stands out from the others.
      assert.deepEqual(marks(view), { phone: 'highlighted', web: 'dimmed', mail: 'dimmed', visit: 'dimmed' });
      await view.key('Escape');
      await act(async () => document.activeElement.blur());
      await view.render(chart({ legendToggle: true, value: 'w1' }));
      assert.equal(markup(view), first);
    } finally { await view.dispose(); }
  }
});

test('values, axis and totals of a stack count the shown series only', async () => {
  const view = await fixture(bar({ stacked: true, legendToggle: true, value: 'w1' }));
  try {
    assert.match(view.plot().getAttribute('aria-valuetext'), /합계 36건$/);
    await view.click(view.toggles()[0]);
    assert.match(view.plot().getAttribute('aria-valuetext'), /합계 21건$/);
    assert.deepEqual(view.text('.idsChart-value').filter(text => text === '36'), []);
    const highest = () => Math.max(...view.all('.idsChart-axis[text-anchor="end"]').map(node => Number(node.textContent)));
    assert.equal(highest(), 30);
    await view.click(view.toggles()[1]);
    assert.equal(highest(), 20);
  } finally { await view.dispose(); }
});

test('hiding every series differs from data without items', async () => {
  for (const chart of [line, bar, combo]) {
    const view = await fixture(chart({ legendToggle: true, rangeSelection: true, defaultHiddenSeries: ['web', 'phone', 'mail'] }));
    try {
      await view.click(view.toggles()[3]);
      assert.equal(view.plot(), null);
      assert.deepEqual(view.text('.idsChart-empty'), ['모든 계열을 숨겼습니다.']);
      assert.equal(view.toggles().length, 4, 'the legend stays');
      assert.equal(view.all('select').length, 2);
      await view.click(view.toggles()[0]);
      assert.match(view.plot().getAttribute('aria-valuetext'), /홈페이지 28건$/);
      await view.render(chart({ legendToggle: true, rangeSelection: true, data: [] }));
      assert.deepEqual(view.text('.idsChart-empty'), ['표시할 데이터가 없습니다.']);
      assert.equal(view.all('button, select').length, 0);
    } finally { await view.dispose(); }
  }
});

test('the app decides what stays hidden, also without buttons and for a series that is away', async () => {
  const changes = [], onHiddenSeriesChange = keys => changes.push(keys);
  const view = await fixture(line({ legend: 'top', hiddenSeries: ['phone', 'gone'], onHiddenSeriesChange }));
  try {
    assert.deepEqual(Object.keys(looks(view)), ['web', 'mail', 'visit']);
    assert.equal(looks(view).mail, '3');
    assert.equal(view.text('.idsChart-legend')[0].includes('전화'), false);
    await view.render(line({ legendToggle: true, hiddenSeries: ['phone', 'gone'], onHiddenSeriesChange }));
    await view.click(view.toggles()[0]);
    assert.deepEqual(changes, [['phone', 'gone', 'web']]);
    assert.deepEqual(Object.keys(looks(view)).length, 3, 'nothing changes before the app does');
    // New rows keep the choice.
    await view.render(line({ legendToggle: true, hiddenSeries: ['web'], data: data.slice(2, 5) }));
    assert.deepEqual(Object.keys(looks(view)), ['phone', 'mail', 'visit']);
  } finally { await view.dispose(); }
});

test('two series over weeks 3 to 6 read their own values, and a reset returns to the first result', async () => {
  for (const chart of [line, bar, combo]) {
    const ranges = [], view = await fixture(chart({ legendToggle: true, rangeSelection: true, onRangeChange: range => ranges.push(range) }));
    try {
      const first = markup(view);
      await view.click(view.toggles()[2]);
      await view.click(view.toggles()[3]);
      const two = markup(view);
      await view.pick('start', 2);
      await view.pick('end', 5);
      assert.deepEqual(ranges, [{ start: 'w3', end: 'w8' }, { start: 'w3', end: 'w6' }]);
      assert.deepEqual(view.shown(), ['3주', '6주']);
      assert.equal(view.find('[role="status"]').textContent, '3주부터 6주까지, 전체 8개 중 4개 표시');
      assert.equal(view.plot().getAttribute('aria-describedby'), view.find('[role="status"]').id);
      assert.equal(view.plot().getAttribute('aria-valuemax'), '4');
      const read = [];
      for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
        await view.key(key);
        read.push(view.plot().getAttribute('aria-valuetext'));
      }
      // 0 is a value and a missing one is named.
      assert.deepEqual(read, ['3주, 홈페이지 17건, 전화 0건', '4주, 홈페이지 23건, 전화 13건', '5주, 홈페이지 18건, 전화 없음', '6주, 홈페이지 21건, 전화 13건', '6주, 홈페이지 21건, 전화 13건']);
      assert.deepEqual(view.text('.idsChart-tooltipTitle'), ['6주']);
      assert.doesNotMatch(view.container.querySelector('.idsChart-plot').textContent, /[1278]주/);
      await view.key('Escape');
      await view.click(view.button('전체 보기'));
      assert.equal(ranges.at(-1), null);
      assert.equal(markup(view), two, 'the full range keeps the hidden series');
      await view.click(view.button('전체 보기'));
      assert.equal(ranges.length, 3, 'there is nothing left to reset');
      await view.click(view.button('모두 표시'));
      await act(async () => document.activeElement.blur());
      assert.equal(markup(view), first);
    } finally { await view.dispose(); }
  }
});

test('a drag marks a range in both directions and past the plot, and a press still chooses one item', async () => {
  for (const chart of [line, bar, combo]) {
    const ranges = [], values = [];
    const view = await fixture(chart({ rangeSelection: true, onRangeChange: range => ranges.push(range), onValueChange: value => values.push(value) }));
    const drag = async (from, to, count = 8) => {
      const end = middle(view, count, to);
      await view.pointer('down', middle(view, count, from));
      await view.pointer('move', end);
      return () => view.pointer('up', end);
    };
    try {
      let release = await drag(5, 2);
      assert.equal(view.all('.idsChart-band').length, 1);
      assert.deepEqual(view.shown(), ['3주', '6주'], 'the controls name the range while it is dragged');
      assert.equal(view.find('.idsChart-tooltip'), null);
      assert.deepEqual(ranges, []);
      await release();
      assert.deepEqual(ranges, [{ start: 'w3', end: 'w6' }]);
      assert.equal(view.all('.idsChart-band').length, 0);
      // Inside the zoomed plot, out past its right edge.
      await view.pointer('down', middle(view, 4, 1));
      await view.pointer('move', 5000);
      await view.pointer('up', 5000);
      assert.deepEqual(ranges.at(-1), { start: 'w4', end: 'w6' });
      await view.click(view.button('전체 보기'));

      ranges.length = 0;
      release = await drag(1, 4);
      assert.equal((await view.key('Escape')).defaultPrevented, true);
      await view.pointer('move', middle(view, 8, 6));
      assert.equal(view.all('.idsChart-band').length, 0);
      await release();
      release = await drag(1, 4);
      await view.pointer('cancel', middle(view, 8, 4));
      await release();
      // Back where it started.
      await drag(1, 4);
      await view.pointer('move', middle(view, 8, 1));
      await view.pointer('up', middle(view, 8, 1));
      assert.deepEqual(ranges, []);
      values.length = 0;
      await view.pointer('down', middle(view, 8, 2));
      await view.pointer('up', middle(view, 8, 2) + 2);
      assert.deepEqual([ranges, values], [[], ['w3']]);
      // A release outside chooses nothing.
      await view.pointer('down', middle(view, 8, 7));
      await view.pointer('up', middle(view, 8, 7), { y: 900 });
      assert.deepEqual(values, ['w3']);
    } finally { await view.dispose(); }
  }
});

test('a drag still reads items without the option and in horizontal bars', async () => {
  const view = await fixture(line());
  try {
    await view.pointer('down', middle(view, 8, 1));
    await view.pointer('move', middle(view, 8, 4));
    assert.deepEqual(view.text('.idsChart-tooltipTitle'), ['5주']);
    await view.pointer('up', middle(view, 8, 4));
    assert.equal(view.plot().getAttribute('aria-valuenow'), '5');
  } finally { await view.dispose(); }
  const original = console.error, messages = [];
  console.error = (...args) => messages.push(args.join(' '));
  const across = await fixture(bar({ orientation: 'horizontal', rangeSelection: true, defaultRange: { start: 'w3', end: 'w6' } }));
  try {
    assert.equal(across.plot().getAttribute('aria-valuemax'), '8');
    assert.equal(across.all('select').length, 0);
    assert.equal(messages.filter(message => message.includes('가로 막대는 구간을 확대하지 않고')).length, 1);
  } finally { console.error = original; await across.dispose(); }
});

test('new data keeps a range by key and drops one that lost an end', async () => {
  const ranges = [], options = { rangeSelection: true, defaultRange: { start: 'w3', end: 'w6' }, onRangeChange: range => ranges.push(range) };
  const view = await fixture(line(options));
  try {
    assert.deepEqual(view.shown(), ['3주', '6주']);
    // An item more at the start moves the positions, not the range.
    await view.render(line({ ...options, data: [{ ...data[0], id: 'w0', name: '0주' }, ...data] }));
    assert.deepEqual(view.shown(), ['3주', '6주']);
    await view.render(line({ ...options, data: [] }));
    await view.render(line({ ...options, data }));
    assert.deepEqual(view.shown(), ['3주', '6주'], 'loading keeps the range');
    await view.render(line({ ...options, data: data.slice(0, 5) }));
    assert.deepEqual(view.shown(), ['1주', '5주']);
    assert.doesNotMatch(view.container.textContent, /6주/);
    await view.render(line({ ...options, data }));
    assert.deepEqual(view.shown(), ['1주', '8주'], 'it does not come back');
    assert.deepEqual(ranges, []);
  } finally { await view.dispose(); }
});

test('the app sets the range, and a chosen item outside it stays chosen', async () => {
  const ranges = [], range = { start: 'w6', end: 'w3' };
  const view = await fixture(line({ defaultValue: null }));
  try {
    await view.key('Home');
    assert.deepEqual(view.text('.idsChart-tooltipTitle'), ['1주']);
    const zoom = next => view.render(line({ range: next, onRangeChange: change => ranges.push(change) }));
    await zoom(range);
    assert.equal(view.plot().getAttribute('aria-valuemax'), '4');
    assert.match(view.plot().getAttribute('aria-valuetext'), /^마지막 항목 6주,/);
    assert.equal(view.find('.idsChart-tooltip'), null);
    assert.equal(view.find('[role="status"]').textContent, '3주부터 6주까지, 전체 8개 중 4개 표시', 'without controls the plot still says what it shows');
    await zoom({ start: 'w3', end: 'gone' });
    assert.equal(view.plot().getAttribute('aria-valuemax'), '8');
    assert.equal(view.plot().getAttribute('aria-valuenow'), '1');
    assert.equal(view.find('.idsChart-tooltip'), null, 'its tooltip does not open by itself');
    await view.render(line({ rangeSelection: true, range, onRangeChange: change => ranges.push(change) }));
    await view.click(view.button('전체 보기'));
    assert.deepEqual(ranges, [null]);
    assert.deepEqual(view.shown(), ['3주', '6주'], 'nothing changes before the app does');
  } finally { await view.dispose(); }
});

test('names and states of a range come from the whole data', async () => {
  const view = await fixture(bar({ defaultRange: { start: 'w3', end: 'w5' }, rangeSelection: true, incompleteKeys: ['w8'], formatCategory: (_, index) => `${index + 1}번째` }));
  try {
    assert.deepEqual(view.shown(), ['3번째', '5번째']);
    assert.match(view.plot().getAttribute('aria-valuetext'), /5번째/);
    assert.equal(view.all('[data-incomplete]').length, 0);
    assert.doesNotMatch(view.container.textContent, /집계 중/);
    // The controls belong to no form, so a reset keeps what they say.
    assert.ok(view.all('select').every(node => node.getAttribute('form') === ''));
  } finally { await view.dispose(); }
});

test('server markup hydrates with a hidden series and a range', async () => {
  for (const chart of [line, bar, combo]) {
    const element = chart({ legendToggle: true, rangeSelection: true, defaultHiddenSeries: ['mail'], defaultRange: { start: 'w3', end: 'w6' } });
    const container = document.createElement('div'), errors = [];
    container.innerHTML = renderToString(element);
    document.body.append(container);
    let root;
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: error => errors.push(error) }); });
    assert.deepEqual(errors, []);
    assert.equal(container.querySelector('[role="slider"]').getAttribute('aria-valuemax'), '4');
    await act(async () => root.unmount());
    container.remove();
  }
});

test('the public types accept plain state and reject incomplete ranges', () => {
  const file = fileURLToPath(new URL('./chart-view.types.tsx', import.meta.url));
  const program = ts.createProgram([file], { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, strict: true, skipLibCheck: true, noEmit: true });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')), []);
});
