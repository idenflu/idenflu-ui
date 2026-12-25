import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// #282: the rows of a page are calculated without React or the DOM, and stay out of the public API.
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/components/data-grid/data-grid-rows.ts', import.meta.url))],
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const grid = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`);

const rows = [
  { id: 'a', name: '김 하나', team: '개발', hours: 10, day: '2026-01-05T09:00:00Z' },
  { id: 'b', name: '이둘', team: '디자인', hours: null, day: '' },
  { id: 'c', name: '박셋', team: '개발', hours: 2, day: '2026.02.10' },
  { id: 'd', name: '최넷', team: '', hours: Number.NaN, day: '20260301' },
  { id: 'e', name: '정다섯', team: '개발', hours: 2, day: 'soon' },
];
const columns = [
  { id: 'name', accessor: row => row.name, filter: 'text' },
  { id: 'team', accessor: row => row.team, filter: 'multi-select', searchAccessor: row => row.team === '개발' ? 'dev' : null },
  { id: 'hours', accessor: row => row.hours, filter: 'number' },
  { id: 'day', accessor: row => row.day, filter: 'date' },
];
const ids = list => list.map(row => row.id).join('');
const filtered = (needle, filters = {}) => ids(grid.filterDataGridRows(rows, columns, needle, filters));
const sorted = (...model) => ids(grid.sortDataGridRows(rows, columns, model.map(([columnId, direction]) => ({ columnId, direction }))));

test('sorting a search result before paging preserves both the full and the current selection scopes', () => {
  const result = grid.filterDataGridRows(rows, columns, 'dev', { team: ['개발'] });
  const ordered = grid.sortDataGridRows(result, columns, [
    { columnId: 'hours', direction: 'asc' },
    { columnId: 'name', direction: 'asc' },
  ]);
  const { page } = grid.resolveDataGridPage(4, ordered.length, 2, true);
  assert.equal(ids(result), 'ace');
  assert.equal(ids(ordered), 'cea');
  const selectable = list => grid.selectableDataGridRowIds(list, row => row.id, row => row.id !== 'c');
  assert.deepEqual(selectable(ordered), ['e', 'a']);
  assert.deepEqual(selectable(grid.sliceDataGridPage(ordered, page, 2)), ['a']);
});

test('search covers every column and the search-only text', () => {
  assert.equal(filtered(''), 'abcde');
  assert.equal(filtered('김하나'), 'a');
  assert.equal(filtered('dev'), 'ace');
  assert.equal(filtered('없음'), '');
});

test('column filters combine, and an incomplete filter does not narrow the rows', () => {
  assert.equal(filtered('', { team: ['개발'], hours: { max: '5' } }), 'ce');
  assert.equal(filtered('', { hours: { min: '3' } }), 'a');
  assert.equal(filtered('', { hours: { min: '-' } }), 'ace');
  assert.equal(filtered('', { day: { min: '2026-01-05', max: '2026-02-10' } }), 'ac');
  assert.equal(filtered('', { name: '  ', team: [], hours: {}, unknown: 'x' }), 'abcde');
});

test('sorting keeps blank values last in both directions and equal rows in their order', () => {
  assert.equal(sorted(['hours', 'asc']), 'ceabd');
  assert.equal(sorted(['hours', 'desc']), 'acebd');
  assert.equal(sorted(['team', 'asc'], ['hours', 'desc']), 'acebd');
  assert.equal(sorted(), 'abcde');
  assert.equal(ids(rows), 'abcde', 'the given rows are not reordered');
});

test('sort criteria drop repeated, unknown and unsortable columns', () => {
  const model = [{ columnId: 'name', direction: 'asc' }, { columnId: 'name', direction: 'desc' }, { columnId: 'gone', direction: 'asc' }, { columnId: 'fixed', direction: 'asc' }, { columnId: 'team', direction: 'up' }];
  assert.deepEqual(grid.resolveDataGridSorting(model, [...columns, { id: 'fixed', sortable: false }]), [model[0]]);
});

test('a page stays inside the result at both edges', () => {
  assert.deepEqual(grid.resolveDataGridPage(3, 247, 10, true), { pageCount: 25, page: 3 });
  assert.deepEqual(grid.resolveDataGridPage(26, 247, 10, true), { pageCount: 25, page: 25 });
  assert.deepEqual(grid.resolveDataGridPage(0, 247, 10, true), { pageCount: 25, page: 1 });
  assert.deepEqual(grid.resolveDataGridPage(2, 0, 10, true), { pageCount: 1, page: 1 });
  assert.deepEqual(grid.resolveDataGridPage(9, 247, 10, false), { pageCount: 1, page: 1 });
  assert.equal(grid.resolveDataGridPageSize(0), 10);
  assert.equal(ids(grid.sliceDataGridPage(rows, 3, 2)), 'e');
});

test('only selectable rows count as selectable', () => {
  assert.deepEqual(grid.selectableDataGridRowIds(rows, row => row.id, row => row.team === '개발'), ['a', 'c', 'e']);
  assert.deepEqual(grid.selectableDataGridRowIds(rows, row => row.id), ['a', 'b', 'c', 'd', 'e']);
});
