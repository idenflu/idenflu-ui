import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #165: null, undefined, empty text and NaN are blank values that sort last in both directions.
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

/** Row IDs shown for the values, sorted by the given model. */
async function sorted(rows, sortModel) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  try {
    await act(async () => root.render(h(DataGrid, {
      label:'달성률', rows, pagination:false, getRowId:row => row.id, sortModel,
      columns:[{ id:'value', header:'값', accessor:row => row.value, cell:row => String(row.value) }, { id:'name', header:'이름', accessor:row => row.name }],
    })));
    return [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);
  } finally { await act(async () => root.unmount()); node.remove(); }
}
const rowsOf = values => values.map((value, index) => ({ id:`${index}:${value === '' ? 'empty' : value}`, value }));
const by = (columnId, direction) => ({ columnId, direction });

test('numbers mixed with values that cannot be calculated keep their order', async () => {
  const rows = rowsOf([3, NaN, 0, 1, 5, NaN, 2, 4, null, undefined, '', -Infinity, Infinity]);
  const blank = ['1:NaN','5:NaN','8:null','9:undefined','10:empty'];
  assert.deepEqual(await sorted(rows, [by('value','asc')]), ['11:-Infinity','2:0','3:1','6:2','0:3','7:4','4:5','12:Infinity', ...blank]);
  assert.deepEqual(await sorted(rows, [by('value','desc')]), ['12:Infinity','4:5','7:4','0:3','6:2','3:1','2:0','11:-Infinity', ...blank]);
});

test('empty text follows every other text in both directions', async () => {
  const rows = rowsOf(['', '나', '가', null, '다', ' ']);
  assert.deepEqual(await sorted(rows, [by('value','asc')]), ['5: ','2:가','1:나','4:다','0:empty','3:null']);
  assert.deepEqual(await sorted(rows, [by('value','desc')]), ['4:다','1:나','2:가','5: ','0:empty','3:null']);
});

test('blank values are equal, so the next condition orders them', async () => {
  const rows = [
    { id:'a', value:NaN, name:'다' }, { id:'b', value:1, name:'가' }, { id:'c', value:null, name:'가' },
    { id:'d', value:'', name:'나' }, { id:'e', value:Infinity, name:'나' }, { id:'f', value:Infinity, name:'가' },
  ];
  assert.deepEqual(await sorted(rows, [by('value','asc'), by('name','asc')]), ['b','f','e','c','d','a']);
  assert.deepEqual(await sorted(rows, [by('value','desc'), by('name','desc')]), ['e','f','b','a','d','c']);
});
