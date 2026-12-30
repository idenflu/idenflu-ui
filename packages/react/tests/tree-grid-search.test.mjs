import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #347: rows of every level are searched and show with the ancestors that lead to them.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { LocaleProvider, TreeGrid } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const units = [
  { id: 'hq', name: '본사', head: 30, children: [
    { id: 'hq-dev', name: '개발부', head: 20, children: [{ id: 'hq-dev-web', name: '웹팀', head: 12 }, { id: 'hq-dev-ops', name: '운영팀', head: 8 }] },
    { id: 'hq-law', name: '법무팀', head: 4 },
    { id: 'hq-ops', name: '운영팀', head: 10 },
  ] },
  { id: 'branch', name: '지사', head: 7, children: [{ id: 'branch-ops', name: '운영 팀', head: 5 }, { id: 'branch-sales', name: '영업팀', head: 2 }] },
  { id: 'audit', name: '감사실', head: 6 },
];
const columns = [
  { id: 'name', header: '조직', accessor: row => row.name, cell: row => h('span', { 'data-id': row.id }, row.name) },
  { id: 'head', header: '인원', accessor: row => row.head, sortable: true },
];
const base = { label: '조직', columns, rows: units, getRowId: row => row.id, getChildRows: row => row.children };

async function mount(initial, wrap = element => element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let props = { ...base, ...initial };
  const set = async next => {
    props = { ...props, ...next };
    await act(async () => root.render(wrap(h(TreeGrid, props))));
  };
  await set({});
  const row = id => container.querySelector(`[data-id="${id}"]`)?.closest('tr');
  return {
    container, set, row,
    ids: () => [...container.querySelectorAll('[data-id]')].map(node => node.dataset.id),
    place: id => ['aria-level', 'aria-posinset', 'aria-setsize'].map(name => Number(row(id).getAttribute(name))),
    toggle: id => act(async () => row(id).querySelector('button').click()),
    status: () => container.querySelector('[role="status"]')?.textContent,
    focus: (id, column = 0) => act(async () => row(id).cells[column].focus()),
    key: key => act(async () => document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))),
    at: () => document.activeElement.closest('tr')?.querySelector('[data-id]')?.dataset.id ?? null,
    dispose: async () => { await act(async () => root.unmount()); container.remove(); },
  };
}

test('teams with the same name show with their own path and other branches leave', async () => {
  const view = await mount({ query: '운영팀' });
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-ops', 'hq-ops', 'branch', 'branch-ops']);
  assert.deepEqual(['hq', 'hq-dev', 'hq-dev-ops', 'hq-ops', 'branch', 'branch-ops'].map(view.place), [[1, 1, 2], [2, 1, 2], [3, 1, 1], [2, 2, 2], [1, 2, 2], [2, 1, 1]]);
  assert.equal(view.row('hq').getAttribute('aria-expanded'), 'true');
  assert.equal(view.status(), '검색 결과 3개');
  await view.dispose();
});

test('clearing a search brings back the rows that were open and never reports the opened paths', async () => {
  for (const controlled of [true, false]) {
    const changes = [];
    const view = await mount({ [controlled ? 'expanded' : 'defaultExpanded']: ['branch'], onExpandedChange: ids => changes.push(ids), query: '' });
    const before = view.ids();
    assert.deepEqual(before, ['hq', 'branch', 'branch-ops', 'branch-sales', 'audit']);
    await view.set({ query: '웹' });
    assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-web']);
    // Closed for this text only.
    await view.toggle('hq-dev');
    assert.deepEqual(view.ids(), ['hq', 'hq-dev']);
    await view.set({ query: '운영' });
    assert.ok(view.ids().includes('hq-dev-ops'));
    await view.set({ query: '웹' });
    assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-web']);
    await view.set({ query: '없는 조직' });
    assert.deepEqual(view.ids(), []);
    assert.match(view.container.querySelector('tbody').textContent, /검색 결과가 없습니다/);
    assert.equal(view.status(), '검색 결과가 없습니다.');
    await view.set({ query: '' });
    assert.deepEqual(view.ids(), before);
    assert.deepEqual(changes, []);
    await view.dispose();
  }
});

test('below a row that matches every row stays within reach', async () => {
  const view = await mount({ query: '개발부' });
  assert.deepEqual(view.ids(), ['hq', 'hq-dev'], 'no row below it matches, so it stays closed');
  await view.toggle('hq-dev');
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-web', 'hq-dev-ops']);
  assert.deepEqual(view.place('hq-dev-ops'), [3, 2, 2]);
  await view.dispose();
});

test('texts are searched one by one, without case and spaces', async () => {
  const view = await mount({ query: '20' });
  assert.deepEqual(view.ids(), ['hq', 'hq-dev'], 'every column counts');
  await view.set({ query: '팀8' });
  assert.deepEqual(view.ids(), [], 'two columns are not one text');
  await view.set({ query: 'HQ-LAW', getSearchText: row => [row.id, row.name] });
  assert.deepEqual(view.ids(), ['hq', 'hq-law']);
  await view.set({ query: '20', getSearchText: row => row.name, noResultsMessage: '조직 없음' });
  assert.match(view.container.querySelector('tbody').textContent, /조직 없음/);
  await view.set({ query: '운영', rows: [] });
  assert.match(view.container.querySelector('tbody').textContent, /등록된 데이터가 없습니다/, 'nothing to search is not an empty result');
  await view.dispose();
});

test('a syllable in progress keeps the results of the text before it', async () => {
  const view = await mount({ query: '운' });
  const before = view.ids();
  await view.set({ query: '운ㅇ' });
  assert.deepEqual(view.ids(), before);
  await view.set({ query: '운여' });
  assert.deepEqual(view.ids(), []);
  await view.set({ query: '운영' });
  assert.deepEqual(view.ids(), before);
  await view.set({ query: 'ㅇ' });
  assert.deepEqual(view.ids(), ['hq', 'branch', 'audit'], 'the first letter alone is no search yet');
  await view.dispose();
});

test('sorting orders the results of one parent and the choice of hidden rows stays', async () => {
  const chosen = [];
  const view = await mount({ query: '운영', sort: { columnId: 'head', direction: 'asc' }, selectionMode: 'multiple', defaultSelectedRowIds: ['hq-law'], onSelectedRowIdsChange: ids => chosen.push(ids) });
  assert.deepEqual(view.ids(), ['branch', 'branch-ops', 'hq', 'hq-ops', 'hq-dev', 'hq-dev-ops']);
  assert.deepEqual(view.place('hq-dev'), [2, 2, 2]);
  await act(async () => view.row('hq-ops').querySelector('input').click());
  assert.deepEqual(chosen, [['hq-law', 'hq-ops']]);
  await view.set({ query: '' });
  assert.deepEqual(view.ids(), ['audit', 'branch', 'hq']);
  await view.set({ query: '법무' });
  assert.equal(view.row('hq-law').getAttribute('aria-selected'), 'true');
  await view.dispose();
});

test('the keyboard goes on from the closest row that is left', async () => {
  const view = await mount({ query: '팀', defaultExpanded: ['hq', 'hq-dev'] });
  await view.focus('hq-dev-web', 1);
  await view.set({ query: '법무' });
  assert.equal(view.at(), 'hq');
  await view.key('ArrowDown');
  assert.equal(view.at(), 'hq-law');
  await view.set({ query: '없음' });
  assert.equal(document.activeElement, view.container.firstElementChild, 'the table keeps the focus without rows');
  await view.set({ query: '운영' });
  assert.equal(view.container.querySelectorAll('td[tabindex="0"]').length, 1);
  // Left closes a path the search opened, right opens it again.
  await view.focus('hq-dev');
  await view.key('ArrowLeft');
  assert.ok(!view.ids().includes('hq-dev-ops'));
  await view.key('ArrowRight');
  assert.ok(view.ids().includes('hq-dev-ops'));
  await view.dispose();
});

test('a search loads nothing by itself and filters the rows that arrive', async () => {
  const requests = [];
  const roots = [{ id: 'a', name: '서울' }, { id: 'b', name: '부산' }, { id: 'c', name: '운영 본부' }];
  const loaded = {};
  const props = status => ({
    rows: roots, getChildRows: row => loaded[row.id], getChildRowsStatus: row => roots.includes(row) ? status[row.id] ?? 'idle' : undefined,
    onLoadChildRows: row => requests.push(row.id),
  });
  const view = await mount({ ...props({}), query: '운영', defaultExpanded: [] });
  assert.deepEqual(view.ids(), ['c']);
  assert.deepEqual(requests, []);
  // Children of a hidden branch arrive: only those that match show, with their parent.
  loaded.a = [{ id: 'a1', name: '운영팀' }, { id: 'a2', name: '영업팀' }];
  await view.set(props({ a: 'loaded' }));
  assert.deepEqual(view.ids(), ['a', 'a1', 'c']);
  assert.match(view.status(), /검색 결과 2개/);
  // Known rows of a unit that is to be read again do not start the request.
  await view.set(props({ a: 'idle' }));
  assert.deepEqual(view.ids(), ['a', 'a1', 'c']);
  assert.deepEqual(requests, []);
  assert.equal(view.container.querySelector('[data-status]'), null);
  // Opening a result by hand does.
  await view.toggle('c');
  assert.deepEqual(requests, ['c']);
  await view.dispose();
});

test('the result count follows the language', async () => {
  const view = await mount({ query: '감사' }, element => h(LocaleProvider, { locale: 'en' }, element));
  assert.equal(view.status(), '1 result found.');
  await view.dispose();
});
