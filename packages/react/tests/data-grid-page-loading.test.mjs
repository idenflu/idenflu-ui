import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #152: rows are missing while loading or after an error, so the requested page is only
// checked against the page count once they arrive.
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

const makeRows = count => Array.from({ length:count }, (_, index) => ({ id:`r${index + 1}`, name:`항목 ${index + 1}` }));
const rows = makeRows(10);
const base = { label:'요청 목록', columns:[{ id:'name', header:'이름', accessor:row => row.name, filter:'text' }], getRowId:row => row.id, defaultPageSize:2, pageSizeOptions:[2,5] };

/** Renders with the page kept by the grid or by the parent; `strict` also repeats mount effects. */
function fixture({ controlled, strict = false, accept = true }) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node), pages = [];
  function Parent(props) {
    const [page, setPage] = React.useState(3);
    return h(DataGrid, { ...base, ...props, ...(controlled ? { page } : { defaultPage:3 }),
      onPageChange:value => { pages.push(value); if (accept) setPage(value); } });
  }
  return {
    node, pages,
    async render(props) { await act(async () => root.render(strict ? h(React.StrictMode, null, h(Parent, props)) : h(Parent, props))); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const shown = node => [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);
const current = node => node.querySelector('.idsPagination-root [aria-current="page"]')?.textContent;
async function type(node, value) {
  const input = node.querySelector('input[type="search"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}

for (const controlled of [true, false]) for (const strict of [false, true]) {
  const mode = `${controlled ? 'page' : 'defaultPage'}${strict ? ' in StrictMode' : ''}`;

  test(`${mode} stays while loading and after a failed request`, async () => {
    const f = fixture({ controlled, strict });
    try {
      await f.render({ rows:[], loading:true });
      await f.render({ rows:[], error:'조회하지 못했습니다.' });
      await f.render({ rows:[], loading:true });
      assert.deepEqual(f.pages, []);
      await f.render({ rows });
      assert.deepEqual(shown(f.node), ['r5','r6']);
      assert.equal(current(f.node), '3');
      assert.deepEqual(f.pages, []);
      // A reload that empties the rows keeps the page the user is on.
      await f.render({ rows:[], loading:true });
      await f.render({ rows });
      assert.deepEqual(shown(f.node), ['r5','r6']);
      assert.deepEqual(f.pages, []);
    } finally { await f.dispose(); }
  });

  test(`${mode} moves to the last page once when fewer rows arrive`, async () => {
    const f = fixture({ controlled, strict });
    try {
      await f.render({ rows:[], loading:true });
      await f.render({ rows:makeRows(3) });
      assert.deepEqual(shown(f.node), ['r3']);
      assert.deepEqual(f.pages, [2]);
      await f.render({ rows:makeRows(3) });
      assert.deepEqual(f.pages, [2]);
    } finally { await f.dispose(); }
  });
}

test('a parent that keeps the page out of range is asked once', async () => {
  const f = fixture({ controlled:true, accept:false });
  try {
    await f.render({ rows:[], loading:true });
    await f.render({ rows:makeRows(3) });
    await f.render({ rows:makeRows(3) });
    assert.deepEqual(shown(f.node), ['r3']);
    assert.deepEqual(f.pages, [2]);
  } finally { await f.dispose(); }
});

test('criteria changed while loading still return to the first page', async () => {
  for (const controlled of [true, false]) {
    const f = fixture({ controlled });
    try {
      await f.render({ rows:[], loading:true });
      await type(f.node, '항목');
      assert.deepEqual(f.pages, [1]);
      await f.render({ rows });
      assert.deepEqual(shown(f.node), ['r1','r2']);
      assert.deepEqual(f.pages, [1]);
    } finally { await f.dispose(); }
    // The parent changes the filter of a grid that is loading.
    const g = fixture({ controlled });
    try {
      await g.render({ rows:[], loading:true, filters:{} });
      await g.render({ rows:[], loading:true, filters:{ name:'항목' } });
      assert.deepEqual(g.pages, [1]);
      await g.render({ rows, filters:{ name:'항목' } });
      assert.deepEqual(shown(g.node), ['r1','r2']);
      assert.deepEqual(g.pages, [1]);
    } finally { await g.dispose(); }
  }
});
