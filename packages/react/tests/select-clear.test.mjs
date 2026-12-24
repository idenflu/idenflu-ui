// Issue #95: Select and SearchSelect clear their selection from the field.
// Issue #92: a clear button that can no longer hold focus hands it to the field control.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { MultiSelect, SearchSelect, Select } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const options = [
  { value:'design', label:'디자인' },
  { value:'development', label:'개발' },
  { value:'operations', label:'운영', disabled:true },
];
const singles = [
  { name:'Select', Component:Select, search:false },
  { name:'SearchSelect', Component:SearchSelect, search:true },
];

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function focus(element) { assert.ok(element); await act(async () => element.focus()); }
async function key(element, value, init = {}) { await act(async () => element.dispatchEvent(new KeyboardEvent('keydown', { key:value, bubbles:true, cancelable:true, ...init }))); }
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const control = node => node.querySelector('[id$="-trigger"]');
const clearButton = node => node.querySelector('.idsSelect-valueClear');
const shown = (node, search) => search ? control(node).value : control(node).querySelector('.idsSelect-valueText').textContent;

for (const { name, Component, search } of singles) {
  test(`${name} keeps the existing field without clearable`, async () => {
    const f = fixture();
    try {
      await f.render(h(Component, { label:'담당 팀', options, defaultValue:'design' }));
      assert.equal(clearButton(f.node), null);
      assert.equal(f.node.querySelector('[clearable]'), null);
    } finally { await f.dispose(); }
  });

  test(`${name} clears an uncontrolled selection once, keeps the list closed and restores the form default`, async () => {
    const f = fixture(), changes = [];
    try {
      await f.render(h('form', null, h(Component, { label:'담당 팀', name:'team', options, defaultValue:'design', clearable:true, onValueChange:value => changes.push(value) })));
      const form = f.node.querySelector('form');
      const clear = clearButton(f.node);
      assert.equal(clear.getAttribute('aria-label'), '담당 팀 선택 지우기');
      assert.equal(clear.type, 'button');
      assert.equal(clear.hidden, false);
      if (search) assert.equal(clear.parentElement, f.node.querySelector('.idsSelect-searchControl'), 'SearchSelect ends its search group with the button');
      else assert.equal(clear.previousElementSibling, control(f.node), 'Select keeps the button outside the trigger button');

      await focus(clear);
      await click(clear);
      assert.deepEqual(changes, ['']);
      assert.equal(new FormData(form).get('team'), '');
      assert.equal(f.node.querySelector('select').value, '');
      assert.equal(clear.hidden, true);
      assert.equal(document.activeElement, control(f.node), 'focus returns to the field control');
      assert.equal(control(f.node).getAttribute('aria-expanded'), 'false', 'restoring focus does not open the list');
      if (search) {
        assert.equal(control(f.node).value, '');
        assert.equal(control(f.node).placeholder, '선택하세요');
      } else {
        assert.equal(shown(f.node, search), '선택하세요');
        assert.equal(control(f.node).getAttribute('aria-label'), '담당 팀: 선택하세요');
      }

      await click(clear);
      assert.deepEqual(changes, [''], 'a hidden button cannot clear again');

      await act(async () => form.reset());
      assert.equal(new FormData(form).get('team'), 'design');
      assert.equal(shown(f.node, search), '디자인');
      assert.equal(clear.hidden, false);
    } finally { await f.dispose(); }
  });

  test(`${name} hides the button for empty, disabled and read-only selections`, async () => {
    const f = fixture(), changes = [];
    try {
      for (const props of [{ defaultValue:'' }, { defaultValue:'design', disabled:true }, { defaultValue:'design', readOnly:true }]) {
        await f.render(h(Component, { key:JSON.stringify(props), label:'담당 팀', options, clearable:true, onValueChange:value => changes.push(value), ...props }));
        const clear = clearButton(f.node);
        assert.equal(clear.hidden, true, JSON.stringify(props));
        await click(clear);
      }
      assert.deepEqual(changes, []);
    } finally { await f.dispose(); }
  });

  test(`${name} clears a controlled value through the parent and leaves focus the parent moved`, async () => {
    const f = fixture(), changes = [];
    const render = (value, onValueChange = next => changes.push(next)) => f.render(h('div', null,
      h(Component, { label:'담당 팀', options, clearable:true, value, onValueChange }),
      h('button', { type:'button', id:'outside' }, '외부 버튼')));
    try {
      await render('design', () => {});
      await focus(clearButton(f.node));
      await click(clearButton(f.node));
      assert.equal(clearButton(f.node).hidden, false, 'a parent that keeps the value keeps the button');
      assert.equal(document.activeElement, clearButton(f.node), 'the button still holds focus');

      // The parent applies the change in the same event.
      function Parent() {
        const [value, setValue] = React.useState('design');
        return h(Component, { label:'담당 팀', options, clearable:true, value, onValueChange:next => { changes.push(next); setValue(next); } });
      }
      await f.render(h(Parent, { key:'parent' }));
      await focus(clearButton(f.node));
      await click(clearButton(f.node));
      assert.deepEqual(changes, ['']);
      assert.equal(clearButton(f.node).hidden, true);
      assert.equal(document.activeElement, control(f.node));

      // Outside changes never move focus, even from the clear button.
      await render('development');
      const outside = f.node.querySelector('#outside');
      await focus(outside);
      await render('');
      assert.equal(document.activeElement, outside);
      await render('design');
      await focus(clearButton(f.node));
      await render('');
      assert.notEqual(document.activeElement, control(f.node));
      assert.deepEqual(changes, ['']);
    } finally { await f.dispose(); }
  });

  test(`${name} clears a required selection like an empty field`, async () => {
    const f = fixture();
    try {
      await f.render(h('form', null, h(Component, { label:'담당 팀', name:'team', options, defaultValue:'design', clearable:true, required:true })));
      const form = f.node.querySelector('form');
      assert.equal(form.checkValidity(), true);
      await click(clearButton(f.node));
      let valid;
      await act(async () => { valid = form.checkValidity(); });
      assert.equal(valid, false);
      assert.equal(f.node.querySelector('.idsField-error').textContent, '항목을 선택해주세요.');
      assert.equal(document.activeElement, control(f.node));
      await act(async () => form.reset());
      assert.equal(form.checkValidity(), true);
      assert.equal(f.node.querySelector('.idsField-error'), null);
    } finally { await f.dispose(); }
  });
}

test('SearchSelect keeps its selection when the search text is cleared, Escape closes or Tab leaves', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(SearchSelect, { label:'담당 팀', name:'team', options, defaultValue:'design', clearable:true, onValueChange:value => changes.push(value) })));
    const form = f.node.querySelector('form');
    const input = control(f.node);
    await focus(input);
    await click(input);
    assert.equal(input.getAttribute('aria-expanded'), 'true');
    assert.equal(input.value, '', 'the open list starts a new search');
    await type(input, '개');
    await type(input, '');
    await key(input, 'Escape');
    assert.equal(input.getAttribute('aria-expanded'), 'false');
    assert.equal(input.value, '디자인');
    await click(input);
    await type(input, '개');
    await key(input, 'Tab');
    assert.equal(input.getAttribute('aria-expanded'), 'false');
    assert.equal(input.value, '디자인');
    assert.deepEqual(changes, []);
    assert.equal(new FormData(form).get('team'), 'design');
    assert.equal(clearButton(f.node).hidden, false);
  } finally { await f.dispose(); }
});

test('SearchSelect clears while its list is open without reselecting the active option', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(SearchSelect, { label:'담당 팀', options, defaultValue:'design', clearable:true, onValueChange:value => changes.push(value) }));
    const input = control(f.node);
    await focus(input);
    await type(input, '디');
    await click(clearButton(f.node));
    assert.deepEqual(changes, ['']);
    assert.equal(document.activeElement, input);
    assert.equal(input.getAttribute('aria-expanded'), 'true');
    assert.equal(input.value, '디', 'the search text belongs to the search, not the selection');
    assert.equal(f.node.querySelector('[role="option"][aria-selected="true"]'), null);
    await key(input, 'ArrowDown');
    await key(input, 'Enter');
    assert.deepEqual(changes, ['', 'design'], 'the next selection still works from the field');
  } finally { await f.dispose(); }
});

for (const presentation of ['default', 'inline']) {
  const clearAll = node => node.querySelector(presentation === 'inline' ? '.idsSelect-inlineClear' : '.idsSelect-clear');

  test(`${presentation} MultiSelect returns focus to the trigger after clearing every value`, async () => {
    const f = fixture(), changes = [];
    try {
      await f.render(h('form', null, h(MultiSelect, { label:'여러 팀', name:'teams', options, presentation, clearable:true, searchable:true, defaultValue:['design', 'development'], onValueChange:value => changes.push(value) })));
      const form = f.node.querySelector('form');
      const trigger = control(f.node);
      await focus(clearAll(f.node));
      await click(clearAll(f.node));
      assert.deepEqual(changes, [[]]);
      assert.deepEqual(new FormData(form).getAll('teams'), []);
      assert.equal(clearAll(f.node).disabled, true);
      assert.equal(document.activeElement, trigger);
      assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'the list does not open by itself');
    } finally { await f.dispose(); }
  });

  test(`${presentation} MultiSelect keeps focus where the user or parent put it`, async () => {
    const f = fixture(), changes = [];
    const render = value => f.render(h('div', null,
      h(MultiSelect, { label:'여러 팀', options, presentation, clearable:true, value, onValueChange:next => changes.push(next) }),
      h('button', { type:'button', id:'outside' }, '외부 버튼')));
    try {
      await render(['design']);
      await focus(clearAll(f.node));
      await click(clearAll(f.node));
      assert.deepEqual(changes, [[]]);
      assert.equal(clearAll(f.node).disabled, false, 'the parent kept the value');
      assert.equal(document.activeElement, clearAll(f.node));
      const outside = f.node.querySelector('#outside');
      await focus(outside);
      await render([]);
      assert.equal(document.activeElement, outside, 'an outside change does not take focus');
      await render(['design']);
      await focus(clearAll(f.node));
      await render([]);
      assert.notEqual(document.activeElement, control(f.node));
    } finally { await f.dispose(); }
  });

  test(`${presentation} MultiSelect keeps the open search focused when clearing with the pointer`, async () => {
    const f = fixture();
    try {
      await f.render(h(MultiSelect, { label:'여러 팀', options, presentation, clearable:true, searchable:true, defaultValue:['design'] }));
      await click(control(f.node));
      const search = f.node.querySelector('.idsSelect-popupInput');
      assert.equal(document.activeElement, search);
      await click(clearAll(f.node));
      assert.equal(document.activeElement, search);
      assert.equal(control(f.node).getAttribute('aria-expanded'), 'true');
    } finally { await f.dispose(); }
  });
}
