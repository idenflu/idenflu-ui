import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'PointerEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { NumberField, DatePicker } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

// Records the listeners fields keep on the document. React attaches its own to the root.
const pressTypes = ['pointerdown', 'mousedown', 'pointerup', 'pointercancel', 'mouseup', 'pointermove', 'keydown'];
const listeners = new Map(pressTypes.map(type => [type, new Set()]));
for (const method of ['addEventListener', 'removeEventListener']) {
  const original = document[method];
  document[method] = function (type, handler, options) {
    if (options === true && pressTypes.includes(type)) listeners.get(type)[method === 'addEventListener' ? 'add' : 'delete'](handler);
    return original.call(this, type, handler, options);
  };
}
const attached = () => pressTypes.filter(type => listeners.get(type).size).map(type => `${type}:${listeners.get(type).size}`);

async function fixture(...elements) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(h(React.StrictMode, null, ...elements)));
  return {
    node,
    errors: () => [...node.querySelectorAll('.idsField-error:not([hidden])')].map(element => element.textContent),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const fire = (type, init) => act(async () => {
  document.body.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : type.startsWith('key') ? KeyboardEvent : MouseEvent)(type, { bubbles: true, ...init }));
});
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
async function leaveWithPress(input, text = 'abc') {
  await act(async () => input.focus());
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await fire('pointerdown', { buttons: 1 });
  await act(async () => input.blur());
}

test('a press whose release never arrives ends with the next event without a held button', async () => {
  const f = await fixture(h(NumberField, { label: '수량' }));
  const input = f.node.querySelector('input');
  try {
    for (const [type, init] of [['pointermove', { buttons: 0 }], ['keydown', { key: 'Tab' }], ['mouseup', {}], ['pointercancel', {}]]) {
      await leaveWithPress(input, `not a number, ${type}`);
      await fire('pointermove', { buttons: 1 });
      await settle();
      assert.deepEqual(f.errors(), [], 'the pointer is still down');
      await fire(type, init);
      await settle();
      assert.equal(f.errors().length, 1, type);
    }
  } finally { await f.dispose(); }
});

test('fields share the document listeners and remove them, even while an error waits', async () => {
  assert.deepEqual(attached(), []);
  const f = await fixture(h(NumberField, { key: 'a', label: '수량' }), h(DatePicker, { key: 'b', label: '날짜' }));
  assert.deepEqual(attached(), ['pointerdown:1', 'mousedown:1']);
  await leaveWithPress(f.node.querySelector('input'));
  assert.equal(attached().length, pressTypes.length);
  await f.dispose();
  assert.deepEqual(attached(), []);
  await settle();
});
