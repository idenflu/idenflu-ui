import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'MutationObserver']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Progress, CircleProgress, SegmentedProgress } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const position = progress => progress.style.getPropertyValue('--_ids-progress-position');

test('Progress renders a native progress with info normal defaults and forwards its ref', async () => {
  const f = fixture(); const ref = React.createRef();
  try {
    await f.render(h(Progress, { ref, value: 60, max: 100, 'aria-label': '파일 업로드' }));
    const progress = f.container.firstElementChild;
    assert.equal(progress.tagName, 'PROGRESS');
    assert.equal(ref.current, progress);
    assert.equal(progress.className, 'idsProgress-root');
    assert.equal(progress.getAttribute('aria-label'), '파일 업로드');
    assert.equal(progress.value, 60);
    assert.equal(progress.max, 100);
    await f.render(null);
    assert.equal(ref.current, null);
  } finally { await f.dispose(); }
});

test('Progress maps each thickness and color without leaking them as attributes', async () => {
  const f = fixture();
  const thickness = { thin: ' idsProgress-thin', normal: '', thick: ' idsProgress-thick' };
  // #32: info is the default fill; primary is an explicit opt-in to the brand color.
  const color = { info: '', primary: ' idsProgress-primary', success: ' idsProgress-success', warning: ' idsProgress-warning', danger: ' idsProgress-danger' };
  try {
    for (const [thicknessName, thicknessClass] of Object.entries(thickness)) {
      for (const [colorName, colorClass] of Object.entries(color)) {
        await f.render(h(Progress, { thickness: thicknessName, color: colorName, value: 1, className: 'upload' }));
        const progress = f.container.firstElementChild;
        assert.equal(progress.className, `idsProgress-root${thicknessClass}${colorClass} upload`);
        assert.equal(progress.hasAttribute('thickness'), false);
        assert.equal(progress.hasAttribute('color'), false);
      }
    }
    // An omitted color and an explicit info render the same Info fill; only primary follows the brand.
    await f.render(h(Progress, { value: 1, className: 'upload' }));
    assert.equal(f.container.firstElementChild.className, 'idsProgress-root upload');
  } finally { await f.dispose(); }
});

test('Progress exposes the native position for determinate values and clamps out-of-range values', async () => {
  const f = fixture();
  const cases = [
    [{ value: 30, max: 100 }, '30%'],
    [{ value: 0.25 }, '25%'],
    [{ value: 150, max: 100 }, '100%'],
    [{ value: -5, max: 100 }, '0%'],
    [{ value: 2, max: 0 }, '100%'],
  ];
  try {
    for (const [props, expected] of cases) {
      await f.render(h(Progress, { key: JSON.stringify(props), ...props, 'aria-label': '진행률' }));
      const progress = f.container.firstElementChild;
      assert.equal(progress.hasAttribute('data-determinate'), true, JSON.stringify(props));
      assert.equal(position(progress), expected, JSON.stringify(props));
    }
    await f.render(h(Progress, { key: 'indeterminate', 'aria-label': '불러오는 중' }));
    const progress = f.container.firstElementChild;
    assert.equal(progress.hasAttribute('value'), false);
    assert.equal(progress.hasAttribute('data-determinate'), false);
    assert.equal(position(progress), '');
  } finally { await f.dispose(); }
});

test('Progress keeps its position in sync with rerendered and imperative value changes', async () => {
  const f = fixture(); const ref = React.createRef();
  try {
    await f.render(h(Progress, { ref, value: 10, max: 100 }));
    const progress = f.container.firstElementChild;
    assert.equal(position(progress), '10%');
    await f.render(h(Progress, { ref, value: 60, max: 100 }));
    assert.equal(position(progress), '60%');
    await f.render(h(Progress, { ref, value: 60, max: 200 }));
    assert.equal(position(progress), '30%');
    await act(async () => { ref.current.value = 150; });
    assert.equal(position(progress), '75%');
    await f.render(h(Progress, { ref, max: 200 }));
    assert.equal(progress.hasAttribute('data-determinate'), false);
    await f.render(h(Progress, { ref, value: 50, max: 200 }));
    assert.equal(progress.hasAttribute('data-determinate'), true);
    assert.equal(position(progress), '25%');
  } finally { await f.dispose(); }
});

test('Progress forwards labelling, style and native attributes', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h('span', { id: 'upload-label' }, '업로드'),
      h(Progress, { id: 'upload', value: 3, max: 4, 'aria-labelledby': 'upload-label', 'aria-valuetext': '4개 중 3개', style: { width: '120px' }, 'data-file': 'a.png', title: '진행률' })));
    const progress = f.container.querySelector('#upload');
    assert.equal(progress.getAttribute('aria-labelledby'), 'upload-label');
    assert.equal(progress.getAttribute('aria-valuetext'), '4개 중 3개');
    assert.equal(progress.style.width, '120px');
    assert.equal(position(progress), '75%');
    assert.equal(progress.dataset.file, 'a.png');
    assert.equal(progress.title, '진행률');
  } finally { await f.dispose(); }
});

test('CircleProgress exposes a labelled progressbar with a decorative ring and percentage', async () => {
  const f = fixture();
  try {
    await f.render(h(CircleProgress, { value: 25, max: 50, label: '업로드', id: 'circle', className: 'mini', style: { width: '48px' }, 'data-kind': 'upload' }));
    const circle = f.container.querySelector('#circle');
    assert.equal(circle.tagName, 'DIV');
    assert.equal(circle.className, 'idsCircleProgress-root mini');
    assert.equal(circle.getAttribute('role'), 'progressbar');
    assert.equal(circle.getAttribute('aria-label'), '업로드');
    assert.equal(circle.getAttribute('aria-valuemin'), '0');
    assert.equal(circle.getAttribute('aria-valuemax'), '50');
    assert.equal(circle.getAttribute('aria-valuenow'), '25');
    assert.equal(circle.style.width, '48px');
    assert.equal(circle.dataset.kind, 'upload');
    const ring = circle.querySelector('svg.idsCircleProgress-ring');
    assert.equal(ring.getAttribute('aria-hidden'), 'true');
    const value = ring.querySelector('.idsCircleProgress-value');
    assert.equal(value.getAttribute('pathLength'), '100');
    assert.equal(value.getAttribute('stroke-dashoffset'), '50');
    const label = circle.querySelector('.idsCircleProgress-label');
    assert.equal(label.getAttribute('aria-hidden'), 'true');
    assert.equal(label.textContent, '50%');
    assert.equal(circle.hasAttribute('label'), false);
    assert.equal(circle.hasAttribute('max'), false);
  } finally { await f.dispose(); }
});

test('CircleProgress defaults to max 100, maps colors and clamps invalid values', async () => {
  const f = fixture();
  const cases = [
    [{ value: 40 }, '100', '40', '40%'],
    [{ value: 1, max: 3 }, '3', '1', '33%'],
    [{ value: 120 }, '100', '100', '100%'],
    [{ value: -10, max: 20 }, '20', '0', '0%'],
    [{ value: NaN }, '100', '0', '0%'],
    [{ value: 30, max: 0 }, '100', '30', '30%'],
    [{ value: 30, max: -5 }, '100', '30', '30%'],
    [{ value: 30, max: NaN }, '100', '30', '30%'],
    [{ value: 150, max: Infinity }, '100', '100', '100%'],
  ];
  try {
    for (const [props, max, now, text] of cases) {
      await f.render(h(CircleProgress, { ...props, label: '진행률' }));
      const circle = f.container.firstElementChild;
      const message = JSON.stringify(props);
      assert.equal(circle.getAttribute('aria-valuemax'), max, message);
      assert.equal(circle.getAttribute('aria-valuenow'), now, message);
      assert.equal(circle.textContent, text, message);
      assert.equal(circle.querySelector('.idsCircleProgress-value').getAttribute('stroke-dashoffset'), String(100 - parseInt(text, 10)), message);
    }
    for (const [color, className] of [
      [undefined, 'idsCircleProgress-root'],
      ['info', 'idsCircleProgress-root'],
      ['primary', 'idsCircleProgress-root idsCircleProgress-primary'],
      ['success', 'idsCircleProgress-root idsCircleProgress-success'],
    ]) {
      await f.render(h(CircleProgress, { value: 100, label: '완료', color }));
      assert.equal(f.container.firstElementChild.className, className, String(color));
      assert.equal(f.container.firstElementChild.hasAttribute('color'), false);
    }
  } finally { await f.dispose(); }
});

test('SegmentedProgress exposes completed steps as a labelled progressbar', async () => {
  const f = fixture();
  try {
    await f.render(h(SegmentedProgress, { value: 3, total: 5, label: '단계', id: 'steps', className: 'wizard', style: { gap: '4px', gridTemplateColumns: '1fr' }, 'data-flow': 'signup' }));
    const progress = f.container.querySelector('#steps');
    assert.equal(progress.className, 'idsSegmentedProgress-root wizard');
    assert.equal(progress.getAttribute('role'), 'progressbar');
    assert.equal(progress.getAttribute('aria-label'), '단계');
    assert.equal(progress.getAttribute('aria-valuemin'), '0');
    assert.equal(progress.getAttribute('aria-valuemax'), '5');
    assert.equal(progress.getAttribute('aria-valuenow'), '3');
    assert.equal(progress.style.gap, '4px');
    assert.equal(progress.style.gridTemplateColumns.replace('0px', '0'), 'repeat(5, minmax(0, 1fr))');
    assert.equal(progress.dataset.flow, 'signup');
    const segments = [...progress.children];
    assert.equal(segments.length, 5);
    for (const segment of segments) {
      assert.equal(segment.className, 'idsSegmentedProgress-segment');
      assert.equal(segment.getAttribute('aria-hidden'), 'true');
    }
    assert.deepEqual(segments.map(segment => segment.hasAttribute('data-complete')), [true, true, true, false, false]);
    for (const name of ['value', 'total', 'label']) assert.equal(progress.hasAttribute(name), false);

    await f.render(h(SegmentedProgress, { value: 4, total: 5, label: '단계' }));
    assert.equal(f.container.firstElementChild, progress);
    assert.equal(progress.getAttribute('aria-valuenow'), '4');
    assert.equal(progress.querySelectorAll('[data-complete]').length, 4);
  } finally { await f.dispose(); }
});

test('SegmentedProgress keeps the Info default and opts into the brand color only with primary', async () => {
  const f = fixture();
  try {
    for (const [color, className] of [
      [undefined, 'idsSegmentedProgress-root wizard'],
      ['info', 'idsSegmentedProgress-root wizard'],
      ['primary', 'idsSegmentedProgress-root idsSegmentedProgress-primary wizard'],
    ]) {
      await f.render(h(SegmentedProgress, { value: 2, total: 4, label: '단계', className: 'wizard', color }));
      const progress = f.container.firstElementChild;
      assert.equal(progress.className, className, String(color));
      // color used to fall through to the div as an HTML attribute.
      assert.equal(progress.hasAttribute('color'), false, String(color));
      assert.equal(progress.querySelectorAll('[data-complete]').length, 2);
    }
  } finally { await f.dispose(); }
});

test('SegmentedProgress normalizes totals to positive integers and clamps the value', async () => {
  const f = fixture();
  const cases = [
    [{ value: 2, total: 3.9 }, 3, 2],
    [{ value: 2.9, total: 4 }, 4, 2],
    [{ value: 9, total: 4 }, 4, 4],
    [{ value: -1, total: 4 }, 4, 0],
    [{ value: NaN, total: 4 }, 4, 0],
    [{ value: 1, total: 0 }, 1, 1],
    [{ value: 1, total: -3 }, 1, 1],
    [{ value: 1, total: NaN }, 1, 1],
  ];
  try {
    for (const [props, total, now] of cases) {
      await f.render(h(SegmentedProgress, { ...props, label: '단계' }));
      const progress = f.container.firstElementChild;
      const message = JSON.stringify(props);
      assert.equal(progress.getAttribute('aria-valuemax'), String(total), message);
      assert.equal(progress.getAttribute('aria-valuenow'), String(now), message);
      assert.equal(progress.children.length, total, message);
      assert.equal(progress.querySelectorAll('[data-complete]').length, now, message);
      assert.equal(progress.style.gridTemplateColumns.replace('0px', '0'), `repeat(${total}, minmax(0, 1fr))`, message);
    }
  } finally { await f.dispose(); }
});

test('progress components render accessible values on the server', () => {
  const markup = new JSDOM(renderToString(h('div', null,
    h(Progress, { value: 40, max: 100, color: 'success', thickness: 'thick', 'aria-label': '업로드' }),
    h(CircleProgress, { value: 3, max: 4, label: '검사' }),
    h(SegmentedProgress, { value: 2, total: 3, label: '단계' }))));
  try {
    const document = markup.window.document;
    const progress = document.querySelector('progress');
    assert.equal(progress.className, 'idsProgress-root idsProgress-thick idsProgress-success');
    assert.equal(progress.getAttribute('value'), '40');
    assert.equal(progress.getAttribute('aria-label'), '업로드');
    const [circle, segmented] = document.querySelectorAll('[role=progressbar]');
    assert.equal(circle.getAttribute('aria-valuenow'), '3');
    assert.equal(circle.textContent, '75%');
    assert.equal(segmented.getAttribute('aria-valuenow'), '2');
    assert.equal(segmented.querySelectorAll('[data-complete]').length, 2);
  } finally { markup.window.close(); }
});
