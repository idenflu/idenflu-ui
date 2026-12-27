import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Slider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function mount(element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(element));
  return { node, dispose: async () => { await act(async () => root.unmount()); node.remove(); } };
}

test('without label the Slider stays a bare range input named by aria-label', async () => {
  const f = await mount(h(Slider, { 'aria-label': '볼륨', className: 'volume', classNames: { input: 'volume-input' }, defaultValue: 30 }));
  try {
    const input = f.node.firstElementChild;
    assert.equal(input.tagName, 'INPUT');
    assert.equal(input.type, 'range');
    // Without a label the input is the outermost element, so className and classNames.input meet there.
    assert.equal(input.className, 'idsSlider-root idsControl volume volume-input');
    assert.equal(input.getAttribute('aria-label'), '볼륨');
    assert.equal(input.hasAttribute('id'), false);
    assert.equal(f.node.querySelector('label'), null);
  } finally { await f.dispose(); }
});

test('label renders the shared field label linked to the input, and hideLabel keeps it for assistive technology', async () => {
  const ref = React.createRef();
  const f = await mount(h('div', null,
    h(Slider, { ref, label: h('span', null, '진행률'), className: 'progress', classNames: { label: 'progress-label', input: 'progress-input' }, defaultValue: 40 }),
    h(Slider, { id: 'brightness', label: '밝기', hideLabel: true, size: 'lg' }),
    h(Slider, { label: '보이는 이름', 'aria-label': '직접 지정한 이름' })));
  try {
    const [visible, hidden, overridden] = f.node.querySelectorAll('.idsField-root:has(input[type=range])');
    const input = visible.querySelector('input'), label = visible.querySelector('label');
    // With a label, className moves to the outer field like other fields; the ref stays on the input.
    assert.ok(visible.matches('.idsField-root.progress:not(.idsField-labelHidden)'));
    assert.ok(visible.firstElementChild === label);
    assert.deepEqual([...label.classList], ['idsField-label', 'progress-label']);
    assert.ok(label.control === input);
    assert.ok(ref.current === input);
    assert.ok(input.id);
    assert.equal(input.className, 'idsSlider-root idsControl progress-input');
    assert.equal(input.value, '40');

    const hiddenLabel = hidden.querySelector('label'), hiddenInput = hidden.querySelector('input');
    assert.ok(hidden.classList.contains('idsField-labelHidden'));
    assert.equal(hiddenInput.id, 'brightness');
    assert.equal(hiddenLabel.htmlFor, 'brightness');
    assert.equal(hiddenLabel.textContent, '밝기');
    assert.equal(hiddenLabel.hasAttribute('hidden'), false);
    assert.equal(hiddenLabel.hasAttribute('aria-hidden'), false);
    assert.equal(hiddenInput.dataset.size, 'lg');

    assert.equal(overridden.querySelector('input').getAttribute('aria-label'), '직접 지정한 이름');
    assert.equal(overridden.querySelector('label').control, overridden.querySelector('input'));
  } finally { await f.dispose(); }
});

test('a labelled Slider hydrates server markup with the same input ID', async () => {
  const element = h(Slider, { label: '음량', name: 'volume', defaultValue: 20 });
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  const serverId = node.querySelector('input').id;
  assert.equal(node.querySelector('label').getAttribute('for'), serverId);
  const errors = [], original = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  let root;
  try {
    await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(String(error)) }); });
    assert.deepEqual(errors, []);
    assert.equal(node.querySelector('input').id, serverId);
  } finally {
    console.error = original;
    await act(async () => root?.unmount());
    node.remove();
  }
});

test('a readOnly Slider keeps its value, focus and form entry against keys, pointer and input', async () => {
  const calls = [];
  const f = await mount(h('form', null, h(Slider, { label:'음량', name:'volume', defaultValue:40, readOnly:true, onValueChange:value => calls.push(value) })));
  try {
    const input = f.node.querySelector('input');
    assert.equal(input.getAttribute('aria-readonly'), 'true');
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']) {
      const event = new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true });
      await act(async () => { input.dispatchEvent(event); });
      assert.equal(event.defaultPrevented, true, key);
    }
    const tab = new KeyboardEvent('keydown', { key:'Tab', bubbles:true, cancelable:true });
    await act(async () => { input.dispatchEvent(tab); });
    assert.equal(tab.defaultPrevented, false);
    const press = new MouseEvent('pointerdown', { bubbles:true, cancelable:true });
    await act(async () => { input.dispatchEvent(press); });
    assert.equal(press.defaultPrevented, true, 'the pointer cannot drag the thumb');
    assert.equal(document.activeElement, input);
    // A change the browser makes anyway is put back.
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '80');
      input.dispatchEvent(new Event('input', { bubbles:true }));
    });
    assert.equal(input.value, '40');
    assert.deepEqual(calls, []);
    assert.equal(new dom.window.FormData(f.node.querySelector('form')).get('volume'), '40');
  } finally { await f.dispose(); }
});
