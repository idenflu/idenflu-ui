import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #283: rows the app filtered outside the grid arrive empty, so externalConditions tells a list
// without data from one without matches. #284: a failed query keeps its previous count labelled,
// and the retry button hands focus on without taking it back from where the user went.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = async element => { assert.ok(element, 'expected a clickable control'); await act(async () => element.click()); };
const focus = async element => { assert.ok(element, 'expected a focusable control'); await act(async () => element.focus()); };
// Keyboard users focus the button before Enter or Space activates it.
const activate = async element => { await focus(element); await click(element); };
function button(node, name) {
  return [...node.querySelectorAll('button')].find(element => {
    if (element.hasAttribute('aria-label')) return element.getAttribute('aria-label') === name;
    const copy = element.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach(item => item.remove());
    return copy.textContent.trim() === name;
  });
}
const search = node => node.querySelector('.idsDataGrid-search input');
async function type(element, value) {
  assert.ok(element, 'expected an editable control');
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const shown = node => [...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);


const columns = [
  { id:'name', header:'이름', accessor:row => row.name, filter:'text' },
  { id:'due', header:'마감일', accessor:row => row.due },
];
const registered = Array.from({ length:14 }, (_, index) => ({ id:`P${index + 1}`, name:`프로젝트 ${index + 1}`, due:'2026-11-12' }));
const base = { label:'프로젝트 목록', columns, getRowId:row => row.id, getRowLabel:row => row.name };
const serverRequest = { query:'', filters:{}, sortModel:[], page:1, pageSize:20 };
const live = node => [...node.querySelectorAll('[role="status"]')].map(element => element.textContent).filter(Boolean);
const heading = node => node.querySelector('.idsDataGrid-heading').textContent;
const region = node => node.querySelector('.idsDataGrid-scroll');

/** Reports what the grid passed and offers the reset on its own button. */
function EmptyState({ reason, message, onReset }) {
  return h('div', { 'data-reason':reason }, h('strong', null, message), onReset && h('button', { type:'button', onClick:onReset }, '모든 조건 지우기'));
}
const slots = { emptyState:EmptyState };

/** An app with a due date filter outside the grid. Every query goes through run. */
function ProjectScreen({ total, calls, due:initialDue = '', slots:views }) {
  const [due, setDue] = React.useState(initialDue);
  const all = registered.slice(0, total);
  const run = next => { calls.push(next); setDue(next); };
  return h('div', null,
    h('button', { type:'button', onClick:() => run('2099-01-01') }, '먼 마감일 조회'),
    h(DataGrid, { ...base, rows:all.filter(row => row.due >= due), slots:views, defaultPageSize:20,
      externalConditions:{ active:total > 0 && due !== '', onReset:() => run('') } }));
}

for (const [view, replaced] of [['default', undefined], ['replaced', slots]]) {
  const resetName = replaced ? '모든 조건 지우기' : '조건 초기화';

  test(`${view} empty view: an external condition without matches offers one reset that restores the list`, async () => {
    const f = fixture(), calls = [];
    try {
      await f.render(h(ProjectScreen, { total:14, calls, slots:replaced }));
      assert.equal(shown(f.node).length, 14);
      await click(button(f.node, '먼 마감일 조회'));
      assert.deepEqual(shown(f.node), []);
      assert.match(region(f.node).textContent, /검색 결과가 없습니다/);
      assert.doesNotMatch(region(f.node).textContent, /등록된 데이터가 없습니다/);
      assert.deepEqual(live(f.node), ['검색 결과가 없습니다.'], 'the announcement matches the visible reason');
      if (replaced) assert.equal(f.node.querySelector('[data-reason]').dataset.reason, 'noResults');
      const reset = button(f.node, resetName);
      await activate(reset);
      assert.deepEqual(calls, ['2099-01-01', ''], 'the reset queries once');
      assert.equal(shown(f.node).length, 14);
      assert.equal(reset.isConnected, false);
      assert.equal(document.activeElement, search(f.node), 'focus stays in the grid');
    } finally { await f.dispose(); }
  });

  test(`${view} empty view: without registered data there is nothing to reset`, async () => {
    const f = fixture(), calls = [];
    try {
      await f.render(h(ProjectScreen, { total:0, calls, due:'2099-01-01', slots:replaced }));
      assert.match(region(f.node).textContent, /등록된 데이터가 없습니다/);
      assert.deepEqual(live(f.node), ['등록된 데이터가 없습니다.']);
      assert.equal(button(f.node, resetName), undefined);
      if (replaced) assert.equal(f.node.querySelector('[data-reason]').dataset.reason, 'empty');
    } finally { await f.dispose(); }
  });

  test(`${view} empty view: the reset clears search and external conditions together`, async () => {
    const f = fixture(), log = [];
    try {
      await f.render(h(DataGrid, { ...base, rows:registered.slice(0, 2), slots:replaced, onQueryChange:query => log.push(['query', query]),
        onFiltersChange:filters => log.push(['filters', filters]), externalConditions:{ active:true, onReset:() => log.push(['external']) } }));
      await type(search(f.node), '없는 이름');
      log.length = 0;
      await activate(button(f.node, resetName));
      assert.deepEqual(log, [['query', ''], ['filters', {}], ['external']]);
      assert.deepEqual(shown(f.node), ['P1', 'P2']);
      assert.equal(document.activeElement, search(f.node));
    } finally { await f.dispose(); }
  });
}

test('the grid reports no change of its own when only external conditions apply', async () => {
  const f = fixture(), log = [];
  try {
    const requests = [];
    await f.render(h(DataGrid, { ...base, rows:[], onQueryChange:query => log.push(query), onFiltersChange:filters => log.push(filters),
      server:{ request:serverRequest, rowCount:0, onRequestChange:request => requests.push(request) }, externalConditions:{ active:true, onReset:() => log.push('external') } }));
    requests.length = 0;
    await activate(button(f.node, '조건 초기화'));
    assert.deepEqual(log, ['external']);
    assert.deepEqual(requests, [], 'an app that queries on each callback sends one request');
  } finally { await f.dispose(); }
});

test('omitting externalConditions, or passing them inactive, keeps the previous rules', async () => {
  const f = fixture();
  try {
    for (const externalConditions of [undefined, { active:false, onReset() { assert.fail('inactive conditions are not reset'); } }]) {
      await f.render(h(DataGrid, { ...base, rows:[], externalConditions }));
      assert.match(region(f.node).textContent, /등록된 데이터가 없습니다/);
      assert.equal(button(f.node, '조건 초기화'), undefined);
      await f.render(h(DataGrid, { ...base, rows:registered.slice(0, 2), externalConditions }));
      await type(search(f.node), '없는 이름');
      await activate(button(f.node, '조건 초기화'));
      assert.deepEqual(shown(f.node), ['P1', 'P2']);
    }
  } finally { await f.dispose(); }
});

test('no empty view hides loading or an error, even when the slot shows nothing', async () => {
  const f = fixture(), externalConditions = { active:true, onReset() {} };
  try {
    for (const views of [undefined, slots, { emptyState:null }]) {
      const props = { ...base, rows:[], slots:views, externalConditions };
      await f.render(h(DataGrid, { ...props, loading:true }));
      assert.match(region(f.node).textContent, /불러오는 중/);
      assert.doesNotMatch(f.node.textContent, /결과가 없습니다/);
      await f.render(h(DataGrid, { ...props, error:'조회하지 못했습니다.', onRetry() {} }));
      assert.match(region(f.node).textContent, /조회하지 못했습니다/);
      assert.ok(button(f.node, '다시 시도'));
      assert.doesNotMatch(f.node.textContent, /결과가 없습니다/);
      await f.render(h(DataGrid, props));
      assert.deepEqual(live(f.node), ['검색 결과가 없습니다.']);
      if (views?.emptyState === null) assert.equal(region(f.node).querySelector('.idsDataGrid-state'), null);
    }
  } finally { await f.dispose(); }
});

/** Lets the test answer each query of a screen that keeps its previous rows. */
function queryScreen(f, props = {}) {
  let rows = props.rows ?? registered, state = {}, retries = 0, retryTarget;
  const remote = props.server;
  const draw = () => f.render(h('div', null, h('input', { 'aria-label':'다른 작업' }),
    h(DataGrid, { ...base, ...props, rows, ...(remote && { server:{ request:serverRequest, rowCount:rows.length, onRequestChange() {} } }), ...state,
      onRetry:event => { retryTarget = event?.currentTarget; retries += 1; state = { loading:true }; void draw(); } })));
  return {
    draw, retries:() => retries, retryTarget:() => retryTarget,
    fail:() => { state = { error:'조회하지 못했습니다.' }; return draw(); },
    succeed:next => { rows = next; state = {}; return draw(); },
  };
}

for (const mode of ['client', 'server']) test(`${mode} heading labels the previous count until a retry brings new rows`, async () => {
  const f = fixture();
  try {
    const screen = queryScreen(f, mode === 'server' ? { server:true } : {});
    await screen.draw();
    assert.equal(heading(f.node), '프로젝트 목록14개 항목');
    await screen.fail();
    assert.equal(heading(f.node), '프로젝트 목록이전 조회 14개 항목');
    const retry = button(f.node, '다시 시도');
    await activate(retry);
    assert.equal(screen.retries(), 1);
    assert.equal(screen.retryTarget(), retry, 'focus tracking preserves the original button click');
    assert.equal(retry.isConnected, false);
    assert.equal(heading(f.node), '프로젝트 목록이전 조회 14개 항목');
    assert.equal(document.activeElement, region(f.node), 'focus waits in the table area');
    await screen.succeed(registered.slice(0, 3));
    assert.equal(heading(f.node), '프로젝트 목록3개 항목');
    assert.equal(document.activeElement, region(f.node));
  } finally { await f.dispose(); }
});

test('a repeated failure moves focus to the new retry button, which queries again', async () => {
  const f = fixture();
  try {
    const screen = queryScreen(f);
    await screen.draw();
    await screen.fail();
    await activate(button(f.node, '다시 시도'));
    await screen.fail();
    assert.equal(document.activeElement, button(f.node, '다시 시도'));
    await click(document.activeElement);
    assert.equal(screen.retries(), 2);
    await screen.succeed(registered.slice(0, 3));
    assert.equal(document.activeElement, region(f.node));
    await screen.fail();
    assert.equal(document.activeElement, region(f.node), 'a failure the user did not retry never moves focus');
  } finally { await f.dispose(); }
});

test('focus the user moved during a retry stays there after success and after failure', async () => {
  const f = fixture();
  try {
    const screen = queryScreen(f), other = () => f.node.querySelector('[aria-label="다른 작업"]');
    await screen.draw();
    for (const answer of [() => screen.fail(), () => screen.succeed(registered.slice(0, 3))]) {
      await screen.fail();
      await activate(button(f.node, '다시 시도'));
      await focus(other());
      await answer();
      assert.equal(document.activeElement, other());
    }
  } finally { await f.dispose(); }
});

test('the first query and a selection need no previous count', async () => {
  const f = fixture();
  try {
    const first = queryScreen(f, { rows:[] });
    await first.fail();
    assert.equal(heading(f.node), '프로젝트 목록', 'nothing was found yet');
    await activate(button(f.node, '다시 시도'));
    assert.equal(heading(f.node), '프로젝트 목록');
    await first.succeed(registered.slice(0, 3));
    assert.equal(heading(f.node), '프로젝트 목록3개 항목');
  } finally { await f.dispose(); }
  const g = fixture();
  try {
    const screen = queryScreen(g, { selectable:true, selectedRowIds:['P1', 'P2'], page:2, defaultPageSize:5 });
    await screen.draw();
    await screen.fail();
    assert.equal(heading(g.node), '프로젝트 목록2개 선택됨');
    await activate(button(g.node, '다시 시도'));
    await screen.succeed(registered);
    assert.equal(heading(g.node), '프로젝트 목록2개 선택됨');
    assert.deepEqual(shown(g.node), ['P6', 'P7', 'P8', 'P9', 'P10'], 'the page is kept');
  } finally { await g.dispose(); }
});
