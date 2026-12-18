import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { DropdownMenu, DropdownMenuItem, DropdownMenuDivider } = await import('../dist/index.js');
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
const key = (element, value, init = {}) => act(async () => element.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...init })));
// Browsers activate a focused button from Enter or Space with a click whose detail is 0.
const keyboardActivate = async (element, value) => {
  await key(element, value);
  await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 })));
};
const pointerClick = element => act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })));
const menu = (props = {}, items = [
  h(DropdownMenuItem, { key: 'off', value: 'off', disabled: true }, 'Archive'),
  h(DropdownMenuItem, { key: 'edit', value: 'edit', icon: h('span', null, 'X') }, 'Edit'),
  h(DropdownMenuItem, { key: 'copy', value: 'copy' }, 'Copy'),
  h(DropdownMenuDivider, { key: 'divider' }),
  h(DropdownMenuItem, { key: 'cut', value: 'cut' }, 'Cut'),
  h(DropdownMenuItem, { key: 'export', value: 'export' }, 'Export'),
]) => h(DropdownMenu, { trigger: h('button', { type: 'button' }, '작업'), label: '작업', onSelect() {}, ...props }, ...items);

test('Enter and Space open the menu on its first enabled item; ArrowUp opens on the last', async () => {
  for (const value of ['Enter', ' ']) {
    const f = fixture();
    try {
      await f.render(menu());
      const trigger = f.node.querySelector('[aria-haspopup=menu]');
      trigger.focus();
      await keyboardActivate(trigger, value);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true');
      assert.equal(document.activeElement.textContent, 'XEdit', `${JSON.stringify(value)} focuses the first enabled item`);
      await key(document.activeElement, 'Escape');
      assert.equal(trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(document.activeElement, trigger);
    } finally { await f.dispose(); }
  }
  const f = fixture();
  try {
    await f.render(menu());
    const trigger = f.node.querySelector('[aria-haspopup=menu]');
    trigger.focus();
    await key(trigger, 'ArrowUp');
    assert.equal(document.activeElement.textContent, 'Export');
  } finally { await f.dispose(); }
});

test('a pointer click keeps focus on the trigger and keyboard handlers on the trigger still run', async () => {
  const f = fixture(), keys = [];
  try {
    await f.render(menu({ trigger: h('button', { type: 'button', onKeyDown: event => keys.push(event.key) }, '작업') }));
    const trigger = f.node.querySelector('[aria-haspopup=menu]');
    trigger.focus();
    await pointerClick(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(document.activeElement, trigger);
    await pointerClick(trigger);
    // A Space press that never produced a click does not change how the next pointer click opens.
    await key(trigger, ' ');
    await pointerClick(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(keys, [' ']);
  } finally { await f.dispose(); }
});

test('typeahead moves to the next enabled item that starts with the typed text', async () => {
  const f = fixture();
  try {
    await f.render(menu());
    const trigger = f.node.querySelector('[aria-haspopup=menu]');
    trigger.focus();
    await keyboardActivate(trigger, 'Enter');
    const focused = () => document.activeElement.textContent;
    await key(document.activeElement, 'c');
    assert.equal(focused(), 'Copy');
    await key(document.activeElement, 'c');
    assert.equal(focused(), 'Cut', 'repeating a character cycles through matches');
    await key(document.activeElement, 'c');
    assert.equal(focused(), 'Copy');
    await delay(550);
    await key(document.activeElement, 'C');
    await key(document.activeElement, 'u');
    assert.equal(focused(), 'Cut', 'a longer query matches case-insensitively');
    await delay(550);
    await key(document.activeElement, 'x');
    assert.equal(focused(), 'Cut', 'decorative icon text and unmatched keys do not move focus');
    await delay(550);
    await key(document.activeElement, 'a');
    assert.equal(focused(), 'Cut', 'disabled items are skipped');
    await key(document.activeElement, 'e', { ctrlKey: true });
    assert.equal(focused(), 'Cut', 'shortcuts are not typeahead');
    await delay(550);
    await key(document.activeElement, 'e');
    assert.equal(focused(), 'Export');
    await key(document.activeElement, 'e');
    assert.equal(focused(), 'XEdit');
  } finally { await f.dispose(); }
});

test('an unlabeled menu takes its name from the trigger', async () => {
  const markup = renderToString(menu({ label: undefined }));
  const document = new JSDOM(markup).window.document;
  const trigger = document.querySelector('[aria-haspopup=menu]'), popup = document.querySelector('[role=menu]');
  assert.ok(trigger.id);
  assert.equal(popup.getAttribute('aria-labelledby'), trigger.id);
  assert.equal(popup.hasAttribute('aria-label'), false);

  const custom = new JSDOM(renderToString(menu({ label: undefined, trigger: h('button', { id: 'actions' }, '작업') }))).window.document;
  assert.equal(custom.querySelector('[role=menu]').getAttribute('aria-labelledby'), 'actions');
  const labeled = new JSDOM(renderToString(menu())).window.document;
  assert.equal(labeled.querySelector('[role=menu]').getAttribute('aria-label'), '작업');
  assert.equal(labeled.querySelector('[role=menu]').hasAttribute('aria-labelledby'), false);
  assert.equal(labeled.querySelector('[aria-haspopup=menu]').hasAttribute('id'), false);
});
