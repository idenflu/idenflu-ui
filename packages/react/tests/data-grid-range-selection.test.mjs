// Shift selects or clears every selectable row between the last toggled row and this one.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FocusEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const rows = Array.from({ length:12 }, (_, index) => ({ id:`r${index + 1}`, name:`행 ${index + 1}`, locked:index === 3 }));
const columns = [{ id:'name', header:'이름', accessor:row => row.name, sortable:true }, { id:'memo', header:'메모', accessor:() => '메모', cell:() => h('input', { 'aria-label':'메모' }) }];
async function mount(t, props) {
  const node = document.createElement('div'), changes = [];
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(h(DataGrid, {
    label:'목록', rows, columns, getRowId:row => row.id, getRowLabel:row => row.name, selectable:true, pagination:false,
    isRowSelectable:row => !row.locked, onSelectedRowIdsChange:ids => changes.push(ids), ...props,
  })));
  t.after(async () => { await act(async () => root.unmount()); node.remove(); });
  const row = id => node.querySelector(`tr[data-grid-row-id="${id}"]`);
  const press = async (element, shiftKey) => {
    const down = new MouseEvent('mousedown', { bubbles:true, cancelable:true, shiftKey });
    await act(async () => element.dispatchEvent(down));
    await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true, shiftKey })));
    return down;
  };
  return {
    node, changes, row, press,
    cell:(id, shiftKey = false) => press(row(id).querySelector('td:nth-child(2) span'), shiftKey),
    box:(id, shiftKey = false) => press(row(id).querySelector('input[type=checkbox]'), shiftKey),
    selected:() => [...node.querySelectorAll('tr[data-selected]')].map(item => item.dataset.gridRowId),
    button:name => [...node.querySelectorAll('button')].find(item => (item.getAttribute('aria-label') ?? item.textContent).includes(name)),
  };
}

test('Shift+click on rows and checkboxes covers the rows between, skips locked rows and reports once', async t => {
  const grid = await mount(t);
  await grid.cell('r2');
  const down = await grid.cell('r6', true);
  assert.equal(down.defaultPrevented, true, 'the text selection does not grow over the rows');
  assert.deepEqual(grid.selected(), ['r2', 'r3', 'r5', 'r6']);
  assert.deepEqual(grid.changes, [['r2'], ['r2', 'r3', 'r5', 'r6']]);
  assert.equal(document.activeElement, grid.row('r6').querySelector('input[type=checkbox]'));

  await grid.box('r9', true);
  assert.deepEqual(grid.selected(), ['r2', 'r3', 'r5', 'r6', 'r7', 'r8', 'r9'], 'the next range starts from the last row');
  await grid.box('r5', true);
  assert.deepEqual(grid.selected(), ['r2', 'r3'], 'a selected row clears the range upwards');
});

test('a range follows the sorted order and starts over after selecting many rows at once', async t => {
  const grid = await mount(t, { defaultSort:{ columnId:'name', direction:'desc' } });
  const order = [...grid.node.querySelectorAll('tbody tr')].map(item => item.dataset.gridRowId);
  assert.deepEqual(order.slice(0, 3), ['r12', 'r11', 'r10']);
  await grid.box('r12');
  await grid.box('r10', true);
  assert.deepEqual(grid.selected(), ['r12', 'r11', 'r10']);
  await act(async () => grid.button('선택 해제').click());
  await grid.box('r7', true);
  assert.deepEqual(grid.selected(), ['r7'], 'clearing the selection leaves nothing to start from');
});

test('a range stays on the current page', async t => {
  const grid = await mount(t, { pagination:true, defaultPageSize:5 });
  await grid.box('r2');
  await act(async () => grid.button('다음').click());
  await grid.box('r8', true);
  assert.deepEqual(grid.changes.at(-1), ['r2', 'r8']);
});

test('controls in a row and rows without row selection keep the native Shift press', async t => {
  const grid = await mount(t);
  await grid.box('r1');
  assert.equal((await grid.press(grid.row('r3').querySelector('input[aria-label=메모]'), true)).defaultPrevented, false);
  assert.deepEqual(grid.selected(), ['r1']);
  const boxes = await mount(t, { selectOnRowClick:false });
  await boxes.box('r1');
  assert.equal((await boxes.cell('r3', true)).defaultPrevented, false);
  assert.deepEqual(boxes.selected(), ['r1']);
  await boxes.box('r3', true);
  assert.deepEqual(boxes.selected(), ['r1', 'r2', 'r3']);
});
