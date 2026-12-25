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
  return {
    container, render, all, row,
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

test('public types accept shared columns and reject editing', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./tree-grid.types.tsx', import.meta.url))], {
    noEmit: true, strict: true, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: ['react'],
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n')), []);
});
