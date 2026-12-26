import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// #259: bars and lines on one axis or two. jsdom has no layout, so the plot is 640px wide and the ruler 12px.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('idsChart-ruler') ? 12 : 640; } });
dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 200 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { ComboChart } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());
const ts = createRequire(import.meta.url)('typescript');

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const all = selector => [...container.querySelectorAll(selector)], plot = () => container.querySelector('[role="slider"]');
  return {
    container, render, all, plot,
    text: selector => all(selector).map(node => node.textContent),
    key: key => act(async () => plot().dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))),
    async pointer(type, x, pointerType = 'mouse') {
      const event = new dom.window.MouseEvent(`pointer${type}`, { bubbles: true, clientX: x, clientY: 60 });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      await act(async () => plot().dispatchEvent(event));
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const months = [[120, 150, 72], [180, 180, 91], [0, 160, null], [200, 190, 85], [null, 200, 0]]
  .map(([received, goal, rate], index) => ({ id: `m${index + 8}`, name: `${index + 8}월`, received, goal, rate }));
const base = { label: '월별 실적', data: months, categoryKey: 'id', formatCategory: row => row.name, formatValue: value => `${value}건`, motion: false };
const received = { type: 'bar', key: 'received', label: '접수' }, goal = { type: 'line', key: 'goal', label: '목표' }, rate = { type: 'line', key: 'rate', label: '처리율', axis: 'right' };
const single = props => h(ComboChart, { ...base, series: [received, goal], ...props });
const dual = props => h(ComboChart, { ...base, series: [received, rate], leftAxis: { label: '건' }, rightAxis: { label: '%', domain: [0, 100], formatValue: value => `${value}%` }, ...props });
const num = (node, name) => Number(node.getAttribute(name));
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, `${message ?? ''} ${a} ≠ ${b}`);
const bars = view => view.all('.idsBarChart-bar[data-series]').map(node => ({ x: num(node, 'x'), y: num(node, 'y'), width: num(node, 'width'), height: num(node, 'height') }));
/** Points of a line in its path. A run starts with M. */
const points = (view, key) => [...view.container.querySelector(`[data-series="${key}"] > .idsLineChart-line`).getAttribute('d').matchAll(/([ML])([-\d.e]+) ([-\d.e]+)/g)]
  .map(([, start, x, y]) => ({ start: start === 'M', x: Number(x), y: Number(y) }));

test('one axis draws equal numbers at one height, and no right axis appears', async () => {
  const view = await fixture(single({ rightAxis: { label: '%' } }));
  try {
    const [first, second] = bars(view), line = points(view, 'goal');
    near(second.y, line[1].y, '180 as a bar and as a point');
    assert.ok(first.y > line[0].y);
    assert.equal(view.all('[data-axis="right"], [data-unit="right"]').length, 0);
    assert.deepEqual(view.text('.idsChart-key'), ['접수', '목표']);
    assert.equal(view.plot().hasAttribute('aria-describedby'), false);
    bars(view).forEach((bar, index) => near(bar.x + bar.width / 2, line[[0, 1, 3][index]].x, 'the point is in the middle of its bar'));
  } finally { await view.dispose(); }
});

test('a point stays in the middle of several bars', async () => {
  const view = await fixture(single({ series: [{ ...received, tone: 'muted' }, { type: 'bar', key: 'goal', label: '처리' }, { ...rate, axis: 'left' }] }));
  try {
    const list = view.all('.idsBarChart-bar[data-series]').map(node => [node.dataset.series, num(node, 'x'), num(node, 'width')]);
    const a = list.find(([key]) => key === 'received'), b = list.find(([key]) => key === 'goal');
    assert.ok(a[1] + a[2] < b[1]);
    near((a[1] + b[1] + b[2]) / 2, points(view, 'rate')[0].x);
  } finally { await view.dispose(); }
});

test('85% keeps its place on a fixed right axis whatever the counts are', async () => {
  const view = await fixture(dual());
  try {
    const at = () => points(view, 'rate').at(-2).y, before = at();
    const axis = () => view.all('[data-axis="right"]').map(node => [node.textContent, num(node.querySelector('line'), 'y1')]);
    const [[zero, bottom], , [hundred, top]] = axis();
    assert.deepEqual([zero, hundred], ['0', '100']);
    assert.ok(Math.abs(before - (bottom - 0.85 * (bottom - top))) <= 1);
    await view.render(dual({ data: months.map(row => ({ ...row, received: row.received && row.received * 40 })) }));
    near(at(), before);
    assert.deepEqual([axis()[0][1], axis()[2][1]], [bottom, top]);
    assert.deepEqual(view.text('[data-unit]'), ['건', '%']);
  } finally { await view.dispose(); }
});

test('one tooltip and one slider read bars and lines of an item together', async () => {
  const values = [], view = await fixture(dual({ onValueChange: value => values.push(value) }));
  try {
    assert.equal(view.all('[role="slider"]').length, 1);
    assert.equal(view.all('.idsChart-legend').length, 1);
    assert.equal(view.plot().getAttribute('aria-valuetext'), '마지막 항목 12월, 접수 없음, 처리율 0%');
    const november = bars(view)[2], x = november.x + november.width / 2;
    const rows = () => [...view.text('.idsChart-tooltipTitle'), ...view.all('.idsChart-tooltipRow').map(row => [...row.children].slice(1).map(node => node.textContent).join(' '))];
    const expected = ['11월', '접수 · 왼쪽 축 200건', '처리율 · 오른쪽 축 85%'];
    await view.pointer('move', x);
    assert.deepEqual(rows(), expected);
    assert.deepEqual(values, []);
    for (const type of ['mouse', 'touch']) {
      await view.pointer('down', x, type);
      await view.pointer('up', x, type);
      assert.deepEqual([values.pop(), rows()], ['m11', expected], type);
      await view.key('Escape');
    }
    await view.key('End');
    await view.key('ArrowLeft');
    assert.deepEqual([values.pop(), rows()], ['m11', expected]);
    assert.equal(view.plot().getAttribute('aria-valuetext'), '11월, 접수 200건, 처리율 85%');
    const described = view.plot().getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent).join();
    assert.equal(described, '접수, 왼쪽 축 건. 처리율, 오른쪽 축 %');
    assert.deepEqual(view.text('.idsChart-key'), ['접수왼쪽 축 건', '처리율오른쪽 축 %']);
  } finally { await view.dispose(); }
});

test('a missing rate breaks the line and leaves the bar, and zero is a value of both', async () => {
  const view = await fixture(dual({ data: months.map((row, index) => (index === 2 ? { ...row, received: 90 } : row)) }));
  try {
    const line = points(view, 'rate');
    assert.deepEqual(line.map(({ start }) => start), [true, false, true, false]);
    assert.equal(bars(view).length, 4, 'the month without a rate has its bar');
    near(line.at(-1).y, bars(view)[0].y + bars(view)[0].height, '0% on the zero line');
    assert.ok(view.text('.idsChart-axis').includes('없음'), 'a missing bar is named');
    await view.render(dual());
    assert.deepEqual(view.text('.idsChart-value'), ['0'], 'a bar of zero is written');
    await view.render(dual({ data: months.map(row => ({ ...row, rate: null })) }));
    assert.equal(bars(view).length, 3);
    assert.doesNotMatch(view.container.innerHTML, /NaN|Infinity/);
    await view.render(dual({ data: [] }));
    assert.deepEqual(view.text('.idsChart-empty'), ['표시할 데이터가 없습니다.']);
  } finally { await view.dispose(); }
});

test('bars always start at zero, and each axis keeps its own range and format', async () => {
  const view = await fixture(dual({ leftAxis: { domain: [100, 300], formatTick: value => `${value}개` }, rightAxis: { domain: 'auto' } }));
  try {
    assert.ok(view.text('.idsChart-axis').includes('0개'));
    await view.render(dual({ data: months.map((row, index) => ({ ...row, received: index % 2 ? -50 : 100 })) }));
    const zero = num(view.container.querySelector('.idsChart-baseline'), 'y1');
    for (const { y, height } of bars(view)) assert.ok(Math.abs(y - zero) <= 1 || Math.abs(y + height - zero) <= 1);
    // A line alone may leave zero out.
    await view.render(single({ series: [goal], leftAxis: { domain: 'auto' } }));
    assert.equal(view.text('.idsChart-axis').includes('0'), false);
  } finally { await view.dispose(); }
});

test('every series keeps its own color and form, also in another order', async () => {
  const looks = view => Object.fromEntries(view.all('[data-series]').map(node => [node.dataset.series, node.dataset.slot]));
  const view = await fixture(single());
  try {
    const before = looks(view);
    assert.deepEqual(before, { received: '1', goal: '2' });
    const [bar, line] = view.all('.idsChart-mark');
    assert.deepEqual([bar.querySelectorAll('.idsBarChart-fill').length, line.querySelectorAll('.idsLineChart-line, .idsChart-marker').length], [1, 2]);
    await view.render(single({ series: [goal, received] }));
    assert.deepEqual(looks(view), before);
  } finally { await view.dispose(); }
});

const button = (view, name) => view.all('button').find(node => node.textContent.startsWith(name));
const press = (view, name) => act(async () => button(view, name).click());
const slots = view => Object.fromEntries(view.all('[data-series]').map(node => [node.dataset.series, node.dataset.slot]));
const rightAxis = view => view.all('[data-axis="right"]').map(node => node.textContent);
/** Heights of the numbers and lines, to see that the plot stays where it is. */
const zeroLine = view => num(view.container.querySelector('.idsChart-baseline'), 'y1');

// #286: the shared series and range options on one axis and two.
test('hiding a series takes its axis away and leaves the look and the unit of the other', async () => {
  const view = await fixture(dual({ legendToggle: true, value: 'm8' }));
  try {
    const before = slots(view), zero = zeroLine(view), names = view.text('.idsChart-toggle'), axis = rightAxis(view);
    assert.deepEqual(names, ['접수왼쪽 축 건', '처리율오른쪽 축 %']);
    await press(view, '처리율');
    assert.deepEqual([slots(view), rightAxis(view), view.text('[data-unit]')], [{ received: '1' }, [], ['건']]);
    assert.equal(view.plot().getAttribute('aria-valuetext'), '8월, 접수 120건');
    assert.equal(zeroLine(view), zero);
    await press(view, '모두 표시');
    assert.equal(document.activeElement, button(view, '처리율'));
    await press(view, '접수');
    assert.deepEqual([slots(view), rightAxis(view), view.text('[data-unit]')], [{ rate: before.rate }, axis, ['%']]);
    assert.equal(view.plot().getAttribute('aria-valuetext'), '8월, 처리율 72%');
    assert.deepEqual(view.text('.idsChart-toggle'), names, 'the legend keeps both names');
    assert.equal(document.getElementById(view.plot().getAttribute('aria-describedby')).textContent, '처리율, 오른쪽 축 %');
    assert.equal(zeroLine(view), zero, 'the guides follow the axis that is left');
    await view.key('Home');
    assert.deepEqual(view.text('.idsChart-tooltipRow'), ['처리율 · 오른쪽 축72%']);
    await press(view, '처리율');
    assert.deepEqual([view.plot(), view.text('.idsChart-empty')], [null, ['모든 계열을 숨겼습니다.']]);
    await view.render(dual({ legendToggle: true, data: [] }));
    assert.deepEqual(view.text('.idsChart-empty'), ['표시할 데이터가 없습니다.']);
  } finally { await view.dispose(); }
});

test('bars, points, the tooltip and the keys of a range mean the same months, and the full view keeps what is hidden', async () => {
  const ranges = [], series = [received, goal, rate];
  const view = await fixture(dual({ series, legendToggle: true, rangeSelection: true, defaultRange: { start: 'm11', end: 'm8' }, onRangeChange: range => ranges.push(range) }));
  try {
    await press(view, '목표');
    // September and November have bars, October has a zero and no rate.
    await act(async () => { const [select] = view.all('select'); select.value = '1'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
    assert.deepEqual(ranges, [{ start: 'm9', end: 'm11' }]);
    const marked = bars(view), line = points(view, 'rate');
    assert.equal(marked.length, 2);
    marked.forEach((bar, index) => near(bar.x + bar.width / 2, line[index].x));
    assert.deepEqual(view.text('.idsChart-axis').filter(text => text.endsWith('월')), ['9월', '10월', '11월']);
    const read = [];
    for (const key of ['Home', 'ArrowRight', 'End']) { await view.key(key); read.push([view.plot().getAttribute('aria-valuetext'), ...view.text('.idsChart-tooltipTitle')]); }
    assert.deepEqual(read, [['9월, 접수 180건, 처리율 91%', '9월'], ['10월, 접수 0건, 처리율 없음', '10월'], ['11월, 접수 200건, 처리율 85%', '11월']]);
    await view.key('Escape');
    await view.pointer('move', marked[1].x + marked[1].width / 2);
    assert.deepEqual(view.text('.idsChart-tooltipTitle'), ['11월']);
    await press(view, '전체 보기');
    assert.equal(ranges.at(-1), null);
    assert.equal(view.plot().getAttribute('aria-valuemax'), '5');
    assert.equal(button(view, '목표').getAttribute('aria-pressed'), 'false');
  } finally { await view.dispose(); }
});

test('the app decides which series and months a combo chart shows', async () => {
  const calls = [], props = { legendToggle: true, rangeSelection: true, hiddenSeries: ['rate'], range: { start: 'm9', end: 'm10' }, onHiddenSeriesChange: keys => calls.push(keys), onRangeChange: range => calls.push(range) };
  const view = await fixture(dual(props));
  try {
    await press(view, '접수');
    await press(view, '모두 표시');
    await press(view, '전체 보기');
    assert.deepEqual(calls, [['rate', 'received'], [], null]);
    assert.deepEqual([Object.keys(slots(view)), view.plot().getAttribute('aria-valuemax')], [['received'], '2']);
    await view.render(dual({ hiddenSeries: ['rate'] }));
    assert.deepEqual([view.all('button').length, view.text('.idsChart-key')], [0, ['접수왼쪽 축 건']], 'the app hides a series without buttons too');
  } finally { await view.dispose(); }
});

test('a combo chart hydrates and its public types hold', async () => {
  const container = document.createElement('div'), errors = [];
  container.innerHTML = renderToString(dual());
  let root;
  await act(async () => { root = hydrateRoot(container, dual(), { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  await act(async () => root.unmount());
  const program = ts.createProgram([fileURLToPath(new URL('./combo-chart.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, strict: true, skipLibCheck: true, noEmit: true,
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')), []);
});
