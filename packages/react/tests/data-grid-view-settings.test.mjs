import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { isSameDataGridView, normalizeDataGridView, pinDataGridColumns } from '../dist/index.js';

// #276: whatever a store returns becomes a view of the columns that exist now.
const columns = [{ id: 'id', pinned: 'start' }, { id: 'partner' }, { id: 'cost' }, { id: 'manage', pinned: 'end' }];
const defaults = { hiddenColumnIds: ['cost'], columnWidths: { partner: 200 }, density: 'compact' };
const initial = { hiddenColumnIds: ['cost'], columnWidths: { partner: 200 }, columnOrder: ['id', 'partner', 'cost', 'manage'], pinnedColumns: { id: 'start', manage: 'end' }, density: 'compact' };

test('missing and corrupt values become the default view', () => {
  for (const saved of [undefined, null, '', 'text', 3, [], ['id'], {}, { hiddenColumnIds: 'cost', columnWidths: [], columnOrder: {}, pinnedColumns: 'id', density: 'huge' }]) {
    assert.deepEqual(normalizeDataGridView(saved, columns, defaults), initial, JSON.stringify(saved));
  }
  assert.deepEqual(normalizeDataGridView(null, columns), { hiddenColumnIds: [], columnWidths: {}, columnOrder: ['id', 'partner', 'cost', 'manage'], pinnedColumns: { id: 'start', manage: 'end' }, density: 'default' });
});

test('invalid entries leave and valid ones stay, once each', () => {
  assert.deepEqual(normalizeDataGridView({
    hiddenColumnIds: ['partner', 'partner', 3, null], columnWidths: { id: 120, partner: 'wide', cost: Number.NaN, manage: -1, gone: 90 },
    columnOrder: ['manage', 'cost', 'cost', {}, 'id', 'partner'], pinnedColumns: { partner: 'start', cost: 'left', id: null }, density: 'default',
  }, columns, defaults), {
    hiddenColumnIds: ['partner'], columnWidths: { id: 120, gone: 90 }, columnOrder: ['manage', 'cost', 'id', 'partner'], pinnedColumns: { partner: 'start' }, density: 'default',
  });
});

test('a removed column keeps its place, and a new one follows the default instead of appearing', () => {
  const saved = { hiddenColumnIds: [], columnWidths: {}, columnOrder: ['gone', 'partner', 'id'], pinnedColumns: { gone: 'end' }, density: 'default' };
  const view = normalizeDataGridView(saved, columns, defaults);
  assert.deepEqual(view.columnOrder, ['gone', 'partner', 'cost', 'manage', 'id']);
  assert.deepEqual(view.hiddenColumnIds, ['cost'], 'the view never saw the column that is hidden by default');
  assert.deepEqual(view.pinnedColumns, { manage: 'end', gone: 'end' }, 'a known column stays released');
  // Once the user showed it and saved, it stays visible.
  assert.deepEqual(normalizeDataGridView({ ...view, hiddenColumnIds: [] }, columns, defaults).hiddenColumnIds, []);
  // Without the permission the app leaves the column out, and no setting brings it back.
  const allowed = columns.filter(column => column.id !== 'cost');
  assert.deepEqual(pinDataGridColumns(allowed, normalizeDataGridView({ ...view, hiddenColumnIds: [], pinnedColumns: { cost: 'start' } }, allowed, defaults).pinnedColumns).map(column => column.id), ['id', 'partner', 'manage']);
});

test('normalizing again changes nothing and leaves its input alone', () => {
  const saved = Object.freeze({ hiddenColumnIds: Object.freeze(['id']), columnOrder: Object.freeze(['cost']) });
  const once = normalizeDataGridView(saved, columns, defaults);
  assert.deepEqual(normalizeDataGridView(JSON.parse(JSON.stringify(once)), columns, defaults), once);
});

test('pins replace those of the columns and keep untouched columns', () => {
  const pinned = pinDataGridColumns(columns, { partner: 'end', manage: 'end' });
  assert.deepEqual(pinned.map(column => column.pinned), [undefined, 'end', undefined, 'end']);
  assert.equal(pinned[2], columns[2]);
  assert.equal(pinned[3], columns[3]);
  assert.equal(pinDataGridColumns([{ id: 'constructor' }], {})[0].pinned, undefined);
});

test('views compare by what they show', () => {
  assert.ok(isSameDataGridView({ ...initial, hiddenColumnIds: ['a', 'b'], columnWidths: { a: 1, b: 2 } }, { ...initial, hiddenColumnIds: ['b', 'a'], columnWidths: { b: 2, a: 1 } }));
  for (const change of [{ hiddenColumnIds: [] }, { columnWidths: { partner: 201 } }, { columnOrder: ['partner', 'id', 'cost', 'manage'] }, { pinnedColumns: {} }, { density: 'default' }]) {
    assert.equal(isSameDataGridView(initial, { ...initial, ...change }), false, JSON.stringify(change));
  }
});

test('the public types cover the new columns, editors, saves and views', () => {
  const file = fileURLToPath(new URL('./data-grid-features.types.tsx', import.meta.url));
  const program = ts.createProgram([file], { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, strict: true, skipLibCheck: true, noEmit: true });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')), []);
});
