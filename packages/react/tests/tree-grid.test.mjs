import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// #261: rows open and close in the first column. Layout and scrolling are checked in tests/tree-grid.spec.js.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { LocaleProvider, TreeGrid } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

// Two teams share a name. Only their IDs tell them apart.
const units = [
  { id: 'hq', name: '본사', head: 30, children: [
    { id: 'hq-dev', name: '개발부', head: 20, children: [{ id: 'hq-dev-ops', name: '운영팀', head: 8 }, { id: 'hq-dev-web', name: '웹팀', head: 12 }] },
    { id: 'hq-ops', name: '운영팀', head: 10, children: [] },
  ] },
  { id: 'branch', name: '지사', head: null, children: [{ id: 'branch-ops', name: '운영팀', head: 5 }] },
];
const columns = [
  { id: 'name', header: '조직', accessor: row => row.name },
  { id: 'head', header: '인원', accessor: row => row.head, align: 'end' },
  { id: 'link', header: '담당', accessor: row => row.id, cell: row => h('a', { href: `#${row.id}` }, '보기') },
];
const base = { label: '조직 현황', columns, rows: units, getRowId: row => row.id, getChildRows: row => row.children };
const grid = props => h(TreeGrid, { ...base, ...props });

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const all = selector => [...container.querySelectorAll(selector)];
  const row = id => all('tbody [role="row"]').find(node => node.querySelector(`a[href="#${id}"]`));
  const state = id => { const next = row(id)?.nextElementSibling; return next?.dataset.status ? next : null; };
  return {
    container, render, all, row, state,
    mark: id => row(id).querySelector('input'),
    announced: () => container.querySelector('[role="status"]').textContent,
    selected: () => all('tbody [aria-selected="true"]').map(node => node.querySelector('a').getAttribute('href').slice(1)),
    ids: () => all('tbody a').map(node => node.getAttribute('href').slice(1)),
    toggle: id => row(id).querySelector('button'),
    click: node => act(async () => node.click()),
    focus: (id, column = 0) => act(async () => row(id).cells[column].focus()),
    key: (key, init) => act(async () => document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))),
    at: () => {
      const cell = document.activeElement.closest('td');
      return cell && container.contains(cell) ? `${cell.parentElement.querySelector('a').getAttribute('href').slice(1)}:${cell.cellIndex}` : null;
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

test('closing a parent hides its descendants only, and a row without children has no button', async t => {
  const view = await fixture(grid({ defaultExpanded: ['hq', 'hq-dev'] }));
  t.after(view.dispose);
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-ops', 'hq-dev-web', 'hq-ops', 'branch']);
  for (const leaf of ['hq-dev-ops', 'hq-ops']) {
    assert.equal(view.toggle(leaf), null, `${leaf} has no button`);
    assert.equal(view.row(leaf).hasAttribute('aria-expanded'), false);
  }
  assert.equal(view.toggle('hq-dev').getAttribute('aria-label'), '개발부 접기');
  await view.click(view.toggle('hq-dev'));
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-ops', 'branch']);
  assert.equal(view.toggle('hq-dev').getAttribute('aria-label'), '개발부 펼치기');
  assert.equal(view.at(), 'hq-dev:0', 'the pressed row takes the focus');
  await view.click(view.toggle('hq'));
  await view.click(view.toggle('hq'));
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-ops', 'branch'], 'a closed group stays closed inside its parent');
});

test('rows report their level, place and state, and cells their row and column', async t => {
  const view = await fixture(grid({ defaultExpanded: ['hq', 'hq-dev'] }));
  t.after(view.dispose);
  const table = view.all('table')[0];
  assert.equal(table.getAttribute('role'), 'treegrid');
  assert.equal(table.getAttribute('aria-label'), '조직 현황');
  assert.deepEqual(view.all('[role="columnheader"]').map(node => node.textContent), ['조직', '인원', '담당']);
  const state = id => ['aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded'].map(name => view.row(id).getAttribute(name));
  assert.deepEqual(state('hq'), ['1', '1', '2', 'true']);
  assert.deepEqual(state('hq-dev-web'), ['3', '2', '2', null]);
  assert.deepEqual(state('branch'), ['1', '2', '2', 'false']);
  const header = view.row('hq-dev').cells[0];
  assert.equal(header.getAttribute('role'), 'rowheader');
  assert.equal(document.getElementById(header.getAttribute('aria-labelledby')).textContent, '개발부', 'the name leaves out the button');
  assert.equal(view.row('branch').cells[1].textContent, '—');
  assert.equal(view.row('branch').cells[1].style.textAlign, 'end');
});

test('arrow keys move over the visible rows and columns and open rows in the first column', async t => {
  const view = await fixture(grid());
  t.after(view.dispose);
  assert.deepEqual(view.all('[tabindex="0"]').map(node => node.textContent), ['본사'], 'one cell is a tab stop');
  await view.focus('hq');
  const walk = async (keys, expected) => {
    for (const key of keys) await view.key(key);
    assert.equal(view.at(), expected, keys.join(' '));
  };
  await walk(['ArrowRight'], 'hq:0');
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-ops', 'branch']);
  await walk(['ArrowRight'], 'hq:1');
  await walk(['ArrowDown', 'ArrowDown'], 'hq-ops:1');
  await walk(['End', 'ArrowRight'], 'hq-ops:2');
  await walk(['Home', 'ArrowLeft'], 'hq:0');
  await walk(['ArrowUp'], 'hq:0');
  await view.key('End', { ctrlKey: true });
  assert.equal(view.at(), 'branch:2');
  await walk(['ArrowDown'], 'branch:2');
  await view.key('Home', { ctrlKey: true });
  await walk(['ArrowLeft'], 'hq:0');
  assert.deepEqual(view.ids(), ['hq', 'branch'], 'the left arrow closes an open row');
  await walk(['Enter'], 'hq:0');
  assert.equal(view.ids().length, 4);
  await view.key('Enter', { repeat: true });
  assert.equal(view.ids().length, 4, 'a held key does not flicker');
  await walk([' '], 'hq:0');
  assert.equal(view.ids().length, 2);
  assert.equal(view.all('[tabindex="0"]').length, 1);
});

test('a link in a cell keeps its own keys', async t => {
  const view = await fixture(grid());
  t.after(view.dispose);
  await act(async () => view.row('branch').querySelector('a').focus());
  for (const key of ['ArrowUp', 'ArrowLeft', 'Enter']) await view.key(key);
  assert.equal(document.activeElement.getAttribute('href'), '#branch');
  assert.deepEqual(view.all('td[tabindex="0"]').map(cell => cell.cellIndex), [2], 'its cell is the tab stop');
});

test('focus returns to the closest visible parent when the app collapses its row', async t => {
  const calls = [], props = { onBlur: () => calls.push('blur') };
  const view = await fixture(grid({ ...props, expanded: ['hq', 'hq-dev'] }));
  t.after(view.dispose);
  await view.focus('hq-dev-web', 1);
  await view.render(grid({ ...props, expanded: ['hq'] }));
  assert.equal(view.at(), 'hq-dev:1');
  await view.focus('hq-ops', 1);
  await view.render(grid({ ...props, expanded: [] }));
  assert.equal(view.at(), 'hq:1');
  assert.deepEqual(calls, []);
  // Focus elsewhere stays there. Only the tab stop follows.
  await view.render(grid({ ...props, expanded: ['hq'] }));
  await view.focus('hq-dev');
  const outside = document.body.appendChild(document.createElement('button'));
  t.after(() => outside.remove());
  await act(async () => outside.focus());
  await view.render(grid({ ...props, expanded: [] }));
  assert.equal(document.activeElement, outside);
  assert.deepEqual(view.all('td[tabindex="0"]').map(cell => cell.textContent), ['본사']);
});

test('focus moves on when new data drops its row or its column', async t => {
  const view = await fixture(grid({ defaultExpanded: ['hq', 'hq-dev'] }));
  t.after(view.dispose);
  await view.focus('hq-dev-web', 2);
  const without = id => { const keep = list => list.filter(row => row.id !== id).map(row => ({ ...row, children: row.children && keep(row.children) })); return keep(units); };
  await view.render(grid({ rows: without('hq-dev-web') }));
  assert.equal(view.at(), 'hq-dev:2');
  await view.render(grid({ rows: without('hq'), columns: [columns[0], columns[2]] }));
  assert.equal(view.at(), 'branch:1');
  await view.render(grid({ rows: without('hq'), columns: [columns[2]] }));
  assert.equal(view.at(), 'branch:0');
  await view.render(grid({ rows: [] }));
  assert.equal(document.activeElement, view.container.firstElementChild, 'an empty table keeps the focus itself');
  assert.match(view.container.textContent, /등록된 데이터가 없습니다/);
});

test('the expanded state follows row IDs through new data and loading', async t => {
  const calls = [];
  const view = await fixture(grid({ defaultExpanded: ['hq'], onExpandedChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  const changed = [{ id: 'new', name: '본사', head: 1, children: [{ id: 'new-ops', name: '운영팀', head: 1 }] }, units[1], units[0]];
  await view.render(grid({ rows: changed, onExpandedChange: ids => calls.push(ids) }));
  assert.deepEqual(view.ids(), ['new', 'branch', 'hq', 'hq-dev', 'hq-ops'], 'the same name or place does not open a row');
  await view.render(grid({ rows: [], onExpandedChange: ids => calls.push(ids) }));
  await view.render(grid({ rows: changed, onExpandedChange: ids => calls.push(ids) }));
  assert.equal(view.ids().length, 5);
  assert.deepEqual(calls, [], 'data alone reports no change');
  await view.click(view.toggle('branch'));
  await view.click(view.toggle('hq'));
  assert.deepEqual(calls, [['hq', 'branch'], ['branch']]);
});

test('a controlled grid waits for the app', async t => {
  const calls = [];
  const view = await fixture(grid({ expanded: ['branch'], onExpandedChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  await view.click(view.toggle('hq'));
  assert.deepEqual(calls, [['branch', 'hq']]);
  assert.deepEqual(view.ids(), ['hq', 'branch', 'branch-ops']);
});

test('markup hydrates, forwards attributes and translates the button', async t => {
  const ref = React.createRef();
  const element = h(LocaleProvider, { locale: 'en' }, grid({ ref, id: 'units', className: 'app', classNames: { row: 'r', cell: 'c', headerCell: 'h', toggle: 't' }, 'data-testid': 'units', defaultExpanded: ['hq'] }));
  const container = document.body.appendChild(document.createElement('div'));
  t.after(() => container.remove());
  container.innerHTML = renderToString(element);
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  assert.equal(ref.current, container.querySelector('#units'));
  assert.equal(ref.current.dataset.testid, 'units');
  assert.ok(ref.current.classList.contains('app'));
  assert.equal(container.querySelectorAll('.r').length, 4);
  assert.equal(container.querySelectorAll('.c').length, 12);
  assert.equal(container.querySelectorAll('.h').length, 3);
  assert.deepEqual([...container.querySelectorAll('.t')].map(node => node.getAttribute('aria-label')), ['Collapse 본사', 'Expand 개발부', 'Expand 지사']);
  await act(async () => root.unmount());
});

test('selection is off until the app asks for it', async t => {
  const view = await fixture(grid({ selectedRowIds: ['hq'] }));
  t.after(view.dispose);
  assert.equal(view.all('input, [aria-selected], [data-selected]').length, 0);
  assert.equal(view.all('table')[0].hasAttribute('aria-multiselectable'), false);
  await view.focus('hq');
  await view.key(' ');
  assert.equal(view.row('hq').getAttribute('aria-expanded'), 'true', 'Space still opens a row');
});

test('rows of different parents stay selected while a parent is closed, and a parent selects only itself', async t => {
  const calls = [], view = await fixture(grid({ defaultExpanded: ['hq', 'branch'], selectionMode: 'multiple', onSelectedRowIdsChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  assert.equal(view.all('table')[0].getAttribute('aria-multiselectable'), 'true');
  await view.click(view.mark('hq-ops'));
  assert.equal(view.at(), 'hq-ops:0', 'the keys go on from the pressed row');
  await view.click(view.mark('branch-ops'));
  await view.click(view.toggle('hq'));
  assert.deepEqual(view.selected(), ['branch-ops']);
  await view.click(view.toggle('hq'));
  assert.deepEqual(view.selected(), ['hq-ops', 'branch-ops']);
  await view.click(view.mark('hq'));
  assert.deepEqual(calls, [['hq-ops'], ['hq-ops', 'branch-ops'], ['hq-ops', 'branch-ops', 'hq']]);
  assert.equal(view.row('hq-dev').getAttribute('aria-selected'), 'false');
  assert.equal(view.row('hq').dataset.selected, 'true');
  assert.equal(view.mark('hq').checked, true);
  assert.equal(view.mark('hq').labels[0].textContent, '본사 선택');
});

test('Space selects from any column, Enter opens, and a link or the button selects nothing', async t => {
  const calls = [], view = await fixture(grid({ selectionMode: 'multiple', onSelectedRowIdsChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  await view.focus('hq');
  await view.key('Enter');
  await view.click(view.toggle('branch'));
  await act(async () => view.row('hq-ops').querySelector('a').focus());
  for (const key of [' ', 'Enter']) await view.key(key);
  await view.click(view.row('hq-ops').querySelector('a'));
  assert.deepEqual([view.ids().length, calls], [5, []]);
  await view.focus('hq-ops', 1);
  await view.key(' ');
  await view.key(' ', { repeat: true });
  assert.deepEqual(view.selected(), ['hq-ops']);
  await view.focus('hq');
  await view.key(' ', { shiftKey: true });
  assert.deepEqual(view.selected(), ['hq', 'hq-ops']);
  assert.equal(view.row('hq').getAttribute('aria-expanded'), 'true', 'Space does not close the row');
  await view.key(' ');
  assert.deepEqual(calls.at(-1), ['hq-ops']);
});

test('single selection keeps one row, which can be cleared again', async t => {
  const calls = [], view = await fixture(grid({ defaultExpanded: ['hq'], selectionMode: 'single', defaultSelectedRowIds: ['branch', 'hq'], onSelectedRowIdsChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  assert.deepEqual(view.selected(), ['branch']);
  await view.click(view.mark('hq-ops'));
  assert.deepEqual([view.selected(), view.mark('branch').checked], [['hq-ops'], false]);
  await view.click(view.mark('hq-ops'));
  assert.deepEqual(view.selected(), []);
  await view.key(' ');
  assert.deepEqual(calls, [['hq-ops'], [], ['hq-ops']]);
});

test('a row that cannot be selected says so and still opens', async t => {
  const calls = [], view = await fixture(grid({ selectionMode: 'multiple', defaultSelectedRowIds: ['hq'], isRowSelectable: row => row.id !== 'hq', onSelectedRowIdsChange: ids => calls.push(ids) }));
  t.after(view.dispose);
  assert.equal(view.row('hq').hasAttribute('aria-selected'), false);
  assert.equal(view.row('hq').dataset.selected, undefined);
  assert.deepEqual([view.mark('hq').disabled, view.mark('hq').checked], [true, false]);
  assert.equal(document.getElementById(view.row('hq').cells[0].getAttribute('aria-describedby')).textContent, '선택할 수 없는 행');
  assert.equal(view.row('branch').cells[0].hasAttribute('aria-describedby'), false);
  await view.focus('hq');
  await view.key(' ');
  assert.deepEqual([calls, view.row('hq').getAttribute('aria-expanded')], [[], 'false']);
  await view.key('Enter');
  assert.equal(view.row('hq').getAttribute('aria-expanded'), 'true');
});

test('a controlled selection waits for the app and keeps IDs that are not in the data', async t => {
  const calls = [], props = { selectionMode: 'multiple', onSelectedRowIdsChange: ids => calls.push(ids) };
  const view = await fixture(grid({ ...props, selectedRowIds: ['gone', 'hq'] }));
  t.after(view.dispose);
  await view.click(view.mark('branch'));
  assert.deepEqual([calls, view.selected(), view.mark('branch').checked], [[['gone', 'hq', 'branch']], ['hq'], false]);
  await view.render(grid({ ...props, selectedRowIds: calls[0] }));
  assert.deepEqual(view.selected(), ['hq', 'branch']);
});

const sortable = columns.map(column => (column.id === 'link' ? column : { ...column, sortable: true }));
const header = (view, index) => view.all('[role="columnheader"]')[index];
test('a header sorts the rows of each parent and gives the order of the data back', async t => {
  const calls = [], before = JSON.stringify(units);
  const view = await fixture(grid({ columns: sortable, defaultExpanded: ['hq'], onSortChange: sort => calls.push(sort) }));
  t.after(view.dispose);
  const original = view.ids(), press = () => view.click(header(view, 1).querySelector('button'));
  assert.deepEqual(view.all('[role="columnheader"]').map(node => node.getAttribute('aria-sort')), ['none', 'none', null]);
  assert.equal(header(view, 2).querySelector('button'), null);
  await press();
  assert.deepEqual(view.ids(), ['hq', 'hq-ops', 'hq-dev', 'branch'], 'the branch without a value stays last');
  assert.equal(header(view, 1).getAttribute('aria-sort'), 'ascending');
  assert.equal(document.getElementById(header(view, 1).querySelector('button').getAttribute('aria-describedby')).textContent, '오름차순');
  await view.click(view.toggle('hq-dev'));
  await press();
  assert.deepEqual(view.ids(), ['hq', 'hq-dev', 'hq-dev-web', 'hq-dev-ops', 'hq-ops', 'branch'], 'a row opened later is sorted too');
  assert.deepEqual(['aria-posinset', 'aria-setsize'].map(name => view.row('hq-dev-web').getAttribute(name)), ['1', '2']);
  await press();
  assert.deepEqual(view.ids(), [...original.slice(0, 2), 'hq-dev-ops', 'hq-dev-web', ...original.slice(2)]);
  assert.deepEqual(calls, [{ columnId: 'head', direction: 'asc' }, { columnId: 'head', direction: 'desc' }, null]);
  assert.equal(JSON.stringify(units), before, 'the data keeps its order');
});

test('numbers, texts, equal and empty values have a fixed order', async t => {
  const list = [['b', '10층', 2], ['a', '2층', null], ['c', '', 10], ['d', '가', 2], ['e', '2층', NaN], ['f', 'A', 0]].map(([id, name, head]) => ({ id, name, head }));
  const view = await fixture(grid({ columns: sortable, rows: list }));
  t.after(view.dispose);
  const order = async sort => { await view.render(grid({ columns: sortable, rows: list, sort })); return view.ids().join(''); };
  assert.equal(await order({ columnId: 'head', direction: 'asc' }), 'fbdcae');
  assert.equal(await order({ columnId: 'head', direction: 'desc' }), 'cbdfae', 'equal and empty values keep their order');
  const text = await order({ columnId: 'name', direction: 'asc' });
  assert.ok(text.indexOf('a') < text.indexOf('e') && text.indexOf('e') < text.indexOf('b') && text.endsWith('c'), text);
  for (const sort of [null, { columnId: 'link', direction: 'asc' }, { columnId: 'none', direction: 'asc' }]) assert.equal(await order(sort), 'bacdef');
  await view.render(grid({ columns: [{ ...sortable[0], sortAccessor: row => row.id }], rows: list, sort: { columnId: 'name', direction: 'desc' } }));
  assert.deepEqual(view.all('tbody [role="row"]').map(node => node.textContent), ['A', '2층', '가', '', '10층', '2층']);
});

test('sorting keeps the open rows, the selection and the focus, also when the app sorts', async t => {
  const calls = [], props = { columns: sortable, defaultExpanded: ['hq'], selectionMode: 'multiple', defaultSelectedRowIds: ['hq-ops'], onSortChange: sort => calls.push(sort) };
  const view = await fixture(grid({ ...props, sort: null }));
  t.after(view.dispose);
  const button = header(view, 1).querySelector('button');
  await act(async () => button.focus());
  await view.click(button);
  assert.deepEqual([calls, view.ids()], [[{ columnId: 'head', direction: 'asc' }], ['hq', 'hq-dev', 'hq-ops', 'branch']], 'the app decides');
  await view.render(grid({ ...props, sort: calls[0] }));
  assert.equal(document.activeElement, button);
  await view.focus('hq-ops', 1);
  await view.render(grid({ ...props, sort: { columnId: 'head', direction: 'desc' } }));
  assert.deepEqual([view.at(), view.selected(), view.ids()], ['hq-ops:1', ['hq-ops'], ['hq', 'hq-dev', 'hq-ops', 'branch']]);
});

const parents = [{ id: 'a', name: '본사' }, { id: 'b', name: '지사' }, { id: 'c', name: '감사실' }];
/** An app that keeps the children and their state by the ID of the parent. */
function lazy() {
  const app = { rows: parents, status: { a: 'idle', b: 'idle' }, children: {}, requests: [] };
  app.element = props => grid({
    rows: app.rows, getChildRows: row => app.children[row.id], getChildRowsStatus: row => app.status[row.id],
    onLoadChildRows: row => { app.requests.push(row.id); app.status = { ...app.status, [row.id]: 'loading' }; }, ...props,
  });
  app.answer = (id, status, children) => { app.status = { ...app.status, [id]: status }; if (children) app.children = { ...app.children, [id]: children }; };
  return app;
}
const child = (id, name) => ({ id, name });

test('opening a row asks for its children once and shows waiting, rows, nothing and failure apart', async t => {
  const app = lazy(), view = await fixture(app.element());
  t.after(view.dispose);
  assert.deepEqual([app.requests, view.row('a').getAttribute('aria-expanded'), view.row('c').hasAttribute('aria-expanded')], [[], 'false', false]);
  await view.click(view.toggle('a'));
  await view.render(app.element());
  assert.deepEqual([app.requests, view.state('a').dataset.status, view.state('a').getAttribute('aria-level')], [['a'], 'loading', '2']);
  assert.equal(view.announced(), '본사: 하위 항목을 불러오는 중입니다.');
  await view.click(view.toggle('b'));
  await view.render(app.element());
  // The second request is answered first.
  app.answer('b', 'loaded', []);
  await view.render(app.element());
  assert.deepEqual([view.state('a').dataset.status, view.state('b').textContent], ['loading', '하위 항목이 없습니다.']);
  assert.equal(view.announced(), '지사: 하위 항목이 없습니다.');
  app.answer('a', 'loaded', [child('a1', '운영팀'), child('a2', '개발팀')]);
  await view.render(app.element());
  assert.deepEqual(view.ids(), ['a', 'a1', 'a2', 'b', 'c']);
  assert.equal(view.state('a2'), null);
  assert.equal(view.announced(), '본사: 하위 항목 2개를 불러왔습니다.');
  await view.focus('a');
  await view.key('ArrowRight');
  await view.key('ArrowDown');
  assert.equal(view.at(), 'a1:1');
  await view.click(view.toggle('a'));
  await view.click(view.toggle('a'));
  await view.render(app.element());
  assert.deepEqual([app.requests, view.ids().length], [['a', 'b'], 5], 'known children are not asked for again');
});

test('a late answer neither opens a closed row nor brings a removed one back', async t => {
  const app = lazy(), view = await fixture(app.element());
  t.after(view.dispose);
  for (const id of ['a', 'b']) { await view.click(view.toggle(id)); await view.render(app.element()); }
  await view.click(view.toggle('a'));
  app.rows = parents.filter(row => row.id !== 'b');
  await view.render(app.element());
  app.answer('a', 'loaded', [child('a1', '운영팀')]);
  app.answer('b', 'loaded', [child('b1', '운영팀')]);
  await view.render(app.element());
  assert.deepEqual([view.ids(), view.row('a').getAttribute('aria-expanded')], [['a', 'c'], 'false']);
  await view.click(view.toggle('a'));
  assert.deepEqual([view.ids(), app.requests], [['a', 'a1', 'c'], ['a', 'b']]);
});

test('a failed row alone is retried with the keys, and the focus stays when its button leaves', async t => {
  const app = lazy(), view = await fixture(app.element({ defaultExpanded: ['a', 'b'] }));
  t.after(view.dispose);
  assert.deepEqual(app.requests, ['a', 'b'], 'rows that start open are loaded too');
  app.answer('a', 'error');
  app.answer('b', 'error');
  await view.render(app.element());
  const button = () => view.state('a').querySelector('button');
  assert.equal(view.announced(), '본사: 불러오지 못했습니다. 지사: 불러오지 못했습니다.');
  assert.deepEqual([button().textContent, button().getAttribute('aria-label')], ['다시 시도', '본사 다시 시도']);
  await view.focus('a', 1);
  await view.key('ArrowDown');
  assert.equal(document.activeElement, view.state('a').cells[0]);
  await view.key('Enter');
  await view.render(app.element());
  assert.deepEqual([app.requests, view.state('a').dataset.status, view.state('b').dataset.status], [['a', 'b', 'a'], 'loading', 'error']);
  assert.equal(document.activeElement, view.state('a').cells[0]);
  await view.key('Enter');
  assert.equal(app.requests.length, 3, 'a waiting row is not asked for again');
  app.answer('a', 'error');
  await view.render(app.element());
  // The app may also start over by itself while the button has the focus.
  await act(async () => button().focus());
  app.answer('a', 'loading');
  await view.render(app.element());
  assert.equal(document.activeElement, view.state('a').cells[0]);
  app.answer('a', 'loaded', [child('a1', '운영팀')]);
  await view.render(app.element());
  assert.equal(view.at(), 'a:1', 'the parent takes over in the same column');
  await view.click(view.state('b').querySelector('button'));
  assert.deepEqual(app.requests.at(-1), 'b');
});

test('the keys pass a state row and keep their column', async t => {
  const app = lazy(), view = await fixture(app.element({ defaultExpanded: ['a'] }));
  t.after(view.dispose);
  await view.render(app.element());
  await view.focus('a', 2);
  await view.key('ArrowDown');
  await view.key('ArrowRight');
  assert.equal(document.activeElement, view.state('a').cells[0]);
  await view.key('ArrowDown');
  assert.equal(view.at(), 'b:2');
  await view.key('ArrowUp');
  await view.key('ArrowLeft');
  assert.equal(view.at(), 'a:0', 'the left arrow goes to the parent');
  assert.equal(view.all('td[tabindex="0"]').length, 1);
});

test('strict mode asks once, and a row that is idle again is asked for again', async t => {
  const app = lazy(), view = await fixture(h(React.StrictMode, null, app.element({ defaultExpanded: ['a'] })));
  t.after(view.dispose);
  assert.deepEqual(app.requests, ['a']);
  await view.render(h(React.StrictMode, null, app.element()));
  app.answer('a', 'idle');
  await view.render(h(React.StrictMode, null, app.element()));
  assert.deepEqual(app.requests, ['a', 'a']);
});

test('public types accept shared columns and reject editing', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./tree-grid.types.tsx', import.meta.url))], {
    noEmit: true, strict: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: ['react'],
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')), []);
});

test('the first column and the height are pinned independently and stay off by default', async t => {
  const view = await fixture(grid({ defaultExpanded: ['hq'] }));
  t.after(view.dispose);
  const area = () => view.container.querySelector('[role="region"]');
  const pinned = () => view.all('[data-pinned]').map(node => node.cellIndex);
  assert.deepEqual(pinned(), []);
  assert.equal(area().hasAttribute('data-scroll-vertically'), false);
  assert.equal(area().style.maxHeight, '');

  await view.render(grid({ defaultExpanded: ['hq'], maxHeight: 240 }));
  assert.equal(area().dataset.scrollVertically, 'true');
  assert.equal(area().style.maxHeight, '240px');
  assert.deepEqual(pinned(), []);

  await view.render(grid({ defaultExpanded: ['hq'], stickyFirstColumn: true, className: 'own' }));
  assert.equal(area().hasAttribute('data-scroll-vertically'), false);
  assert.equal(area().style.maxHeight, '');
  assert.deepEqual(pinned(), [0, 0, 0, 0, 0], 'the header and every row pin their first cell');
  assert.ok(area().classList.contains('own'));
  // The CSS lets the column go when this much does not fit.
  assert.equal(area().style.getPropertyValue('--_ids-tree-grid-first-width'), '240px');
  assert.equal(area().style.getPropertyValue('--_ids-tree-grid-widest-width'), '160px');

  await view.render(grid({ stickyFirstColumn: true, maxHeight: '50vh', rows: [] }));
  assert.equal(area().style.maxHeight, '50vh');
  assert.equal(area().tabIndex, 0, 'an empty table can still be scrolled by keyboard');
});

test('the state of child rows is not pinned as a name', async t => {
  const view = await fixture(grid({ defaultExpanded: ['branch'], stickyFirstColumn: true, getChildRowsStatus: row => row.id === 'branch' ? 'error' : undefined }));
  t.after(view.dispose);
  assert.equal(view.all('tr[data-status] [data-pinned]').length, 0);
});

test('a focused cell is scrolled clear of the pinned header and first column', async t => {
  const view = await fixture(grid({ defaultExpanded: ['hq'], stickyFirstColumn: true, maxHeight: 100 }));
  t.after(view.dispose);
  const area = view.container.querySelector('[role="region"]');
  const box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
  Object.defineProperty(area, 'clientHeight', { value: 100 });
  let width = 500;
  Object.defineProperty(area, 'clientWidth', { get: () => width });
  area.getBoundingClientRect = () => box(0, 0, width, 100);
  view.all('thead')[0].getBoundingClientRect = () => box(0, 0, 560, 30);
  const matches = dom.window.Element.prototype.matches;
  t.after(() => { dom.window.Element.prototype.matches = matches; });
  // jsdom does not tell how the focus arrived.
  dom.window.Element.prototype.matches = function (selector) { return selector === ':focus-visible' ? true : matches.call(this, selector); };
  const visit = async (column, rect) => {
    area.scrollTop = 50; area.scrollLeft = 60;
    const cell = view.row('hq-dev').cells[column];
    cell.getBoundingClientRect = () => rect;
    await act(async () => cell.blur());
    await view.focus('hq-dev', column);
    return [area.scrollLeft, area.scrollTop];
  };
  assert.deepEqual(await visit(1, box(180, 10, 160, 40)), [0, 30], 'behind both');
  assert.deepEqual(await visit(1, box(260, 80, 160, 40)), [60, 70], 'below the area');
  assert.deepEqual(await visit(2, box(400, 40, 160, 40)), [120, 50], 'past the end');
  assert.deepEqual(await visit(0, box(0, 40, 240, 40)), [60, 50], 'the pinned column itself scrolls nothing sideways');
  width = 300;
  assert.deepEqual(await visit(0, box(-60, 40, 240, 40)), [0, 50], 'without room the column scrolls like the others');
});
