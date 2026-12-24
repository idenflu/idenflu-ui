// Issue #91: keys that an input method uses while composing Korean text must not choose options.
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
const { DataGrid, MultiSelect, SearchSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const options = [
  { value:'design', label:'디자인' },
  { value:'development', label:'개발' },
  { value:'marketing', label:'마케팅' },
  { value:'operations', label:'운영', disabled:true },
];
// Chromium reports a composing Enter with isComposing; Safari ends the composition first and sends keyCode 229.
const composing = [
  ['isComposing', { isComposing:true, keyCode:229 }],
  ['keyCode 229', { isComposing:false, keyCode:229 }],
];

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
async function key(element, value, init = {}) {
  const event = new KeyboardEvent('keydown', { key:value, bubbles:true, cancelable:true, ...init });
  for (const property of ['isComposing', 'keyCode']) {
    if (property in init && event[property] !== init[property]) Object.defineProperty(event, property, { value:init[property] });
  }
  await act(async () => element.dispatchEvent(event));
  return event;
}
const activeLabel = input => document.getElementById(input.getAttribute('aria-activedescendant'))?.querySelector('.idsSelect-optionLabel').textContent;

for (const [name, init] of composing) {
  test(`SearchSelect leaves Enter and arrows to the input method (${name})`, async () => {
    const f = fixture(), changes = [];
    try {
      await f.render(h('form', null, h(SearchSelect, { label:'팀 검색', name:'team', options, onValueChange:value => changes.push(value) })));
      const form = f.node.querySelector('form');
      const input = f.node.querySelector('input[role="combobox"]');
      await act(async () => { input.focus(); input.click(); });
      assert.equal(input.getAttribute('aria-expanded'), 'true');
      assert.equal(activeLabel(input), '디자인');

      await key(input, 'ArrowDown', init);
      assert.equal(activeLabel(input), '디자인', 'a composing arrow keeps the active option');
      await key(input, 'ArrowDown');
      assert.equal(activeLabel(input), '개발', 'arrows move again after the composition');

      await type(input, '디자');
      assert.equal(activeLabel(input), '디자인');
      const event = await key(input, 'Enter', init);
      assert.equal(event.defaultPrevented, false, 'the input method keeps its Enter');
      assert.deepEqual(changes, []);
      assert.equal(input.getAttribute('aria-expanded'), 'true');
      assert.equal(input.value, '디자');
      assert.equal(new FormData(form).get('team'), '');

      await key(input, 'Enter');
      assert.deepEqual(changes, ['design'], 'the separate Enter after the composition selects once');
      assert.equal(input.getAttribute('aria-expanded'), 'false');
      assert.equal(input.value, '디자인');
      assert.equal(new FormData(form).get('team'), 'design');
    } finally { await f.dispose(); }
  });
}

for (const presentation of ['default', 'inline']) {
  test(`searchable ${presentation} MultiSelect does not add a result while composing`, async () => {
    const f = fixture(), changes = [];
    try {
      await f.render(h('form', null, h(MultiSelect, {
        label:'여러 팀', name:'teams', options, searchable:true, presentation, clearable:true,
        defaultValue:['development'], onValueChange:value => changes.push(value),
      })));
      const form = f.node.querySelector('form');
      const trigger = f.node.querySelector('[id$="-trigger"]');
      await click(trigger);
      const search = f.node.querySelector('.idsSelect-popupInput');
      assert.equal(document.activeElement, search);

      await type(search, '마케');
      for (const [, init] of composing) {
        await key(search, 'Enter', init);
        await key(search, 'ArrowUp', init);
      }
      assert.deepEqual(changes, []);
      assert.deepEqual(new FormData(form).getAll('teams'), ['development']);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true');
      assert.equal(search.value, '마케');
      assert.equal(activeLabel(search), '마케팅');

      await key(search, 'Enter');
      assert.deepEqual(changes, [['development', 'marketing']]);
      assert.deepEqual(new FormData(form).getAll('teams'), ['development', 'marketing']);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'multiple selection keeps the list open');
      assert.equal(search.value, '마케');
    } finally { await f.dispose(); }
  });
}

test('the searchable multi-select filter of DataGrid ignores a composing Enter', async () => {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node), changes = [];
  const rows = [
    { id:'a', name:'Alpha', team:'design' },
    { id:'b', name:'Beta', team:'dev' },
    { id:'c', name:'Gamma', team:'plan' },
  ];
  const columns = [
    { id:'name', header:'이름', accessor:row => row.name },
    { id:'team', header:'팀', accessor:row => row.team, filter:'multi-select', filterOptions:[{ value:'design', label:'디자인' }, { value:'dev', label:'개발' }, { value:'plan', label:'기획' }] },
  ];
  const names = () => [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.querySelector('td').textContent.trim());
  try {
    await act(async () => root.render(h(DataGrid, { label:'조합 필터', rows, columns, getRowId:row => row.id, pagination:false, onFiltersChange:value => changes.push(value) })));
    const trigger = [...node.querySelectorAll('button[role="combobox"]')].find(element => element.getAttribute('aria-label').startsWith('팀 필터:'));
    await click(trigger);
    const search = node.querySelector('input[aria-label="팀 필터 검색"]');
    await type(search, '기획');
    for (const [, init] of composing) await key(search, 'Enter', init);
    assert.deepEqual(changes, []);
    assert.deepEqual(names(), ['Alpha', 'Beta', 'Gamma']);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await key(search, 'Enter');
    assert.deepEqual(changes, [{ team:['plan'] }]);
    assert.deepEqual(names(), ['Gamma']);
  } finally {
    await act(async () => root.unmount());
    node.remove();
  }
});
