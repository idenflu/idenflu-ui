import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
// jsdom has no layout. Every element is treated as rendered here.
dom.window.HTMLElement.prototype.getClientRects = function () { return [{}]; };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { Dialog, Drawer, Radio, Button } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
/** Presses Tab on the focused element and reports whether the modal took over the move. */
async function tab(shiftKey = false) {
  let handled;
  await act(async () => {
    handled = !document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key:'Tab', shiftKey, bubbles:true, cancelable:true }));
  });
  return handled;
}
const focus = element => act(async () => element.focus());

/** A modal with one button and a group of three radios at its start or end. */
function modal({ Root = Dialog, place = 'end', checked = null, disabled = [], name = 'option' } = {}) {
  const radios = [0, 1, 2].map(index => h(Radio, {
    key:`radio-${index}`, name, value:String(index), label:`옵션 ${index + 1}`,
    defaultChecked:checked === index, disabled:disabled.includes(index),
  }));
  const action = h(Button, { key:'action' }, '확인');
  return h(Root, { open:true, onOpenChange() {}, 'aria-label':'설정' }, ...(place === 'start' ? [...radios, action] : [action, ...radios]));
}
const controls = node => ({ action:node.querySelector('button'), radios:[...node.querySelectorAll('input[type=radio]')] });

for (const [Root, kind] of [[Dialog, 'Dialog'], [Drawer, 'Drawer']]) {
  test(`${kind}: a radio group at the end is one stop and Tab wraps inside the modal`, async () => {
    const f = fixture();
    try {
      for (const [checked, disabled, forward, backward] of [
        [null, [], 0, 2], [0, [], 0, 0], [2, [], 2, 2], [null, [0], 1, 2], [null, [2], 0, 1],
      ]) {
        const label = `checked ${checked}, disabled ${disabled}`;
        await f.render(h('div', { key:label }, modal({ Root, checked, disabled })));
        const { action, radios } = controls(f.node);
        await focus(action);
        assert.equal(await tab(), true, label);
        assert.equal(document.activeElement, radios[forward], `${label}: Tab enters the group`);
        assert.equal(await tab(), true, label);
        assert.equal(document.activeElement, action, `${label}: Tab from the group wraps to the start`);
        assert.equal(await tab(true), true, label);
        assert.equal(document.activeElement, radios[backward], `${label}: Shift+Tab wraps into the group`);
        assert.equal(await tab(true), true, label);
        assert.equal(document.activeElement, action, `${label}: Shift+Tab leaves the group`);
      }
    } finally { await f.dispose(); }
  });

  test(`${kind}: a radio group at the start is one stop and Shift+Tab wraps inside the modal`, async () => {
    const f = fixture();
    try {
      for (const [checked, forward, backward] of [[null, 0, 2], [0, 0, 0], [2, 2, 2]]) {
        await f.render(h('div', { key:String(checked) }, modal({ Root, place:'start', checked })));
        const { action, radios } = controls(f.node);
        await focus(action);
        await tab();
        assert.equal(document.activeElement, radios[forward], `checked ${checked}: Tab from the last control wraps into the group`);
        await tab(true);
        assert.equal(document.activeElement, action, `checked ${checked}: Shift+Tab from the group wraps to the end`);
        await tab(true);
        assert.equal(document.activeElement, radios[backward], `checked ${checked}: Shift+Tab enters the group`);
      }
    } finally { await f.dispose(); }
  });
}

test('the stop follows the radio chosen with the arrow keys and a group with a disabled checked radio is skipped', async () => {
  const f = fixture();
  try {
    await f.render(modal({ checked:0 }));
    const { action, radios } = controls(f.node);
    await focus(radios[0]);
    // Arrow keys check and focus the next radio natively.
    await act(async () => { radios[1].checked = true; radios[1].focus(); });
    await tab();
    assert.equal(document.activeElement, action);
    await tab(true);
    assert.equal(document.activeElement, radios[1]);

    await f.render(h('div', { key:'skipped' }, modal({ checked:1, disabled:[1] }), h('input', { 'aria-label':'외부' })));
    const skipped = controls(f.node);
    await focus(skipped.action);
    await tab();
    assert.equal(document.activeElement, skipped.action, 'browsers skip a group whose checked radio is disabled');
  } finally { await f.dispose(); }
});

test('without radio groups only the wrap at either end is handled and other moves stay native', async () => {
  const f = fixture();
  try {
    await f.render(h(Dialog, { open:true, onOpenChange() {}, 'aria-label':'확인' },
      h('input', { 'aria-label':'이름' }), h(Radio, { label:'이름 없는 라디오' }), h(Button, null, '취소'), h(Button, null, '저장')));
    const [input] = f.node.querySelectorAll('input');
    const [cancel, save] = f.node.querySelectorAll('button');
    await focus(input);
    assert.equal(await tab(), false, 'a middle Tab is left to the browser');
    assert.equal(await tab(true), true);
    assert.equal(document.activeElement, save);
    assert.equal(await tab(true), false);
    await focus(save);
    assert.equal(await tab(), true);
    assert.equal(document.activeElement, input);
    await focus(cancel);
    assert.equal(await tab(), false);
  } finally { await f.dispose(); }
});
