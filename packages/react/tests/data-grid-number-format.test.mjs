import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #298, #300: raw values stay raw, and one edit is converted, checked and applied once.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { createDataGridCsv, DataGrid } = await import('../dist/index.js');
const { act } = React;
after(() => dom.window.close());

async function mount(t, props) {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node);
  t.after(async () => { await act(async () => root.unmount()); node.remove(); });
  await act(async () => root.render(React.createElement(DataGrid, { label: '표', getRowId: row => row.id, ...props })));
  const cells = () => [...node.querySelectorAll('tbody td')].map(cell => cell.textContent);
  const open = async label => act(async () => node.querySelector(`[aria-label="${label} 편집"]`).click());
  const input = () => node.querySelector('.idsDataGrid-editor input');
  const type = async value => act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input(), value);
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });
  const press = async key => act(async () => input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
  return { node, cells, open, input, type, press, error: () => node.querySelector('.idsDataGrid-editorError')?.textContent };
}
const amount = { id: 'v', header: '값', accessor: row => row.v, editable: true, editor: 'number' };

test('cells format numbers exactly and leave blanks, other text and exports alone', async t => {
  const values = [1250000, 0, -1234.5, 1.005, -0.4, 1e-7, '9007199254740993.10', null, '', '미정'];
  const rows = values.map((v, index) => ({ id: String(index), v }));
  const column = { ...amount, numberOptions: { grouping: true, decimals: 2, prefix: '₩' } };
  const grid = await mount(t, { rows, columns: [column] });
  assert.deepEqual(grid.cells(), ['₩1,250,000', '₩0', '-₩1,234.5', '₩1.01', '-₩0.4', '₩0', '₩9,007,199,254,740,993.10', '—', '', '미정']);
  assert.equal(createDataGridCsv({ rows: rows.slice(0, 3), columns: [column] }), '\uFEFF값\r\n1250000\r\n0\r\n-1234.5\r\n');
});

test('cell wins over valueFormatter, which wins over numberOptions and skips blanks', async t => {
  const numberOptions = { suffix: '원' }, valueFormatter = value => `약 ${value}`;
  const column = (id, extra) => ({ ...amount, id, ...extra });
  const grid = await mount(t, { rows: [{ id: '1', v: 5 }, { id: '2', v: null }], columns: [
    column('a', { numberOptions, valueFormatter, cell: () => '직접' }), column('b', { numberOptions, valueFormatter }), column('c', { numberOptions }), column('d'),
  ] });
  assert.deepEqual(grid.cells(), ['직접', '약 5', '5원', '5', '직접', '—', '—', '—']);
});

test('a tiny numeric value keeps its significant digits in the cell and editor', async t => {
  const grid = await mount(t, { rows: [{ id: 'A', v: 1.25e-21 }], columns: [{ ...amount, numberOptions: { decimals: 'any' } }], onCellEdit() {} });
  const decimal = '0.' + '0'.repeat(20) + '125';
  assert.deepEqual(grid.cells(), [decimal]);
  await grid.open('A 값');
  assert.equal(grid.input().value, decimal);
});

test('a precise amount is saved without rounding, and an untouched one is never refused', async t => {
  const edits = [];
  const grid = await mount(t, { rows: [{ id: 'A', v: '1234.567' }], columns: [{ ...amount, numberOptions: { grouping: true, decimals: 2, max: '9007199254740993.5' } }], onCellEdit: change => edits.push(change) });
  await grid.open('A 값');
  await grid.press('Enter');
  assert.equal(edits.pop().value, '1234.567', 'an existing column still reports an untouched value');
  await grid.open('A 값');
  await grid.type('9,007,199,254,740,993.51');
  await grid.press('Enter');
  assert.ok(grid.error());
  await grid.type('1.005');
  await grid.press('Enter');
  assert.match(grid.error(), /2자리/);
  await grid.type('9,007,199,254,740,993.49');
  await grid.press('Enter');
  assert.deepEqual(edits.map(change => change.value), ['9007199254740993.49']);
  assert.equal('nextRow' in edits[0], false);
});

test('parser, validation and setter run in order and only for a changed value', async t => {
  const steps = [], row = Object.freeze({ id: 'A', v: 0.56 });
  const column = {
    ...amount, numberOptions: { suffix: '%' }, valueFormatter: value => `${Math.round(value * 100)}%`,
    valueParser: value => { steps.push(`parse ${value}`); return value === '1' ? 'NaN' : String(value / 100); },
    validate: value => { steps.push(`check ${value}`); return value === '0.5' ? '반은 안 됩니다.' : undefined; },
    valueSetter: (current, value) => { steps.push(`set ${value}`); if (value === '0.4') throw new Error('반영할 수 없습니다.'); return { ...current, v: value === '' ? null : Number(value) }; },
  };
  const grid = await mount(t, { rows: [row], columns: [column], onCellEdit: change => steps.push(change) });
  await grid.open('A 값');
  assert.equal(grid.input().value, '56');
  await grid.press('Enter');
  assert.deepEqual(steps.splice(0), ['check 0.56']);
  await grid.open('A 값');
  for (const [value, expected, message] of [
    ['1', ['parse 1'], '올바른 숫자를 입력해주세요.'],
    ['50', ['parse 50', 'check 0.5'], '반은 안 됩니다.'],
    ['40', ['parse 40', 'check 0.4', 'set 0.4'], '반영할 수 없습니다.'],
  ]) {
    await grid.type(value);
    await grid.press('Enter');
    assert.deepEqual(steps.splice(0), expected);
    assert.equal(grid.error(), message);
    assert.equal(grid.input().value, value);
  }
  await grid.type('');
  await grid.press('Enter');
  assert.deepEqual(steps.splice(0), ['check ', 'set ', { row, rowId: 'A', columnId: 'v', value: '', nextRow: { id: 'A', v: null } }]);
  await grid.open('A 값');
  await grid.type('75');
  await grid.press('Escape');
  assert.deepEqual(steps, []);
});

test('filters share grouping, unit and step, and compare raw values', async t => {
  const rows = [{ id: '1', v: 900 }, { id: '2', v: 1250000 }];
  const filter = { filter: 'number', numberOptions: { grouping: true, suffix: '원', min: 1000, step: 1000 } };
  const bound = grid => grid.node.querySelector('.idsDataGrid-numberFilter input');
  const props = { rows, defaultFilters: { v: { min: '500', max: '1000' } } };
  const shared = await mount(t, { ...props, columns: [{ ...amount, ...filter }] });
  assert.equal(shared.node.querySelectorAll('.idsDataGrid-numberFilter input')[1].value, '1,000');
  assert.equal(bound(shared).getAttribute('aria-valuemin'), null, 'the editor minimum does not limit a criterion');
  assert.match(shared.node.querySelector('.idsDataGrid-numberFilter').textContent, /원/);
  assert.deepEqual(shared.cells(), ['900원']);
  const own = await mount(t, { ...props, columns: [{ ...amount, ...filter, filterGrouping: false, valueParser: value => value }] });
  assert.equal(own.node.querySelectorAll('.idsDataGrid-numberFilter input')[1].value, '1000');
  assert.doesNotMatch(own.node.querySelector('.idsDataGrid-numberFilter').textContent, /원/);
});
