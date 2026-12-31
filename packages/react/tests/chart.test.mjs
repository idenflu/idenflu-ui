import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// #191, #194, #195: values, data handling, selection and accessible text of the charts.
// jsdom has no layout, so the plot width is a fixed 640px and every ruler is 12px wide.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
let plotWidth = 640, forcedColors = false;
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() {
  if (this.classList.contains('idsChart-ruler')) return 12;
  if (this.classList.contains('idsLineChart-ends')) return 80;
  if (this.classList.contains('idsPieChart-widest')) return 70;
  if (this.classList.contains('idsPieChart-gap')) return forcedColors ? 0 : 2;
  if (this.classList.contains('idsPieChart-forced')) return forcedColors ? 1 : 0;
  return plotWidth;
} });
dom.window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: plotWidth, height: 200 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { BarChart, LineChart, Sparkline, PieChart, ProportionBar, ChartMarker, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const require = createRequire(import.meta.url);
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
  return {
    container, render,
    all: selector => [...container.querySelectorAll(selector)],
    plot: () => container.querySelector('[role="slider"]'),
    text: selector => [...container.querySelectorAll(selector)].map(node => node.textContent),
    /** Lines of the open tooltip, or null. */
    tooltip() {
      const open = container.querySelector('.idsChart-tooltip');
      return open && [...open.children].map(line => [...line.children].filter(node => node.textContent).map(node => node.textContent).join(' ') || line.textContent);
    },
    async key(key) {
      const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      await act(async () => container.querySelector('[role="slider"]').dispatchEvent(event));
      return event;
    },
    async pointer(type, at, pointerType = 'mouse') {
      const names = { enter: 'pointerover', leave: 'pointerout' };
      const event = new dom.window.MouseEvent(names[type] ?? `pointer${type}`, { bubbles: true, clientX: at?.[0] ?? 0, clientY: at?.[1] ?? 0 });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      await act(async () => container.querySelector('[role="slider"], .idsProportionBar-plot').dispatchEvent(event));
    },
    /** Escape while the focus is somewhere else on the page. Returns whether a layer took it. */
    async escape() {
      const event = new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      await act(async () => document.body.dispatchEvent(event));
      return event.defaultPrevented;
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
async function reports(run) {
  const original = console.error, messages = [];
  console.error = (...args) => { messages.push(args.map(String).join(' ')); };
  try { await run(); } finally { console.error = original; }
  return messages;
}

const weeks = [
  { id: 'w1', name: '11월 1주', tick: '11월 1주', range: '11.1~11.7', received: 42, done: 38 },
  { id: 'w2', name: '11월 2주', tick: '2주', range: '11.8~11.14', received: 51, done: 44 },
  { id: 'w3', name: '11월 3주', tick: '3주', range: '11.15~11.21', received: 47, done: 46 },
  { id: 'w4', name: '11월 4주', tick: '4주', range: '11.22~11.28', received: 58, done: 52 },
];
const base = {
  label: '주별 처리 현황', data: weeks, categoryKey: 'id',
  formatCategory: row => row.name, formatCategoryTick: row => row.tick, formatValue: value => `${value}건`,
};
const two = [{ key: 'received', label: '접수', tone: 'muted' }, { key: 'done', label: '처리 완료' }];
const bar = props => h(BarChart, { ...base, series: two, ...props });
const line = props => h(LineChart, { ...base, series: [{ key: 'received', label: '접수' }, { key: 'done', label: '처리 완료' }], ...props });
const heights = view => view.all('.idsBarChart-bar[data-series]').map(node => Number(node.getAttribute('height')));

test('value axes start at zero, stay round and use most of the height', () => {
  assert.deepEqual(math.niceScale(0, 58, true).ticks, [0, 20, 40, 60]);
  assert.deepEqual(math.niceScale(0, 61, true).ticks, [0, 20, 40, 60, 80]);
  assert.deepEqual(math.niceScale(0, 1, true).ticks, [0, 1], 'counts have no step below 1');
  assert.deepEqual(math.niceScale(0, 0.9, false).ticks, [0, 0.5, 1]);
  assert.deepEqual(math.niceScale(-3, 9, true).ticks, [-5, 0, 5, 10]);
  assert.deepEqual(math.niceScale(0, 0, true).ticks, [0], 'a period of zeros keeps only the baseline');
  for (const value of [2, 3, 7, 99, 101, 1234, 98765, 0.07, 0.3]) {
    const { max, ticks } = math.niceScale(0, value, Number.isInteger(value));
    assert.ok(max >= value && value / max >= 0.4 && ticks.length <= 5 && ticks.includes(0), `${value}: ${ticks}`);
    assert.ok(ticks.every(tick => String(tick).length <= 6), `${value}: ${ticks}`);
  }
  assert.deepEqual(math.exactScale(70, 100, true).ticks, [70, 80, 90, 100]);
  assert.deepEqual(math.dataScale([88, 91, 94]).ticks, [88, 90, 92, 94]);
  const same = math.dataScale([5, 5]);
  assert.ok(same.min < 5 && same.max > 5, 'equal values are not drawn on an edge');
});

test('line-end labels keep their distance and order', () => {
  for (const targets of [[80, 80, 80, 80], [10, 81, 102, 122], [150, 150, 149, 20], [146, 146, 146, 146]]) {
    const places = math.spreadLabels(targets, 20, 146), sorted = [...places].sort((a, b) => a - b);
    assert.ok(sorted.every((place, index) => !index || place - sorted[index - 1] >= 20) && sorted.at(-1) <= 146, String(places));
    targets.forEach((a, i) => targets.forEach((b, j) => { if (a < b) assert.ok(places[i] < places[j]); }));
  }
  assert.deepEqual(math.spreadLabels([10, 60, 110], 20, 146), [10, 60, 110]);
});

test('a missing value breaks the line, zero does not, and crossings keep markers on both sides', () => {
  assert.deepEqual(math.runs([null, 0, 0, 3, null, 5]), [[1, 2, 3], [5]]);
  const [a, b] = math.markedPoints([[1, 2, 3, 6, 7, 8], [4, 4, 4, 4, 4, 4]]);
  assert.deepEqual([[...a].sort(), [...b].sort()], [[0, 2, 3, 5], [0, 2, 3, 5]]);
  assert.deepEqual([...math.markedPoints([[1, 1, 4, 7, 7, 7], [4, 4, 4, 4, 4, 4]])[0]].sort(), [0, 1, 2, 3, 5]);
  assert.deepEqual([...math.markedPoints([[1, 1, 4, 1, 1], [4, 4, 4, 4, 4]])[0]].sort(), [0, 4], 'touching is not crossing');
});

test('axis names never overlap and a shortened axis uses full names', () => {
  const names = Array.from({ length: 52 }, (_, index) => `${Math.floor(index / 4) + 1}월 ${(index % 4) + 1}주`);
  const short = names.map((_, index) => `${(index % 4) + 1}주`);
  for (const width of [288, 640, 1200]) {
    const labels = math.axisLabels({ short, full: names, center: index => ((index + 0.5) * width) / 52, width, em: 12 });
    assert.ok(labels.length > 1 && labels.length < 52);
    labels.forEach((label, index) => {
      assert.equal(label.text, names[label.index]);
      const half = math.textWidth(label.text, 12) / 2;
      assert.ok(label.x - half >= 0 && label.x + half <= width, 'inside the chart');
      if (index) assert.ok(label.x - labels[index - 1].x >= half + math.textWidth(labels[index - 1].text, 12) / 2);
    });
  }
  assert.deepEqual(math.wrapLabel('계정과 로그인', 60, 12), ['계정과', '로그인']);
  assert.ok(math.wrapLabel('띄어쓰기없는아주긴이름', 60, 12)[0].endsWith('…'));
});

test('a series keeps its slot when others are filtered out or moved', () => {
  const first = math.assignSlots({}, [{ key: 'a' }, { key: 'b' }, { key: 'c' }]);
  assert.deepEqual(first, { a: 0, b: 1, c: 2 });
  assert.equal(math.assignSlots(first, [{ key: 'c' }, { key: 'b' }]), first);
  assert.equal(math.assignSlots(first, [{ key: 'c' }, { key: 'd' }]).d, 3);
  assert.deepEqual(math.assignSlots({}, [{ key: 'a' }, { key: 'b', fixed: 0 }]), { a: 1, b: 0 }, 'a given marker is not shared');
  const five = ['a', 'b', 'c', 'd', 'e'].map(key => ({ key }));
  assert.equal(math.assignSlots({}, five).e, 0);
  assert.equal(math.assignSlots({}, five, 4).e, 4, 'no color stands for two series');
});

// #197: several emphasized series. Colors themselves are measured in tests/chart.spec.js.
test('emphasized bars take the slots of a LineChart in order and keep them, muted ones take none', async () => {
  const data = weeks.map(row => ({ ...row, web: 5, phone: 4, mail: 3, visit: 2, other: 1 }));
  const series = ['web', 'phone', 'mail', 'visit'].map(key => ({ key, label: key }));
  const chart = (Chart, list, props) => h(Chart, { ...base, data, series: list, ...props });
  const slots = view => Object.fromEntries(view.all('[data-series]').map(node => [node.dataset.series, node.dataset.slot]));
  const view = await fixture(chart(BarChart, series));
  const lines = await fixture(chart(LineChart, series));
  assert.deepEqual(slots(view), { web: '1', phone: '2', mail: '3', visit: '4' });
  assert.deepEqual(slots(view), slots(lines));
  await lines.dispose();
  // The mark of the legend and the bars share one look.
  assert.deepEqual(view.all('.idsChart-key .idsBarChart-bar').map(node => node.dataset.slot), ['1', '2', '3', '4']);
  await view.render(chart(BarChart, [series[3], series[1]], { stacked: true }));
  assert.deepEqual(slots(view), { visit: '4', phone: '2' }, 'hidden and moved series change no color');
  assert.deepEqual(view.all('.idsBarChart-inside').map(node => node.dataset.slot), ['4', '2', '4', '2', '4', '2', '4', '2'], 'a number knows the bar under it');
  await view.dispose();

  const compared = await fixture(chart(BarChart, [{ key: 'received', label: '접수', tone: 'muted' }, series[0], series[1]]));
  assert.deepEqual(slots(compared), { received: undefined, web: '1', phone: '2' });
  assert.equal(compared.all('.idsBarChart-pattern').length, 5, 'only the second color needs a stand-in: four bars and the legend');
  await compared.dispose();

  let crowded;
  const messages = await reports(async () => { crowded = await fixture(chart(BarChart, [...series, { key: 'other', label: '기타' }])); });
  assert.match(messages.join(), /^BarChart .*강조 계열이 5개/);
  assert.equal(slots(crowded).other, undefined);
  assert.equal(crowded.container.querySelector('[data-series="other"]').dataset.tone, 'muted');
  await crowded.dispose();
});

test('BarChart draws from a common zero without an outline and writes every number', async () => {
  const view = await fixture(bar());
  assert.deepEqual(view.text('.idsChart-value'), ['42', '38', '51', '44', '47', '46', '58', '52']);
  const [received, done] = heights(view);
  assert.ok(Math.abs(received / done - 42 / 38) < 0.01, 'height follows the value');
  const box = view.container.firstElementChild;
  assert.equal(box.classList.contains('idsBarChart-bordered'), false);
  await view.render(bar({ bordered: true, className: 'own', id: 'weekly', 'data-x': '1' }));
  assert.equal(box.className, 'idsChart-root idsBarChart-root idsBarChart-bordered own');
  assert.deepEqual([box.id, box.dataset.x], ['weekly', '1']);
  for (const name of ['categorykey', 'formatvalue', 'series', 'orientation']) assert.equal(box.hasAttribute(name), false);
  await view.dispose();
});

test('negative values go below zero, also in a stack', async () => {
  const data = [{ id: 'a', up: 6, down: -3 }, { id: 'b', up: 2, down: -1 }];
  const series = [{ key: 'up', label: '증가' }, { key: 'down', label: '감소', tone: 'muted' }];
  const view = await fixture(h(BarChart, { label: '증감', data, categoryKey: 'id', series }));
  const zero = Number(view.container.querySelector('.idsChart-baseline').getAttribute('y1')) - 0.5;
  const box = () => view.all('.idsBarChart-bar[data-series]').map(node => [Number(node.getAttribute('y')), Number(node.getAttribute('height'))]);
  const check = () => box().forEach(([y, height], index) => {
    if (index % 2) assert.ok(Math.abs(y - zero) <= 1.5, `loss starts at zero: ${y} ${zero}`);
    else assert.ok(Math.abs(y + height - zero) <= 1.5, `gain ends at zero: ${y + height} ${zero}`);
  });
  check();
  assert.deepEqual(view.text('.idsChart-axis').slice(0, 4), ['-5', '0', '5', '10']);
  await view.render(h(BarChart, { label: '증감', data, categoryKey: 'id', series, stacked: true }));
  check();
  await view.dispose();
});

test('zero, a missing value, an unusable value and no data are told apart', async () => {
  const data = [{ id: 'a', n: 0 }, { id: 'b', n: null }, { id: 'c' }, { id: 'd', n: NaN }, { id: 'e', n: 4 }];
  const props = { label: '문의', data, categoryKey: 'id', series: [{ key: 'n', label: '접수' }], formatValue: value => `${value}건` };
  let view;
  const messages = await reports(async () => { view = await fixture(h(BarChart, props)); });
  assert.equal(messages.length, 1);
  assert.match(messages[0], /^BarChart "문의": .*n=NaN/);
  assert.deepEqual(view.text('.idsBarChart-root text').filter(text => ['0', '없음'].includes(text)).length, 5, 'axis zero, observed zero and three gaps');
  assert.equal(heights(view).length, 1);
  await view.key('Home');
  assert.equal(view.plot().getAttribute('aria-valuetext'), 'a, 접수 0건');
  await view.key('ArrowRight');
  assert.equal(view.plot().getAttribute('aria-valuetext'), 'b, 접수 없음');
  await view.render(h(BarChart, { ...props, data: [] }));
  assert.equal(view.container.textContent, '표시할 데이터가 없습니다.');
  assert.equal(view.plot(), null, 'nothing to focus');
  await view.render(h(LineChart, { ...props, data: [] }));
  assert.equal(view.container.textContent, '표시할 데이터가 없습니다.');
  await view.render(h(LineChart, { ...props, data: [{ id: 'a', n: null }] }));
  assert.match(view.plot().getAttribute('aria-valuetext'), /접수 없음/);
  await view.dispose();
});

/** Texts beside the bars in the order of the categories, without the axis. A number inside a bar is listed on its own. */
const numbersOf = view => {
  const along = view.plot().getAttribute('aria-orientation') === 'vertical' ? 'y' : 'x';
  const texts = view.all('.idsChart-plot text').filter(node => !node.classList.contains('idsChart-referenceLabel')
    && (!node.classList.contains('idsChart-axis') || node.textContent === '없음')).sort((a, b) => a.getAttribute(along) - b.getAttribute(along));
  const inside = node => node.classList.contains('idsBarChart-inside');
  return { ends: texts.filter(node => !inside(node)).map(node => node.textContent), inside: texts.filter(inside).map(node => node.textContent), nodes: texts };
};
const bare = { label: '처리', categoryKey: 'id', formatValue: value => `${value}건` };
const months = (count, read) => Array.from({ length: count }, (_, index) => ({ id: `m${index}`, ...read(index) }));
async function atWidth(width, run) {
  plotWidth = width;
  try { await run(); } finally { plotWidth = 640; }
}

test('a stack writes its total at the end and every part inside', async () => {
  const series = [{ key: 'done', label: '처리 완료' }, { key: 'open', label: '미처리', tone: 'muted' }];
  const chart = (rows, props) => h(BarChart, { ...bare, data: rows.map((row, index) => ({ id: `m${index}`, ...row })), series, stacked: true, ...props });
  const rows = [{ done: 46, open: 1 }, { done: 40, open: 0 }, { done: 30, open: null }, { done: 12, open: 30 }, { done: 0, open: 0 }, { done: null, open: 0 }, { done: null, open: null }];
  const view = await fixture(chart(rows));
  for (const orientation of ['vertical', 'horizontal']) {
    await view.render(chart(rows, { orientation }));
    assert.deepEqual(numbersOf(view).ends, ['47', '40', '30', '42', '0', '0', '없음'], orientation);
    assert.deepEqual(numbersOf(view).inside, ['46', '40', '30', '12', '30'], `${orientation}: the last part too, and a part of 1 is left out`);
  }
  // A total belongs to no series, so it never takes the quiet look of the last one.
  assert.ok(numbersOf(view).nodes.filter(node => node.classList.contains('idsChart-value')).every(node => !node.dataset.tone && !node.dataset.slot));

  await view.key('Home');
  assert.equal(view.plot().getAttribute('aria-valuetext'), 'm0, 처리 완료 46건, 미처리 1건, 합계 47건');
  assert.deepEqual(view.tooltip(), ['m0', '처리 완료 46건', '미처리 1건', '합계 47건']);
  await view.key('ArrowDown'); await view.key('ArrowDown');
  assert.deepEqual(view.tooltip(), ['m2', '처리 완료 30건', '미처리 없음', '합계 30건']);
  await view.key('End');
  assert.deepEqual(view.tooltip(), ['m6', '처리 완료 없음', '미처리 없음', '합계 없음']);

  // Gains and losses have an end each. The tooltip has the net total.
  const mixed = [{ done: 60, open: -20 }, { done: -5, open: -30 }];
  for (const orientation of ['vertical', 'horizontal']) {
    await view.render(chart(mixed, { orientation, series: [...series, { key: 'again', label: '재접수' }], data: mixed.map((row, index) => ({ id: `m${index}`, ...row, again: 15 })) }));
    assert.deepEqual(numbersOf(view).ends, ['75', '-20', '15', '-35'], orientation);
  }
  await view.key('Home');
  assert.deepEqual(view.tooltip().at(-1), '합계 55건');

  await view.render(chart([{ done: 0.1, open: 0.2 }, { done: 1.1, open: 2.2 }], { formatTick: String }));
  assert.deepEqual(numbersOf(view).ends, ['0.3', '3.3'], 'no floating point noise');
  await view.key('Home');
  assert.deepEqual(view.tooltip().at(-1), '합계 0.3건');

  // Without a stack, or with one series in it, there is nothing to add up.
  for (const props of [{ stacked: false }, { series: [series[1]] }]) {
    await view.render(chart(rows, props));
    await view.key('Home');
    assert.doesNotMatch(view.plot().getAttribute('aria-valuetext') + view.tooltip(), /합계/);
  }
  assert.deepEqual(numbersOf(view).ends, ['1', '0', '없음', '30', '0', '0', '없음']);
  assert.deepEqual(numbersOf(view).inside, []);
  await view.dispose();
});

test('sums keep the precision of their parts', () => {
  assert.equal(math.sumOf([null, null]), null);
  assert.equal(math.sumOf([]), null);
  assert.equal(math.sumOf([null, 0]), 0);
  assert.equal(math.sumOf([0.1, 0.2]), 0.3);
  assert.equal(math.sumOf([1000000.1, 0.2, -1000000]), 0.3);
  assert.equal(math.sumOf([1e-7, 2e-7]), 3e-7);
  assert.equal(math.sumOf([48.21428571428571, 29.166666666666668, 22.61904761904762]), 100);
  assert.equal(math.sumOf(Array(7).fill(100 / 7)), 100, 'parts with more digits than a sum can keep');
  assert.equal(math.sumOf([1234567890123456, 1]), 1234567890123457);
  assert.ok(Object.is(math.sumOf([-0.1, 0.1]), 0), 'no negative zero');
});

test('numbers depend on the space between them, not on the width of the bars', async () => {
  const one = [{ key: 'a', label: '접수' }], two = [...one, { key: 'b', label: '처리 완료' }];
  const large = index => ({ a: 12345 + index * 137, b: 12045 + index * 211 });
  const chart = props => h(BarChart, { ...bare, series: one, ...props });
  const widths = view => view.all('.idsBarChart-bar[data-series]').map(node => Number(node.getAttribute('width')));
  const starts = view => view.all('.idsBarChart-bar[data-series]').map(node => Number(node.getAttribute('x')));

  await atWidth(1240, async () => {
    const view = await fixture(chart({ data: months(3, large) }));
    assert.deepEqual(numbersOf(view).ends, ['12,345', '12,482', '12,619'], 'wider than their bars, far from each other');
    // In a group the bars move apart, but keep their width and stay closer than the next group.
    for (const maxBarSize of [undefined, 9]) {
      await view.render(chart({ data: months(4, large), series: two, maxBarSize }));
      assert.equal(numbersOf(view).ends.length, 8, String(maxBarSize));
      const [first, second, third] = starts(view), bar = widths(view)[0];
      assert.equal(bar, maxBarSize ?? 40);
      assert.ok(second - first - bar < third - second - bar);
    }
    await view.dispose();
  });

  await atWidth(760, async () => {
    const pair = index => ({ a: 60 + index, b: index === 4 ? null : 50 + index });
    const view = await fixture(chart({ data: months(12, index => ({ ...pair(index), b: 50 + index })), series: two }));
    const before = [starts(view)[0], starts(view)[1], widths(view)[0]];
    assert.equal(numbersOf(view).ends.length, 24);
    await view.render(chart({ data: months(12, pair), series: two }));
    assert.equal(numbersOf(view).ends.filter(text => text !== '없음').length, 23, 'one missing value hides no number');
    assert.deepEqual([starts(view)[0], starts(view)[1], widths(view)[0]], before);
    // Too many numbers for the width: only a missing value with room of its own is still named.
    await view.render(chart({ data: months(24, index => ({ a: index === 3 ? 0 : index === 9 ? null : 13000 + (index % 3) })) }));
    assert.deepEqual(numbersOf(view).ends, ['없음'], 'told apart from zero');
    // Two bars per category leave no room for the word, so the zeros are written instead.
    const apart = index => ({ a: index === 3 ? 0 : 60 + index, b: index === 9 ? null : 60 + index });
    await view.render(chart({ data: months(24, apart), series: two }));
    assert.deepEqual(numbersOf(view).ends, ['0'], 'what is left blank is missing');
    await view.render(chart({ data: months(24, () => ({ a: null })), valueLabels: 'none' }));
    assert.deepEqual(numbersOf(view).ends, []);
    await view.dispose();
  });

  const view = await fixture(chart({ data: months(5, index => ({ a: 50 + index })), orientation: 'horizontal', maxBarSize: 6 }));
  assert.equal(numbersOf(view).ends.length, 5, 'thin bars in rows that are far apart');
  assert.ok(view.all('.idsBarChart-bar[data-series]').every(node => Number(node.getAttribute('height')) === 6));
  await view.render(chart({ data: months(12, index => ({ a: 50 + index % 2 })), orientation: 'horizontal', height: 96 }));
  assert.deepEqual(numbersOf(view).ends, [], 'rows closer than a line of text');
  await view.dispose();
});

test('a missing value and a zero stay with their own category', async () => {
  const series = ['a', 'b', 'c', 'd'].map(key => ({ key, label: key }));
  const chart = rows => h(BarChart, { ...bare, series, data: rows.map((row, index) => ({ id: `m${index}`, ...Object.fromEntries(row.map((value, at) => [series[at].key, value])) })) });
  await atWidth(360, async () => {
    const view = await fixture(chart([[20, 30, 12, 25], [15, -12, 20, 9], [-78, null, null, -17], [-53, -11, -14, -62], [30, 22, 18, 27]]));
    // The names of the axis are in the middle of their categories.
    const centers = view.all('.idsChart-axis').filter(node => /^m\d$/.test(node.textContent)).map(node => Number(node.getAttribute('x')));
    assert.equal(centers.length, 5);
    const nearest = x => centers.reduce((best, at, index) => (Math.abs(at - x) < Math.abs(centers[best] - x) ? index : best), 0);
    const missing = () => numbersOf(view).nodes.filter(node => node.textContent === '없음').map(node => nearest(Number(node.getAttribute('x'))));
    assert.ok(missing().every(index => index === 2), `beside another category: ${missing()}`);
    await view.dispose();
  });
});

test('the name of a target line keeps off numbers that are wider than their bars', async () => {
  const rows = [12345, 11800, 12400].map((a, index) => ({ id: `m${index}`, a }));
  const view = await fixture(h(BarChart, { ...bare, data: rows, series: [{ key: 'a', label: '접수' }], maxBarSize: 8, referenceLine: { value: 12000, label: '목표 12,000건' } }));
  const name = view.container.querySelector('.idsChart-referenceLabel');
  const from = Number(name.getAttribute('x')), to = from + math.textWidth(name.textContent, 12), top = Number(name.getAttribute('y')) - 12;
  assert.equal(numbersOf(view).ends.length, 3);
  for (const node of numbersOf(view).nodes) {
    const half = math.textWidth(node.textContent, 12) / 2, x = Number(node.getAttribute('x')), y = Number(node.getAttribute('y'));
    assert.ok(x + half <= from || x - half >= to || y <= top || y - 12 >= top + 14, node.textContent);
  }
  await view.dispose();
});

test('two categories with one name are reported, and more series than colors too', async () => {
  const same = await reports(async () => (await fixture(bar({ data: [weeks[0], weeks[0]] }))).dispose());
  assert.ok(same.some(message => /^BarChart .*id 값이 겹쳐/.test(message)));
  const keys = ['a', 'b', 'c', 'd', 'e'];
  const many = await reports(async () => (await fixture(h(LineChart, {
    label: '채널', data: [{ id: '1', a: 1, b: 2, c: 3, d: 4, e: 5 }], categoryKey: 'id', series: keys.map(key => ({ key, label: key })),
  }))).dispose());
  assert.ok(many.some(message => /계열이 5개/.test(message)));
});

test('arrow keys, Home, End and Escape move the chosen item in one tab stop', async () => {
  const changes = [];
  const view = await fixture(bar({ onValueChange: value => changes.push(value), formatCategoryDetail: row => row.range }));
  const plot = view.plot();
  assert.equal(view.all('[tabindex="0"]').length, 1);
  assert.equal(plot.getAttribute('aria-label'), '주별 처리 현황, 확인할 항목');
  assert.equal(plot.getAttribute('aria-valuetext'), '마지막 항목 11월 4주, 11.22~11.28, 접수 58건, 처리 완료 52건');
  await view.key('ArrowLeft');
  assert.equal(plot.getAttribute('aria-valuetext'), '11월 3주, 11.15~11.21, 접수 47건, 처리 완료 46건');
  assert.deepEqual(view.tooltip(), ['11월 3주', '11.15~11.21', '접수 47건', '처리 완료 46건']);
  assert.equal(view.container.querySelector('.idsChart-tooltip').getAttribute('aria-hidden'), 'true', 'the slider already reads these values');
  assert.deepEqual(view.text('.idsChart-key'), ['접수', '처리 완료'], 'the legend only names the series');
  await view.key('Home'); await view.key('ArrowLeft'); await view.key('End');
  assert.equal((await view.key('Escape')).defaultPrevented, true);
  assert.equal(view.tooltip(), null);
  assert.equal((await view.key('Escape')).defaultPrevented, false, 'a dialog around the chart can close');
  assert.deepEqual(changes, ['w3', 'w1', 'w4', null]);
  await view.dispose();
});

test('a horizontal chart starts at the first row and follows the visible direction', async () => {
  const view = await fixture(bar({ orientation: 'horizontal' }));
  assert.equal(view.plot().getAttribute('aria-orientation'), 'vertical');
  assert.match(view.plot().getAttribute('aria-valuetext'), /^첫 항목 11월 1주/);
  await view.key('ArrowDown');
  assert.match(view.plot().getAttribute('aria-valuetext'), /^11월 2주/);
  await view.key('ArrowUp');
  assert.match(view.plot().getAttribute('aria-valuetext'), /^11월 1주/);
  assert.deepEqual(view.all('text.idsChart-axis tspan').map(node => node.textContent), ['11월 1주', '2주', '3주', '4주']);
  await view.dispose();
});

test('a pointer previews an item, a press keeps it and pressing it again releases it', async () => {
  const changes = [];
  const view = await fixture(bar({ onValueChange: value => changes.push(value) }));
  const at = [630, 60];
  await view.pointer('move', at);
  assert.deepEqual(view.tooltip(), ['11월 4주', '접수 58건', '처리 완료 52건']);
  assert.deepEqual(changes, [], 'hovering chooses nothing');
  await view.pointer('leave');
  assert.equal(view.tooltip(), null);
  await view.pointer('down', at); await view.pointer('up', at);
  await view.pointer('leave');
  assert.equal(view.tooltip()[0], '11월 4주');
  await view.pointer('move', [100, 60]);
  assert.equal(view.tooltip()[0], '11월 1주', 'another item shows for a moment');
  await view.pointer('leave');
  assert.equal(view.tooltip()[0], '11월 4주');
  await view.pointer('down', at); await view.pointer('up', at);
  assert.deepEqual(changes, ['w4', null]);
  await view.pointer('move', [at[0] + 1, at[1]]);
  assert.equal(view.tooltip(), null, 'it stays closed while the pointer is still on the released item');
  await view.pointer('move', [100, 60]); await view.pointer('move', at);
  assert.equal(view.tooltip()[0], '11월 4주');
  await view.dispose();
});

test('Escape closes a tooltip that only follows the pointer and leaves the choice of the app alone', async () => {
  const changes = [];
  const view = await fixture(bar({ defaultValue: 'w2', onValueChange: value => changes.push(value) }));
  assert.equal(view.tooltip(), null, 'an item chosen by the app only has its highlight');
  assert.equal(view.all('.idsChart-band').length, 1);
  assert.equal(await view.escape(), false);
  await view.pointer('move', [630, 60]);
  assert.equal(view.tooltip()[0], '11월 4주');
  assert.equal(await view.escape(), true);
  assert.equal(view.tooltip(), null);
  assert.equal(await view.escape(), false, 'the next layer gets the second one');
  await view.pointer('leave');
  assert.match(view.plot().getAttribute('aria-valuetext'), /^11월 2주/);
  assert.deepEqual(changes, []);

  // Pressing the item of the app opens its tooltip first and releases it after that.
  const second = [220, 60];
  await view.pointer('down', second, 'touch'); await view.pointer('up', second, 'touch'); await view.pointer('leave', second, 'touch');
  assert.equal(view.tooltip()[0], '11월 2주');
  assert.deepEqual(changes, []);
  await view.pointer('down', second, 'touch'); await view.pointer('up', second, 'touch'); await view.pointer('leave', second, 'touch');
  assert.equal(view.tooltip(), null);
  assert.deepEqual(changes, [null]);
  await view.dispose();

  // A kept tooltip closes with its item, also when the app moves the choice.
  const app = value => bar({ value, onValueChange: next => changes.push(next) });
  const controlled = await fixture(app(null));
  await controlled.key('End');
  await controlled.render(app('w4'));
  assert.equal(controlled.tooltip()[0], '11월 4주');
  await controlled.render(app('w1'));
  assert.equal(controlled.tooltip(), null);
  await controlled.render(app('w4'));
  assert.equal(controlled.tooltip(), null);
  await controlled.dispose();
});

test('tooltip="none" keeps the highlight, the choice and the numbers of the chart', async () => {
  const changes = [];
  const props = { tooltip: 'none', onValueChange: value => changes.push(value) };
  const view = await fixture(bar({ ...props, legend: 'none' }));
  await view.pointer('move', [630, 60]);
  assert.equal(view.all('.idsChart-band').length, 1);
  assert.equal(await view.escape(), false, 'there is nothing to close');
  for (let press = 0; press < 2; press++) { await view.pointer('down', [630, 60]); await view.pointer('up', [630, 60]); }
  assert.equal(view.tooltip(), null);
  assert.deepEqual(changes, ['w4', null]);
  await view.render(line(props));
  await view.key('Home');
  assert.equal(view.tooltip(), null);
  assert.deepEqual(view.text('.idsLineChart-endValue'), ['58건', '52건']);
  assert.equal(view.text('.idsChart-legend')[0], '11월 4주');
  await view.dispose();
});

test('a tooltip names missing and unfinished values, also without a legend', async () => {
  const data = [weeks[0], { ...weeks[1], done: null }];
  const view = await fixture(bar({ data, legend: 'none', incompleteKeys: ['w2'], formatCategoryDetail: row => row.range, classNames: { tooltip: 'own' } }));
  await view.key('End');
  assert.deepEqual(view.tooltip(), ['11월 2주', '11.8~11.14 · 집계 중', '접수 51건', '처리 완료 없음']);
  assert.equal(view.container.querySelector('.idsChart-tooltip').className, 'idsChart-tooltip own');
  await view.dispose();
});

test('a tooltip leaves its item free, changes sides and stays in the window', () => {
  const view = { left: 12, top: 12, right: 1012, bottom: 712 }, size = { width: 150, height: 90 };
  const chart = { x: 40, y: 300, width: 900, height: 180 };
  const column = x => ({ x, y: 320, width: 60, height: 150 }), row = { x: 120, y: 340, width: 300, height: 30 };
  const place = props => math.tooltipPlace({ side: 'beside', item: column(400), chart, size, view, ...props });
  const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + size.width && a.y < b.y + b.height && b.y < a.y + size.height;
  assert.deepEqual(place({ pointer: { x: 470, y: 400 } }), { x: 486, y: 355 }, 'right of the cursor');
  assert.deepEqual(place({ pointer: { x: 410, y: 400 } }), { x: 468, y: 355 }, 'past the bars under the cursor');
  assert.deepEqual(place({}), { x: 468, y: 345 }, 'beside a kept item');
  assert.equal(place({ item: column(860), pointer: { x: 890, y: 400 } }).x, 860 - 8 - 150, 'left when the right side is full');
  assert.deepEqual(place({ pointer: { x: 410, y: 400 }, touch: true }), { x: 355, y: 202 }, 'above the chart for a finger');
  const narrow = { left: 12, top: 12, right: 308, bottom: 712 };
  assert.deepEqual(place({ view: narrow, item: column(130), pointer: { x: 150, y: 400 } }), { x: 85, y: 202 }, 'above when neither side fits');
  assert.equal(place({ view: narrow, chart: { ...chart, y: 40 }, item: column(130) }).y, 228, 'below when nothing fits above');
  assert.deepEqual(place({ side: 'below', item: row, pointer: { x: 200, y: 350 } }), { x: 216, y: 378 });
  assert.equal(place({ side: 'below', item: { ...row, y: 640 }, pointer: { x: 200, y: 650 } }).y, 542, 'above the last row');
  assert.equal(place({ side: 'below', item: row, pointer: { x: 200, y: 350 }, touch: true }).y, 226);
  assert.deepEqual(place({ side: 'above', item: { x: 120, y: 340, width: 300, height: 10 }, pointer: { x: 200, y: 345 } }), { x: 125, y: 242 });
  for (let x = 0; x <= 1000; x += 7) for (const side of ['beside', 'below', 'above']) for (const touch of [false, true]) {
    const item = side === 'beside' ? column(Math.min(880, Math.max(40, x - 30))) : row;
    const at = place({ side, item, pointer: { x, y: 355 }, touch });
    assert.ok(!overlaps(at, item), `${side} ${x} ${touch}`);
    assert.ok(at.x >= view.left && at.x + size.width <= view.right && at.y >= view.top && at.y + size.height <= view.bottom);
  }
});

test('value controls the chosen item, and an item that left the data is released', async () => {
  const changes = [];
  const onValueChange = value => changes.push(value);
  const view = await fixture(bar({ value: 'w2', onValueChange }));
  await view.key('ArrowRight');
  assert.deepEqual(changes, ['w3']);
  assert.match(view.plot().getAttribute('aria-valuetext'), /^11월 2주/, 'the app decides');
  await view.dispose();

  const own = await fixture(bar({ defaultValue: 'w4' }));
  await own.render(bar({ defaultValue: 'w4', data: weeks.slice(0, 3) }));
  assert.match(own.plot().getAttribute('aria-valuetext'), /^마지막 항목 11월 3주/);
  await own.render(bar({ defaultValue: 'w4' }));
  assert.match(own.plot().getAttribute('aria-valuetext'), /^마지막 항목/, 'it is not chosen again');
  await own.dispose();
});

test('unfinished items are hatched and named, and the target line is described', async () => {
  const view = await fixture(bar({ incompleteKeys: ['w4'], referenceLine: { value: 50, label: '목표 50건' }, 'aria-describedby': 'summary' }));
  assert.equal(view.all('.idsBarChart-bar[data-incomplete]').length, 2);
  assert.ok(view.text('.idsChart-axis').includes('4주 · 집계 중'));
  assert.equal(view.plot().getAttribute('aria-valuetext'), '마지막 항목 11월 4주, 집계 중, 접수 58건, 처리 완료 52건');
  const ids = view.plot().getAttribute('aria-describedby').split(' ');
  assert.equal(ids[0], 'summary');
  assert.equal(document.getElementById(ids[1]).textContent, '기준선 목표 50건, 값 50건');
  assert.equal(view.all('.idsChart-reference').length, 1);
  plotWidth = 260;
  await view.dispose();
  const narrow = await fixture(bar({ incompleteKeys: ['w4'], data: [...weeks, ...weeks.map(row => ({ ...row, id: `${row.id}b` }))] }));
  plotWidth = 640;
  assert.ok(narrow.container.querySelector('.idsChart-legend').textContent.includes('빗금은 집계 중'));
  await narrow.dispose();
});

test('options turn off the grid, numbers and legend and limit the bar size', async () => {
  const view = await fixture(bar({ grid: false, valueLabels: 'none', legend: 'none', maxBarSize: 9, height: 90 }));
  assert.equal(view.all('.idsChart-guide').length, 0);
  assert.equal(view.all('.idsChart-baseline').length, 1);
  assert.equal(view.all('.idsChart-value, .idsChart-legend').length, 0);
  assert.ok(view.all('.idsBarChart-bar').every(node => Number(node.getAttribute('width')) <= 9));
  assert.ok(Math.max(...heights(view)) <= 90);
  await view.dispose();
});

test('a series color reaches the bars, the legend and the lines as one variable', async () => {
  const view = await fixture(bar({ series: [{ key: 'received', label: '접수', color: 'teal' }] }));
  const colored = view.all('.idsBarChart-bar');
  assert.equal(colored.length, 5);
  assert.ok(colored.every(node => node.style.getPropertyValue('--_ids-chart-color') === 'teal'));
  await view.render(line({ series: [{ key: 'received', label: '접수', color: 'teal', dash: 'dotted', marker: 'triangle' }] }));
  const group = view.container.querySelector('g[data-series]');
  assert.deepEqual([group.style.getPropertyValue('--_ids-chart-color'), group.dataset.dash, group.dataset.slot], ['teal', 'dotted', '4']);
  await view.dispose();
});

// #198: the order against variables and themes is measured in tests/chart.spec.js.
test('colors of a chart become variables for both themes and leave out what is not given', async () => {
  const given = node => Object.fromEntries([...node.style].filter(name => name.startsWith('--_ids-chart-')).map(name => [name.slice('--_ids-chart-'.length), node.style.getPropertyValue(name)]));
  const share = props => h(ProportionBar, { label: '비중', items: [{ id: 'a', label: '가', value: 1 }], ...props });
  const view = await fixture(bar({ colors: ['teal', 'plum'], style: { opacity: '0.5' } }));
  for (const chart of [bar, line, share]) {
    await view.render(chart({ colors: ['teal', 'plum'], style: { opacity: '0.5' } }));
    assert.deepEqual(given(view.container.firstChild), { 'light-1': 'teal', 'light-2': 'plum', 'dark-1': 'teal', 'dark-2': 'plum' });
    assert.equal(view.container.firstChild.style.opacity, '0.5');
    assert.equal(view.container.firstChild.hasAttribute('colors'), false);
    await view.render(chart({ colors: { light: ['teal'], dark: ['', 'plum', 'gold', 'navy', 'red'] } }));
    assert.deepEqual(given(view.container.firstChild), { 'light-1': 'teal', 'dark-2': 'plum', 'dark-3': 'gold', 'dark-4': 'navy' });
    for (const props of [{ colors: [] }, {}]) {
      await view.render(chart(props));
      assert.deepEqual(given(view.container.firstChild), {});
    }
  }
  await view.dispose();
  // The style sheet picks the theme, so the server sends both lists.
  assert.match(renderToString(line({ colors: { light: ['teal'], dark: ['plum'] } })), /style="--_ids-chart-light-1:teal;--_ids-chart-dark-1:plum"/);
});

test('LineChart names the ends when there is room and moves the names above otherwise', async () => {
  const view = await fixture(line());
  const root = view.container.firstElementChild;
  assert.equal(root.dataset.legend, 'direct');
  assert.deepEqual(view.text('.idsLineChart-endValue'), ['58건', '52건']);
  assert.equal(view.text('.idsLineChart-summary')[0], '11월 4주');
  await view.key('ArrowLeft');
  assert.deepEqual(view.tooltip(), ['11월 3주', '접수 47건', '처리 완료 46건']);
  assert.deepEqual(view.text('.idsChart-legend'), ['11월 4주'], 'reading an item changes nothing above the plot');
  await view.render(line({ summary: '합계 110건' }));
  assert.deepEqual(view.text('.idsChart-legend'), ['합계 110건']);
  await view.dispose();
  plotWidth = 300;
  const narrow = await fixture(line({ referenceLine: { value: 50, label: '목표' } }));
  plotWidth = 640;
  assert.equal(narrow.container.firstElementChild.dataset.legend, 'top');
  assert.equal(narrow.all('.idsLineChart-end').length, 0);
  const latest = ['접수58건', '처리 완료52건'];
  assert.deepEqual([narrow.text('.idsLineChart-summary')[0], ...narrow.text('.idsChart-key')], ['11월 4주', ...latest]);
  await narrow.key('Home');
  assert.deepEqual(narrow.text('.idsChart-key'), latest, 'the last values stay while another item is read');
  await narrow.dispose();
});

// #200: the layout itself is measured in tests/chart.spec.js.
test('a legend goes where the app puts it and names every series once', async () => {
  const items = [{ id: 'mail', label: '메일', value: 60 }, { id: 'phone', label: '전화', value: 38 }, { id: 'fax', label: '팩스', value: 2, color: 'teal' }];
  const share = props => h(ProportionBar, { label: '비중', items, ...props });
  const view = await fixture(bar());
  const root = () => view.container.firstElementChild, legend = () => view.container.querySelector('.idsChart-legend');
  for (const [chart, initial] of [[bar, 'top'], [line, 'direct'], [share, undefined]]) {
    await view.render(chart());
    assert.equal(root().dataset.legend, initial);
    for (const place of ['top', 'bottom', 'right']) {
      await view.render(chart({ legend: place, legendAlign: 'end', classNames: { legend: 'own' } }));
      assert.equal(root().dataset.legend, place);
      assert.equal(legend().dataset.align, 'end');
      assert.ok(legend().classList.contains('own'));
      assert.equal(view.all('.idsChart-key').length, chart === share ? 3 : 2);
      assert.equal(view.all('.idsLineChart-end').length, 0, 'no name is written twice');
      assert.equal(root().hasAttribute('legendalign'), false);
    }
    await view.render(chart({ legend: 'none' }));
    assert.deepEqual([root().dataset.legend, legend()], [undefined, null]);
  }
  // The names of a bar carry the marks of its parts, also of one too small for a mark below.
  await view.render(share({ legend: 'bottom' }));
  assert.deepEqual(view.text('.idsChart-key'), ['메일', '전화', '팩스']);
  assert.deepEqual(view.all('.idsChart-key svg').map(node => [node.dataset.slot, node.style.getPropertyValue('--_ids-chart-color')]), [['1', ''], ['2', ''], ['3', 'teal']]);
  assert.equal(view.container.querySelectorAll('[tabindex]').length, 0);
  // Room for a list beside the plot depends on the whole chart, which the place does not change.
  plotWidth = 340;
  for (const chart of [bar, line, share]) {
    await view.render(null);
    await view.render(chart({ legend: 'right' }));
    assert.equal(root().dataset.legend, 'bottom');
  }
  plotWidth = 640;
  await view.dispose();
  assert.equal(math.legendPlace('right', 0, ['이름'], 12), 'right', 'an unknown width keeps the wish of the app');
  assert.equal(math.legendPlace('right', 400, ['가'.repeat(5)], 12), 'right');
  assert.equal(math.legendPlace('right', 400, ['가', '가'.repeat(6)], 12), 'bottom');
  assert.deepEqual(['auto', 'top', 'bottom', 'none'].map(legend => math.legendPlace(legend, 200, ['가'], 12)), ['top', 'top', 'bottom', 'top']);
});

test('domain sets the value axis, widens for values outside it and only zero allows a fill', async () => {
  const rate = props => h(LineChart, {
    label: '처리율', data: [{ id: 'a', n: 85 }, { id: 'b', n: 91 }, { id: 'c', n: 88 }], categoryKey: 'id', series: [{ key: 'n', label: '처리율' }], area: true, ...props,
  });
  const ticks = view => view.all('.idsChart-axis[text-anchor="end"]').map(node => Number(node.textContent));
  const view = await fixture(rate());
  assert.equal(ticks(view)[0], 0);
  assert.equal(view.all('.idsChart-area').length, 1);
  await view.render(rate({ domain: 'auto' }));
  assert.ok(ticks(view)[0] > 0);
  assert.equal(view.all('.idsChart-area').length, 0);
  await view.render(rate({ domain: [80, 100] }));
  assert.deepEqual([ticks(view)[0], ticks(view).at(-1)], [80, 100]);
  await view.render(rate({ domain: [90, 100] }));
  assert.equal(ticks(view)[0], 85);
  await view.render(rate({ domain: [100, 0] }));
  assert.equal(ticks(view)[0], 0, 'a reversed pair is ignored');
  await view.dispose();
});

test('LineChart keeps the style of a series after another one is hidden, and emphasis keeps colors', async () => {
  const slots = view => Object.fromEntries(view.all('g[data-series]').map(node => [node.dataset.series, node.dataset.slot]));
  const view = await fixture(line());
  assert.deepEqual(slots(view), { received: '1', done: '2' });
  await view.render(line({ series: [{ key: 'done', label: '처리 완료' }] }));
  assert.deepEqual(slots(view), { done: '2' });
  await view.render(line({ emphasizedKey: 'received' }));
  assert.deepEqual(slots(view), { received: '1', done: '2' });
  assert.equal(view.all('g[data-series]').at(-1).dataset.series, 'received', 'drawn last');
  assert.equal(view.all('g[data-emphasis="strong"] .idsChart-marker:not([data-quiet])').length, 4);
  await view.render(line({ markers: 'none' }));
  assert.equal(view.all('.idsChart-svg g[data-series] .idsChart-marker:not([data-quiet])').length, 0);
  await view.dispose();
});

test('LineChart treats an emphasizedKey that no series has as none, and emphasizes it again when it returns', async () => {
  const emphasis = view => view.all('g[data-series]').map(node => node.dataset.emphasis);
  const view = await fixture(line({ emphasizedKey: 'received' }));
  assert.deepEqual(emphasis(view), ['quiet', 'strong']);
  await view.render(line({ emphasizedKey: 'received', series: [{ key: 'done', label: '처리 완료' }] }));
  assert.deepEqual(emphasis(view), [undefined]);
  await view.render(line({ emphasizedKey: 'received' }));
  assert.deepEqual(emphasis(view), ['quiet', 'strong']);
  await view.dispose();
});

test('Sparkline has a name, no tab stop and fills only from zero', async () => {
  const view = await fixture(h(Sparkline, { label: '최근 접수', data: [36, null, 58], area: true, height: 40, formatValue: value => `${value}건` }));
  const image = view.container.querySelector('[role="img"]');
  assert.equal(image.getAttribute('aria-label'), '최근 접수: 36건, 없음, 58건');
  assert.equal(view.all('[tabindex]').length, 0);
  // Both filled parts end on the bottom of the box, so their heights keep the ratio 36:58.
  const top = path => Number(/L[\d.]+ ([\d.]+)/.exec(path.getAttribute('d'))[1]);
  const [low, high] = view.all('.idsChart-area').map(top);
  assert.ok(Math.abs((36 - low) / (36 - high) - 36 / 58) < 0.01, `${low} ${high}`);
  await view.render(h(Sparkline, { label: '처리율', data: [88, 91], color: 'neutral', endMarker: false }));
  assert.equal(view.all('.idsChart-area, .idsSparkline-dot').length, 0);
  assert.ok(view.container.querySelector('.idsSparkline-neutral'));
  await view.render(h(Sparkline, { label: '처리율', data: [null, null] }));
  assert.equal(view.container.textContent, '추이 없음');
  assert.equal(view.container.querySelector('.idsChart-note').style.minHeight, '24px', 'the row keeps its height');
  await view.dispose();
});

// #203: how a line gets from one value to the next.
/** Parts of path data as [command, ...numbers]. */
const commands = d => [...d.matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([, name, rest]) => [name, ...rest.trim().split(/[ ,]+/).filter(Boolean).map(Number)]);
/** Points along path data, many per part, with the index of the part they belong to. */
function walk(d, steps = 40) {
  const found = [];
  let at = null;
  commands(d).forEach(([name, ...n], part) => {
    if (name === 'Z') return;
    const to = n.slice(-2);
    for (let step = name === 'M' ? steps : 0; step <= steps; step++) {
      const t = step / steps, r = 1 - t;
      const mix = axis => (name === 'M' ? to[axis] : name === 'L' ? r * at[axis] + t * to[axis]
        : r ** 3 * at[axis] + 3 * r * r * t * n[axis] + 3 * r * t * t * n[2 + axis] + t ** 3 * to[axis]);
      found.push({ x: mix(0), y: mix(1), part });
    }
    at = to;
  });
  return found;
}
const curves = ['linear', 'smooth', 'step'];
const evenly = values => values.map((y, index) => ({ x: 10 + index * 37, y }));
// Jumps, level parts, turns, tiny changes and values below zero.
const shapes = [
  [0, 1000, 1001, 1001, -400, -399, 3, 3, 3, 90], [5, 5, 5], [1, 2, 900], [900, 2, 1], [0, 0.001, 1000], [-3, 4, -3, 4],
  [7, 7, 8, 8, -8, -8], [12, 7], [4],
  ...Array.from({ length: 60 }, (_, seed) => Array.from({ length: 9 }, (_, index) => Math.round(Math.sin(seed * 12.9898 + index * 78.233) * 1000) / (seed % 3 ? 1 : 100))),
];

test('smooth lines pass through every value and stay between the two values they connect', () => {
  for (const values of shapes) {
    const points = evenly(values), found = walk(math.linePath([points], 'smooth'));
    points.slice(1).forEach((to, index) => {
      const from = points[index], part = found.filter(point => point.part === index + 1), room = 1e-9 * (1 + Math.abs(from.y) + Math.abs(to.y));
      assert.ok(Math.abs(part[0].y - from.y) <= room && Math.abs(part.at(-1).y - to.y) <= room, `${values}: ends of ${index}`);
      part.forEach((point, step) => {
        assert.ok(point.y >= Math.min(from.y, to.y) - room && point.y <= Math.max(from.y, to.y) + room, `${values}: ${point.y} leaves ${from.y}–${to.y}`);
        if (step) assert.ok((point.y - part[step - 1].y) * Math.sign(to.y - from.y) >= -room && point.x > part[step - 1].x, `${values}: turns back in ${index}`);
      });
    });
  }
  // The direction of a line does not change at a value, so it has no corner there.
  const parts = commands(math.linePath([evenly([0, 10, 30, 80])], 'smooth'));
  for (const index of [1, 2]) {
    const [, , , x2, y2, x, y] = parts[index], [, x1, y1] = parts[index + 1];
    assert.ok(Math.abs((y - y2) / (x - x2) - (y1 - y) / (x1 - x)) < 1e-9);
  }
  const straight = walk(math.linePath([evenly([12, 7])], 'smooth'));
  assert.ok(straight.every(({ x, y }) => Math.abs(y - (12 - (5 * (x - 10)) / 37)) < 1e-9), 'two values have nothing to bend');
});

test('step lines keep a value until the next one, and linear lines stay as they were', () => {
  const points = [{ x: 0, y: 5 }, { x: 10, y: 5 }, { x: 20, y: 9 }];
  assert.equal(math.linePath([points], 'step'), 'M0 5L10 5L10 5L20 5L20 9');
  assert.equal(math.linePath([points, [{ x: 40, y: 1 }]], 'linear'), 'M0 5L10 5L20 9M40 1');
  assert.equal(math.areaPath(points, 30, 'linear'), 'M0 30L0 5L10 5L20 9L20 30Z');
});

test('the boxes that keep a label off a line hold all of it', () => {
  for (const curve of curves) for (const values of shapes) {
    const points = evenly(values.map(value => value / 5)), rects = math.lineRects(points, curve);
    for (const { x, y } of walk(math.linePath([points], curve))) {
      assert.ok(rects.some(rect => x >= rect.x - 1e-6 && x <= rect.x + rect.width + 1e-6 && y >= rect.y && y <= rect.y + rect.height), `${curve} ${values}: ${x} ${y}`);
    }
  }
});

test('a curve changes the line and its fill only, never the values, markers or keys', async () => {
  const data = [6, -4, null, 0, null, 8, 3, null, 5, 5, 20].map((n, index) => ({ id: `d${index}`, n }));
  const chart = props => h(LineChart, { label: '재고', data, categoryKey: 'id', series: [{ key: 'n', label: '수량' }], area: true, markers: 'all', ...props });
  const read = view => ({
    line: view.container.querySelector('.idsLineChart-line').getAttribute('d'),
    areas: view.all('.idsChart-area').map(node => node.getAttribute('d')),
    markers: view.all('g[data-series] .idsChart-marker').map(node => node.getAttribute('d')),
    ends: view.text('.idsLineChart-endValue'),
  });
  const view = await fixture(chart());
  const initial = read(view), drawn = {};
  assert.deepEqual([initial.areas.length, initial.markers.length], [4, 8], 'four runs, and zero is one of the values');
  for (const curve of curves) {
    await view.render(chart({ curve }));
    const now = drawn[curve] = read(view);
    assert.equal(view.container.firstElementChild.hasAttribute('curve'), false);
    assert.deepEqual([now.markers, now.ends], [initial.markers, initial.ends]);
    // Each run of the line is the edge of its own fill.
    const runs = now.line.split('M').slice(1), zero = commands(now.areas[0])[0][2];
    assert.equal(runs.length, 4);
    now.areas.forEach((area, index) => {
      const parts = commands(`M${runs[index]}`);
      assert.equal(area, `M${parts[0][1]} ${zero}L${runs[index]}L${parts.at(-1).at(-2)} ${zero}Z`);
    });
    assert.ok(!/NaN|Infinity/.test(now.line + now.areas.join()));
    await view.key('Home');
    assert.deepEqual(view.tooltip(), ['d0', '수량 6']);
    await view.key('ArrowRight');
    assert.match(view.plot().getAttribute('aria-valuetext'), /^d1, 수량 -4$/);
    await view.key('ArrowRight');
    assert.deepEqual(view.tooltip(), ['d2', '수량 없음']);
    await view.key('Escape');
  }
  assert.deepEqual(drawn.linear, initial, 'linear is the default');
  assert.ok(drawn.smooth.line.includes('C') && drawn.step.line !== initial.line);
  await view.render(chart({ curve: 'smooth', domain: [1, 30], data: data.filter(row => row.n > 0) }));
  assert.equal(view.all('.idsChart-area').length, 0, 'a fill still needs zero on the axis');
  await view.dispose();

  const both = await fixture(line({ curve: 'step' }));
  assert.ok(both.all('.idsLineChart-line').every(node => commands(node.getAttribute('d')).length === 7), 'every series has the same curve');
  await both.dispose();
});

test('Sparkline takes the same curves and keeps its dots, gaps and name', async () => {
  const data = [12, 12, null, 0, null, 7, -3, 10];
  const chart = props => h(Sparkline, { label: '최근 재고', data, area: true, height: 40, ...props });
  const read = view => ({
    line: view.container.querySelector('.idsSparkline-line').getAttribute('d'), areas: view.all('.idsChart-area').map(node => node.getAttribute('d')),
    dots: view.all('.idsSparkline-dot').map(node => ['cx', 'cy', 'r'].map(name => Number(node.getAttribute(name)))),
    name: view.container.querySelector('[role="img"]').getAttribute('aria-label'),
  });
  const view = await fixture(chart());
  const initial = read(view);
  assert.deepEqual(initial.dots.map(([, , r]) => r), [1.5, 3], 'zero between two gaps, and the last value');
  for (const curve of curves) {
    await view.render(chart({ curve }));
    const now = read(view), runs = now.line.split('M').slice(1);
    assert.equal(view.container.firstElementChild.hasAttribute('curve'), false);
    assert.deepEqual([now.dots, now.name, runs.length, now.areas.length], [initial.dots, initial.name, 3, 3]);
    now.areas.forEach((area, index) => assert.ok(area.includes(`L${runs[index]}L`), `${curve}: the fill follows the line`));
    assert.deepEqual(commands(now.line).at(-1).slice(-2), now.dots.at(-1).slice(0, 2), 'the last dot is on the last value');
    assert.ok(walk(now.line).every(({ y }) => y >= 4 - 1e-9 && y <= 36 + 1e-9), 'nothing is cut');
    if (curve === 'linear') assert.deepEqual(now, initial);
    else assert.notEqual(now.line, initial.line);
  }
  await view.render(chart({ curve: 'smooth', data: [5] }));
  assert.equal(view.all('.idsSparkline-dot').length, 1);
  await view.dispose();
});

test('ProportionBar keeps real shares and explains totals it cannot divide', async () => {
  const items = [{ id: 'mail', label: '메일', value: 60 }, { id: 'phone', label: '전화', value: 38 }, { id: 'visit', label: '방문', value: 2 }];
  const view = await fixture(h(ProportionBar, { label: '채널별 비중', items, formatValue: value => `${value}건` }));
  assert.equal(view.container.querySelector('[role="img"]').getAttribute('aria-label'), '채널별 비중: 메일 60건 60%, 전화 38건 38%, 방문 2건 2%');
  const ends = view.all('.idsProportionBar-segment').map(node => Number(node.getAttribute('x')) + Number(node.getAttribute('width')));
  [0.6, 0.98, 1].forEach((share, index) => assert.ok(Math.abs(ends[index] - share * 640) < 0.01));
  assert.equal(view.all('.idsChart-marker').length, 2, 'small parts have no marker below');
  await view.render(h(ProportionBar, { label: '비중', items: items.slice(1) }));
  assert.deepEqual(view.all('g[data-item]').map(node => node.dataset.slot), ['2', '3'], 'colors stay after a filter');
  await view.render(h(ProportionBar, { label: '비중', items: [{ ...items[0], value: 0 }] }));
  assert.equal(view.container.textContent, '합계가 0이라 비중을 표시할 수 없습니다.');
  await view.render(h(ProportionBar, { label: '비중', items: [] }));
  assert.equal(view.container.textContent, '표시할 데이터가 없습니다.');
  const messages = await reports(() => view.render(h(ProportionBar, { label: '비중', items: [{ ...items[0], value: -4 }] })));
  assert.equal(view.container.textContent, '비중을 계산할 수 없는 값이 있습니다.');
  assert.match(messages[0], /메일 -4/);
  await view.dispose();
});

test('a press or a hover on ProportionBar shows one part, also a tiny one', async () => {
  const items = [{ id: 'mail', label: '메일', value: 197 }, { id: 'phone', label: '전화', value: 1 }, { id: 'visit', label: '방문', value: 2 }, { id: 'none', label: '없음', value: 0 }];
  const chart = props => h(ProportionBar, { label: '비중', items, formatValue: value => `${value}건`, ...props });
  const view = await fixture(chart());
  assert.equal(view.all('[tabindex]').length, 0);
  await view.pointer('move', [100, 5]);
  assert.deepEqual(view.tooltip(), ['메일 197건 · 98.5%']);
  // 전화 is 3px wide and starts at 630.4.
  await view.pointer('move', [629, 5]);
  assert.deepEqual(view.tooltip(), ['전화 1건 · 0.5%']);
  await view.pointer('down', [622, 5], 'touch');
  assert.deepEqual(view.tooltip(), ['전화 1건 · 0.5%'], 'a finger needs more room than a cursor');
  await view.pointer('up', [622, 5], 'touch'); await view.pointer('leave', [622, 5], 'touch');
  assert.deepEqual(view.tooltip(), ['전화 1건 · 0.5%'], 'a tap keeps it');
  assert.equal(await view.escape(), true);
  assert.equal(view.tooltip(), null);
  await view.render(chart({ tooltip: 'none', classNames: { plot: 'own' } }));
  await view.pointer('move', [100, 5]);
  assert.equal(view.tooltip(), null);
  assert.equal(view.container.querySelector('.idsProportionBar-plot').className, 'idsProportionBar-plot own');
  await view.dispose();

  const parts = [{ start: 0, end: 50 }, { start: 50, end: 52 }, { start: 52, end: 52 }, { start: 52, end: 55 }, { start: 55, end: 100 }];
  assert.deepEqual([0, 45, 47, 51, 52.4, 57, 60, 99].map(at => math.partAt(at, parts, 10)), [0, 0, 1, 1, 3, 3, 4, 4]);
});

const channelItems = [['mail', '메일', 60], ['phone', '전화', 38], ['visit', '방문', 2]].map(([id, label, value]) => ({ id, label, value }));
test('ProportionBar draws items after the fourth as the rest, like PieChart', async () => {
  const many = count => Array.from({ length: count }, (_, index) => ({ id: `i${index}`, label: `항목 ${index}`, value: 1 }));
  const share = props => h(ProportionBar, { label: '비중', legend: 'top', items: many(5), ...props });
  const slots = (view, selector) => view.all(selector).map(node => node.dataset.slot);
  let view;
  assert.deepEqual(await reports(async () => { view = await fixture(share()); }), [], 'one item for the rest is fine');
  assert.deepEqual(slots(view, 'g[data-item]'), ['1', '2', '3', '4', '5']);
  assert.deepEqual(slots(view, '.idsChart-legend svg'), ['1', '2', '3', '4', '5']);
  // The shape under the segment, in the legend and in the tooltip is the same as in a PieChart.
  const shape = node => node.getAttribute('d').replace(/^M[-\d.]+ [-\d.]+/, '');
  const under = view.all('.idsProportionBar-plot .idsChart-marker').map(shape);
  assert.deepEqual(under, view.all('.idsChart-legend .idsChart-marker').map(shape));
  assert.notEqual(under[4], under[0]);
  await view.pointer('move', [600, 4]);
  const tip = view.container.querySelector('.idsChart-tooltip svg');
  assert.deepEqual([tip.dataset.slot, shape(tip.firstChild)], ['5', under[4]]);
  const wheel = await fixture(pie({ legend: 'top', items: many(5) }));
  assert.deepEqual(wheel.all('.idsChart-legend .idsChart-marker').map(node => node.getAttribute('d')),
    view.all('.idsChart-legend .idsChart-marker').map(node => node.getAttribute('d')));
  await wheel.dispose();
  await view.dispose();

  const messages = await reports(async () => { view = await fixture(share({ items: many(6) })); });
  assert.match(messages[0], /^ProportionBar "비중": 항목이 6개입니다\. 기본 색은 4개까지 구분하고 나머지는 같은 색으로 표시하므로 작은 항목을 '기타'로 묶으세요\./);
  await view.dispose();
  // A color and a marker of an item still come first, and such a rest item needs no report.
  const own = many(6).map((item, index) => (index === 4 ? { ...item, color: 'teal' } : index === 5 ? { ...item, marker: 'diamond' } : item));
  assert.deepEqual(await reports(async () => { view = await fixture(share({ items: own })); }), []);
  assert.deepEqual(slots(view, 'g[data-item]'), ['1', '2', '4', '5', '5', '3']);
  assert.equal(view.all('.idsChart-legend svg')[4].style.getPropertyValue('--_ids-chart-color'), 'teal');
  await view.dispose();
});

const pie = props => h(PieChart, { label: '채널별 비중', items: channelItems, formatValue: value => `${value}건`, ...props });

test('PieChart draws real shares, keeps colors and explains totals it cannot divide', async () => {
  const view = await fixture(pie());
  assert.deepEqual(view.text('.idsPieChart-name'), ['메일', '전화', '방문']);
  assert.equal(view.all('.idsPieChart-slice').length, 3);
  await view.render(pie({ items: channelItems.slice(1) }));
  assert.deepEqual(view.all('g[data-item]').map(node => node.dataset.slot), ['2', '3'], 'colors stay after a filter');
  await view.render(pie({ items: [{ ...channelItems[0], value: 0 }] }));
  assert.equal(view.container.textContent, '합계가 0이라 비중을 표시할 수 없습니다.');
  await view.render(pie({ items: [] }));
  assert.equal(view.container.textContent, '표시할 데이터가 없습니다.');
  const messages = await reports(() => view.render(pie({ items: [{ ...channelItems[0], value: -4 }] })));
  assert.equal(view.container.textContent, '비중을 계산할 수 없는 값이 있습니다.');
  assert.match(messages[0], /메일 -4/);
  await view.dispose();
});

test('PieChart lists values and shares by default and repeats neither on the slices', async () => {
  const view = await fixture(pie());
  const written = () => [view.text('.idsPieChart-number'), view.text('.idsPieChart-label')];
  const both = ['60건', '60%', '38건', '38%', '2건', '2%'];
  assert.deepEqual(written(), [both, []]);
  await view.render(pie({ legendValues: 'share' }));
  assert.deepEqual(written(), [['60%', '38%', '2%'], []]);
  await view.render(pie({ legendValues: 'both' }));
  assert.deepEqual(written(), [both, []]);
  await view.render(pie({ legendValues: 'value' }));
  assert.deepEqual(written(), [['60건', '38건', '2건'], ['60%', '38%', '2%']], 'a share that the legend does not have');
  await view.render(pie({ legendValues: 'none' }));
  assert.deepEqual(written(), [[], ['60%', '38%', '2%']]);
  await view.render(pie({ legend: 'none' }));
  assert.deepEqual(written(), [[], ['60%', '38%', '2%']], 'a hidden legend has no share either');
  await view.render(pie({ valueLabels: 'value' }));
  assert.deepEqual(written(), [both, ['60건', '38건', '2건']]);
  await view.render(pie({ valueLabels: 'share' }));
  assert.deepEqual(written(), [both, ['60%', '38%', '2%']], 'both when the app asks for it');
  await view.render(pie({ valueLabels: 'none', legendValues: 'none' }));
  assert.deepEqual(written(), [[], []]);
  await view.render(pie({ variant: 'donut', thickness: 8, valueLabels: 'share' }));
  assert.deepEqual(written(), [both, []], 'a ring without room has no numbers');
  await view.dispose();
});

test('shares lose their decimals together before a slice loses its number', async () => {
  const items = [91, 52, 37, 18, 9].map((value, index) => ({ id: `i${index}`, label: `항목 ${index}`, value }));
  const wide = plotWidth;
  try {
    plotWidth = 200;
    const ring = { items, variant: 'donut', thickness: 43, legendValues: 'share', valueLabels: 'share' };
    const view = await fixture(pie(ring));
    assert.deepEqual(view.text('.idsPieChart-label'), ['44%', '25%', '18%', '9%']);
    assert.deepEqual(view.text('.idsPieChart-number'), ['44%', '25.1%', '17.9%', '8.7%', '4.3%'], 'the legend has room');
    const own = share => `${(share * 100).toFixed(1)}%`;
    await view.render(pie({ ...ring, formatShare: own }));
    assert.ok(view.text('.idsPieChart-label').every(text => /^\d+\.\d%$/.test(text)), 'the format of the app stays');
    assert.deepEqual(view.text('.idsPieChart-number'), ['44.0%', '25.1%', '17.9%', '8.7%', '4.3%']);
    await view.key('ArrowRight');
    assert.equal(view.plot().getAttribute('aria-valuetext'), '항목 1, 52건 · 25.1%');
    await view.key('Home');
    assert.deepEqual(view.tooltip(), ['항목 0 91건 · 44.0%']);
    await view.dispose();
  } finally { plotWidth = wide; }
  const roomy = await fixture(pie({ items: items.slice(0, 4), valueLabels: 'share' }));
  assert.deepEqual(roomy.text('.idsPieChart-label'), ['46%', '26.3%', '18.7%', '9.1%']);
  await roomy.dispose();
});

test('a zero gap joins the slices and a positive gap separates them independently of markers', async () => {
  const view = await fixture(pie({ sliceGap: 0 }));
  const slices = () => view.all('.idsPieChart-slice').map(node => [node.getAttribute('stroke-width'), node.getAttribute('d')]);
  const markers = () => view.all('.idsChart-plot .idsChart-marker').map(node => 'quiet' in node.dataset);
  const touching = slices();
  assert.ok(touching.every(([width]) => width === '1'), 'they run under each other');
  assert.deepEqual(markers(), [true, true], 'forced colors show them, small slices have none');
  await view.render(pie({ sliceGap: 6 }));
  slices().forEach(([width, path], index) => {
    assert.equal(width, '0');
    assert.notEqual(path, touching[index][1]);
  });
  await view.render(pie({ sliceGap: -6 }));
  assert.deepEqual(slices(), touching, 'slices do not overlap');
  await view.render(pie({ markers: 'auto', sliceGap: 0 }));
  assert.deepEqual(markers(), [false, false]);
  assert.notEqual(slices()[0][1], touching[0][1], 'the chart makes room for them');
  await view.dispose();
});

test('only a donut has a center, and items after the fourth share one quiet color', async () => {
  const view = await fixture(pie({ center: '100건' }));
  assert.equal(view.all('.idsPieChart-center').length, 0);
  await view.render(pie({ variant: 'donut', center: '100건' }));
  assert.deepEqual(view.text('.idsPieChart-center'), ['100건']);
  const many = count => Array.from({ length: count }, (_, index) => ({ id: `i${index}`, label: `항목 ${index}`, value: 1 }));
  assert.deepEqual(await reports(() => view.render(pie({ items: many(5) }))), [], 'one item for the rest is fine');
  await view.dispose();
  const more = await fixture(pie({ items: many(5) }));
  assert.deepEqual(more.all('g[data-item]').map(node => node.dataset.slot), ['1', '2', '3', '4', '5']);
  assert.match((await reports(() => more.render(pie({ items: many(6) }))))[0], /항목이 6개/);
  await more.dispose();
});

test('PieChart is one stop that reads slices with keys, a pointer and the app', async () => {
  const chosen = [];
  const view = await fixture(pie({ variant: 'donut', onValueChange: value => chosen.push(value) }));
  assert.equal(view.all('[tabindex="0"]').length, 1);
  assert.equal(view.plot().getAttribute('aria-valuetext'), '첫 항목 메일, 60건 · 60%');
  await view.key('ArrowRight');
  assert.equal(view.plot().getAttribute('aria-valuetext'), '전화, 38건 · 38%');
  assert.deepEqual(view.tooltip(), ['전화 38건 · 38%']);
  assert.equal(view.container.querySelector('[data-active]').dataset.item, 'phone');
  await view.key('End'); await view.key('ArrowDown');
  assert.equal(view.plot().getAttribute('aria-valuenow'), '3', 'the last slice is the end');
  await view.key('Escape');
  assert.equal(view.tooltip(), null);
  assert.deepEqual(chosen, ['phone', 'visit', null]);
  // The plot is 640px wide here, so the ring runs from 173 to 315px around the middle.
  await view.pointer('move', [560, 320]);
  assert.deepEqual(view.tooltip(), ['메일 60건 · 60%']);
  await view.pointer('move', [320, 320]);
  assert.equal(view.tooltip(), null, 'the hole belongs to no slice');
  await view.pointer('move', [5, 5]);
  assert.equal(view.tooltip(), null, 'nor do the corners');
  await view.dispose();
  const picked = await fixture(pie({ value: 'phone' }));
  assert.equal(picked.container.querySelector('[data-active]').dataset.item, 'phone');
  assert.equal(picked.tooltip(), null, 'an item the app chose opens no tooltip');
  await picked.dispose();
});

/** Shape of every slice by its id, whatever the order they are drawn in. */
const sliceShapes = view => Object.fromEntries(view.all('g[data-item]').map(node => [node.dataset.item, node.querySelector('.idsPieChart-slice').getAttribute('d')]));
/** Distance of the start of a slice from the middle of the 640px plot, which is on its outer edge. */
const reach = path => { const [x, y] = path.match(/-?[\d.]+/g).map(Number); return Math.hypot(x - 320, y - 320); };

test('#252: the pointer reads a slice without moving it, and only the chosen one grows', async () => {
  const marked = (view, name) => view.all(`g[data-${name}="true"]`).map(node => node.dataset.item);
  const mail = [560, 320], phone = [100, 320];
  for (const variant of ['pie', 'donut']) for (const tooltip of ['item', 'none']) {
    const changes = [];
    const name = `${variant} ${tooltip}`, view = await fixture(pie({ variant, tooltip, onValueChange: value => changes.push(value) })), still = sliceShapes(view);
    await view.pointer('move', mail);
    assert.deepEqual([marked(view, 'active'), marked(view, 'selected'), sliceShapes(view)], [['mail'], [], still], name);
    assert.deepEqual(changes, []);
    await view.pointer('down', mail); await view.pointer('up', mail);
    const grown = sliceShapes(view);
    assert.deepEqual(marked(view, 'selected'), ['mail'], name);
    assert.ok(Math.abs(reach(grown.mail) - reach(still.mail) - 4) < 1e-9, name);
    assert.deepEqual({ ...grown, mail: still.mail }, still, 'no other slice moves');
    await view.pointer('move', phone);
    assert.deepEqual([marked(view, 'active'), marked(view, 'selected'), sliceShapes(view)], [['phone'], ['mail'], grown], name);
    await view.pointer('leave');
    assert.deepEqual([marked(view, 'active'), sliceShapes(view)], [['mail'], grown], name);
    assert.deepEqual(changes, ['mail']);
    assert.deepEqual(marked(view, 'dimmed'), []);
    await view.pointer('down', mail, 'touch'); await view.pointer('up', mail, 'touch');
    assert.deepEqual([marked(view, 'selected'), sliceShapes(view)], [[], still], `${name}: the second press releases it`);
    await view.pointer('leave');
    await view.key('End');
    assert.deepEqual([marked(view, 'selected'), view.tooltip() !== null], [['visit'], tooltip === 'item'], name);
    await view.key('Escape');
    assert.deepEqual([marked(view, 'selected'), sliceShapes(view)], [[], still], name);
    await view.dispose();
    for (const props of [{ value: 'mail' }, { defaultValue: 'mail' }]) {
      const picked = await fixture(pie({ variant, tooltip, ...props }));
      await picked.pointer('move', phone);
      assert.deepEqual([sliceShapes(picked), marked(picked, 'selected')], [grown, ['mail']], 'one that the app chose');
      await picked.dispose();
    }
  }
});

test('only the selected slice opens another 2px on each side, even with an outline', async () => {
  const corners = path => {
    const values = path.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
    // A quarter from twelve to three o'clock. Both edges are parallel to an axis.
    return [values[0] - 320, 320 - values[8]];
  };
  const items = [25, 75].map((value, i) => ({id:String(i), label:String(i), value}));
  const view = await fixture(pie({ items }));
  for (const variant of ['pie', 'donut']) for (const bordered of [false, true]) for (const sliceGap of [0, 2, 6]) {
    const props = { items, variant, bordered, sliceGap, valueLabels:'none' };
    await view.render(pie({ ...props, value:null }));
    const before = sliceShapes(view);
    await view.render(pie({ ...props, value:'0' }));
    const after = sliceShapes(view);
    assert.equal(after[1], before[1]);
    const initial = corners(before[0]);
    corners(after[0]).forEach((offset, i) => {
      const visible = offset - initial[i] - (sliceGap === 0 ? 1 : 0);
      assert.ok(Math.abs(visible - 2) < 1e-6, [variant, bordered, sliceGap, visible].join(' '));
    });
  }
  const tiny = [{...items[0], value:0.01}, items[1]];
  await view.render(pie({items:tiny, value:'0', bordered:true, sliceGap:2}));
  const shape = sliceShapes(view)[0];
  assert.equal(corners(shape)[0], 0, 'do not cut a tiny slice');
  assert.doesNotMatch(shape, /NaN|Infinity/);
  await view.dispose();
});

test('#252: slices move between their own shapes and jump to a new size', async () => {
  const moves = view => view.all('.idsPieChart-slice').map(node => node.dataset.moves === 'true');
  const view = await fixture(pie({ sliceGap: 0, value: null }));
  assert.deepEqual(moves(view), [false, false, false], 'nothing moves when a chart appears');
  await view.render(pie({ sliceGap: 0, value: 'mail' }));
  assert.deepEqual(moves(view), [true, false, false]);
  await view.pointer('move', [100, 320]);
  assert.deepEqual(moves(view), [true, false, true], 'only the two other slices fade');
  await view.render(pie({ sliceGap: 6, value: 'mail' }));
  assert.deepEqual(moves(view), [false, false, false]);
  await view.render(pie({ sliceGap: 0, value: 'phone' }));
  assert.deepEqual(moves(view), [false, false, false], 'also when both change at once');
  await view.render(pie({ sliceGap: 0, value: null }));
  assert.deepEqual(moves(view), [false, true, false], 'back in its place');
  await view.dispose();
});

test('#252: bordered adds one line around the slices that have room for it', async () => {
  const items = [600, 380, 19.5, 0.5].map((value, index) => ({ id: `i${index}`, label: `항목 ${index}`, value }));
  const wide = plotWidth;
  const lines = view => Object.fromEntries(view.all('g[data-item]').map(node => {
    const slice = node.querySelector('.idsPieChart-slice');
    return [node.dataset.item, [slice.getAttribute('stroke-width'), slice.dataset.thin]];
  }));
  try {
    plotWidth = 240;
    const plain = await fixture(pie({ items, sliceGap: 0 }));
    assert.equal(plain.all('.idsPieChart-bordered, [data-thin]').length, 0, 'off by default');
    const html = plain.container.innerHTML;
    await plain.render(pie({ items, sliceGap: 0, bordered: false }));
    assert.equal(plain.container.innerHTML, html);
    await plain.dispose();
    for (const variant of ['pie', 'donut']) for (const sliceGap of [0, 2]) {
      const view = await fixture(pie({ items, variant, sliceGap, bordered: true, valueLabelPlacement: 'outside' }));
      const name = `${variant} ${sliceGap}`;
      assert.ok(view.container.firstElementChild.classList.contains('idsPieChart-bordered'), name);
      assert.deepEqual(lines(view), { i0: ['1', undefined], i1: ['1', undefined], i2: ['1', undefined], i3: ['0', 'true'] }, name);
      assert.equal(view.all('g[data-item]').at(-1).dataset.item, 'i3', 'no line covers a thin slice');
      assert.deepEqual(view.all('g[data-item]').map(node => node.dataset.slot), ['1', '2', '3', '4'], 'every slice keeps its color');
      await view.dispose();
    }
    const thin = await fixture(pie({ items: items.toReversed(), bordered: true }));
    assert.deepEqual(thin.all('g[data-item]').map(node => node.dataset.item), ['i2', 'i1', 'i0', 'i3']);
    assert.deepEqual(thin.text('.idsPieChart-name'), ['항목 3', '항목 2', '항목 1', '항목 0'], 'the legend keeps its order');
    await thin.key('Home');
    assert.equal(thin.plot().getAttribute('aria-valuetext').split(',')[0], '항목 3');
    await thin.render(pie({ items, variant: 'donut', thickness: 3, bordered: true }));
    assert.ok(Object.values(lines(thin)).every(([width]) => width === '0'), 'a ring too narrow for two lines');
    await thin.render(pie({ items: [items[0]], variant: 'donut', bordered: true }));
    assert.deepEqual(lines(thin), { i0: ['1', undefined] });
    await thin.dispose();
  } finally { plotWidth = wide; }
});

test('PieChart writes the text of the app on its slices and nowhere else', async () => {
  const labels = view => view.text('.idsPieChart-label'), seen = [];
  const view = await fixture(pie({ formatSliceLabel: (item, share) => { seen.push([item.id, share]); return `${item.label} ${Math.round(share * 100)}%`; } }));
  assert.deepEqual(labels(view), ['메일 60%', '전화 38%'], 'also beside a legend with the shares, and only where there is room');
  assert.deepEqual(seen.slice(0, 3), [['mail', 0.6], ['phone', 0.38], ['visit', 0.02]]);
  assert.deepEqual(view.text('.idsPieChart-number'), ['60건', '60%', '38건', '38%', '2건', '2%']);
  await view.key('ArrowRight');
  assert.deepEqual(view.tooltip(), ['전화 38건 · 38%']);
  assert.equal(view.plot().getAttribute('aria-valuetext'), '전화, 38건 · 38%');
  const name = item => item.label;
  for (const valueLabels of ['auto', 'share', 'value']) {
    await view.render(pie({ valueLabels, formatSliceLabel: name }));
    assert.deepEqual(labels(view), ['메일', '전화', '방문'], valueLabels);
  }
  await view.render(pie({ valueLabels: 'none', formatSliceLabel: name }));
  assert.deepEqual(labels(view), []);
  await view.render(pie({ formatSliceLabel: (item, share) => (share < 0.5 ? '' : item.label) }));
  assert.deepEqual(labels(view), ['메일']);
  const shares = [];
  await view.render(pie({ items: [...channelItems, { id: 'none', label: '없음', value: 0 }], formatSliceLabel: (item, share) => { shares.push(share); return item.label; } }));
  assert.ok(shares.every(share => share > 0), 'a slice that is not drawn needs no text');
  await view.dispose();

  // Shares of the package lose a decimal to fit. The text of the app never changes.
  const items = [91, 52, 37, 18, 9].map((value, index) => ({ id: `i${index}`, label: `항목 ${index}`, value })), wide = plotWidth;
  try {
    plotWidth = 200;
    const ring = await fixture(pie({ items, variant: 'donut', thickness: 43, formatSliceLabel: (_, share) => `${(share * 100).toFixed(1)}%` }));
    assert.ok(labels(ring).length && labels(ring).every(text => /^\d+\.\d%$/.test(text)), String(labels(ring)));
    await ring.dispose();
  } finally { plotWidth = wide; }
});

test('labels outside a pie get a line each, stay in place and move inside a narrow chart', async () => {
  const outside = props => pie({ valueLabelPlacement: 'outside', ...props });
  const lines = view => view.all('.idsPieChart-leader').map(node => node.getAttribute('d'));
  const read = view => view.all('.idsPieChart-outside').map(node => [node.textContent, node.getAttribute('text-anchor')]);
  const box = view => view.container.querySelector('.idsChart-plot svg').getAttribute('viewBox').split(' ').slice(2).map(Number);
  const view = await fixture(outside());
  assert.deepEqual(read(view), [['60%', 'start'], ['38%', 'end'], ['2%', 'end']], 'also beside a legend with the shares');
  assert.equal(view.all('.idsPieChart-label').length, 0);
  assert.equal(lines(view).length, 3);
  // The chart keeps its size and the labels get the width beside it.
  const [width, height] = box(view);
  assert.ok(height === 240 && width > 240 + 2 * 70 && width < 240 + 2 * 80, String([width, height]));
  assert.equal(view.container.firstElementChild.style.getPropertyValue('--_ids-pie-size'), `${width}px`);

  const drawn = lines(view), slice = view.all('.idsPieChart-slice')[1].getAttribute('d');
  await view.key('ArrowRight');
  assert.notEqual(view.all('.idsPieChart-slice')[1].getAttribute('d'), slice, 'the chosen slice grows');
  assert.deepEqual(lines(view), drawn);
  await view.render(outside({ markers: 'auto' }));
  const marked = lines(view), parts = marked.map(path => path.split('L').length);
  assert.deepEqual([parts, drawn.map(path => path.split('L').length)], [[2, 2, 3], [3, 3, 3]], 'a marker takes the place of the first part of a line');
  forcedColors = true;
  try {
    const forced = await fixture(outside({ defaultValue: 'phone' }));
    assert.deepEqual(lines(forced), marked, 'forced colors show the markers in any case');
    await forced.dispose();
  } finally { forcedColors = false; }

  await view.render(outside({ valueLabels: 'value' }));
  assert.deepEqual(read(view).map(([text]) => text), ['60건', '38건', '2건']);
  await view.render(outside({ formatSliceLabel: (item, share) => (share < 0.1 ? '' : item.label) }));
  assert.deepEqual([read(view).map(([text]) => text), lines(view).length], [['메일', '전화'], 2], 'no text, no line');
  for (const valueLabelPlacement of ['inside', 'outside']) {
    const looked = await fixture(pie({ valueLabelPlacement, formatSliceLabel: item => ({ mail: '메일함' })[item.id] }));
    assert.deepEqual(looked.all('.idsPieChart-label, .idsPieChart-outside').map(node => node.textContent), ['메일함'], 'a name the app does not have leaves the label out');
    await looked.dispose();
  }
  const plain = await fixture(pie({ valueLabels: 'none' }));
  for (const props of [{ valueLabels: 'none' }, { formatSliceLabel: () => '' }]) {
    await view.render(outside(props));
    assert.deepEqual([read(view), box(view)], [[], box(plain)], 'nothing to write takes no room');
  }
  await plain.dispose();
  await view.render(outside({ items: [channelItems[0]] }));
  assert.deepEqual(read(view), [['100%', 'start']]);
  assert.equal(new Set(lines(view)[0].match(/-?[\d.]+/g).filter((_, index) => index % 2)).size, 1, 'the line of a whole circle is level');
  await view.dispose();

  const wide = plotWidth;
  try {
    // The width of the parent, the size of the chart, and where the labels are.
    for (const [parent, size, place] of [[310, 240, 'outside'], [260, 240, 'outside'], [250, 240, 'label'], [210, 240, 'label'], [400, 110, 'outside'], [400, 100, 'label']]) {
      plotWidth = parent;
      const narrow = await fixture(outside({ size, legend: 'none' }));
      assert.ok(narrow.all(`.idsPieChart-${place}`).length > 1, `${parent} ${size}: ${place}`);
      assert.equal(narrow.all(`.idsPieChart-${place === 'label' ? 'outside' : 'label'}`).length, 0);
      // The circle has no less than 72px, and the chart gets smaller before its labels move.
      if (place === 'outside') assert.ok(box(narrow)[0] <= parent && box(narrow)[1] >= 108 && box(narrow)[1] < 240, `${parent} ${size}: ${box(narrow)}`);
      await narrow.dispose();
    }
    // A list on the right moves below before the chart between the labels gets narrower than 180px.
    for (const [parent, place] of [[600, 'right'], [400, 'bottom']]) {
      plotWidth = parent;
      const listed = await fixture(outside());
      assert.deepEqual([listed.container.firstElementChild.dataset.legend, read(listed).length], [place, 3], String(parent));
      await listed.dispose();
    }
  } finally { plotWidth = wide; }
});

test('a chart with touching slices and no custom labels keeps the original paths', async () => {
  const view = await fixture(pie({ legend: 'none', sliceGap: 0 })), root = view.container.firstElementChild;
  const round = text => text.replace(/-?\d+\.\d+/g, number => Number(number).toFixed(2));
  assert.equal(root.getAttribute('style'), '--_ids-pie-size: 240px;');
  assert.equal(view.container.querySelector('.idsChart-measure').children.length, 1);
  assert.equal(view.container.querySelector('.idsPieChart-frame').dataset.quiet, 'true');
  assert.equal(view.container.querySelector('.idsChart-plot svg').getAttribute('viewBox'), '0 0 640 640');
  assert.deepEqual(view.all('.idsPieChart-slice').map(node => round(node.getAttribute('d'))), [
    'M320 5A315 315 0 1 1 134.85 574.84L320 320Z', 'M134.85 574.84A315 315 0 0 1 280.52 7.48L320 320Z', 'M280.52 7.48A315 315 0 0 1 320.00 5L320 320Z',
  ]);
  assert.deepEqual(view.all('.idsPieChart-label').map(node => [node.textContent, ...['x', 'y'].map(name => Number(node.getAttribute(name)).toFixed(2))]),
    [['60%', '511.73', '382.30'], ['38%', '124.73', '269.86'], ['2%', '307.34', '118.80']]);
  const same = view.container.innerHTML;
  await view.render(pie({ legend: 'none', sliceGap: 0, valueLabelPlacement: 'inside', formatSliceLabel: undefined }));
  assert.equal(view.container.innerHTML, same);
  await view.dispose();
});

test('labels outside a circle touch nothing, cross no line and leave the smallest shares out', () => {
  const turn = 2 * Math.PI, line = 16;
  const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  /** Distance of a point from a straight line between two others. */
  const away = (point, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, part = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point.x - a.x - part * dx, point.y - a.y - part * dy);
  };
  const place = (values, outer, markers = true) => {
    const bend = outer + (markers ? 20 : 10), column = bend + 6, height = 2 * bend + line, center = { x: 200, y: height / 2 };
    const total = values.reduce((sum, value) => sum + value, 0);
    let end = 0;
    const slices = values.map(value => ({ inner: 0, outer, start: end, end: (end += (value / total) * turn) }));
    return { center, column, height, slices, labels: math.sliceLabels(center, slices, { shown: [...values.keys()].filter(index => values[index]), bend, column, line, height }) };
  };
  const check = (values, outer, markers) => {
    const name = `${outer}: ${values}`, { center, column, height, slices, labels } = place(values, outer, markers);
    const share = index => (slices[index].end - slices[index].start) / turn, middle = index => (slices[index].start + slices[index].end) / 2;
    const parts = labels.map(({ from, bend, end }) => [[from, bend], [bend, end]]);
    labels.forEach(({ index, bend, end }, at) => {
      assert.ok(end.y >= line / 2 - 1e-6 && end.y <= height - line / 2 + 1e-6, `${name}: ${index} is cut`);
      assert.ok(Math.abs(Math.abs(end.x - center.x) - column) < 1e-9 && Math.abs(bend.x - center.x) < column, `${name}: ${index} leaves its side`);
      assert.ok(away(center, bend, end) > outer + (markers === false ? 7 : 17), `${name}: ${index} runs over a slice, which may grow by 4px`);
      slices.forEach((_, slice) => {
        if (markers === false || share(slice) < 0.06 || share(slice) === 1) return;
        const marker = math.onCircle(center, outer + 12, middle(slice));
        assert.ok(away(marker, bend, end) > 6.5, `${name}: ${index} meets the marker of ${slice}`);
      });
      labels.slice(at + 1).forEach((other, next) => {
        if (other.end.x === end.x) {
          assert.ok(Math.abs(other.end.y - end.y) >= line - 1e-6, `${name}: ${index} and ${other.index} touch`);
          const down = end.x > center.x ? 1 : -1;
          assert.ok((middle(other.index) - middle(index)) * (other.end.y - end.y) * down > 0, `${name}: ${index} and ${other.index} change places`);
          assert.ok(Math.hypot(other.from.x - labels[at].from.x, other.from.y - labels[at].from.y) >= 2 - 1e-6, `${name}: ${index} and ${other.index} start as one line`);
        }
        for (const one of parts[at]) for (const two of parts[at + 1 + next]) assert.ok(!crosses(...one, ...two), `${name}: ${index} crosses ${other.index}`);
      });
    });
    for (const right of [true, false]) {
      const own = slices.flatMap((slice, index) => (values[index] && values[index] < values.reduce((sum, value) => sum + value, 0) && middle(index) < Math.PI === right ? [index] : []));
      const kept = own.filter(index => labels.some(label => label.index === index)), left = own.filter(index => !kept.includes(index));
      assert.ok(!own.length || kept.length, `${name}: a side without a label`);
      assert.ok(left.every(index => kept.every(other => share(index) <= share(other) + 1e-9)), `${name}: ${left} went before a smaller one`);
    }
    return labels.map(label => label.index).sort((a, b) => a - b);
  };
  assert.deepEqual(check([91, 52, 37, 18, 9], 94), [0, 1, 2, 3, 4]);
  assert.deepEqual(check([91, 52, 37, 18, 9], 36, false), [0, 1, 2, 3, 4], 'the smallest circle');
  assert.deepEqual(check([91, 52, 37, 18, 15, 11, 6, 4], 94), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(check([4, 6, 11, 15, 18, 37, 52, 91], 48), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(check([40, 1, 1, 1, 1, 1, 55], 94), [0, 1, 2, 3, 4, 5, 6], 'small ones in a row');
  assert.deepEqual(check([91, 0, 37, 0, 9], 94), [0, 2, 4]);
  assert.deepEqual(check([99842, 940, 41, 12, 3], 94), [0, 1, 2], 'lines that start at one point');
  // Nine labels fit beside a circle of 96px, so the smallest of twelve on the right go.
  assert.deepEqual(check([...Array.from({ length: 12 }, (_, index) => 20 - index), 300], 48).filter(index => index < 12), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(place([5], 94).labels.map(({ from, bend, end }) => [from.x, end.x, from.y - end.y, bend.y - end.y].map(Math.round)), [[294, 320, 0, 0]], 'a whole circle has a level line');
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 1500; round++) {
    check(Array.from({ length: 2 + Math.floor(random() * (round % 5 ? 9 : 30)) }, () => 1 + Math.round(1000 * random() ** (1 + 3 * random()))), 36 + Math.round(random() * 120), round % 2 > 0);
  }
});

test('a label that was pushed aside keeps a level line to its bend', () => {
  const turn = 2 * Math.PI, line = 16;
  const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  const away = (point, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, part = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(point.x - a.x - part * dx, point.y - a.y - part * dy);
  };
  const slanted = labels => labels.filter(({ bend, end }) => Math.abs(bend.y - end.y) > 1e-6).length;
  const place = (values, outer, marked) => {
    const bend = outer + (marked ? 20 : 10), column = bend + 6, height = 2 * bend + line, center = { x: 200, y: height / 2 };
    const total = values.reduce((sum, value) => sum + value, 0);
    let end = 0;
    const slices = values.map(value => ({ inner: 0, outer, start: end, end: (end += (value / total) * turn) }));
    const markers = slices.map(slice => (marked && slice.end - slice.start >= 0.06 * turn ? math.onCircle(center, outer + 12, (slice.start + slice.end) / 2) : undefined));
    const labels = math.sliceLabels(center, slices, { shown: [...values.keys()], markers, bend, column, line, height }), name = `${outer} ${marked}: ${values}`;
    labels.forEach(({ index, from, bend: at, end: text }, position) => {
      const parts = [[from, at], [at, text]], marker = markers[index];
      const edge = Math.hypot(from.x - center.x, from.y - center.y);
      if (marker) assert.ok(Math.hypot(from.x - marker.x, from.y - marker.y) <= 8 + 0.02, `${name}: ${index} starts apart from its marker`);
      else assert.ok(Math.abs(edge - outer) < 1e-6, `${name}: ${index} starts apart from its slice`);
      for (const [a, b] of parts) {
        assert.ok(away(center, a, b) > outer - 1e-6, `${name}: ${index} runs over a slice`);
        markers.forEach((other, slice) => assert.ok(!other || slice === index || away(other, a, b) >= 6.4, `${name}: ${index} meets the marker of ${slice}`));
      }
      for (const other of labels.slice(position + 1)) for (const one of parts) for (const two of [[other.from, other.bend], [other.bend, other.end]]) assert.ok(!crosses(...one, ...two), `${name}: ${index} crosses ${other.index}`);
    });
    return labels;
  };
  // The shares of the example in the documentation. The circle has these sizes from a wide window to a narrow one.
  for (const outer of [36, 48, 60, 72, 94, 120]) for (const marked of [true, false]) {
    const labels = place([91, 52, 37, 18, 9], outer, marked);
    assert.equal(labels.length, 5);
    assert.equal(slanted(labels), 0, `${outer} ${marked}`);
  }
  let seed = 7, uneven = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 1500; round++) {
    const values = Array.from({ length: 2 + Math.floor(random() * (round % 5 ? 9 : 30)) }, () => 1 + Math.round(1000 * random() ** (1 + 3 * random())));
    uneven += slanted(place(values, 36 + Math.round(random() * 120), round % 2 > 0)) > 0;
  }
  // 742 before the bends moved. The rest have several thin slices at the very top or bottom, where a level line would cross another.
  assert.ok(uneven <= 171, String(uneven));
});

test('slices keep an even gap, a hole and their exact angles', () => {
  const center = { x: 100, y: 100 }, turn = 2 * Math.PI;
  const numbers = path => path.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g).map(Number);
  // From the top to the right. Both sides lie half a gap inside the exact edges.
  const [x, y] = numbers(math.slicePath(center, { inner: 0, outer: 80, start: 0, end: turn / 4 }, 2));
  assert.ok(Math.abs(x - 101) < 1e-9 && Math.abs(Math.hypot(x - 100, y - 100) - 80) < 1e-9);
  const tip = numbers(math.slicePath(center, { inner: 0, outer: 80, start: 0, end: turn / 4 }, 2)).slice(-2);
  assert.ok(Math.abs(tip[0] - 101) < 1e-9 && Math.abs(tip[1] - 99) < 1e-9, 'the tip keeps the gap on both sides');
  assert.equal(math.slicePath(center, { inner: 40, outer: 80, start: 0, end: turn }, 2).match(/A/g).length, 4, 'a whole ring has two circles');
  for (const share of [1e-6, 0.001, 0.005, 0.05, 0.5, 0.95, 0.995, 0.999999]) for (const inner of [0, 1, 40, 79]) {
    const path = math.slicePath(center, { inner, outer: 80, start: 1, end: 1 + share * turn }, 2);
    assert.doesNotMatch(path, /NaN|Infinity/, `${share} ${inner}`);
  }
  // Growing moves the outer edge alone. A line of 1px stays inside the slice, but on the side it shares.
  const half = { inner: 40, outer: 80, start: 0, end: turn / 4 };
  const corners = (gap, options) => { const all = numbers(math.slicePath(center, half, gap, options)); return [all.slice(0, 2), all.slice(7, 9), all.slice(9, 11), all.slice(16, 18)]; };
  const away = ([px, py]) => Math.hypot(px - 100, py - 100), close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  for (const gap of [0, 2]) {
    const plain = corners(gap), grown = corners(gap, { grow: 4 }), lined = corners(gap, { inset: 0.5 });
    assert.deepEqual(grown.slice(2), plain.slice(2), 'the hole stays');
    [grown, lined].forEach((path, index) => path.forEach((corner, at) => close(away(corner), [[84, 84, 40, 40], [79.5, 79.5, 40.5, 40.5]][index][at])));
    for (const at of [0, 3]) { close(plain[at][0], 100 + gap / 2); close(grown[at][0], 100 + gap / 2); close(lined[at][0], 100 + (gap ? gap / 2 + 0.5 : 0)); }
  }
  const narrow = { inner: 0, outer: 80, start: 0, end: 3.9 / 80 };
  assert.equal(numbers(math.slicePath(center, narrow, 2, { grow: 4 }))[0], 100, 'a slice too thin for a gap gets none by growing');
  const wide = { inner: 0, outer: 80, start: 0, end: turn * 0.9 };
  for (const gap of [159, 180]) for (const grow of [0, 4]) {
    const path = math.slicePath(center, wide, gap, { grow, inset: 0.5 });
    assert.doesNotMatch(path, /NaN|Infinity/);
    assert.equal(numbers(path)[0], 100, 'an oversized gap stays closed on selection');
  }
  for (const angle of [0, 1, 3, 5]) {
    const back = math.fromCenter(center, math.onCircle(center, 50, angle));
    assert.ok(Math.abs(back.distance - 50) < 1e-9 && Math.abs(back.angle - angle) < 1e-9);
  }
  const quarter = { inner: 40, outer: 80, start: 0, end: turn / 4 };
  assert.equal(math.sliceHolds(center, quarter, { x: 130, y: 50, width: 20, height: 10 }), true);
  assert.equal(math.sliceHolds(center, quarter, { x: 95, y: 50, width: 20, height: 10 }), false, 'past its side');
  assert.equal(math.sliceHolds(center, quarter, { x: 110, y: 80, width: 20, height: 10 }), false, 'over the hole');
  assert.equal(math.sliceHolds(center, quarter, { x: 160, y: 40, width: 20, height: 10 }), false, 'past the edge');
});

test('a tooltip of a slice stays off the cursor and inside the window', () => {
  const view = { left: 8, top: 8, right: 392, bottom: 392 }, size = { width: 100, height: 30 }, chart = { x: 0, y: 0, width: 200, height: 200 };
  const item = { x: 90, y: 90, width: 20, height: 12 }, place = props => math.tooltipPlace({ side: 'around', item, chart, size, view, ...props });
  assert.deepEqual(place({}), { x: 50, y: 52 }, 'above the middle of the slice');
  assert.deepEqual(place({ pointer: { x: 150, y: 120 } }), { x: 100, y: 82 });
  assert.deepEqual(place({ pointer: { x: 20, y: 20 } }), { x: 8, y: 44 }, 'below the arrow at the top of the window');
  assert.deepEqual(place({ pointer: { x: 150, y: 120 }, touch: true }), { x: 100, y: 66 }, 'a finger needs more room');
});

test('ChartMarker is decorative and accepts a color', async () => {
  const view = await fixture(h(ChartMarker, { marker: 'diamond', color: 'teal', className: 'own' }));
  const mark = view.container.querySelector('svg');
  assert.equal(mark.getAttribute('aria-hidden'), 'true');
  assert.deepEqual([mark.dataset.slot, mark.style.getPropertyValue('--_ids-chart-color')], ['3', 'teal']);
  assert.ok(mark.classList.contains('own'));
  const items = Array.from({ length: 5 }, (_, index) => ({ id: String(index), label: String(index), value: 1 }));
  await view.render(h('div', null,
    h(ChartMarker, { marker: 'dash' }), h(PieChart, { label: '구성비', items })));
  const dash = view.container.querySelector('.idsChartMarker-root');
  assert.equal(dash.dataset.slot, '5');
  const fifth = view.container.querySelector('.idsPieChart-root .idsChart-mark[data-slot="5"] path');
  assert.equal(dash.querySelector('path').getAttribute('d'), fifth.getAttribute('d'));
  await view.dispose();
});

test('server markup hydrates without a mismatch and reserves the height', async () => {
  const element = h('div', null, bar(), line(), h(Sparkline, { label: '추이', data: [1, 2] }), h(ProportionBar, { label: '비중', items: [{ id: 'a', label: '가', value: 1 }] }), h(PieChart, { label: '원형', items: [{ id: 'a', label: '가', value: 1 }] }),
    h(PieChart, { label: '바깥 라벨', items: channelItems, valueLabelPlacement: 'outside', formatSliceLabel: item => item.label }));
  const container = document.createElement('div');
  container.innerHTML = renderToString(element);
  document.body.append(container);
  assert.ok([...container.querySelectorAll('.idsChart-plot svg')].every(svg => parseFloat(svg.style.height) > 150));
  let root;
  const messages = await reports(() => act(async () => { root = hydrateRoot(container, element); }));
  assert.deepEqual(messages, []);
  assert.equal(container.querySelectorAll('.idsBarChart-bar[data-series]').length, 8);
  await act(async () => root.unmount());
  container.remove();
});

test('built-in text follows the locale', async () => {
  // Apps wrote their dictionaries before the total existed, so a missing or undefined one keeps the built-in word.
  for (const [locale, chart, word] of [['en-US', undefined, 'Total'], ['ko', { noValue: '미집계' }, '합계'], ['ko', { total: undefined }, '합계'], ['ko', { total: '총계' }, '총계']]) {
    const stack = await fixture(h(LocaleProvider, { locale, messages: chart && { chart } }, bar({ stacked: true, formatValue: undefined })));
    assert.ok(stack.plot().getAttribute('aria-valuetext').endsWith(`, ${word} 110`), word);
    await stack.dispose();
  }
  const view = await fixture(h(LocaleProvider, { locale: 'en-US' }, h('div', null,
    bar({ formatValue: undefined, incompleteKeys: ['w4'] }), h(Sparkline, { label: 'Trend', data: [] }))));
  assert.match(view.plot().getAttribute('aria-label'), /, item to read$/);
  assert.match(view.plot().getAttribute('aria-valuetext'), /^Last item .* In progress/);
  assert.match(view.container.textContent, /No trend/);
  await view.dispose();
});

test('a narrow interval near a trillion has distinct ticks even on an automatic axis', () => {
  for (const base of [1e12, -1e12]) {
    const values = [base, base + 1, base + 2];
    assert.deepEqual(math.dataScale(values).ticks, values);
    assert.deepEqual(math.exactScale(base, base + 2, true).ticks, values);
  }
});

test('a dense line keeps both extremes in order and never bridges missing values', () => {
  const data = [2, 4, 9, 1, 3, 5, null, 7, 5, 0, 6, 10, 4];
  const draw = spacing => math.runPoints(data, i => i * spacing, n => n).map(run => run.map(p => p.y));
  assert.deepEqual(draw(0.01), [[2, 9, 1, 5], [7, 0, 10, 4]]);
  assert.deepEqual(draw(2), [data.slice(0, 6), data.slice(7)]);
});

test('default values and percentages keep tiny nonzero amounts visible', async () => {
  const data = [0.0001, 0.0002, 0.0003].map((n, i) => ({ id: String(i), n }));
  const plot = await fixture(h(LineChart, { data, categoryKey: 'id', label: '측정', series: [{ key: 'n', label: '수치' }] }));
  assert.match(plot.plot().getAttribute('aria-valuetext'), /0\.0003/);
  for (const row of data) assert.ok(plot.text('.idsChart-axis').includes(String(row.n)));
  await plot.render(h(PieChart, { label: '비중', items: [
    { id: 'a', label: '일반', value: 99999 }, { id: 'b', label: '기타', value: 1 },
  ] }));
  assert.match(plot.container.textContent, /<0\.1%/);
  assert.match(plot.container.textContent, />99\.9%/);
  await plot.dispose();
});
