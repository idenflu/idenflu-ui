// Issue #93: a searchable MultiSelect selects or deselects only the current search results.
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
const { MultiSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const teams = [
  { value:'design', label:'디자인' }, { value:'development', label:'개발' },
  { value:'marketing', label:'마케팅' }, { value:'operations', label:'운영' },
  { value:'product', label:'프로덕트 기획' }, { value:'research', label:'사용자 리서치' },
  { value:'sales', label:'영업' }, { value:'finance', label:'재무' },
  { value:'people', label:'인사' }, { value:'support', label:'고객 지원' },
];
// '영' matches a disabled option and two enabled ones.
const partial = [
  { value:'development', label:'개발' },
  { value:'operations', label:'운영', disabled:true },
  { value:'sales', label:'영업' },
  { value:'video', label:'영상 제작' },
];

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function focus(element) { assert.ok(element); await act(async () => element.focus()); }
async function key(element, value, init = {}) {
  const event = new KeyboardEvent('keydown', { key:value, bubbles:true, cancelable:true, ...init });
  await act(async () => element.dispatchEvent(event));
  return event;
}
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const trigger = node => node.querySelector('[id$="-trigger"]');
const search = node => node.querySelector('.idsSelect-popupInput');
const bulk = node => node.querySelector('.idsSelect-bulkAction');
const selectedOptions = node => [...node.querySelectorAll('[role="option"][aria-selected="true"]')].map(option => option.textContent);
async function open(node) {
  await click(trigger(node));
  assert.equal(trigger(node).getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement, search(node));
}

for (const presentation of ['default', 'inline']) {
  for (const controlled of [false, true]) {
    test(`${presentation} ${controlled ? 'controlled' : 'uncontrolled'} MultiSelect selects and deselects only the search results`, async () => {
      const f = fixture(), changes = [];
      function Field() {
        const [value, setValue] = React.useState(['development']);
        const props = { label:'여러 팀', name:'teams', options:teams, searchable:true, showSelectAll:true, clearable:true, presentation };
        return controlled
          ? h(MultiSelect, { ...props, value, onValueChange:next => { changes.push(next); setValue(next); } })
          : h(MultiSelect, { ...props, defaultValue:['development'], onValueChange:next => changes.push(next) });
      }
      try {
        await f.render(h('form', null, h(Field)));
        const form = f.node.querySelector('form');
        await open(f.node);
        await type(search(f.node), '영');
        assert.equal(bulk(f.node).textContent, '검색 결과 2개 선택');

        await click(bulk(f.node));
        assert.deepEqual(changes, [['development', 'operations', 'sales']], 'one change adds both results');
        assert.deepEqual(new FormData(form).getAll('teams'), ['development', 'operations', 'sales']);
        assert.deepEqual(selectedOptions(f.node), ['운영', '영업']);
        assert.equal(trigger(f.node).getAttribute('aria-label'), '여러 팀: 개발, 운영, 영업');
        if (presentation === 'inline') {
          assert.deepEqual([...f.node.querySelectorAll('.idsSelect-tag .idsSelect-tagLabel')].map(tag => tag.textContent), ['개발', '운영', '영업']);
        } else {
          assert.equal(trigger(f.node).querySelector('.idsSelect-valueText').textContent, '개발, 운영, 영업');
        }
        assert.equal(bulk(f.node).textContent, '검색 결과 2개 해제');
        assert.equal(search(f.node).value, '영', 'the search text stays for the next query');
        assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'true');
        assert.equal(document.activeElement, search(f.node));

        await click(bulk(f.node));
        assert.deepEqual(changes.at(-1), ['development'], 'deselecting keeps values outside the results');
        assert.equal(changes.length, 2);
        assert.deepEqual(new FormData(form).getAll('teams'), ['development']);
        assert.equal(bulk(f.node).textContent, '검색 결과 2개 선택');

        // Clear all still removes every value, including those outside the search.
        await click(bulk(f.node));
        await click(f.node.querySelector(presentation === 'inline' ? '.idsSelect-inlineClear' : '.idsSelect-clear'));
        assert.deepEqual(changes.at(-1), []);
        assert.deepEqual(new FormData(form).getAll('teams'), []);
      } finally { await f.dispose(); }
    });
  }
}

test('partial, duplicate and disabled values: only enabled results are counted and changed', async () => {
  const f = fixture(), changes = [];
  const render = value => f.render(h(MultiSelect, { label:'담당 팀', options:partial, searchable:true, showSelectAll:true, value, onValueChange:next => changes.push(next) }));
  try {
    await render(['operations', 'sales', 'sales']);
    await open(f.node);
    await type(search(f.node), '영');
    assert.equal(bulk(f.node).textContent, '검색 결과 2개 선택', 'the disabled match is not counted');
    await click(bulk(f.node));
    assert.deepEqual(changes.at(-1), ['operations', 'sales', 'video'], 'adds the missing result once and keeps the disabled value');

    await render(['operations', 'sales', 'video']);
    assert.equal(bulk(f.node).textContent, '검색 결과 2개 해제');
    await click(bulk(f.node));
    assert.deepEqual(changes.at(-1), ['operations'], 'the disabled value is not part of the results');

    await type(search(f.node), '운영');
    assert.equal(bulk(f.node).disabled, true, 'only disabled matches leave nothing to apply');
    assert.equal(bulk(f.node).textContent, '검색 결과 0개 선택');
    await type(search(f.node), '없는 팀');
    assert.equal(bulk(f.node).disabled, true);
    await click(bulk(f.node));
    assert.equal(changes.length, 2);
  } finally { await f.dispose(); }
});

test('an empty search targets every enabled option provided', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(MultiSelect, { label:'담당 팀', options:partial, searchable:true, showSelectAll:true, defaultValue:['development'], onValueChange:next => changes.push(next) }));
    await open(f.node);
    assert.equal(search(f.node).value, '');
    assert.equal(bulk(f.node).textContent, '검색 결과 3개 선택');
    await click(bulk(f.node));
    assert.deepEqual(changes, [['development', 'sales', 'video']]);
    assert.equal(bulk(f.node).textContent, '검색 결과 3개 해제');
  } finally { await f.dispose(); }
});

test('keyboard reaches the bulk action from the search and leaves the list after it', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(MultiSelect, { label:'여러 팀', options:teams, searchable:true, showSelectAll:true, onValueChange:next => changes.push(next) }));
    await open(f.node);
    await type(search(f.node), '영');
    let event = await key(search(f.node), 'Tab');
    assert.equal(event.defaultPrevented, false, 'the browser moves focus to the next control in the list');
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'true');

    // The search clear button follows the search, then the bulk action.
    const clearSearch = f.node.querySelector('.idsSelect-popupSearch button');
    await focus(clearSearch);
    await key(clearSearch, 'Tab');
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'true');

    // Enter and Space activate the native button, which keeps focus and the list.
    await focus(bulk(f.node));
    await click(bulk(f.node));
    assert.deepEqual(changes, [['operations', 'sales']]);
    assert.equal(document.activeElement, bulk(f.node));
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'true');
    assert.equal(search(f.node).value, '영');

    await key(bulk(f.node), 'Tab', { shiftKey:true });
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'true', 'Shift+Tab returns into the list');
    event = await key(bulk(f.node), 'Tab');
    assert.equal(event.defaultPrevented, false);
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'false', 'Tab after the last list control closes it');

    await open(f.node);
    await type(search(f.node), '없는 팀');
    await focus(f.node.querySelector('.idsSelect-popupSearch button'));
    await key(f.node.querySelector('.idsSelect-popupSearch button'), 'Tab');
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'false', 'a disabled bulk action cannot hold the next Tab');
  } finally { await f.dispose(); }
});

test('without the option, without search or while read-only nothing changes in bulk', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(MultiSelect, { label:'여러 팀', options:teams, searchable:true, defaultValue:['development'], onValueChange:next => changes.push(next) }));
    assert.equal(bulk(f.node), null, 'showSelectAll defaults to false');
    await open(f.node);
    await key(search(f.node), 'Tab');
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'false', 'Tab still leaves the list at once');

    await f.render(h(MultiSelect, { key:'plain', label:'여러 팀', options:teams, showSelectAll:true }));
    assert.equal(bulk(f.node), null, 'the action needs the search');

    await f.render(h(MultiSelect, { key:'readonly', label:'여러 팀', options:teams, searchable:true, showSelectAll:true, readOnly:true, defaultValue:['development'], onValueChange:next => changes.push(next) }));
    await click(trigger(f.node));
    assert.equal(trigger(f.node).getAttribute('aria-expanded'), 'false');
    await click(bulk(f.node));
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});
