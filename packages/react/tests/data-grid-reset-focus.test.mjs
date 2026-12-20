import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #79: a search or condition reset hides the button that was pressed. Focus continues in the
// search field, or in the first column filter or the table when there is no search field, and
// a reset the owner applies later never takes focus back from where the user went.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = async element => { assert.ok(element, 'expected a clickable control'); await act(async () => element.click()); };
const focus = async element => { assert.ok(element, 'expected a focusable control'); await act(async () => element.focus()); };
// Keyboard users focus the button before Enter or Space activates it.
const activate = async element => { await focus(element); await click(element); };
function button(node, name) {
  return [...node.querySelectorAll('button')].find(element => {
    if (element.hasAttribute('aria-label')) return element.getAttribute('aria-label') === name;
    const copy = element.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach(item => item.remove());
    return copy.textContent.trim() === name;
  });
}
const field = (node, name) => [...node.querySelectorAll('input')].find(element => element.getAttribute('aria-label') === name);
const search = node => node.querySelector('.idsDataGrid-search input');
async function type(element, value) {
  assert.ok(element, 'expected an editable control');
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const shown = node => [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);

const columns = [
  { id:'name', header:'이름', accessor:row => row.name, filter:'text' },
  { id:'team', header:'팀', accessor:row => row.team, filter:'text' },
];
const rows = [
  { id:'a', name:'Alpha', team:'디자인' },
  { id:'b', name:'Beta', team:'개발' },
  { id:'c', name:'Gamma', team:'디자인' },
];
const props = { label:'프로젝트 목록', rows, columns, getRowId:row => row.id, getRowLabel:row => row.name };

test('clearing the search returns focus to the search field', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, props));
    await type(search(f.node), 'Alpha');
    assert.deepEqual(shown(f.node), ['a']);
    const clear = button(f.node, '검색 초기화');
    await activate(clear);
    assert.equal(clear.isConnected, false, 'the clear button leaves with the query');
    assert.equal(document.activeElement, search(f.node), 'the next search can be typed at once');
    assert.equal(search(f.node).value, '');
    assert.deepEqual(shown(f.node), ['a', 'b', 'c']);
  } finally { await f.dispose(); }
});

test('the condition reset returns focus to the search field and keeps page, selection and callbacks', async () => {
  const f = fixture(), calls = { query:[], filters:[], selected:[], page:[] };
  try {
    await f.render(h(DataGrid, { ...props, selectable:true, defaultPageSize:2, pageSizeOptions:[2],
      onQueryChange:value => calls.query.push(value), onFiltersChange:value => calls.filters.push(value),
      onSelectedRowIdsChange:value => calls.selected.push(value), onPageChange:value => calls.page.push(value) }));
    await click(f.node.querySelector('tr[data-grid-row-id="a"] input[type="checkbox"]'));
    await click(button(f.node, '2페이지'));
    assert.deepEqual(shown(f.node), ['c']);
    await type(field(f.node, '팀 필터'), '디자인');
    await type(search(f.node), '없는 프로젝트');
    assert.deepEqual(shown(f.node), []);
    const before = Object.fromEntries(Object.entries(calls).map(([name, list]) => [name, list.length]));
    const reset = button(f.node, '조건 초기화');
    await activate(reset);
    assert.equal(reset.isConnected, false);
    assert.equal(document.activeElement, search(f.node));
    assert.equal(search(f.node).value, '');
    assert.equal(field(f.node, '팀 필터').value, '');
    assert.deepEqual(shown(f.node), ['a', 'b'], 'the first page is shown');
    assert.equal(button(f.node, '1페이지').getAttribute('aria-current'), 'page');
    assert.deepEqual(calls.query.slice(before.query), ['']);
    assert.deepEqual(calls.filters.slice(before.filters), [{}]);
    assert.deepEqual(calls.selected.slice(before.selected), [], 'the selection is untouched');
    assert.deepEqual(calls.page.slice(before.page), [], 'the search had already returned to page 1');
    assert.equal(f.node.querySelector('.idsDataGrid-selectionCount').textContent, '1개 선택됨');
  } finally { await f.dispose(); }
});

test('the toolbar filter reset returns focus to the search field', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, props));
    await type(field(f.node, '이름 필터'), 'Al');
    const reset = button(f.node, '필터 초기화');
    await activate(reset);
    assert.equal(reset.isConnected, false);
    assert.equal(document.activeElement, search(f.node));
    assert.equal(field(f.node, '이름 필터').value, '');
  } finally { await f.dispose(); }
});

test('without a search field focus moves to the first column filter', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, { ...props, searchable:false }));
    await type(field(f.node, '팀 필터'), '없는 팀');
    await activate(button(f.node, '조건 초기화'));
    assert.equal(document.activeElement, field(f.node, '이름 필터'));
    assert.deepEqual(shown(f.node), ['a', 'b', 'c']);
    await type(field(f.node, '이름 필터'), 'Be');
    const reset = button(f.node, '필터 초기화');
    await activate(reset);
    assert.equal(reset.isConnected, false);
    assert.equal(document.activeElement, field(f.node, '이름 필터'));
  } finally { await f.dispose(); }
});

test('with neither a search field nor a visible filter focus moves to the table scroll area', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, { ...props, searchable:false, defaultHiddenColumnIds:['team'], defaultFilters:{ team:'없는 팀' },
      columns:[{ id:'name', header:'이름', accessor:row => row.name }, columns[1]] }));
    assert.deepEqual(shown(f.node), []);
    await activate(button(f.node, '조건 초기화'));
    const scroll = f.node.querySelector('.idsDataGrid-scroll');
    assert.equal(document.activeElement, scroll, 'focus stays in the grid instead of the document body');
    assert.equal(scroll.tabIndex, 0, 'the scroll area continues the Tab order');
    assert.deepEqual(shown(f.node), ['a', 'b', 'c']);
  } finally { await f.dispose(); }
});

// The owner keeps the clear button on screen until it applies the reset.
function DeferredGrid({ owner }) {
  const [query, setQuery] = React.useState('Alpha');
  owner.apply = () => setQuery(owner.next);
  return h(DataGrid, { ...props, query, onQueryChange:next => { owner.next = next; } });
}

test('a reset the owner applies later returns focus only while the user stays on the button', async () => {
  for (const move of ['stay', 'focus', 'press']) {
    const f = fixture(), owner = {};
    try {
      await f.render(h(DeferredGrid, { owner }));
      const clear = button(f.node, '검색 초기화'), density = button(f.node, '촘촘한 행 간격');
      await activate(clear);
      assert.equal(owner.next, '');
      assert.equal(document.activeElement, clear, `${move}: nothing moves before the owner applies the reset`);
      if (move === 'focus') await focus(density);
      if (move === 'press') await act(async () => {
        document.body.dispatchEvent(new Event('pointerdown', { bubbles:true }));
        clear.blur();
      });
      await act(async () => owner.apply());
      assert.equal(clear.isConnected, false);
      const expected = { stay:search(f.node), focus:density, press:document.body }[move];
      assert.equal(document.activeElement, expected, `${move}: focus ends where the user left it`);
    } finally { await f.dispose(); }
  }
});

test('a deferred condition reset returns focus to the search field once applied', async () => {
  const f = fixture(), owner = {};
  function Owner() {
    const [query, setQuery] = React.useState('없는 프로젝트');
    owner.apply = () => setQuery('');
    return h(DataGrid, { ...props, query, onQueryChange:() => {} });
  }
  try {
    await f.render(h(Owner));
    const reset = button(f.node, '조건 초기화');
    await activate(reset);
    assert.equal(document.activeElement, reset);
    await act(async () => owner.apply());
    assert.equal(reset.isConnected, false);
    assert.equal(document.activeElement, search(f.node));
  } finally { await f.dispose(); }
});
