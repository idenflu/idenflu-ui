import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { SearchSelect } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const options = [{ value: 'design', label: '디자인' }, { value: 'develop', label: '개발' }, { value: 'sales', label: '영업' }];
async function fixture(props) {
  const node = document.createElement('div'), changes = [];
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(h('form', null, h(SearchSelect, {
    label: '담당 팀', name: 'team', options, placeholder: '팀 검색', onValueChange: value => changes.push(value), ...props,
  }))));
  const input = node.querySelector('input[role="combobox"]');
  return {
    node, input, changes,
    open: () => input.getAttribute('aria-expanded') === 'true',
    focus: () => act(async () => input.focus()),
    click: element => act(async () => element.click()),
    key: name => act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))),
    /** Replaces the selected text, as a key press does in a browser. */
    async replace(text) {
      const { value, selectionStart, selectionEnd } = input;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value.slice(0, selectionStart) + text + value.slice(selectionEnd));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    },
    labels: () => [...node.querySelectorAll('[role="option"] .idsSelect-optionLabel')].map(label => label.textContent),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}

test('focus alone keeps the list closed and the selection readable', async () => {
  const f = await fixture({ defaultValue: 'design' });
  try {
    await f.focus();
    assert.equal(f.open(), false);
    assert.equal(f.input.value, '디자인');
    assert.deepEqual([f.input.selectionStart, f.input.selectionEnd], [0, 3], 'typing replaces the shown label');
  } finally { await f.dispose(); }
});

test('a press, an arrow key and typing open the list', async () => {
  const f = await fixture({ defaultValue: 'design', prefixIcon: h(Icon, { name: 'search' }) });
  try {
    await f.focus();
    for (const open of [() => f.click(f.input), () => f.key('ArrowDown'), () => f.key('ArrowUp'),
      () => f.click(f.node.querySelector('.idsSelect-searchOpen')), () => f.click(f.node.querySelector('.idsSelect-prefixIcon'))]) {
      await open();
      assert.equal(f.open(), true);
      assert.equal(f.input.value, '');
      assert.equal(f.input.placeholder, '디자인', 'the empty search shows what is selected');
      assert.deepEqual(f.labels(), ['디자인', '개발', '영업']);
      assert.equal(document.getElementById(f.input.getAttribute('aria-activedescendant')).getAttribute('aria-selected'), 'true');
      await f.key('Escape');
      assert.equal(f.open(), false);
      assert.equal(f.input.value, '디자인');
      assert.equal(f.input.placeholder, '팀 검색');
    }
    await f.replace('개');
    assert.equal(f.open(), true);
    assert.equal(f.input.value, '개', 'the search does not continue the selected label');
    assert.deepEqual(f.labels(), ['개발']);
    await f.key('Enter');
    assert.deepEqual(f.changes, ['develop']);
    // The next search starts over as well, without another focus move.
    assert.equal(f.input.value, '개발');
    await f.replace('영');
    assert.deepEqual(f.labels(), ['영업']);
  } finally { await f.dispose(); }
});

test('the arrow closes an open list and stays out of the accessibility tree and tab order', async () => {
  const f = await fixture({});
  try {
    const arrow = f.node.querySelector('.idsSelect-searchOpen');
    assert.equal(arrow.getAttribute('aria-hidden'), 'true');
    assert.equal(arrow.matches('button, [tabindex]'), false);
    await f.click(arrow);
    assert.equal(document.activeElement, f.input);
    assert.equal(f.open(), true);
    await f.click(arrow);
    assert.equal(f.open(), false);
    assert.equal(document.activeElement, f.input);
  } finally { await f.dispose(); }
});

test('disabled and read-only fields never open', async () => {
  for (const props of [{ disabled: true }, { readOnly: true }]) {
    const f = await fixture({ defaultValue: 'design', prefixIcon: h(Icon, { name: 'search' }), ...props });
    try {
      for (const element of [f.input, f.node.querySelector('.idsSelect-searchOpen'), f.node.querySelector('.idsSelect-prefixIcon')]) {
        await f.click(element);
        assert.equal(f.open(), false);
      }
      await f.focus();
      await f.key('ArrowDown');
      assert.equal(f.open(), false);
      assert.equal(f.input.value, '디자인');
    } finally { await f.dispose(); }
  }
});
