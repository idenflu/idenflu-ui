import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { Spinner } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function render(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  return { container, async dispose() { await act(async () => root.unmount()); container.remove(); } };
}

test('Spinner colors map to their classes instead of an HTML color attribute', async () => {
  for (const [color, expected] of [[undefined, 'primary'], ['primary', 'primary'], ['neutral', 'neutral'], ['inverse', 'inverse'], ['inherit', 'inherit']]) {
    const wrapper = await render(h(Spinner, { color, label: `${expected} 로딩` }));
    try {
      const spinner = wrapper.container.querySelector('[role="status"]');
      assert.deepEqual([...spinner.classList].filter(name => /^idsSpinner-(primary|neutral|inverse|inherit)$/.test(name)), [`idsSpinner-${expected}`], String(color));
      assert.equal(spinner.hasAttribute('color'), false, String(color));
      assert.equal(spinner.getAttribute('aria-label'), `${expected} 로딩`);
    } finally { await wrapper.dispose(); }
  }
});

test('Spinner keeps the stroke inside the viewBox and applies track only to circular variants', async () => {
  const cases = [
    [{size:'sm'}, 16, 2, 1, 1],
    [{variant:'dual'}, 24, 2.5, 2, 0],
    [{size:'lg',track:false}, 32, 3, 1, 0],
    [{size:'xl'}, 48, 4, 1, 1],
    [{variant:'dual',track:true,thickness:3}, 24, 3, 2, 1],
    [{size:'sm',thickness:80}, 16, 4, 1, 1],
    [{thickness:Infinity,delay:NaN,speed:Infinity}, 24, 2.5, 1, 1],
    [{thickness:-1,delay:-1,speed:-1}, 24, 2.5, 1, 1],
    [{variant:'dots',track:true,thickness:2}, 24, 0, 0, 0],
    [{variant:'bars',track:true,thickness:3}, 24, 0, 0, 0],
  ];
  for (const [props, diameter, width, arcs, tracks] of cases) {
    const wrapper = await render(h(Spinner, props));
    try {
      const root = wrapper.container.firstElementChild;
      assert.equal(root.matches('[track],[thickness],[delay],[data-delayed],[speed]'), false);
      assert.equal(root.style.getPropertyValue('--ids-spinner-duration'), '');
      assert.equal(root.querySelectorAll('.idsSpinner-track').length, tracks);
      assert.equal(root.querySelectorAll('.idsSpinner-arc').length, arcs);
      const svg = root.querySelector('svg');
      if (!arcs) {
        assert.equal(svg, null);
        continue;
      }
      assert.equal(svg.getAttribute('aria-hidden'), 'true');
      assert.equal(svg.getAttribute('viewBox'), `0 0 ${diameter} ${diameter}`);
      assert.equal(svg.getAttribute('stroke-width'), String(width));
      for (const circle of svg.querySelectorAll('circle')) {
        assert.equal(Number(circle.getAttribute('r')) * 2 + width, diameter);
      }
    } finally { await wrapper.dispose(); }
  }
});

test('Spinner keeps size, speed, label and passthrough props for every variant', async () => {
  const variants = ['ring', 'dual', 'dots', 'bars'];
  const wrapper = await render(h('div', null, ...variants.map(variant =>
    h(Spinner, { key: variant, variant, color: 'inverse', size: 'lg', speed: 900, label: `${variant} 처리 중`, className: 'custom', 'aria-hidden': true, 'data-variant': variant }))));
  try {
    for (const variant of variants) {
      const spinner = wrapper.container.querySelector(`[data-variant="${variant}"]`);
      assert.equal(spinner.className, `idsSpinner-root idsSpinner-lg idsSpinner-inverse idsSpinner-${variant} custom`);
      assert.equal(spinner.style.getPropertyValue('--ids-spinner-duration'), '900ms');
      assert.equal(spinner.getAttribute('aria-label'), `${variant} 처리 중`);
      assert.equal(spinner.getAttribute('aria-hidden'), 'true');
      assert.equal(spinner.querySelectorAll('.idsSpinner-mark').length, variant === 'dots' || variant === 'bars' ? 3 : 0);
    }
  } finally { await wrapper.dispose(); }
});
