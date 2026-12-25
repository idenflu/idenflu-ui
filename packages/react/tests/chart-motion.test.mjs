import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #258: what the charts draw between two states. jsdom has neither layout nor animations, so the plot is
// 640px wide and every motion runs on a clock that the test sets. tests/chart-motion.spec.js uses the real one.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: window[name] });
}
let plotWidth, still, clocks, frames, milliseconds;
const observers = new Set(), media = new Set();
beforeEach(() => { plotWidth = 640; still = false; milliseconds = false; clocks = []; frames = new Map(); });
Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { configurable: true, get() {
  return this.classList.contains('idsChart-ruler') ? 12 : this.classList.contains('idsPieChart-gap') ? 2 : plotWidth;
} });
window.ResizeObserver = class {
  constructor(update) { this.update = update; }
  observe() { observers.add(this.update); }
  disconnect() { observers.delete(this.update); }
};
window.matchMedia = query => ({
  get matches() { return query.includes('print') && query.includes('reduce') && still; },
  addEventListener: (_, listener) => media.add(listener), removeEventListener: (_, listener) => media.delete(listener),
});
let nextFrame = 1;
window.requestAnimationFrame = run => { frames.set(nextFrame, run); return nextFrame++; };
window.cancelAnimationFrame = id => frames.delete(id);
const computed = window.getComputedStyle.bind(window);
window.getComputedStyle = element => (element.classList.contains('idsChart-shapes')
  ? { animationDuration: element.dataset.enter ? (milliseconds ? '320ms' : '0.32s') : milliseconds ? '240ms' : '0.24s', animationTimingFunction: 'ease-out' } : computed(element));
window.Element.prototype.animate = function (frames, timing) {
  const clock = { frames, timing, progress: 0, cancelled: false, effect: { getComputedTiming: () => ({ progress: clock.progress }) }, cancel() { clock.cancelled = true; } };
  clocks.push(clock);
  return clock;
};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { BarChart, LineChart, Sparkline, PieChart, ProportionBar } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => window.close());

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  return {
    container, render,
    all: selector => [...container.querySelectorAll(selector)],
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
/** Draws the frame at a part of the running motion. null is its end. */
const at = progress => act(async () => {
  clocks.at(-1).progress = progress;
  const due = [...frames.values()];
  frames.clear();
  due.forEach(run => run());
});
const resize = width => act(async () => { plotWidth = width; observers.forEach(update => update()); });
const running = () => clocks.filter(clock => !clock.cancelled).length;
/** Every path starts with a move or is empty, and has only finite numbers. */
const valid = (view, message) => {
  assert.doesNotMatch(markup(view), /NaN|Infinity|undefined/, message);
  for (const node of view.all('path')) assert.match(node.getAttribute('d'), /^(M[-\d.e MLHVACZahvlcz]*)?$/, message);
};
/** Markup without the ids that differ per chart. */
const markup = view => view.container.innerHTML.replace(/_r_\w+_/g, 'id');
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, `${message ?? ''} ${a} ≠ ${b}`);

const series = [{ key: 'a', label: '접수' }, { key: 'b', label: '완료' }];
const rows = pairs => pairs.map(([a, b], index) => ({ id: `w${index}`, a, b }));
const chart = (type, pairs, props) => h(type, { label: '차트', data: rows(pairs), categoryKey: 'id', series, ...props });
const part = (type, values, props) => h(type, { label: '비중', items: values.map((value, index) => ({ id: `p${index}`, label: `항목 ${index}`, value })), ...props });
const spark = (data, props) => h(Sparkline, { label: '추이', data, ...props });
const one = [[40, 20], [10, 50], [30, 30]], two = [[10, 60], [90, 20], [0, 45]];
const kinds = {
  bar: [props => chart(BarChart, one, props), props => chart(BarChart, two, props)],
  horizontal: [props => chart(BarChart, one, { orientation: 'horizontal', ...props }), props => chart(BarChart, two, { orientation: 'horizontal', ...props })],
  stacked: [props => chart(BarChart, one, { stacked: true, ...props }), props => chart(BarChart, two, { stacked: true, ...props })],
  line: [props => chart(LineChart, one, props), props => chart(LineChart, two, props)],
  smooth: [props => chart(LineChart, one, { curve: 'smooth', series: series.slice(0, 1), area: true, ...props }), props => chart(LineChart, two, { curve: 'smooth', series: series.slice(0, 1), area: true, ...props })],
  pie: [props => part(PieChart, [50, 30, 20], props), props => part(PieChart, [20, 0, 80], props)],
  donut: [props => part(PieChart, [50, 30, 20], { variant: 'donut', center: '합계', ...props }), props => part(PieChart, [20, 0, 80], { variant: 'donut', center: '합계', ...props })],
  proportion: [props => part(ProportionBar, [50, 30, 20], props), props => part(ProportionBar, [20, 0, 80], props)],
  spark: [props => spark([1, 4, 2], { area: true, ...props }), props => spark([8, 3, 5], { area: true, ...props })],
};

test('every chart appears once, moves to new values and ends as it is without motion', async () => {
  for (const [name, [first, second]] of Object.entries(kinds)) {
    clocks = [];
    const view = await fixture(first()), plain = await fixture(first({ motion: false }));
    assert.equal(clocks.length, 1, name);
    assert.deepEqual(clocks[0].timing, { duration: 320, easing: 'ease-out' }, name);
    assert.deepEqual(clocks[0].frames, [], name);
    valid(view, `${name} first frame`);
    for (const progress of [0, 0.5]) { await at(progress); valid(view, `${name} ${progress}`); assert.notEqual(markup(view), markup(plain), `${name} ${progress}`); }
    await at(null);
    assert.equal(markup(view), markup(plain), name);
    assert.equal(running(), 0, name);

    await view.render(second());
    await plain.render(second({ motion: false }));
    assert.deepEqual([clocks.length, clocks[1].timing.duration], [2, 240], name);
    assert.notEqual(markup(view), markup(plain), name);
    valid(view, `${name} first frame of a change`);
    await at(0.5);
    valid(view, `${name} change`);
    await at(null);
    assert.equal(markup(view), markup(plain), name);
    assert.deepEqual([running(), frames.size, media.size], [0, 0, 0], name);
    await view.dispose(); await plain.dispose();
  }
});

test('the first frame of a pie hides every slice with an empty clip', async () => {
  for (const variant of ['pie', 'donut']) {
    const view = await fixture(part(PieChart, [50, 30, 20], { variant }));
    const clip = view.container.querySelector('clipPath');
    assert.equal(clip.firstElementChild.getAttribute('d'), '');
    assert.deepEqual(view.all('.idsPieChart-slice').map(node => node.getAttribute('clip-path')), Array(3).fill(`url(#${clip.id})`));
    // A slice that grows from nothing has an empty outline first, also while it is chosen.
    await view.render(part(PieChart, [0, 50, 50], { variant, value: 'p0' }));
    await at(null);
    await view.render(part(PieChart, [20, 40, 40], { variant, value: 'p0' }));
    assert.equal(view.container.querySelector('[data-item="p0"] .idsPieChart-slice').getAttribute('d'), '');
    valid(view, variant);
    await view.dispose();
  }
});

test('the time of a motion is the same in engines that write it in milliseconds', async () => {
  milliseconds = true;
  const view = await fixture(part(PieChart, [50, 50]));
  await at(null);
  await view.render(part(PieChart, [20, 80]));
  assert.deepEqual(clocks.map(clock => clock.timing.duration), [320, 240]);
  await view.dispose();
});

test('a slash in a series key or a category never makes two items one', async () => {
  // Joined with a slash, "a" of "b/c" and "a/b" of "c" would be the same item.
  const slashed = value => ({ label: '빗금', categoryKey: 'id', series: [{ key: 'a', label: '가' }, { key: 'a/b', label: '나' }], data: [{ id: 'b/c', a: value, 'a/b': 5 }, { id: 'c', a: 3, 'a/b': value }] });
  for (const type of [BarChart, LineChart]) {
    clocks = [];
    const view = await fixture(h(type, slashed(4)));
    await at(null);
    await view.render(h(type, slashed(9)));
    assert.equal(clocks.length, 2);
    await view.dispose();
  }
});

test('the same values, a new size, another choice and a hidden chart play nothing', async () => {
  for (const [name, [first]] of Object.entries(kinds)) {
    clocks = [];
    const view = await fixture(first());
    await resize(500);
    assert.equal(clocks.length, 1, `${name} keeps one motion while it is measured`);
    await at(null);
    await view.render(first({ className: 'app' }));
    if (name !== 'proportion' && name !== 'spark') await view.render(first({ value: name === 'pie' || name === 'donut' ? 'p1' : 'w1' }));
    await resize(0);
    await resize(420);
    assert.equal(clocks.length, 1, name);
    assert.equal(view.all('.idsChart-shapes').length, 1, name);
    await view.dispose();
  }
});

const bars = view => view.all('.idsBarChart-bar[data-series]').map(node => ({ y: Number(node.getAttribute('y')), height: Number(node.getAttribute('height')) }));

test('bars move from their old length, also on a new axis, and pass through zero', async () => {
  const single = value => chart(BarChart, [[value]], { series: series.slice(0, 1), height: 100 });
  const view = await fixture(single(50));
  await at(null);
  const [before] = bars(view);
  await view.render(single(500));
  await at(0);
  near(bars(view)[0].height, before.height, 'old length');
  await at(null);
  await view.render(single(-500));
  const base = Number(view.container.querySelector('.idsChart-baseline').getAttribute('y1')), seen = [];
  for (const progress of [0.1, 0.9]) { await at(progress); const [bar] = bars(view); seen.push(bar.y + bar.height / 2 < base); }
  assert.deepEqual(seen, [true, false]);
  await view.dispose();
});

test('the parts of a stack touch in every frame, also while one leaves', async () => {
  const stack = values => h(BarChart, { label: '누적', data: [{ id: 'w', a: values[0], b: values[1], c: values[2] }], categoryKey: 'id', stacked: true, series: [...series, { key: 'c', label: '반려' }] });
  const view = await fixture(stack([40, 30, 30]));
  for (const next of [[40, 30, 30], [10, 0, 90], [60, 40, 20]]) {
    await view.render(stack(next));
    for (const progress of [0, 0.3, 0.8]) {
      await at(progress);
      const list = bars(view).sort((a, b) => b.y - a.y);
      list.slice(1).forEach((bar, index) => {
        // Each part gives up at most the 1px gap of the stack.
        const space = list[index].y - (bar.y + bar.height);
        assert.ok(space > -1e-6 && space <= 1 + 1e-6, `${next} ${progress}: ${space}`);
      });
    }
    await at(null);
  }
  await view.dispose();
});

test('a missing value is never drawn as zero on the way', async () => {
  const points = view => view.all('[data-series="a"] .idsChart-marker').map(node => Number(/^M\S+ (\S+?)a/.exec(node.getAttribute('d'))[1]));
  const lineOf = values => chart(LineChart, values.map(value => [value]), { series: series.slice(0, 1), domain: [0, 100] });
  const view = await fixture(lineOf([50, 50, 50]));
  await at(null);
  const [level] = points(view);
  await view.render(lineOf([50, null, 100]));
  await at(0.5);
  assert.equal(points(view).length, 2);
  assert.equal(view.all('.idsLineChart-line')[0].getAttribute('d').match(/M/g).length, 2);
  await at(null);
  await view.render(lineOf([50, 50, 100]));
  await at(0);
  near(points(view)[1], level, 'at its place at once');
  await view.dispose();

  const empty = await fixture(chart(BarChart, one));
  await at(null);
  await empty.render(chart(BarChart, [[0, 0], [0, 0], [0, 0]]));
  await at(null);
  assert.equal(bars(empty).length, 0);
  await empty.render(chart(BarChart, one));
  await empty.render(chart(BarChart, []));
  assert.equal(running(), 0);
  assert.equal(empty.all('.idsBarChart-bar[data-series], .idsChart-value').length, 0);
  await empty.dispose();
});

test('items that do not match are replaced at once', async () => {
  const items = ids => h(PieChart, { label: '비중', items: ids.map((id, index) => ({ id, label: id, value: 10 + index * 20 })) });
  const weeks = (ids, value) => h(LineChart, { label: '주', categoryKey: 'id', series: series.slice(0, 1), data: ids.map((id, index) => ({ id, a: value + index })) });
  for (const [first, ...rest] of [
    [items(['a', 'b', 'c']), items(['b', 'a', 'c']), items(['b', 'a'])],
    [weeks(['1', '2'], 5), weeks(['3', '4'], 9), weeks(['3', '3'], 1), weeks(['3', '3'], 7)],
    [spark([1, 2, 3]), spark([1, 2, 3, 4]), spark([4, null, 1, 2]), spark([4, 1, null, 2])],
  ]) {
    clocks = [];
    const view = await fixture(first);
    // Also in the middle of the first motion.
    for (const next of rest) {
      await view.render(next);
      assert.deepEqual([clocks.length, running()], [1, 0]);
      assert.equal(view.all('clipPath, [clip-path], [opacity]').length, 0);
    }
    await view.dispose();
  }
});

test('quick changes go on from what is drawn and leave one motion', async () => {
  const single = value => chart(BarChart, [[value, 100]], { height: 100 });
  const view = await fixture(single(20)), height = () => bars(view)[0].height;
  await at(0.5);
  const entering = height();
  await view.render(single(80));
  await at(0);
  near(height(), entering, 'from the first motion');
  await at(0.5);
  const moving = height();
  await view.render(single(10));
  await at(0);
  near(height(), moving, 'from the second motion');
  assert.deepEqual([clocks.length, running(), frames.size], [3, 1, 1]);
  await view.dispose();
  assert.deepEqual([running(), frames.size, media.size], [0, 0, 0]);
});

test('motion can be turned off on the way and starts again with the next change', async () => {
  for (const [name, [first, second]] of Object.entries(kinds)) {
    const view = await fixture(first()), plain = await fixture(first({ motion: false }));
    await at(0.4);
    await view.render(first({ motion: false }));
    assert.equal(markup(view), markup(plain), name);
    assert.equal(running(), 0, name);
    const count = clocks.length;
    await view.render(first());
    await plain.render(first());
    assert.equal(clocks.length, count, `${name} does not play again`);
    await plain.render(second());
    assert.equal(clocks.length, count + 1, `${name} moves with the next change`);
    await view.dispose(); await plain.dispose();
  }
});

test('reduced motion and paper show the end at once', async () => {
  for (const [name, [first]] of Object.entries(kinds)) {
    const plain = await fixture(first({ motion: false }));
    still = true;
    const quiet = await fixture(first({ motion: true }));
    assert.equal(markup(quiet), markup(plain), name);
    still = false;
    for (const stop of [() => [...media].forEach(listener => listener()), () => window.dispatchEvent(new window.Event('beforeprint'))]) {
      const view = await fixture(first());
      await at(0.3);
      // Read before React gets another turn, as a print preview does.
      await act(async () => { stop(); assert.equal(markup(view), markup(plain), name); });
      assert.equal(running(), 0, name);
      await view.dispose();
    }
    await quiet.dispose(); await plain.dispose();
  }
});

test('readers, keys and the app get the new values while the shapes still move', async () => {
  const calls = [], props = { onValueChange: value => calls.push(value), formatValue: value => `${value}건` };
  const view = await fixture(chart(BarChart, one, props));
  await at(null);
  await view.render(chart(BarChart, two, props));
  await at(0.2);
  const plot = view.container.querySelector('[role="slider"]');
  assert.match(plot.getAttribute('aria-valuetext'), /접수 0건, 완료 45건/);
  const height = bars(view)[0].height;
  await act(async () => plot.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true })));
  assert.match(view.container.querySelector('.idsChart-tooltip').textContent, /10건.*60건/);
  near(bars(view)[0].height, height, 'choosing does not disturb the motion');
  assert.equal(running(), 1);
  await at(null);
  assert.deepEqual(calls, ['w0']);
  await view.dispose();
});

test('a pie moves only its boundaries and stays whole, and a choice stays', async () => {
  const donut = (values, value) => part(PieChart, values, { variant: 'donut', center: '합계', sliceGap: 0, value });
  for (const value of [null, 'p0']) {
    const view = await fixture(donut([50, 30, 20], value));
    await at(null);
    await view.render(donut([20, 30, 50], value));
    const middle = Number(view.container.querySelector('.idsChart-plot svg').getAttribute('viewBox').split(' ')[2]) / 2;
    for (const progress of [0, 0.5, 0.9]) {
      await at(progress);
      const slices = view.all('.idsPieChart-slice').map(node => {
        const [, x1, y1, r, x2, y2] = /^M(\S+) (\S+?)A(\S+) \S+ 0 \d \d (\S+) (\S+?)L/.exec(node.getAttribute('d')).map(Number);
        return { r, start: Math.atan2(x1 - middle, middle - y1), end: Math.atan2(x2 - middle, middle - y2) };
      });
      // The chosen slice gives up a little space on both sides, so the boundaries are read without one.
      if (!value) slices.forEach(({ end }, index) => near(Math.cos(end - slices[(index + 1) % 3].start), 1, `boundary ${index} at ${progress}`));
      slices.forEach(({ r }, index) => near(r - slices[1].r, value && !index ? 4 : 0, 'only the chosen slice is larger'));
    }
    assert.equal(view.all('clipPath').length, 0);
    assert.equal(view.all('[data-selected="true"]').length, value ? 1 : 0);
    await view.dispose();
  }
});

test('without motion a chosen slice changes at once', async () => {
  for (const [motion, moves] of [[true, 1], [false, 0]]) {
    const view = await fixture(part(PieChart, [50, 30, 20], { motion, value: null }));
    if (motion) await at(null);
    await view.render(part(PieChart, [50, 30, 20], { motion, value: 'p1' }));
    assert.equal(view.all('[data-moves="true"]').length, moves);
    assert.equal(view.all('[data-selected="true"]').length, 1);
    await view.dispose();
  }
});

test('server markup has no half-drawn shapes and appears once after hydration', async () => {
  for (const [name, [first]] of Object.entries(kinds)) {
    clocks = [];
    const container = document.createElement('div'), errors = [];
    const element = h(React.StrictMode, null, first());
    container.innerHTML = renderToString(element);
    assert.equal(container.querySelectorAll('.idsChart-shapes').length, 0, name);
    assert.equal(container.querySelectorAll('[motion]').length, 0, name);
    document.body.append(container);
    let root;
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: error => errors.push(error) }); });
    assert.deepEqual(errors, [], name);
    assert.equal(running(), 1, name);
    await at(null);
    assert.equal(running(), 0, name);
    await act(async () => root.unmount());
    container.remove();
  }
});
