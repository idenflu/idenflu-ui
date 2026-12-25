import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #262: the server sends one page and the number of results; the grid only shows and requests.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const first = { query:'', filters:{}, sortModel:[], page:1, pageSize:10 };
const all = Array.from({ length:247 }, (_, index) => ({ id:`r${index + 1}`, name:`주문 ${index + 1}`, team:index % 2 ? '개발' : '운영' }));
const pageOf = ({ page, pageSize }, count = 247) => all.slice(0, count).slice((page - 1) * pageSize, page * pageSize);
const columns = [{ id:'name', header:'이름', accessor:row => row.name, filter:'text' }, { id:'team', header:'팀', accessor:row => row.team }];

/** An app that keeps the request. `answer` turns it into the props of the current result. */
function fixture(initial = first, answer = request => ({ rows:pageOf(request), rowCount:247 }), { strict = false, accept = true } = {}) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node), requests = [];
  function App(props) {
    const [request, setRequest] = React.useState(initial);
    const { rows, rowCount, ...rest } = (props.answer ?? answer)(request);
    return h(DataGrid, { label:'주문', columns, getRowId:row => row.id, getRowLabel:row => row.name, rows, ...rest, ...props.grid,
      server:{ request, rowCount, onRequestChange:next => { requests.push(next); if (accept) setRequest(next); } } });
  }
  return {
    node, requests,
    async render(grid, next) { const app = h(App, { grid, answer:next }); await act(async () => root.render(strict ? h(React.StrictMode, null, app) : app)); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
async function using(f, run) { try { await run(f); } finally { await f.dispose(); } }
const click = async element => { assert.ok(element, 'expected a control'); await act(async () => element.click()); };
const button = (node, name) => [...node.querySelectorAll('button')].find(element => (element.getAttribute('aria-label') || element.textContent.trim()) === name);
const shown = node => [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);
const status = node => node.querySelector('[role="status"]').textContent;
const scope = node => node.querySelector('.idsDataGrid-selectionScope p')?.textContent;
const checkbox = (node, name) => [...node.querySelectorAll('label')].find(element => element.textContent.trim() === name)?.querySelector('input');
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}

for (const strict of [false, true]) test(`page 3 of 247 results shows its own rows and range${strict ? ' in StrictMode' : ''}`, () => using(fixture({ ...first, page:3 }, undefined, { strict }), async f => {
  await f.render();
  assert.deepEqual(shown(f.node), pageOf({ page:3, pageSize:10 }).map(row => row.id));
  assert.equal(status(f.node), '21–30 / 247개 항목');
  assert.equal(f.node.querySelector('.idsDataGrid-heading > span').textContent, '247개 항목');
  assert.equal(f.node.querySelector('[aria-current="page"]').textContent, '3');
  assert.deepEqual(f.requests, [], 'the first render does not request anything');
  await click(button(f.node, '25 페이지') ?? button(f.node, '25페이지'));
  assert.deepEqual(f.requests, [{ ...first, page:25 }]);
  assert.deepEqual(shown(f.node), ['r241','r242','r243','r244','r245','r246','r247']);
  assert.equal(status(f.node), '241–247 / 247개 항목');
  assert.equal(button(f.node, '다음').disabled, true);
}));

test('rows are shown as sent: the grid does not search, filter, sort or split them again', () => using(
  fixture({ query:'서버만 아는 말', filters:{ name:'없는 값' }, sortModel:[{ columnId:'name', direction:'desc' }], page:2, pageSize:2 }, () => ({ rows:all.slice(0, 3), rowCount:9 })),
  async f => {
    await f.render();
    assert.deepEqual(shown(f.node), ['r1','r2','r3']);
    assert.equal(f.node.querySelector('th[aria-sort="descending"]').textContent.includes('이름'), true);
    assert.deepEqual(f.requests, []);
  }));

test('each change of the criteria sends one request with every condition and the first page', () => using(fixture({ ...first, page:3 }), async f => {
  await f.render();
  await type(f.node.querySelector('input[type="search"]'), '주문');
  assert.deepEqual(f.requests.splice(0), [{ ...first, query:'주문' }]);
  await click(button(f.node, '다음'));
  assert.deepEqual(f.requests.splice(0), [{ ...first, query:'주문', page:2 }], 'moving a page keeps the conditions');
  await type(f.node.querySelector('.idsDataGrid-filterRow input'), '1');
  assert.deepEqual(f.requests.splice(0), [{ ...first, query:'주문', filters:{ name:'1' } }]);
  await click(button(f.node, '다음'));
  f.requests.length = 0;
  const sort = f.node.querySelectorAll('.idsDataGrid-sort');
  await click(sort[1]);
  await act(async () => sort[0].dispatchEvent(new MouseEvent('click', { bubbles:true, shiftKey:true })));
  const sorted = { ...first, query:'주문', filters:{ name:'1' }, sortModel:[{ columnId:'team', direction:'asc' }, { columnId:'name', direction:'asc' }] };
  assert.deepEqual(f.requests.splice(0), [{ ...sorted, sortModel:sorted.sortModel.slice(0, 1) }, sorted]);
  await click(button(f.node, '필터 초기화'));
  assert.deepEqual(f.requests.splice(0), [{ ...sorted, filters:{} }]);
}));

test('separate criteria props and their callbacks are not used with a server', () => using(fixture(), async f => {
  const calls = [];
  const log = name => () => calls.push(name);
  await f.render({ query:'다른 값', page:9, pageSize:3, onQueryChange:log('query'), onPageChange:log('page'), onPageSizeChange:log('pageSize'), onSortModelChange:log('sort'), onFiltersChange:log('filters') });
  assert.equal(shown(f.node).length, 10);
  await type(f.node.querySelector('input[type="search"]'), 'a');
  await click(button(f.node, '다음'));
  assert.deepEqual(calls, []);
  assert.equal(f.requests.length, 2);
}));

test('a page that no longer exists requests the last page once, after the answer arrives', () => using(
  fixture({ ...first, page:25 }, undefined, { strict:true }), async f => {
    await f.render({}, request => ({ rows:pageOf(request, 241), rowCount:241 }));
    assert.deepEqual(shown(f.node), ['r241']);
    // The only row of page 25 is deleted and the list is read again.
    await f.render({}, request => ({ rows:[], rowCount:241, loading:request.page === 25 }));
    assert.deepEqual(f.requests, []);
    let pending = true;
    const answer = request => pending && request.page === 24 ? { rows:[], rowCount:240, loading:true } : { rows:pageOf(request, 240), rowCount:240 };
    await f.render({}, answer);
    assert.deepEqual(f.requests, [{ ...first, page:24 }]);
    assert.match(status(f.node), /불러오는 중/);
    pending = false;
    await f.render({}, answer);
    assert.equal(status(f.node), '231–240 / 240개 항목');
    assert.equal(f.requests.length, 1);
  }));

test('an app that ignores the last page is asked once and never sees an empty result', () => using(
  fixture({ ...first, page:9 }, () => ({ rows:[], rowCount:12 }), { accept:false }), async f => {
    await f.render();
    await f.render({ density:'compact' });
    assert.deepEqual(f.requests, [{ ...first, page:2 }]);
    assert.match(status(f.node), /불러오는 중/);
  }));

test('an unknown or zero count never moves the requested page', () => using(fixture({ ...first, page:3 }, () => ({ rows:[], rowCount:0, loading:true })), async f => {
  await f.render();
  await f.render({}, () => ({ rows:[], rowCount:0, error:'조회하지 못했습니다.' }));
  await f.render({}, () => ({ rows:[], rowCount:0 }));
  await f.render({}, () => ({ rows:[], rowCount:12, loading:true }));
  assert.deepEqual(f.requests, []);
}));

test('an empty answer names the conditions, and controls stay usable while loading or failed', () => using(fixture(), async f => {
  await f.render({}, () => ({ rows:[], rowCount:0 }));
  assert.equal(status(f.node), '등록된 데이터가 없습니다.');
  await type(f.node.querySelector('input[type="search"]'), '없는 주문');
  assert.equal(status(f.node), '검색 결과가 없습니다.');
  await click(button(f.node, '조건 초기화'));
  assert.deepEqual(f.requests.at(-1), first);
  for (const state of [{ loading:true }, { error:'조회하지 못했습니다.' }]) {
    await f.render({}, () => ({ rows:[], rowCount:247, ...state }));
    assert.equal(f.node.querySelector('.idsDataGrid-sort').disabled, false);
    assert.equal(button(f.node, '다음').disabled, false);
    f.requests.length = 0;
    await click(button(f.node, '다음'));
    assert.equal(f.requests.length, 1);
  }
}));

test('selection is kept across pages and tells this page from the rest', () => using(fixture(), async f => {
  const changes = [];
  await f.render({ selectable:true, showSelectAllResults:true, onSelectedRowIdsChange:ids => changes.push(ids) });
  await click(checkbox(f.node, '현재 페이지 전체 선택'));
  assert.equal(scope(f.node), '현재 페이지 10건 선택됨');
  assert.equal([...f.node.querySelectorAll('button')].some(element => /전체 \d+건 선택/.test(element.textContent)), false, 'the whole result is not offered');
  await click(button(f.node, '다음'));
  assert.equal(scope(f.node), '현재 페이지 0건, 현재 페이지 밖 10건 선택됨');
  await click(checkbox(f.node, '주문 11 선택'));
  assert.equal(changes.at(-1).length, 11);
  assert.equal(scope(f.node), '현재 페이지 1건, 현재 페이지 밖 10건 선택됨');
  await click(button(f.node, '선택 해제'));
  assert.deepEqual(changes.at(-1), []);
}));

test('only rows of this page are exported, and selected rows elsewhere never export the page', () => using(fixture(), async f => {
  const previous = window.showSaveFilePicker;
  let csv = '';
  window.showSaveFilePicker = async () => ({ createWritable:async () => ({ write:async blob => { csv = await blob.text(); }, close:async () => {} }) });
  const names = () => csv.trimEnd().split('\r\n').slice(1).map(line => line.split(',')[0]);
  try {
    await f.render({ selectable:true, exportable:true });
    assert.equal(button(f.node, 'CSV 내보내기'), undefined);
    await click(checkbox(f.node, '주문 2 선택'));
    await click(button(f.node, '현재 페이지에서 선택한 행 CSV 내보내기'));
    assert.deepEqual(names(), ['주문 2']);
    await click(button(f.node, '현재 페이지 CSV 내보내기'));
    assert.equal(names().length, 10);
    await click(button(f.node, '다음'));
    csv = '';
    const selected = button(f.node, '현재 페이지에서 선택한 행 CSV 내보내기');
    assert.equal(selected.disabled, true);
    await click(selected);
    assert.equal(csv, '');
  } finally { window.showSaveFilePicker = previous; }
}));

test('footer and toolbar slots receive the server count and the rows of this page', () => using(fixture({ ...first, page:3 }), async f => {
  let footer;
  await f.render({ selectable:true, defaultSelectedRowIds:['r1','r21'], footer:context => { footer = context; return null; } });
  assert.deepEqual([footer.totalCount, footer.filteredCount, footer.pageCount, footer.page, footer.selectedCount], [247, 247, 25, 3, 2]);
  assert.equal(footer.filteredRows.length, 10);
  assert.deepEqual(footer.selectedRows.map(row => row.id), ['r21']);
}));

test('filters applied by the server stay visible behind the filter toggle, and hiding them clears them', () => using(
  fixture({ ...first, filters:{ name:'1' } }), async f => {
    await f.render({ showColumnFilterToggle:true });
    const toggle = button(f.node, '컬럼 필터');
    assert.equal(toggle.getAttribute('aria-pressed'), 'true');
    await click(toggle);
    assert.deepEqual(f.requests, [first]);
    assert.equal(button(f.node, '컬럼 필터').getAttribute('aria-pressed'), 'false');
  }));

test('a count that is not a number of rows never asks for a page', () => using(
  fixture({ ...first, page:3 }, () => ({ rows:[], rowCount:Infinity })), async f => {
    for (const rowCount of [Infinity, Number.NaN, -4]) await f.render({}, () => ({ rows:[], rowCount }));
    assert.deepEqual(f.requests, []);
    assert.match(status(f.node), /표시할|없습니다/);
  }));
