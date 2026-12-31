import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #343: the menu of a column changes the same state as the controls around it, and only once.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const columns = [
  { id: 'item', header: '품목', accessor: row => row.item, filter: 'text', editable: true },
  { id: 'partner', header: '거래처', accessor: row => row.partner, sortable: false },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', resizable: false },
];
const rows = [{ id: '1', item: '프레임', partner: '한빛', amount: 100 }, { id: '2', item: '보드', partner: '서해', amount: 50 }];

function mount() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  let props = { label: '발주', rows, columns, getRowId: row => row.id, columnMenu: true };
  const view = {
    node,
    async render(next = {}) { props = { ...props, ...next }; await act(async () => root.render(h(DataGrid, props))); },
    button: name => node.querySelector(`[aria-label="${name} 열 설정"]`),
    async open(name) {
      if (view.button(name).getAttribute('aria-expanded') !== 'true') await act(async () => view.button(name).click());
      return [...view.button(name).closest('.idsDataGrid-menu').querySelectorAll('[role="menuitem"]')];
    },
    heading: async name => { await view.open(name); return view.button(name).closest('.idsDataGrid-menu').querySelector('.idsDataGrid-menuHeading').textContent; },
    async choose(name, item) {
      const target = (await view.open(name)).find(element => element.textContent === item);
      assert.ok(target, `${name}: ${item}`);
      await act(async () => target.click());
    },
    headers: () => [...node.querySelectorAll('thead tr:first-child th .idsDataGrid-menu button[aria-haspopup]')].map(element => element.getAttribute('aria-label').replace(' 열 설정', '')),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
  return view;
}
const using = async run => { const view = mount(); try { await run(view); } finally { await view.dispose(); } };
const labels = async (view, name) => (await view.open(name)).map(element => element.textContent);
const disabled = async (view, name) => (await view.open(name)).filter(element => element.disabled).map(element => element.textContent);

test('each menu offers what its column can do', () => using(async view => {
  await view.render({ columnMenu: undefined });
  assert.equal(view.node.querySelector('.idsDataGrid-menu'), null, 'the menu is off by default');
  await view.render({ columnMenu: true });
  assert.deepEqual(await labels(view, '품목'), ['오름차순 정렬', '내림차순 정렬', '정렬 해제', '필터 입력으로 이동', '필터 조건 지우기', '앞쪽에 고정', '끝쪽에 고정', '고정 해제', '열 숨기기', '너비 조절선으로 이동', '너비 40px 늘리기', '너비 40px 줄이기', '기본 너비 복원']);
  assert.deepEqual(await disabled(view, '품목'), ['정렬 해제', '필터 조건 지우기', '고정 해제', '기본 너비 복원']);
  assert.equal((await labels(view, '거래처'))[0], '앞쪽에 고정');
  assert.equal((await labels(view, '금액')).at(-1), '열 숨기기');
  assert.equal(await view.heading('품목'), '품목 정렬 안 함 · 너비 160px');
  await view.render({ columnMenu: ['hide', 'sort'], columns: columns.map(column => column.id === 'partner' ? { ...column, columnMenu: false } : column.id === 'amount' ? { ...column, columnMenu: ['pin'] } : column) });
  assert.deepEqual(await labels(view, '품목'), ['오름차순 정렬', '내림차순 정렬', '정렬 해제', '열 숨기기'], 'the order of the actions is fixed');
  assert.equal(view.button('거래처'), null);
  assert.deepEqual(await labels(view, '금액'), ['앞쪽에 고정', '끝쪽에 고정', '고정 해제']);
  await view.render({ columnMenu: ['hide'], columns, showColumnVisibility: false });
  assert.equal(view.node.querySelector('.idsDataGrid-menu'), null, 'a column that could not be shown again is not hidden');
}));

test('sorting and filtering request the server once, and a column keeps its priority', () => using(async view => {
  const requests = [];
  const request = { query: '', filters: { item: '프' }, sortModel: [{ columnId: 'amount', direction: 'asc' }, { columnId: 'item', direction: 'asc' }], page: 2, pageSize: 1 };
  await view.render({ server: { request, rowCount: 2, onRequestChange: next => requests.push(next) } });
  assert.match(await view.heading('품목'), /2순위 오름차순 · 필터 적용 중/);
  await view.choose('품목', '내림차순 정렬');
  assert.deepEqual(requests.map(item => [item.sortModel, item.page]), [[[{ columnId: 'amount', direction: 'asc' }, { columnId: 'item', direction: 'desc' }], 1]]);
  await view.choose('금액', '정렬 해제');
  assert.deepEqual(requests[1].sortModel, [{ columnId: 'item', direction: 'asc' }]);
  await view.choose('품목', '필터 조건 지우기');
  assert.equal(requests.length, 3);
  assert.equal(requests[2].filters.item, '');
}));

test('pinning is managed here, requested, or controlled', () => using(async view => {
  await view.render();
  await view.choose('금액', '앞쪽에 고정');
  assert.deepEqual(view.headers(), ['금액', '품목', '거래처']);
  assert.equal(document.activeElement, view.button('금액'), 'focus follows the moved column');
  assert.deepEqual(await disabled(view, '금액'), ['정렬 해제', '앞쪽에 고정']);
  await view.choose('금액', '고정 해제');
  assert.deepEqual(view.headers(), ['품목', '거래처', '금액']);

  const calls = [];
  const pinned = columns.map(column => column.id === 'item' ? { ...column, pinned: 'start' } : column);
  await view.dispose();
  const other = mount();
  await other.render({ columns: pinned, onPinnedColumnsChange: next => calls.push(next) });
  await other.choose('금액', '끝쪽에 고정');
  assert.deepEqual(calls, [{ item: 'start', amount: 'end' }]);
  assert.equal(other.node.querySelectorAll('thead th[data-pinned]').length, 1, 'the app applies the request');
  await other.render({ pinnedColumns: { amount: 'start' } });
  assert.deepEqual(other.headers(), ['금액', '품목', '거래처'], 'columns outside the list are not pinned');
  await act(async () => other.node.querySelector('[data-grid-columns]').click());
  await act(async () => [...other.node.querySelectorAll('button')].find(button => button.textContent === '기본 열 복원').click());
  assert.deepEqual(calls.at(-1), { item: 'start' }, 'restoring returns to the pins of the first render');
  await other.dispose();
}));

test('hiding hands focus to a neighbor and keeps the last column', () => using(async view => {
  const hidden = [];
  await view.render({ onHiddenColumnIdsChange: ids => hidden.push(ids) });
  await view.choose('거래처', '열 숨기기');
  assert.deepEqual(hidden, [['partner']]);
  assert.equal(document.activeElement, view.button('금액'));
  await view.choose('금액', '열 숨기기');
  assert.equal(document.activeElement, view.button('품목'), 'without a column after it, the one before');
  assert.ok((await disabled(view, '품목')).includes('열 숨기기'));
}));

test('widths use the state of the separator', () => using(async view => {
  const widths = [];
  await view.render({ onColumnWidthsChange: next => widths.push(next) });
  await view.choose('품목', '너비 40px 늘리기');
  await view.choose('품목', '너비 40px 줄이기');
  assert.deepEqual(widths, [{ item: 200 }, { item: 160 }]);
  await view.choose('품목', '기본 너비 복원');
  assert.deepEqual(widths.at(-1), {});
  await view.choose('품목', '너비 조절선으로 이동');
  assert.equal(document.activeElement.getAttribute('aria-label'), '품목 열 너비');
}));

test('the filter row opens for its input, and an unsaved draft stops every change', () => using(async view => {
  await view.render({ showColumnFilterToggle: true, onCellEdit() {} });
  assert.equal(view.node.querySelector('.idsDataGrid-filterRow'), null);
  await view.choose('품목', '필터 입력으로 이동');
  assert.equal(document.activeElement.getAttribute('aria-label'), '품목 필터');

  await act(async () => view.node.querySelector('[data-grid-edit]').click());
  const input = view.node.querySelector('.idsDataGrid-editor input');
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '새 값'); input.dispatchEvent(new Event('input', { bubbles: true })); });
  for (const item of ['오름차순 정렬', '끝쪽에 고정', '열 숨기기']) {
    await view.choose('품목', item);
    assert.equal(view.node.querySelector('.idsDataGrid-editor input').value, '새 값', item);
    assert.equal(document.activeElement, view.node.querySelector('.idsDataGrid-editor input'), item);
  }
  assert.deepEqual(view.headers(), ['품목', '거래처', '금액']);
  assert.equal(view.node.querySelector('th[aria-sort="ascending"]'), null);
}));
