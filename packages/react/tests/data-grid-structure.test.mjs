import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// #339-#342, #344: merged cells, column groups, totals, row groups and rendered columns share one set of columns.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const source = name => fileURLToPath(new URL(`../src/components/data-grid/${name}`, import.meta.url));
const bundle = await build({
  stdin: { resolveDir: source('.'), contents: `
    export * from './data-grid-column-coordinates'; export * from './data-grid-column-groups';
    export * from './data-grid-cell-spans'; export * from './data-grid-row-groups'; export * from './data-grid-aggregates';
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', external: ['react', 'react-dom', 'react/jsx-runtime'],
});
const { writeFile, rm } = await import('node:fs/promises');
const file = new URL(`./.structure-${process.pid}.mjs`, import.meta.url);
await writeFile(file, bundle.outputFiles[0].contents);
const grid = await import(file.href).finally(() => rm(file));

const place = (columns, width = 100, leading = 0) => grid.placeDataGridColumns(columns, columns.map(() => width), leading);
const ids = text => [...text].map(id => ({ id }));

test('columns take one place each, and empty cells stand for the ones that are not rendered', () => {
  const places = grid.placeDataGridColumns([{ id: 'a', pinned: 'start' }, { id: 'b' }, { id: 'c', pinned: 'end' }], [120, 200, 80], 52);
  assert.deepEqual(places.map(({ region, start, width }) => [region, start, width]), [[0, 52, 120], [1, 172, 200], [2, 372, 80]]);

  const layout = (row, rendered) => grid.placeDataGridCells(row, rendered && new Set(rendered)).map(cell => cell.gap ? `gap${cell.index}x${cell.span}` : `${cell.cell.index}x${cell.cell.span}`).join(' ');
  const single = grid.singleDataGridCells(6);
  assert.equal(layout(single, null), '0x1 1x1 2x1 3x1 4x1 5x1');
  assert.equal(layout(single, [0, 3]), '0x1 gap1x2 3x1 gap4x2');
  assert.equal(layout([{ index: 0, span: 3 }, { index: 3, span: 3 }], [2]), '0x3 gap3x3', 'a merged cell stays whole while one of its columns is rendered');
  assert.equal(layout([{ index: 0, span: 2, keep: true }, ...single.slice(2)], [5]), '0x2 gap2x3 5x1');
  assert.equal(layout([{ index: 0, span: 1 }, { index: 1, span: 1, covered: true }, { index: 2, span: 1 }], [1]), 'gap0x1 gap2x1', 'a covered column is skipped, and the gaps around it stay apart');
});

test('the rendered range covers the viewport and its overscan without growing with the table', () => {
  const range = (places, ...rest) => { const next = grid.resolveDataGridColumnRange(places, ...rest); return next && [next.first, next.last]; };
  const wide = count => place([{ id: 'first', pinned: 'start' }, ...Array.from({ length: count }, (_, index) => ({ id: `c${index}` })), { id: 'last', pinned: 'end' }]);
  assert.deepEqual(range(wide(50), 0, 500, 2), [1, 6]);
  assert.deepEqual(range(wide(50), 2000, 500, 2), [18, 26]);
  assert.deepEqual(range(wide(500), 2000, 500, 2), [18, 26], 'the same width renders the same number of columns');
  assert.deepEqual(range(wide(50), 99999, 500, 2), [48, 50], 'the last scrolling column is reached, and the pinned one is left out');
  assert.deepEqual(range(wide(50), 2000, 500, 0), [20, 24]);
  assert.equal(range(place([{ id: 'only', pinned: 'start' }]), 0, 500, 2), null);

  const places = wide(50), start = grid.resolveDataGridColumnRange(places, 2000, 500, 4);
  assert.equal(grid.resolveDataGridColumnRange(places, 2150, 500, 4, start), start, 'a short move keeps the rendered columns');
  assert.notEqual(grid.resolveDataGridColumnRange(places, 2350, 500, 4, start), start);
});

const cellColumns = [
  { id: 'team', header: '부서', accessor: row => row.team, rowSpan: (a, b) => !a.subtotal && !b.subtotal && a.teamId === b.teamId, colSpan: (row, columnIds) => row.subtotal && columnIds[1] === 'client' ? 2 : 1 },
  { id: 'client', header: '거래처', accessor: row => row.client },
  { id: 'amount', header: '금액', accessor: row => row.amount },
];
const sales = [
  { id: '1', teamId: 'a', team: '영업부', client: '가나상사', amount: 100 },
  { id: '2', teamId: 'a', team: '영업부', client: '다라물산', amount: 200 },
  { id: '3', teamId: 'a', team: '영업부 소계', client: '', amount: 300, subtotal: true },
  { id: '4', teamId: 'b', team: '영업부', client: '마바유통', amount: 50 },
];
const plan = (rows, columns, { editing = false, block } = {}) => {
  const items = grid.listDataGridItems(rows, row => row.id);
  const cells = grid.planDataGridSpans(items, columns, place(columns), editing);
  return items.map((_, index) => index).filter(index => !block || (index >= block.start && index <= block.end))
    .map(index => cells(index, block ?? { start: 0, end: rows.length - 1 }).filter(cell => !cell.covered).map(cell => `${cell.index}:${cell.span}x${cell.rowSpan}${cell.source === index ? '' : `<${cell.source}`}`).join(' '));
};

test('rows and columns merge into rectangles, and stop at a subtotal, another group and the page', () => {
  assert.deepEqual(plan(sales, cellColumns), ['0:1x2 1:1x1 2:1x1', '1:1x1 2:1x1', '0:2x1 2:1x1', '0:1x1 1:1x1 2:1x1']);
  assert.deepEqual(plan(sales.slice(1), cellColumns)[0], '0:1x1 1:1x1 2:1x1', 'a page starts with its own cell');
  const reordered = [cellColumns[0], cellColumns[2], cellColumns[1]];
  assert.equal(plan(sales, reordered)[2], '0:1x1 1:1x1 2:1x1', 'the rule sees which columns follow, so a moved amount is not covered');
});

test('automatic merging ignores separate, blank and whitespace values', () => {
  const values = ['x', 'x', '', '', null, null, ' ', ' ', Number.NaN, Number.NaN, 'y', 'x', 0, 0, '0'];
  const rows = values.map((value, index) => ({ id: String(index), value }));
  const spans = plan(rows, [{ id: 'value', accessor: row => row.value, rowSpan: true }]);
  assert.deepEqual(spans.map((text, index) => text && [index, text]).filter(item => item && item[1] !== '0:1x1'), [[0, '0:1x2'], [12, '0:1x2']]);
  assert.equal(spans.filter(Boolean).length, values.length - 2, 'every other row keeps its own cell');
});

test('wrong and overlapping requests show every value', () => {
  const row = [{ id: '1' }];
  const spans = (requests, pins = {}, options) => plan(row, ['a', 'b', 'c', 'd'].map(id => ({ id, accessor: () => id, colSpan: requests[id], pinned: pins[id], editable: id === 'd' })), options)[0];
  for (const value of [0, -1, 1.5, Number.NaN, Infinity, 5]) assert.equal(spans({ a: value }), '0:1x1 1:1x1 2:1x1 3:1x1', `colSpan ${value}`);
  assert.equal(spans({ a: 2, b: 3 }), '0:2x1 2:1x1 3:1x1', 'the first cell wins');
  assert.equal(spans({ a: 2 }, { a: 'start' }), '0:1x1 1:1x1 2:1x1 3:1x1', 'a pinned edge is not crossed');
  assert.equal(spans({ c: 2 }, { d: 'end' }), '0:1x1 1:1x1 2:1x1 3:1x1');
  assert.equal(spans({ c: 2 }, {}, { editing: true }), '0:1x1 1:1x1 2:1x1 3:1x1', 'an editable value is never covered');
  assert.equal(spans({ c: 2 }), '0:1x1 1:1x1 2:2x1');
  let offered;
  plan(row, ['a', 'b', 'c'].map(id => ({ id, accessor: () => id, pinned: id === 'c' ? 'end' : undefined, colSpan: id === 'a' ? (_, columnIds) => { offered = columnIds; return 1; } : undefined })));
  assert.deepEqual(offered, ['a', 'b']);
});

test('rows of different widths and editable cells never join', () => {
  const rows = [1, 2, 2, 1].map((width, index) => ({ id: String(index), width, team: 'x' }));
  const columns = [{ id: 'a', accessor: row => row.team, rowSpan: true, colSpan: row => row.width }, { id: 'b', accessor: () => 'b' }];
  assert.deepEqual(plan(rows, columns), ['0:1x1 1:1x1', '0:2x2', '', '0:1x1 1:1x1']);
  const editable = [{ id: 'a', accessor: row => row.team, rowSpan: true, editable: row => row.id === '2' }];
  assert.deepEqual(plan(rows, editable, { editing: true }), ['0:1x2', '', '0:1x1', '0:1x1']);
  assert.deepEqual(plan(rows, editable), ['0:1x4', '', '', '']);
});

test('a merged value starts again at the first rendered row and ends with the last one', () => {
  const rows = Array.from({ length: 8 }, (_, index) => ({ id: String(index), team: index < 6 ? 'x' : 'y' }));
  const columns = [{ id: 'team', accessor: row => row.team, rowSpan: true }];
  assert.deepEqual(plan(rows, columns, { block: { start: 3, end: 6 } }), ['0:1x3<0', '', '', '0:1x1']);
  assert.deepEqual(plan(rows, columns, { block: { start: 1, end: 2 } }), ['0:1x2<0', '']);
});

const groups = [
  { id: 'plan', header: '계획', children: ['planCount', 'planAmount'] },
  { id: 'done', header: '실적', children: ['doneCount', 'doneAmount'] },
];
const header = (columns, definition = groups) => grid.resolveDataGridHeaderRows(place(columns), grid.resolveDataGridGroupPaths(definition))
  .map(row => row.filter(cell => !cell.covered).map(cell => `${cell.group ? cell.group.id : columns[cell.index].id}:${cell.span}x${cell.rowSpan}`).join(' '));
const named = (...list) => list.map(id => typeof id === 'string' ? { id } : id);

test('group titles cover neighboring columns of one group on one edge', () => {
  assert.deepEqual(header(named('team', 'planCount', 'planAmount', 'doneCount', 'doneAmount')), ['team:1x2 plan:2x1 done:2x1', 'planCount:1x1 planAmount:1x1 doneCount:1x1 doneAmount:1x1']);
  assert.deepEqual(header(named('team', 'planCount', 'doneCount', 'doneAmount')), ['team:1x2 plan:1x1 done:2x1', 'planCount:1x1 doneCount:1x1 doneAmount:1x1']);
  assert.deepEqual(header(named('team', 'doneCount')), ['team:1x2 done:1x1', 'doneCount:1x1'], 'a group without visible columns has no title');
  assert.deepEqual(header(named('team')), ['team:1x1'], 'one header row is left');
  assert.deepEqual(header(named('planCount', 'team', 'planAmount')), ['plan:1x1 team:1x2 plan:1x1', 'planCount:1x1 planAmount:1x1'], 'another column splits the title');
  assert.deepEqual(header(named({ id: 'planCount', pinned: 'start' }, 'planAmount')), ['plan:1x1 plan:1x1', 'planCount:1x1 planAmount:1x1'], 'a pinned edge splits the title');
});

test('nested groups align the columns on the last row', () => {
  const nested = [{ id: 'year', header: '2026년', children: ['total', { id: 'q1', header: '1분기', children: ['jan', 'feb'] }] }];
  assert.deepEqual(header(named('team', 'total', 'jan', 'feb'), nested), ['team:1x3 year:3x1', 'total:1x2 q1:2x1', 'jan:1x1 feb:1x1']);
  const paths = grid.resolveDataGridGroupPaths(nested);
  assert.deepEqual(grid.nameDataGridColumns([{ id: 'jan', header: '수량' }, { id: 'team', header: '부서' }], paths).map(column => column.header), ['2026년 1분기 수량', '부서']);
  const columns = [{ id: 'jan', header: '수량' }];
  assert.equal(grid.nameDataGridColumns(columns, grid.resolveDataGridGroupPaths([])), columns);
});

const aggregate = (kind, values, column = {}) => grid.aggregateDataGridColumn(kind, { id: 'amount', accessor: row => row.value, ...column }, values.map(value => ({ value })), count => `${count}건`);

test('sums and averages read numbers only, and counts read rows', () => {
  assert.deepEqual(['sum', 'average', 'count'].map(kind => aggregate(kind, [100, 200, null])), ['300', '150', '3건']);
  assert.deepEqual(['sum', 'average', 'count'].map(kind => aggregate(kind, [0, 0, ''])), ['0', '0', '3건'], '0 is a value');
  assert.deepEqual(['sum', 'average', 'count'].map(kind => aggregate(kind, [null, '', ' ', 'n/a', Number.NaN])), [undefined, undefined, '5건']);
  assert.equal(aggregate('sum', ['10', 5]), '15');
  assert.equal(aggregate('sum', [1234567, 0.5], { numberOptions: { grouping: true, suffix: '원' } }), '1,234,567.5원');
  const context = aggregate(value => value, [3, null, 0]);
  assert.deepEqual([context.values, context.rows.length, context.columnId], [[3, 0], 3, 'amount']);
});

test('sums are exact for large integers and decimal fractions', () => {
  assert.equal(aggregate('sum', [Number.MAX_SAFE_INTEGER]), '9007199254740991');
  assert.equal(aggregate('sum', [Number.MAX_SAFE_INTEGER, -1]), '9007199254740990');
  assert.equal(aggregate('sum', [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]), '18014398509481982');
  assert.equal(aggregate('average', [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]), '9007199254740991');
  assert.equal(aggregate('sum', [0.1, 0.2]), '0.3');
  assert.equal(aggregate('sum', [1e-7, 1e21]), '1000000000000000000000.0000001');
  assert.equal(aggregate('sum', [-0.5, 0.5]), '0');
  assert.equal(aggregate('sum', [-0.75, 0.5]), '-0.25');
});

test('averages use the decimals of every value, whatever the order of the rows', () => {
  assert.equal(aggregate('average', [1, 1, 0]), '0.67');
  assert.equal(aggregate('average', [-1, -1, 0]), '-0.67');
  const values = [...Array(1500).fill(1), 0.00001];
  const result = aggregate('average', values);
  assert.equal(aggregate('average', [...values].reverse()), result);
  assert.equal(result, '0.99933', 'the longest value is the last of more than a thousand');
  assert.equal(aggregate('average', [1, 2], { numberOptions: { decimals: 0 } }), '2');
  assert.equal(aggregate('average', [1, 1, 0], { numberOptions: { decimals: 4 } }), '0.6667');
});

test('groups collect separate rows, keep their order and tell equal names apart', () => {
  const columns = [{ id: 'team', accessor: row => row.team }, { id: 'client', accessor: row => row.client }];
  const rows = [['1', '영업부', '가'], ['2', '개발부', '나'], ['3', '영업부', '다'], ['4', '영업부', '가'], ['5', null, '라']].map(([id, team, client]) => ({ id, team, client }));
  const one = grid.groupDataGridRows(rows, columns, { columnIds: ['team', 'missing', 'team'] });
  assert.equal(one.rows.map(row => row.id).join(''), '13425');
  assert.deepEqual([...new Set(one.paths.map(path => path[0]))].map(group => [group.id, group.rows.length, group.labels[0]]), [['["영업부"]', 3, '영업부'], ['["개발부"]', 1, '개발부'], ['[""]', 1, null]]);
  const two = grid.groupDataGridRows(rows, columns, { columnIds: ['team', 'client'] });
  assert.equal(two.rows.map(row => row.id).join(''), '14325');
  assert.deepEqual(two.paths[0].map(group => group.id), ['["영업부"]', '["영업부","가"]']);
  const list = (page, collapsed = []) => grid.listDataGridItems(two.rows.slice(...page), row => row.id, two.paths.slice(...page), new Set(collapsed))
    .map(item => item.group ? `${item.expanded ? '-' : '+'}${item.group.labels.join('/')}:${item.shown}/${item.group.rows.length}` : item.row.id);
  assert.deepEqual(list([0, 2]), ['-영업부:2/3', '-영업부/가:2/2', '1', '4']);
  assert.deepEqual(list([2, 5]), ['-영업부:1/3', '-영업부/다:1/1', '3', '-개발부:1/1', '-개발부/나:1/1', '2', '-:1/1', '-/라:1/1', '5'], 'a page repeats the title of a group it continues');
  assert.deepEqual(list([0, 4], ['["영업부"]', '["개발부","나"]']), ['+영업부:3/3', '-개발부:1/1', '+개발부/나:1/1']);
  const byId = grid.groupDataGridRows([{ team: '영업부', code: 1 }, { team: '영업부', code: 2 }], columns, { columnIds: ['team'], getGroupKey: row => row.code });
  assert.equal(new Set(byId.paths.map(path => path[0])).size, 2);
  assert.equal(grid.groupDataGridRows(rows, columns, { columnIds: [] }), undefined);
});

// ---- the grid

function mount() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const visible = cell => [...cell.childNodes].map(child => child.nodeType === 3 ? child.textContent : child.classList.contains('idsDataGrid-visuallyHidden') || child.getAttribute('aria-hidden') ? '' : child.childNodes.length ? visible(child) : child.textContent).join('');
  return {
    node,
    async render(props) { await act(async () => root.render(h(DataGrid, { label: '정산', getRowId: row => row.id, showColumnVisibility: false, ...props }))); },
    async click(element) { await act(async () => element.click()); },
    body: () => [...node.querySelectorAll('tbody tr')].map(row => [...row.cells].map(cell => `${visible(cell).trim()}${cell.colSpan > 1 ? `>${cell.colSpan}` : ''}${cell.rowSpan > 1 ? `v${cell.rowSpan}` : ''}`).join('|')),
    summary: () => [...node.querySelectorAll('tfoot tr')].map(row => [...row.cells].map(cell => `${visible(cell).trim()}${cell.colSpan > 1 ? `>${cell.colSpan}` : ''}`).join('|')),
    toggle: name => [...node.querySelectorAll('[data-grid-group-toggle]')].find(button => button.textContent === name),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const using = async run => { const view = mount(); try { await run(view); } finally { await view.dispose(); } };

test('without the new options the table keeps its markup', () => using(async view => {
  const columns = [{ id: 'team', header: '부서', accessor: row => row.team, pinned: 'start' }, { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end' }];
  await view.render({ rows: sales, columns, selectable: true });
  const table = view.node.querySelector('table');
  assert.equal(table.tHead.className, 'idsTable-header');
  assert.equal(table.querySelectorAll('[rowspan], [colspan], [aria-colindex], [aria-hidden="true"] td, tfoot, .idsDataGrid-gap, .idsDataGrid-menu').length, 0);
  assert.equal(table.tBodies[0].rows[0].cells.length, 3);
}));

test('merged cells span the body, while selection and the file keep every row', () => using(async view => {
  let ids;
  await view.render({ rows: sales, columns: cellColumns, selectable: true, onSelectedRowIdsChange: next => { ids = next; } });
  assert.deepEqual(view.body(), ['|영업부v2|가나상사|100', '|다라물산|200', '|영업부 소계>2|300', '|영업부|마바유통|50']);
  await view.click(view.node.querySelector('[data-merged="true"] .idsDataGrid-cellContent'));
  assert.equal(ids, undefined, 'a value of two rows does not select the first one');
  await view.click(view.node.querySelectorAll('tbody input[type="checkbox"]')[1]);
  assert.deepEqual(ids, ['2']);
  assert.equal(view.node.querySelector('[data-merged="true"]').dataset.selected, undefined);
  await view.click(view.node.querySelectorAll('tbody input[type="checkbox"]')[0]);
  assert.equal(view.node.querySelector('[data-merged="true"]').dataset.selected, 'true');
  await view.render({ rows: sales, columns: cellColumns, defaultSort: null, sort: { columnId: 'amount', direction: 'asc' } });
  assert.deepEqual(view.body(), ['영업부|마바유통|50', '영업부v2|가나상사|100', '다라물산|200', '영업부 소계>2|300']);
}));

const amounts = [{ id: '1', name: '가', team: '영업부', amount: 100 }, { id: '2', name: '나', team: '개발부', amount: 50 }, { id: '3', name: '다', team: '영업부', amount: 200 }];
const amountColumns = [
  { id: 'team', header: '부서', accessor: row => row.team, filter: 'text' },
  { id: 'name', header: '거래처', accessor: row => row.name },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end' },
];

test('group subtotals follow the filter, and collapsed rows keep their selection', () => using(async view => {
  const rowGrouping = { columnIds: ['team'], aggregates: { amount: 'sum' } };
  const props = { rows: amounts, columns: amountColumns, rowGrouping, selectable: true, defaultSelectedRowIds: ['3'] };
  await view.render(props);
  assert.deepEqual(view.body(), ['|영업부2건>2|300', '|영업부|가|100', '|영업부|다|200', '|개발부1건>2|50', '|개발부|나|50']);
  await view.render({ ...props, filters: { team: '영업' }, query: '다' });
  assert.deepEqual(view.body(), ['|영업부1건>2|200', '|영업부|다|200']);
  await view.render({ ...props, filters: {}, query: '' });
  const toggle = view.toggle('영업부');
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  await act(async () => toggle.focus());
  await view.click(toggle);
  assert.equal(document.activeElement, toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(view.body(), ['|영업부2건>2|300', '|개발부1건>2|50', '|개발부|나|50']);
  assert.match(view.node.querySelector('[role="status"]').textContent, /3개 항목 · 1개 선택됨/);
  await view.click(view.node.querySelector('thead input'));
  await view.click(toggle);
  assert.deepEqual([...view.node.querySelectorAll('tbody input')].map(input => input.checked), [true, true, true], 'the page includes its collapsed rows');
}));

test('a group that a page or a server cuts says which rows it covers', () => using(async view => {
  const rowGrouping = { columnIds: ['team'], aggregates: { amount: 'sum' } };
  await view.render({ rows: amounts, columns: amountColumns, rowGrouping, pageSize: 1, pageSizeOptions: [1] });
  assert.equal(view.body()[0], '영업부2건 · 이 페이지 1건>2|300');
  const request = { query: '', filters: {}, sortModel: [], page: 1, pageSize: 3 };
  await view.render({ rows: amounts, columns: amountColumns, rowGrouping, server: { request, rowCount: 9, onRequestChange() {} } });
  assert.equal(view.body()[0], '영업부이 페이지 2건>2|300');
  await view.render({ rows: amounts, columns: amountColumns, rowGrouping: { ...rowGrouping, getGroupValues: group => group.keys[0] === '영업부' ? { count: 5, values: { amount: '900' } } : { count: 2 } }, server: { request, rowCount: 9, onRequestChange() {} } });
  assert.deepEqual(view.body().filter(row => row.includes('건')), ['영업부5건 · 이 페이지 2건>2|900', '개발부2건 · 이 페이지 1건>2|'], 'missing totals are not guessed');
  assert.equal(view.node.querySelectorAll('tbody [data-grid-group-id]')[1].cells[1].textContent, '—집계 없음');
}));

test('summary rows follow the page, the result and the selection', () => using(async view => {
  const aggregates = { amount: 'sum' };
  const summaryRows = [{ id: 'page', scope: 'page', label: '합계', aggregates }, { id: 'all', label: '합계', aggregates }, { id: 'selected', scope: 'selected', label: '합계', aggregates }];
  const props = { rows: amounts, columns: amountColumns, summaryRows, selectable: true, pageSize: 2, pageSizeOptions: [2] };
  await view.render(props);
  assert.deepEqual(view.summary(), ['|합계 현재 페이지 2건>2|150', '|합계 조회 결과 전체 3건>2|350', '|합계 선택한 행 0건>2|']);
  await view.render({ ...props, query: '다', selectedRowIds: ['1', '3'] });
  assert.deepEqual(view.summary(), ['|합계 현재 페이지 1건>2|200', '|합계 조회 결과 전체 1건>2|200', '|합계 선택한 행 2건>2|300']);
  for (const state of [{ loading: true }, { error: '오류' }, { rows: [] }, { query: '없음' }]) {
    await view.render({ ...props, ...state });
    assert.equal(view.node.querySelector('tfoot'), null, JSON.stringify(state));
  }
}));

test('a server page is never summed up as the whole result', () => using(async view => {
  const server = rowCount => ({ request: { query: '', filters: {}, sortModel: [], page: 1, pageSize: 3 }, rowCount, onRequestChange() {} });
  const row = { id: 'all', label: '합계', aggregates: { amount: 'sum', name: 'count' } };
  await view.render({ rows: amounts, columns: amountColumns, server: server(9), summaryRows: [row, { ...row, id: 'given', values: { amount: '1,250' } }] });
  assert.deepEqual(view.summary(), ['합계 조회 결과 전체 9건|9건|', '합계 조회 결과 전체 9건|9건|1,250']);
  await view.render({ rows: amounts, columns: amountColumns, server: server(3), summaryRows: [row] });
  assert.deepEqual(view.summary(), ['합계 조회 결과 전체 3건|3건|350'], 'a page with every row is the whole result');
}));

test('group titles and column names stand for the same columns', () => using(async view => {
  const columns = [{ id: 'team', header: '부서', accessor: () => 'x' }, ...['plan', 'done'].flatMap(id => [
    { id: `${id}Count`, header: '수량', accessor: () => 1, filter: 'text' }, { id: `${id}Amount`, header: '금액', accessor: () => 2 },
  ])];
  await view.render({ rows: [{ id: '1' }], columns, columnGroups: groups, selectable: true });
  const rows = [...view.node.querySelectorAll('thead tr')].map(row => [...row.cells].map(cell => [cell.querySelector('.idsDataGrid-sort > span')?.textContent ?? cell.textContent, cell.colSpan, cell.rowSpan, cell.scope]));
  assert.deepEqual(rows[0], [['현재 페이지 전체 선택', 1, 2, 'col'], ['부서', 1, 2, 'col'], ['계획', 2, 1, 'colgroup'], ['실적', 2, 1, 'colgroup']]);
  assert.deepEqual(rows[1].map(cell => cell[0]), ['계획 수량', '계획 금액', '실적 수량', '실적 금액']);
  assert.ok(view.node.querySelector('[aria-label="계획 수량 필터"]'));
  assert.equal(view.node.querySelectorAll('thead [aria-label="계획 수량 열 너비"]').length, 1);
}));

test('only columns near the viewport are rendered, at their real positions', () => using(async view => {
  const columns = count => Array.from({ length: count }, (_, index) => ({ id: `c${index}`, header: `열 ${index}`, accessor: () => index, pinned: index === 0 ? 'start' : index === count - 1 ? 'end' : undefined }));
  const measure = async count => {
    await view.render({ rows: [{ id: '1' }], columns: columns(count), virtualizedColumns: true, selectable: true });
    const cells = [...view.node.querySelector('tbody tr').cells], header = [...view.node.querySelector('thead tr').cells];
    assert.equal(cells.reduce((sum, cell) => sum + cell.colSpan, 0), count + 1, 'the cells still cover every column');
    assert.deepEqual(cells.map(cell => cell.getAttribute('aria-colindex')), header.map(cell => cell.getAttribute('aria-colindex')));
    assert.equal(view.node.querySelector('table').getAttribute('aria-colcount'), String(count + 1));
    assert.equal(cells.at(-1).getAttribute('aria-colindex'), String(count + 1));
    return cells.length;
  };
  const small = await measure(40);
  assert.ok(small < 20);
  assert.equal(await measure(200), small);
}));
