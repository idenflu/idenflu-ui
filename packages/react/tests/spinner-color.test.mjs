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
const { Spinner, NovaSpinner } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function render(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  return { container, async dispose() { await act(async () => root.unmount()); container.remove(); } };
}

const novaClass = node => [...node.classList].filter(name => /^idsNovaSpinner-(brand|neutral|inverse)$/.test(name));

test('Spinner nova colors use the matching NovaSpinner variant instead of an HTML color attribute', async () => {
  for (const [color, variant] of [[undefined, 'brand'], ['primary', 'brand'], ['neutral', 'neutral'], ['inverse', 'inverse']]) {
    const wrapper = await render(h('div', null,
      h(Spinner, { variant: 'nova', color, label: `${variant} 로딩`, 'data-kind': 'spinner' }),
      h(NovaSpinner, { size: 24, variant, label: `${variant} 직접 로딩`, 'data-kind': 'nova' })));
    try {
      const spinner = wrapper.container.querySelector('[data-kind="spinner"]');
      const direct = wrapper.container.querySelector('[data-kind="nova"]');
      assert.deepEqual(novaClass(spinner), [`idsNovaSpinner-${variant}`], String(color));
      assert.equal(spinner.className, direct.className, String(color));
      assert.equal(spinner.hasAttribute('color'), false, String(color));
      assert.equal(spinner.style.getPropertyValue('--nova-spinner-size'), direct.style.getPropertyValue('--nova-spinner-size'));
      assert.equal(spinner.getAttribute('role'), 'status');
      assert.equal(spinner.getAttribute('aria-label'), `${variant} 로딩`);
    } finally { await wrapper.dispose(); }
  }
});

test('Spinner nova keeps size, speed, label and passthrough props for every color', async () => {
  const wrapper = await render(h('div', null, ...[['sm', 16], ['md', 24], ['lg', 32]].map(([size, pixels]) =>
    h(Spinner, { key: size, variant: 'nova', color: 'inverse', size, speed: 900, label: `${pixels}px 처리 중`, className: 'custom', 'aria-hidden': true, 'data-size': size }))));
  try {
    for (const [size, pixels] of [['sm', 16], ['md', 24], ['lg', 32]]) {
      const spinner = wrapper.container.querySelector(`[data-size="${size}"]`);
      assert.equal(spinner.style.getPropertyValue('--nova-spinner-size'), `${pixels}px`);
      assert.equal(spinner.style.getPropertyValue('--spinner-duration'), '900ms');
      assert.equal(spinner.getAttribute('aria-label'), `${pixels}px 처리 중`);
      assert.equal(spinner.getAttribute('aria-hidden'), 'true');
      assert.ok(spinner.classList.contains('custom'));
      assert.ok(spinner.classList.contains('idsNovaSpinner-inverse'));
    }
  } finally { await wrapper.dispose(); }
});

test('Spinner falls back to the brand palette for an unknown nova color and keeps other variants unchanged', async () => {
  const wrapper = await render(h('div', null,
    h(Spinner, { variant: 'nova', color: 'toString', 'data-kind': 'unknown' }),
    h(Spinner, { variant: 'ring', color: 'neutral', 'data-kind': 'ring' })));
  try {
    assert.deepEqual(novaClass(wrapper.container.querySelector('[data-kind="unknown"]')), ['idsNovaSpinner-brand']);
    const ring = wrapper.container.querySelector('[data-kind="ring"]');
    assert.equal(ring.className, 'idsSpinner-root idsSpinner-md idsSpinner-neutral idsSpinner-ring');
  } finally { await wrapper.dispose(); }
});
