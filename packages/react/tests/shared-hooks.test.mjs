import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'FocusEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DropdownMenu, DropdownMenuItem, FileUpload, NumberField, Popover, Select, Slider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: async element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = async element => { assert.ok(element); await act(async () => element.click()); };
const pointerDown = async element => act(async () => element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
const setRange = (input, value) => {
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const reset = form => act(async () => { form.reset(); await Promise.resolve(); });

test('fields linked with the form attribute follow that form reset', async () => {
  const f = fixture(), requests = [];
  try {
    const file = new dom.window.File(['%PDF'], 'a.pdf', { type: 'application/pdf' });
    await f.render(h('div', null,
      h('form', { id: 'settings' }),
      h(Slider, { form: 'settings', 'aria-label': '볼륨', name: 'volume', defaultValue: 25 }),
      h(FileUpload, { form: 'settings', label: '첨부', name: 'attachments', files: [file], onFilesChange: next => requests.push(next) })));
    const form = f.node.querySelector('form'), slider = f.node.querySelector('input[type=range]');
    assert.equal(slider.form, form);
    assert.equal(f.node.querySelector('input[type=file]').form, form);
    await act(async () => setRange(slider, '70'));
    assert.equal(slider.value, '70');
    await reset(form);
    assert.equal(slider.value, '25');
    assert.deepEqual(requests, [[]], 'a controlled FileUpload asks its owner to clear');
  } finally { await f.dispose(); }
});

test('NumberField form reset restores the latest default and clears its error', async () => {
  const f = fixture();
  try {
    const view = defaultValue => h('form', null, h(NumberField, { label: '수량', name: 'count', defaultValue, max: '10' }));
    await f.render(view('3'));
    const input = f.node.querySelector('input');
    await act(async () => { setRange(input, '30'); input.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    assert.ok(f.node.querySelector('.idsField-error'));
    await f.render(view('5'));
    await reset(f.node.querySelector('form'));
    assert.equal(input.value, '5');
    assert.equal(f.node.querySelector('.idsField-error'), null);
  } finally { await f.dispose(); }
});

test('controlled Slider and Popover follow their owners while uncontrolled ones keep internal state', async () => {
  const f = fixture(), values = [], requests = [];
  try {
    await f.render(h('div', null,
      h(Slider, { 'aria-label': '고정', value: 40, onValueChange: value => values.push(value) }),
      h(Popover, { trigger: h('button', { type: 'button' }, '고정 팝오버'), open: false, onOpenChange: open => requests.push(open) }, '내용')));
    const slider = f.node.querySelector('input[type=range]'), trigger = f.node.querySelector('[aria-expanded]');
    await act(async () => setRange(slider, '80'));
    assert.deepEqual(values, [80]);
    assert.equal(slider.value, '40');
    await click(trigger);
    assert.deepEqual(requests, [true]);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  } finally { await f.dispose(); }
});

test('Popover and DropdownMenu keep callback refs with cleanup on the cloned trigger', async () => {
  for (const Component of [Popover, DropdownMenu]) {
    const f = fixture(), calls = [];
    const ref = node => { calls.push(node?.textContent ?? null); return () => calls.push('cleanup'); };
    const props = Component === Popover ? {} : { onSelect() {} };
    const child = Component === Popover ? '내용' : h(DropdownMenuItem, { value: 'edit' }, '편집');
    try {
      await f.render(h(Component, { ...props, trigger: h('button', { type: 'button', ref }, '트리거') }, child));
      assert.deepEqual(calls, ['트리거']);
      await f.render(h(Component, { ...props, trigger: h('button', { type: 'button', ref }, '트리거') }, child));
      assert.deepEqual(calls, ['트리거'], 'a stable ref is not detached on rerender');
    } finally { await f.dispose(); }
    assert.deepEqual(calls, ['트리거', 'cleanup']);
  }
});

test('Select, Popover and DropdownMenu close on an outside press and stay open on an inside press', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h(Select, { label: '팀', options: [{ label: '디자인', value: 'design' }] }),
      h(Popover, { trigger: h('button', { type: 'button' }, '팝오버') }, h('p', null, '팝오버 내용')),
      h(DropdownMenu, { trigger: h('button', { type: 'button' }, '메뉴'), onSelect() {} }, h(DropdownMenuItem, { value: 'edit' }, '편집')),
      h('p', { id: 'outside' }, '바깥')));
    const outside = f.node.querySelector('#outside');
    const cases = [
      ['Select', '[role=combobox]', '.idsSelect-popup'],
      ['Popover', '.idsPopover-root > button', '.idsPopover-content'],
      ['DropdownMenu', '[aria-haspopup=menu]', '.idsDropdownMenu-popup'],
    ];
    for (const [name, triggerSelector, popupSelector] of cases) {
      const trigger = f.node.querySelector(triggerSelector);
      await click(trigger);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true', `${name} opens`);
      await pointerDown(f.node.querySelector(popupSelector));
      assert.equal(trigger.getAttribute('aria-expanded'), 'true', `${name} stays open on an inside press`);
      await pointerDown(outside);
      assert.equal(trigger.getAttribute('aria-expanded'), 'false', `${name} closes on an outside press`);
    }
  } finally { await f.dispose(); }
});
