import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// A column may sort by another value than the one it shows, searches, filters and exports.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid, createDataGridCsv } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const stages = ['접수','검토','승인'];
const rows = [
  { id:'a', stage:'승인', due:null }, { id:'b', stage:'접수', due:3 }, { id:'c', stage:'검토', due:1 },
  { id:'d', stage:'미정', due:2 }, { id:'e', stage:'접수', due:1 },
];
const columns = [
  { id:'stage', header:'단계', accessor:row => row.stage, filter:'text',
    sortAccessor:row => stages.includes(row.stage) ? stages.indexOf(row.stage) : null },
  { id:'due', header:'기한', accessor:row => row.due },
];

/** Row IDs shown for the props, optionally after pressing the header of the stage column. */
async function shown(props, presses = 0) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  try {
    await act(async () => root.render(h(DataGrid, { label:'요청', rows, columns, pagination:false, getRowId:row => row.id, ...props })));
    for (let index = 0; index < presses; index++) await act(async () => node.querySelector('thead button').click());
    return [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId).join('');
  } finally { await act(async () => root.unmount()); node.remove(); }
}

test('the header sorts by the sort value and keeps blank sort values last', async () => {
  assert.equal(await shown({}, 1), 'becad');
  assert.equal(await shown({}, 2), 'acbed', 'the row without a sort value stays last');
  assert.equal(await shown({}, 3), 'abcde', 'the third press restores the given order');
});

test('ties on the sort value follow the next condition', async () => {
  const sortModel = [{ columnId:'stage', direction:'asc' }, { columnId:'due', direction:'asc' }];
  assert.equal(await shown({ sortModel }), 'ebcad');
});

test('search, filters and files keep using the shown value', async () => {
  assert.equal(await shown({ query:'접수' }), 'be');
  assert.equal(await shown({ query:'0' }), '', 'the sort value is not searched');
  assert.equal(await shown({ filters:{ stage:'미정' } }), 'd');
  assert.equal(createDataGridCsv({ rows:rows.slice(0, 1), columns }).replace(/^\uFEFF/, ''), '단계,기한\r\n승인,\r\n');
});
