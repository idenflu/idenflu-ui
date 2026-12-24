import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid, Table, TableBody, TableCell, TableContainer, TableRow } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

// #201: tests/table-lines.spec.js checks the painted lines. These checks keep the options apart
// from each other and off the DOM without a browser.
async function render(element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(element));
  return { node, async dispose() { await act(async () => root.unmount()); node.remove(); } };
}
const combinations = [{}, {showColumnDividers:true}, {showSideBorders:true}, {showColumnDividers:true, showSideBorders:true}];
const body = h(TableBody, null, h(TableRow, null, h(TableCell, null, '이름'), h(TableCell, null, '예산')));
const has = (element, name) => element.classList.contains(name);

test('Table marks each line option on the table in every scroll layout', async () => {
  for (const lines of combinations) for (const [layout, element] of Object.entries({
    standalone: h(Table, lines, body),
    capped: h(Table, {...lines, maxHeight:120}, body),
    container: h(TableContainer, {label:'예산'}, h(Table, lines, body)),
    'capped in a container': h(TableContainer, {label:'예산'}, h(Table, {...lines, maxHeight:120}, body)),
  })) {
    const view = await render(element);
    try {
      const table = view.node.querySelector('table');
      const name = `${layout} ${JSON.stringify(lines)}`;
      assert.equal(has(table, 'idsTable-columnDividers'), !!lines.showColumnDividers, name);
      assert.equal(has(table, 'idsTable-sideBorders'), !!lines.showSideBorders, name);
      assert.deepEqual(table.getAttributeNames().filter(attribute => /^show/i.test(attribute)), [], name);
    } finally { await view.dispose(); }
  }
});

test('DataGrid draws the side borders itself and passes only the dividers to its table', async () => {
  const columns = [{id:'name', header:'이름', accessor:row => row.name}, {id:'budget', header:'예산', accessor:row => row.budget}];
  for (const lines of combinations) {
    const view = await render(h(DataGrid, {label:'예산', rows:[{id:'a', name:'가', budget:1}], columns, getRowId:row => row.id, ...lines}));
    try {
      const root = view.node.querySelector('.idsDataGrid-root'), table = view.node.querySelector('table');
      const name = JSON.stringify(lines);
      assert.equal(has(root, 'idsDataGrid-sideBorders'), !!lines.showSideBorders, name);
      assert.equal(has(table, 'idsTable-columnDividers'), !!lines.showColumnDividers, name);
      assert.equal(has(table, 'idsTable-sideBorders'), false, name);
    } finally { await view.dispose(); }
  }
});
