import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// #274, #275: saved orders, refused moves and the edge each column is fixed to.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/components/data-grid/data-grid-column-layout.ts', import.meta.url))],
  bundle: true, write: false, platform: 'node', format: 'esm', external: ['react'],
});
const { writeFile, rm } = await import('node:fs/promises');
const file = new URL(`./.column-layout-${process.pid}.mjs`, import.meta.url);
await writeFile(file, bundle.outputFiles[0].contents);
const layout = await import(file.href).finally(() => rm(file));

const columns = [
  { id: 'item', header: '품목', accessor: row => row.item, filter: 'text' },
  { id: 'partner', header: '거래처', accessor: row => row.partner },
  { id: 'status', header: '상태', accessor: row => row.status },
  { id: 'amount', header: '금액', accessor: row => row.amount },
];
const rows = [{ id: '1', item: '프레임', partner: '한빛', status: '접수', amount: 100 }, { id: '2', item: '보드', partner: '서해', status: '완료', amount: 50 }];
const base = { label: '발주 목록', rows, columns, getRowId: row => row.id, reorderable: true };

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    async render(props) { await act(async () => root.render(h(DataGrid, { ...base, ...props }))); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
    headers: () => [...node.querySelectorAll('[data-grid-column]')].map(cell => cell.dataset.gridColumn),
    cells: () => [...node.querySelectorAll('tbody tr:first-child td')].map(cell => cell.textContent),
    handle: name => [...node.querySelectorAll('[data-grid-move]')].find(button => button.getAttribute('aria-label') === `${name} 열 이동`),
    message: () => node.querySelector('[aria-live="polite"]:not([role])').textContent,
    async move(name, ...keys) {
      const handle = this.handle(name);
      await act(async () => { handle.focus(); handle.click(); });
      for (const key of keys) {
        const target = this.handle(name);
        if (key === 'drop') await act(async () => target.click());
        else await act(async () => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
      }
    },
  };
}
const using = async run => { const grid = fixture(); try { await run(grid); } finally { await grid.dispose(); } };
const resetButton = node => [...node.querySelectorAll('button')].find(button => button.textContent === '기본 열 복원');

test('a saved order keeps removed columns in place and puts new ones after their neighbor', () => {
  const resolve = layout.resolveDataGridColumnOrder;
  assert.deepEqual(resolve(['a', 'b', 'c'], []), ['a', 'b', 'c']);
  assert.deepEqual(resolve(['a', 'b', 'c'], ['c', 'a', 'b']), ['c', 'a', 'b']);
  assert.deepEqual(resolve(['a', 'b', 'c'], ['c', 'c', 'gone', 'a']), ['c', 'gone', 'a', 'b']);
  assert.deepEqual(resolve(['new', 'a', 'b'], ['b', 'a']), ['new', 'b', 'a']);
  assert.deepEqual(resolve(['a', 'x', 'y', 'b'], ['b', 'a']), ['b', 'a', 'x', 'y']);
  assert.deepEqual(layout.moveDataGridColumn(['a', 'hidden', 'b', 'c'], 'c', 'b', false), ['a', 'hidden', 'c', 'b']);
  assert.deepEqual(layout.moveDataGridColumn(['a', 'hidden', 'b', 'c'], 'a', 'b', true), ['hidden', 'b', 'a', 'c']);
});

test('columns fixed to either edge keep the order among themselves', () => {
  const list = [{ id: 'a' }, { id: 'b', pinned: 'end' }, { id: 'c', pinned: 'start' }, { id: 'd', pinned: 'end' }, { id: 'e', pinned: 'start' }];
  assert.deepEqual(layout.orderDataGridColumns(list).map(column => column.id), ['c', 'e', 'a', 'b', 'd']);
});

test('moving a column moves its header, filter and cells and reports one full order', () => using(async grid => {
  const orders = [];
  await grid.render({ defaultHiddenColumnIds: ['status'], onColumnOrderChange: order => orders.push(order) });
  await grid.move('금액', 'ArrowLeft');
  assert.deepEqual(grid.headers(), ['item', 'partner', 'amount'], 'nothing moves before the drop');
  assert.equal(grid.message(), '금액 열, 3개 중 2번째 위치');
  await act(async () => grid.handle('금액').click());
  assert.deepEqual(grid.headers(), ['item', 'amount', 'partner']);
  assert.deepEqual(grid.cells(), ['프레임', '100', '한빛']);
  assert.deepEqual(orders, [['item', 'amount', 'partner', 'status']]);
  assert.equal(grid.message(), '금액 열을 3개 중 2번째로 옮겼습니다.');
  assert.equal(document.activeElement, grid.handle('금액'));
  await grid.render({ defaultHiddenColumnIds: ['status'], hiddenColumnIds: [] });
  assert.deepEqual(grid.headers(), ['item', 'amount', 'partner', 'status'], 'a hidden column returns to its place');
}));

test('escape and blur keep the order, and a move stops at the ends', () => using(async grid => {
  const orders = [];
  await grid.render({ onColumnOrderChange: order => orders.push(order) });
  await grid.move('거래처', 'ArrowRight', 'Escape');
  assert.equal(grid.message(), '거래처 열의 위치를 바꾸지 않았습니다.');
  await grid.move('거래처', 'ArrowRight');
  await act(async () => grid.handle('거래처').blur());
  assert.equal(grid.handle('거래처').getAttribute('aria-pressed'), 'false');
  await grid.move('품목', 'ArrowLeft', 'drop');
  assert.deepEqual(orders, []);
  await grid.move('품목', ...Array(9).fill('ArrowRight'), 'drop');
  assert.deepEqual(orders, [['partner', 'status', 'amount', 'item']]);
}));

test('pinned columns only move among the columns of their edge', () => using(async grid => {
  const pinned = columns.map(column => ({ ...column, pinned: { item: 'start', amount: 'end', status: 'end' }[column.id] }));
  await grid.render({ columns: pinned });
  assert.deepEqual(grid.headers(), ['item', 'partner', 'status', 'amount']);
  await grid.move('금액', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'drop');
  assert.deepEqual(grid.headers(), ['item', 'partner', 'amount', 'status']);
  await grid.move('품목', 'ArrowRight', 'drop');
  assert.deepEqual(grid.headers(), ['item', 'partner', 'amount', 'status']);
  assert.equal(grid.message(), '품목 열의 위치를 바꾸지 않았습니다.');
  assert.deepEqual([...grid.node.querySelectorAll('thead th')].map(cell => cell.getAttribute('data-pinned')), ['start', null, 'end', 'end']);
}));

test('an app that keeps its order refuses the move, and the result says so', () => using(async grid => {
  const orders = [];
  await grid.render({ columnOrder: ['amount', 'item'], onColumnOrderChange: order => orders.push(order) });
  assert.deepEqual(grid.headers(), ['amount', 'item', 'partner', 'status']);
  await grid.move('금액', 'ArrowRight', 'drop');
  assert.deepEqual(orders, [['item', 'amount', 'partner', 'status']]);
  assert.deepEqual(grid.headers(), ['amount', 'item', 'partner', 'status']);
  assert.equal(grid.message(), '금액 열의 위치를 바꾸지 않았습니다.');
}));

test('the default columns restore the first order once', () => using(async grid => {
  const orders = [];
  await grid.render({ defaultColumnOrder: ['amount', 'item', 'partner'], onColumnOrderChange: order => orders.push(order) });
  assert.deepEqual(grid.headers(), ['amount', 'item', 'partner', 'status']);
  await grid.move('금액', 'ArrowRight', 'drop');
  await act(async () => resetButton(grid.node).click());
  assert.deepEqual(orders.at(-1), ['amount', 'item', 'partner']);
  assert.deepEqual(grid.headers(), ['amount', 'item', 'partner', 'status']);
  await act(async () => resetButton(grid.node).click());
  assert.equal(orders.length, 2);
}));

test('a saved order applies without move controls', () => using(async grid => {
  await grid.render({ reorderable: false, columnOrder: ['status', 'item', 'partner'] });
  assert.equal(grid.node.querySelector('[data-grid-move]'), null);
  assert.deepEqual(grid.cells(), ['접수', '100', '프레임', '한빛'], 'a column missing from the order follows its neighbor in columns');
}));
