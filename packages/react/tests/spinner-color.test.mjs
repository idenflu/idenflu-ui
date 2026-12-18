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
  for (const [color, expected] of [[undefined, 'primary'], ['primary', 'primary'], ['neutral', 'neutral'], ['inverse', 'inverse']]) {
    const wrapper = await render(h(Spinner, { color, label: `${expected} 로딩` }));
    try {
      const spinner = wrapper.container.querySelector('[role="status"]');
      assert.deepEqual([...spinner.classList].filter(name => /^idsSpinner-(primary|neutral|inverse)$/.test(name)), [`idsSpinner-${expected}`], String(color));
      assert.equal(spinner.hasAttribute('color'), false, String(color));
      assert.equal(spinner.getAttribute('aria-label'), `${expected} 로딩`);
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
      assert.equal(spinner.style.getPropertyValue('--spinner-duration'), '900ms');
      assert.equal(spinner.getAttribute('aria-label'), `${variant} 처리 중`);
      assert.equal(spinner.getAttribute('aria-hidden'), 'true');
      assert.equal(spinner.querySelectorAll('.idsSpinner-mark').length, variant === 'dots' || variant === 'bars' ? 3 : 0);
    }
  } finally { await wrapper.dispose(); }
});
