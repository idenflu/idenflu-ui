import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Chip, ColorPicker, SplitButton, DataGrid, Table, TableBody, TableRow, TableCell, Tooltip, Tabs, Segmented, TreeGrid } from '../dist/index.js';

const states = JSON.parse(await readFile(new URL('../scripts/public-states.json', import.meta.url), 'utf8'));
const render = element => JSDOM.fragment(renderToStaticMarkup(element));

function expectState(scope, component, part, attribute, expected) {
  const entry = states.find(item => item.component === component && item.part === part && item.attribute === attribute);
  assert.ok(entry, `${component}.${part} documents ${attribute}`);
  const node = scope.querySelector('.app-' + part);
  assert.ok(node, `missing ${component}.${part}`);
  assert.equal(node.getAttribute(entry.attribute), expected, `${component}.${part} ${attribute}`);
  if (expected !== null) assert.ok(entry.values.includes(expected));
}

test('SplitButton and ColorPicker keep action, trigger and field states on their named parts', () => {
  for (const loading of [false, true]) {
    const split = render(h(SplitButton, {
      menu: '작업', loading, classNames: { action: 'app-action', trigger: 'app-trigger' },
    }, '저장'));
    expectState(split, 'SplitButton', 'action', 'data-loading', loading ? 'true' : null);
    expectState(split, 'SplitButton', 'action', 'aria-busy', loading ? 'true' : null);
    expectState(split, 'SplitButton', 'trigger', 'aria-expanded', 'false');
  }
  for (const error of [undefined, '잘못된 색상입니다.']) {
    const field = render(h(ColorPicker, { label: '배경', error, classNames: { input: 'app-input' } }));
    expectState(field, 'ColorPicker', 'input', 'aria-invalid', error ? 'true' : null);
  }
});

test('tree grid selection, order and async status belong to their published classNames targets', () => {
  for (const [status, rendered] of [['idle', 'loading'], ['loading', 'loading'], ['loaded', 'empty'], ['error', 'error']]) {
    const grid = render(h(TreeGrid, {
      label: '부서', rows: ['팀'], getRowId: id => id, getChildRows: () => [],
      columns: [{ id: 'name', header: '이름', accessor: id => id, sortable: true }],
      expanded: ['팀'], getChildRowsStatus: () => status,
      selectionMode: 'multiple', selectedRowIds: ['팀'], sort: { columnId: 'name', direction: 'desc' },
      classNames: { row: 'app-row', headerCell: 'app-headerCell', statusRow: 'app-statusRow' },
    }));
    expectState(grid, 'TreeGrid', 'row', 'aria-expanded', 'true');
    expectState(grid, 'TreeGrid', 'row', 'aria-selected', 'true');
    expectState(grid, 'TreeGrid', 'row', 'data-selected', 'true');
    expectState(grid, 'TreeGrid', 'headerCell', 'aria-sort', 'descending');
    expectState(grid, 'TreeGrid', 'statusRow', 'data-status', rendered);
  }
});

test('tree grid marks only the requested first column on header and body cells', () => {
  for (const stickyFirstColumn of [undefined, true]) {
    const grid = render(h(TreeGrid, {
      label: '조직', rows: ['팀'], getRowId: id => id, getChildRows: () => [],
      columns: ['이름', '부서'].map(id => ({ id, header: id, accessor: row => row })),
      stickyFirstColumn, classNames: { headerCell: 'app-headerCell', cell: 'app-cell' },
    }));
    for (const part of ['headerCell', 'cell']) {
      expectState(grid, 'TreeGrid', part, 'data-pinned', stickyFirstColumn ? 'start' : null);
      assert.equal(grid.querySelectorAll('.app-' + part)[1].getAttribute('data-pinned'), null);
    }
  }
});

test('tree grid rows without lazy loading expose expansion only when a branch has children', () => {
  for (const expanded of [true, false]) {
    const grid = render(h(TreeGrid, {
      label: '조직', rows: ['부서'], getRowId: id => id,
      getChildRows: id => id === '부서' ? ['팀'] : [],
      columns: [{ id: 'name', header: '이름', accessor: id => id }],
      expanded: expanded ? ['부서'] : [], classNames: { row: 'app-row' },
    }));
    expectState(grid, 'TreeGrid', 'row', 'aria-expanded', String(expanded));
    if (expanded) assert.equal(grid.querySelectorAll('.app-row')[1].hasAttribute('aria-expanded'), false);
  }
});

test('end pinning is public on both the header and body cells', () => {
  const grid = render(h(DataGrid, {
    label: '업무', rows: ['a'], getRowId: row => row,
    columns: [{ id: 'action', header: '작업', accessor: row => row, pinned: 'end' }],
    classNames: { headerCell: 'app-headerCell', cell: 'app-cell' },
  }));
  for (const part of ['headerCell', 'cell']) expectState(grid, 'DataGrid', part, 'data-pinned', 'end');
});

test('grid selection belongs to the row and pinned state belongs to cells', () => {
  for (const active of [true, false]) {
    const grid = render(h(DataGrid, {
      label: '업무', rows: ['a'], getRowId: row => row, selectable: true,
      defaultSelectedRowIds: active ? ['a'] : [], className: 'app-className',
      columns: [{ id: 'task', header: '작업', accessor: row => row, pinned: active ? 'start' : undefined }],
      classNames: { row: 'app-row', cell: 'app-cell', selection: 'app-selection', scroll: 'app-scroll' },
    }));
    expectState(grid, 'DataGrid', 'row', 'data-selected', active ? 'true' : null);
    expectState(grid, 'DataGrid', 'selection', 'aria-hidden', active ? null : 'true');
    expectState(grid, 'DataGrid', 'scroll', 'aria-busy', 'false');
    assert.equal(grid.querySelector('.app-cell[data-selected]'), null);
    const cells = grid.querySelectorAll('.app-cell');
    assert.equal(cells[0].getAttribute('data-pinned'), null);
    assert.equal(cells[1].getAttribute('data-pinned'), active ? 'start' : null);
    if (active) {
      const moved = grid.cloneNode(true);
      moved.querySelector('.app-row').removeAttribute('data-selected');
      moved.querySelector('.app-cell').setAttribute('data-selected', 'true');
      assert.throws(() => expectState(moved, 'DataGrid', 'row', 'data-selected', 'true'), /DataGrid.row/);
      const changed = grid.cloneNode(true);
      changed.querySelector('.app-row').setAttribute('data-selected', '');
      assert.throws(() => expectState(changed, 'DataGrid', 'row', 'data-selected', 'true'), /DataGrid.row/);
    }
  }
});

test('package flags omit false, native ARIA and explicitly passed false keep their meaning', () => {
  for (const active of [false, true]) {
    const props = { className: 'app-className' };
    const flag = active ? 'true' : null;
    const table = render(h(Table, { ...props, interactive: active },
      h(TableBody, null, h(TableRow, { className: 'app-row', 'data-selected': active }, h(TableCell, null, '내용')))));
    expectState(table, 'Table', 'className', 'data-interactive', flag);
    assert.equal(table.querySelector('.app-row').getAttribute('data-selected'), String(active));
    const button = render(h(Button, { ...props, loading: active }, '조회'));
    expectState(button, 'Button', 'className', 'data-loading', flag);
    expectState(button, 'Button', 'className', 'aria-busy', flag);
    expectState(button, 'Button', 'className', 'aria-pressed', null);
    for (const [Component, name] of [[Button, 'Button'], [Chip, 'Chip']]) {
      const toggle = render(h(Component, { ...props, 'aria-pressed': active }, '고정'));
      expectState(toggle, name, 'className', 'aria-pressed', String(active));
    }
    const tooltip = render(h(Tooltip, { id: 'help', content: '설명', open: active }, h('button', null, '도움말')));
    assert.equal(tooltip.querySelector('#help').getAttribute('data-open'), flag);
    const options = ['a','b'].map(value => ({ value, label: value, content: value, closable: true }));
    const value = active ? 'a' : 'b';
    const tabs = render(h(Tabs, { label: '목록', items: options, value, onClose() {},
      classNames: { tab: 'app-tab', closeButton: 'app-closeButton' } }));
    expectState(tabs, 'Tabs', 'tab', 'aria-selected', String(active));
    expectState(tabs, 'Tabs', 'closeButton', 'data-selected', flag);
    const group = render(h(Segmented, { label: '목록', options, value, classNames: { item: 'app-item' } }));
    expectState(group, 'Segmented', 'item', 'aria-pressed', String(active));
  }
});

test('only true table rows receive the selected state and motion names are namespaced', async () => {
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\[data-selected\]/);
  assert.match(css, /\[data-selected="true"\]/);
  const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(match => match[1]);
  assert.equal(new Set(names).size, 11);
  assert.ok(names.includes('ids-motion-date-picker-slide'));
  for (const name of names) {
    assert.match(name, /^ids-motion-(?:(?:spinner|skeleton|progress)-|date-picker-slide$)/);
    assert.ok(css.includes('animation: ' + name) || css.includes('animation-name: ' + name));
  }
});
