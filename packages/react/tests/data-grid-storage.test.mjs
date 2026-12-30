import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #352: a grid with a storageKey keeps the user's own settings in the browser, and nothing else.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { DataGrid, clearDataGridStorage } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const storage = dom.window.localStorage;
const own = Object.getOwnPropertyDescriptor(dom.window, 'localStorage');
/** Every use of the storage, so a grid that only opens can be shown to write nothing. */
let calls = [];
const record = Object.fromEntries(['getItem', 'setItem', 'removeItem'].map(name => [name, (...args) => { calls.push([name, args[0]]); return storage[name](...args); }]));
const useStorage = get => Object.defineProperty(window, 'localStorage', { configurable: true, get });
beforeEach(() => { storage.clear(); calls = []; useStorage(() => record); });
after(() => own && Object.defineProperty(dom.window, 'localStorage', own));

const PREFIX = 'ids:data-grid:';
const ALL = ['columnWidths', 'columnOrder', 'hiddenColumnIds', 'pinnedColumns', 'density', 'pageSize', 'sortModel', 'rowGrouping'];
const saved = (key = 'orders') => JSON.parse(storage.getItem(PREFIX + key));
const save = (value, key = 'orders') => storage.setItem(PREFIX + key, typeof value === 'string' ? value : JSON.stringify(value));
const writes = () => calls.filter(([name]) => name === 'setItem').map(([, key]) => key);

const rows = Array.from({ length: 30 }, (_, index) => ({ id: `row-${index}`, team: index % 2 ? '영업' : '기획', vendor: `업체${index % 3}`, sum: 100 - index, note: '비공개 메모' }));
const columns = Object.entries({ team: '부서', vendor: '거래처', sum: '금액', note: '메모' }).map(([id, header]) => ({ id, header, width: 120, accessor: row => row[id] }));
const only = (...ids) => ids.map(id => columns.find(column => column.id === id));
const base = { label: '발주', rows, columns, getRowId: row => row.id, columnMenu: true, reorderable: true, storageKey: 'orders' };
const full = {
  columnWidths: { sum: 180 }, columnOrder: ['sum', 'team', 'vendor', 'note'], hiddenColumnIds: ['note'], pinnedColumns: { vendor: 'start' },
  density: 'compact', pageSize: 20, sortModel: [{ columnId: 'vendor', direction: 'desc' }, { columnId: 'sum', direction: 'asc' }],
};

function mount({ strict = false } = {}) {
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  let props = base;
  const all = selector => [...node.querySelectorAll(selector)];
  const view = {
    node,
    async render(next = {}) {
      props = { ...props, ...next };
      const { key, ...rest } = props, grid = h(DataGrid, { key, ...rest });
      await act(async () => root.render(strict ? h(React.StrictMode, null, grid) : grid));
    },
    async click(element, shiftKey = false) {
      assert.ok(element, 'expected a control');
      await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey })));
    },
    button: name => all('button').find(element => (element.getAttribute('aria-label') || element.textContent.trim()) === name),
    async menu(column, item) {
      const button = node.querySelector(`[aria-label="${column} 열 설정"]`);
      if (button.getAttribute('aria-expanded') !== 'true') await view.click(button);
      await view.click([...button.closest('.idsDataGrid-menu').querySelectorAll('[role="menuitem"]')].find(element => element.textContent === item));
    },
    sort: (id, shiftKey) => view.click(node.querySelector(`thead th[data-grid-column="${id}"] .idsDataGrid-sort`), shiftKey),
    compact: () => view.click(view.button('촘촘한 행 간격')),
    async widen(column) {
      await act(async () => node.querySelector(`[role="separator"][aria-label="${column} 열 너비"]`).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })));
    },
    async moveLeft(column) {
      const handle = () => view.button(`${column} 열 이동`);
      await view.click(handle());
      await act(async () => handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })));
      await view.click(handle());
    },
    pageSize: () => all('[role="combobox"]').find(element => element.getAttribute('aria-label')?.startsWith('페이지당 행 수')),
    headers: () => all('thead th[data-grid-column]').map(element => element.dataset.gridColumn),
    width: column => Number(node.querySelector(`[role="separator"][aria-label="${column} 열 너비"]`).getAttribute('aria-valuenow')),
    pinned: id => node.querySelector(`thead th[data-grid-column="${id}"]`).dataset.pinned,
    density: () => node.querySelector('[role="group"][data-density]').dataset.density,
    ids: () => all('tbody tr[data-grid-row-id]').map(element => element.dataset.gridRowId),
    groups: () => all('[data-grid-group-toggle]').map(element => element.textContent.trim()),
    sorted: id => node.querySelector(`thead th[data-grid-column="${id}"]`).getAttribute('aria-sort'),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
  return view;
}
const using = async (run, options) => { const view = mount(options); try { await run(view); } finally { await view.dispose(); } };
/** The rows of a page in the order of the saved criteria: vendor down, then the sum up. */
const sortedIds = count => [...rows].sort((a, b) => b.vendor.localeCompare(a.vendor) || a.sum - b.sum).slice(0, count).map(row => row.id);

test('without a key the storage is never touched', () => using(async view => {
  for (const storageKey of [undefined, '']) {
    calls = [];
    await view.render({ storageKey, persist: ['density'] });
    await view.compact();
    assert.deepEqual(calls, []);
  }
  clearDataGridStorage('');
  assert.equal(storage.length, 0);
}));

test('the changes of the user are saved as settings only and come back in a new grid', async () => {
  await using(async view => {
    await view.render({ selectable: true, defaultSelectedRowIds: ['row-1'], defaultQuery: '비공개', defaultCollapsedGroupIds: ['x'] });
    assert.deepEqual(writes(), [], 'opening a grid writes nothing');
    await view.moveLeft('금액');
    await view.widen('금액');
    await view.menu('거래처', '앞쪽에 고정');
    await view.menu('메모', '열 숨기기');
    await view.compact();
    await view.click(view.pageSize());
    await view.click([...document.querySelectorAll('[role="option"]')].find(element => element.textContent.trim() === '20개'));
    await view.sort('vendor');
    await view.sort('sum', true);
    await view.sort('sum', true);
    await view.render({ rowGrouping: { columnIds: ['vendor', 'team'], aggregates: { sum: 'sum' } } });
    const value = saved();
    assert.deepEqual(Object.keys(value).sort(), [...ALL].sort());
    assert.ok(value.columnWidths.sum > 120);
    assert.deepEqual([value.columnOrder, value.hiddenColumnIds, value.pinnedColumns, value.density, value.pageSize], [['team', 'sum', 'vendor', 'note'], ['note'], { vendor: 'start' }, 'compact', 20]);
    assert.deepEqual(value.sortModel, [{ columnId: 'vendor', direction: 'asc' }, { columnId: 'sum', direction: 'desc' }]);
    assert.deepEqual(value.rowGrouping, { columnIds: ['vendor', 'team'] });
    assert.doesNotMatch(storage.getItem(PREFIX + 'orders'), /비공개|row-|업체|기획|aggregates|collapsed|query/);
    assert.equal(storage.length, 1);
  });
  await using(async view => {
    const { sum } = saved().columnWidths;
    await view.render();
    assert.deepEqual(view.headers(), ['vendor', 'team', 'sum']);
    assert.equal(view.width('금액'), sum);
    assert.equal(view.density(), 'compact');
    assert.deepEqual([view.sorted('vendor'), ...view.groups().slice(0, 2)], ['ascending', '업체0', '업체0 기획']);
    assert.equal(view.pageSize().textContent.includes('20개'), true);
  });
});

for (const strict of [false, true]) test(`restoring applies every setting without a write or a callback${strict ? ' in StrictMode' : ''}`, () => using(async view => {
  save(full);
  const reported = [], report = Object.fromEntries(['onColumnWidthsChange', 'onColumnOrderChange', 'onHiddenColumnIdsChange', 'onDensityChange', 'onPageSizeChange', 'onPageChange', 'onSortModelChange', 'onSortChange'].map(name => [name, () => reported.push(name)]));
  await view.render(report);
  assert.deepEqual(view.headers(), ['vendor', 'sum', 'team']);
  assert.deepEqual([view.width('금액'), view.pinned('vendor'), view.density()], [180, 'start', 'compact']);
  assert.deepEqual(view.ids(), sortedIds(20), 'the page size and the priority of both criteria');
  await view.render({ rows: [...rows] });
  await view.render({ columns: [...columns] });
  assert.deepEqual([reported, writes()], [[], []]);
  await view.compact();
  assert.deepEqual(reported, ['onDensityChange'], 'a change of the user is still reported once');
  assert.deepEqual(saved(), { ...full, density: 'default' });
}, { strict }));

test('persist limits what is restored and what is written', () => using(async view => {
  save(full);
  await view.render({ persist: ['density', 'sortModel'] });
  assert.deepEqual(view.headers(), ['team', 'vendor', 'sum', 'note']);
  assert.equal(view.density(), 'compact');
  assert.deepEqual(view.ids(), sortedIds(10));
  await view.menu('메모', '열 숨기기');
  assert.deepEqual(writes(), [], 'a setting outside the list is not a reason to save');
  await view.compact();
  assert.deepEqual(saved(), { density: 'default', sortModel: full.sortModel });
}));

test('another key starts from its own settings and never receives those of the previous one', () => using(async view => {
  save({ density: 'compact' }, 'user-3');
  await view.render({ storageKey: 'user-1' });
  await view.compact();
  await view.sort('sum');
  const first = storage.getItem(PREFIX + 'user-1');
  await view.render({ storageKey: 'user-2' });
  assert.deepEqual([view.density(), view.sorted('sum'), saved('user-2')], ['default', 'none', null]);
  await view.render({ storageKey: 'user-3' });
  assert.deepEqual([view.density(), view.sorted('sum'), saved('user-3')], ['compact', 'none', { density: 'compact' }]);
  await view.render({ storageKey: 'user-1' });
  assert.deepEqual([view.density(), view.sorted('sum'), storage.getItem(PREFIX + 'user-1')], ['compact', 'ascending', first]);
}));

test('clearing removes one key, and the grid that starts over does not save its defaults', () => using(async view => {
  save(full);
  save(full, 'other');
  storage.setItem('orders', 'a named view');
  await view.render({ key: 1 });
  clearDataGridStorage('orders');
  assert.equal(view.density(), 'compact', 'an open grid stays as it is');
  await view.render({ key: 2 });
  assert.deepEqual([view.density(), view.headers()], ['default', ['team', 'vendor', 'sum', 'note']]);
  assert.deepEqual([saved(), saved('other'), storage.getItem('orders'), writes()], [null, full, 'a named view', []]);
}));

test('restoring the default columns returns to the defaults of the app, not to the saved ones', () => using(async view => {
  save(full);
  await view.render({ defaultHiddenColumnIds: ['team'], defaultColumnOrder: ['note', 'team', 'vendor', 'sum'] });
  await view.click(view.button('표시 열'));
  await view.click(view.button('기본 열 복원'));
  assert.deepEqual(view.headers(), ['note', 'vendor', 'sum']);
  const value = saved();
  assert.deepEqual([value.hiddenColumnIds, value.columnOrder, value.pinnedColumns], [['team'], ['note', 'team', 'vendor', 'sum'], {}]);
  assert.deepEqual([value.density, value.sortModel], ['compact', full.sortModel], 'other settings stay');
}));

test('a value of the app wins, and only what was applied is saved', () => using(async view => {
  save(full);
  const requested = [];
  await view.render({ density: 'default', onDensityChange: next => requested.push(next), sort: null, hiddenColumnIds: [] });
  assert.deepEqual([view.density(), view.sorted('vendor'), view.headers()], ['default', 'none', ['vendor', 'sum', 'team', 'note']]);
  await view.compact();
  assert.deepEqual([requested, view.density(), writes()], [['compact'], 'default', []], 'a refused request is not saved');
  await view.render({ density: 'compact' });
  assert.deepEqual([saved().density, saved().sortModel, saved().hiddenColumnIds], ['compact', [], []]);
}));

test('grouping follows the app, and the last order returns once the app leaves it out', async () => {
  await using(async view => {
    await view.render({ rowGrouping: { columnIds: ['team'] } });
    assert.deepEqual(writes(), [], 'the first grouping is not a change');
    await view.render({ rowGrouping: { columnIds: ['vendor', 'team'], label: 'x' } });
    assert.deepEqual(saved().rowGrouping, { columnIds: ['vendor', 'team'] });
    const count = writes().length;
    await view.render({ rowGrouping: { columnIds: ['vendor', 'team'] } });
    assert.equal(writes().length, count, 'a new object with the same order is not a change');
    await view.render({ rowGrouping: undefined });
    assert.equal(view.groups()[0], '업체0');
  });
  await using(async view => {
    await view.render();
    assert.deepEqual(view.groups().slice(0, 2), ['업체0', '업체0 기획']);
    await view.render({ rowGrouping: { columnIds: ['team'] } });
    assert.equal(view.groups()[0], '기획');
    await view.render({ rowGrouping: { columnIds: [] } });
    assert.deepEqual([view.groups(), saved().rowGrouping], [[], { columnIds: [] }]);
  });
  await using(async view => { await view.render(); assert.deepEqual(view.groups(), []); });
});

test('the criteria of a server request are neither replaced, requested again nor saved', () => using(async view => {
  save(full);
  const requests = [], request = { query: '', filters: {}, page: 2, pageSize: 10, sortModel: [{ columnId: 'team', direction: 'asc' }] };
  await view.render({ rows: rows.slice(0, 10), server: { request, rowCount: 30, onRequestChange: next => requests.push(next) } });
  assert.deepEqual([requests, view.sorted('team'), view.sorted('vendor'), view.density()], [[], 'ascending', 'none', 'compact']);
  await view.sort('sum');
  assert.deepEqual([requests.length, writes()], [1, []]);
  await view.compact();
  assert.deepEqual(Object.keys(saved()).filter(key => key === 'sortModel' || key === 'pageSize'), []);
}));

test('an app that keeps the pins in its columns stays in charge of them', () => using(async view => {
  save(full);
  const requested = [];
  await view.render({ onPinnedColumnsChange: next => requested.push(next) });
  assert.equal(view.pinned('vendor'), undefined, 'saved pins do not override the columns');
  await view.menu('금액', '앞쪽에 고정');
  assert.deepEqual([requested, view.pinned('sum'), writes()], [[{ sum: 'start' }], undefined, []]);
  await view.render({ columns: columns.map(column => column.id === 'sum' ? { ...column, pinned: 'start' } : column) });
  assert.deepEqual([view.pinned('sum'), saved().pinnedColumns], ['start', { sum: 'start' }]);
}));

test('settings reach only the columns that are there, and a new column keeps its default', () => using(async view => {
  save({ ...full, columnOrder: ['vendor', 'sum', 'note'], sortModel: [{ columnId: 'vendor', direction: 'desc' }, { columnId: 'sum', direction: 'asc' }], rowGrouping: { columnIds: ['vendor'] } });
  await view.render({ columns: only('team', 'sum', 'note'), defaultHiddenColumnIds: ['team'] });
  assert.deepEqual(view.headers(), ['sum'], 'no vendor, and team was unknown to the saved settings');
  assert.deepEqual([view.groups(), view.sorted('sum'), view.width('금액')], [[], 'ascending', 180]);
}));

test('saving visibility and pins without the order respects the defaults of future columns', async () => {
  const persist = ['hiddenColumnIds', 'pinnedColumns'];
  const pinnedTeam = {...columns[0], pinned:'start'};
  await using(async view => {
    await view.render({columns:[pinnedTeam, ...only('vendor','sum')], persist});
    await view.menu('거래처', '열 숨기기');
    await view.menu('부서', '고정 해제');
    assert.deepEqual(Object.keys(saved()).sort(), persist);
  });
  await using(async view => {
    const added = {id:'region', header:'지역', accessor:() => '서울', pinned:'end'};
    await view.render({columns:[added, ...only('sum','note','vendor'), pinnedTeam], defaultHiddenColumnIds:['note'], persist});
    assert.deepEqual(view.headers(), ['sum','team','region']);
    assert.equal(view.pinned('team'), undefined);
    assert.equal(view.pinned('region'), 'end');
  });
});

test('broken or partly broken settings fall back to the defaults', async () => {
  const wrong = { columnWidths: { sum: -1, team: 'x' }, columnOrder: 'team', hiddenColumnIds: 3, pinnedColumns: { team: 'middle' }, density: 'tiny', pageSize: 0, sortModel: [null, { columnId: 'sum', direction: 'up' }, { columnId: 7, direction: 'asc' }], rowGrouping: { columnIds: 'team' } };
  for (const value of ['{', 'null', '[]', '3', '"text"', wrong]) await using(async view => {
    save(value);
    await view.render();
    assert.deepEqual([view.headers(), view.density(), view.ids().length, view.sorted('sum'), view.groups()], [['team', 'vendor', 'sum', 'note'], 'default', 10, 'none', []], JSON.stringify(value));
    await view.compact();
    assert.equal(saved().density, 'compact');
  });
});

test('blocked or full storage leaves the settings working for the visit', () => using(async view => {
  useStorage(() => { throw new Error('denied'); });
  await view.render();
  await view.compact();
  assert.equal(view.density(), 'compact');
  assert.doesNotThrow(() => clearDataGridStorage('orders'));
  useStorage(() => ({ getItem: () => null, setItem() { throw new Error('quota'); } }));
  await view.render({ storageKey: 'full' });
  await view.sort('sum');
  assert.equal(view.sorted('sum'), 'ascending');
}));

test('a page from the server hydrates with the defaults and then shows the saved settings', async () => {
  const pages = [], ref = React.createRef(), errors = [];
  const element = h(React.StrictMode, null, h(DataGrid, { ...base, ref, onPageChange: page => pages.push(page) }));
  useStorage(() => { throw new Error('no storage on a server'); });
  const node = document.body.appendChild(document.createElement('div'));
  node.innerHTML = renderToString(element);
  assert.equal(node.querySelector('[data-density]').dataset.density, 'default');
  useStorage(() => record);
  save({ ...full, rowGrouping: { columnIds: ['team'] } });
  let root;
  await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(error) }); });
  try {
    assert.deepEqual(errors, []);
    assert.equal(node.querySelector('[data-density]').dataset.density, 'compact');
    assert.equal(node.querySelector('[data-grid-group-toggle]').textContent.trim(), '영업', 'the group of the first row in the saved order');
    assert.equal(ref.current, node.querySelector('[role="group"][data-density]'));
    assert.deepEqual([pages, writes()], [[], []]);
  } finally { await act(async () => root.unmount()); node.remove(); }
});
