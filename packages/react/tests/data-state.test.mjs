import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { DataState, TextField, Button, useDataState } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const deferred = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const buttonNamed = (container, name) => [...container.querySelectorAll('button')].find(button => button.textContent === name);
const statusText = container => container.querySelector('.idsDataState-status').textContent;
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

test('DataState renders the public TextField and Button markup instead of legacy class names', () => {
  const props = { load: async () => [], matches: () => true, getKey: item => item, renderItem: item => item, searchLabel: '프로젝트 검색' };
  const markup = renderToStaticMarkup(h(DataState, props));
  assert.doesNotMatch(markup, /idsTextField-input|button--|button-inline|field-label|component-helper/);
  const doc = new JSDOM(`<body>${markup}</body>`).window.document;
  const input = doc.querySelector('input');
  const label = doc.querySelector(`label[for="${input.id}"]`);
  assert.equal(label.textContent, '프로젝트 검색');
  assert.equal(input.type, 'search');
  // The search field and action share the classes and sizes of the standalone public components.
  const field = new JSDOM(`<body>${renderToStaticMarkup(h(TextField, { label: '프로젝트 검색', type: 'search', value: '', onChange() {} }))}</body>`).window.document;
  assert.equal(input.className, field.querySelector('input').className);
  assert.equal(input.parentElement.className, field.querySelector('input').parentElement.className);
  assert.equal(input.parentElement.getAttribute('data-size'), 'md');
  const action = doc.querySelector('.idsDataState-action');
  const standalone = new JSDOM(`<body>${renderToStaticMarkup(h(Button, { variant: 'outline' }, '목록 불러오기'))}</body>`).window.document.querySelector('button');
  assert.equal(action.className, `${standalone.className} idsDataState-action`);
  assert.equal(action.getAttribute('data-size'), standalone.getAttribute('data-size'));
  assert.equal(action.getAttribute('type'), 'button');
  assert.equal(action.textContent, '목록 불러오기');
  const root = doc.querySelector('section');
  assert.equal(root.className, 'idsDataState-root', 'only the prefixed class is rendered');
  assert.equal(root.getAttribute('data-state'), 'empty');
});

test('DataState keeps one action through loading, retries errors and returns keyboard focus after a request', async () => {
  const f = fixture(), requests = [];
  const load = () => { const request = deferred(); requests.push(request); return request.promise; };
  try {
    await f.render(h(DataState, { load, matches: (item, query) => item.includes(query), getKey: item => item, renderItem: item => item }));
    const action = f.container.querySelector('.idsDataState-action');
    action.focus();
    await act(async () => action.click());
    assert.equal(f.container.querySelector('section').getAttribute('aria-busy'), 'true');
    assert.equal(f.container.querySelector('.idsDataState-action'), action);
    assert.equal(action.disabled, true);
    assert.equal(action.getAttribute('aria-busy'), 'true');
    assert.equal(statusText(f.container), '목록을 불러오는 중입니다.');
    // A browser may move focus to the body while the loading button is disabled.
    action.blur();
    await act(async () => { requests[0].reject(new Error('network')); });
    assert.equal(statusText(f.container), '목록을 불러오지 못했습니다.');
    assert.equal(action.textContent, '다시 시도');
    assert.equal(action.disabled, false);
    assert.ok(action.classList.contains('idsButton-outline'));
    assert.equal(document.activeElement, action);

    await act(async () => action.click());
    action.blur();
    await act(async () => { requests[1].resolve(['디자인', '개발']); });
    assert.equal(requests.length, 2);
    assert.equal(statusText(f.container), '2개 항목을 표시합니다.');
    assert.equal(action.textContent, '새로고침');
    assert.equal(document.activeElement, action);
    assert.deepEqual([...f.container.querySelectorAll('.idsList-root li')].map(item => item.textContent), ['디자인', '개발']);
  } finally { await f.dispose(); }
});

test('DataState does not take focus back when the person moved to the search field during loading', async () => {
  const f = fixture();
  const request = deferred();
  try {
    await f.render(h(DataState, { load: () => request.promise, matches: () => true, getKey: item => item, renderItem: item => item }));
    const action = f.container.querySelector('.idsDataState-action');
    action.focus();
    await act(async () => action.click());
    const input = f.container.querySelector('input');
    input.focus();
    await act(async () => { request.resolve(['디자인']); });
    assert.equal(document.activeElement, input);
  } finally { await f.dispose(); }
});

test('DataState clears an unmatched search from the action or the field and keeps the field labelled', async () => {
  const f = fixture();
  try {
    await f.render(h(DataState, { load: async () => [], initialItems: ['디자인', '개발'], matches: (item, query) => item.includes(query), getKey: item => item, renderItem: item => item, searchLabel: '팀 검색' }));
    const input = f.container.querySelector('input');
    assert.equal(f.container.querySelector(`label[for="${input.id}"]`).textContent, '팀 검색');
    await type(input, '없는 팀');
    assert.equal(statusText(f.container), '검색 결과가 없습니다.');
    const action = buttonNamed(f.container, '검색 초기화');
    assert.ok(action.classList.contains('idsButton-ghost'));
    assert.equal(f.container.querySelector('.idsList-root'), null);
    await act(async () => action.click());
    assert.equal(input.value, '');
    assert.equal(document.activeElement, input);
    assert.equal(statusText(f.container), '2개 항목을 표시합니다.');

    await type(input, '디자');
    assert.equal(statusText(f.container), '1개 항목을 표시합니다.');
    await type(input, '없는 팀');
    const clear = f.container.querySelector('button[aria-label="팀 검색 지우기"]');
    assert.equal(clear.hidden, false);
    await act(async () => clear.click());
    assert.equal(input.value, '');
    assert.equal(statusText(f.container), '2개 항목을 표시합니다.');
  } finally { await f.dispose(); }
});

test('DataState starts from defaultQuery and reports every search change without a query prop', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DataState, { load: async () => [], initialItems: ['디자인', '개발'], defaultQuery: '디자', onQueryChange: next => changes.push(next), matches: (item, query) => item.includes(query), getKey: item => item, renderItem: item => item }));
    const input = f.container.querySelector('input');
    assert.equal(input.value, '디자');
    assert.equal(statusText(f.container), '1개 항목을 표시합니다.');
    await type(input, '없는 팀');
    assert.equal(input.value, '없는 팀');
    await act(async () => buttonNamed(f.container, '검색 초기화').click());
    assert.equal(input.value, '');
    assert.deepEqual(changes, ['없는 팀', '']);
  } finally { await f.dispose(); }
});

test('DataState follows a controlled query and only requests changes from the field and the clear action', async () => {
  const f = fixture(), changes = [];
  const render = query => f.render(h(DataState, { load: async () => [], initialItems: ['디자인', '개발'], query, onQueryChange: next => changes.push(next), matches: (item, query) => item.includes(query), getKey: item => item, renderItem: item => item }));
  try {
    await render('개발');
    const input = f.container.querySelector('input');
    assert.equal(input.value, '개발');
    assert.equal(statusText(f.container), '1개 항목을 표시합니다.');
    await type(input, '없는 팀');
    assert.deepEqual(changes, ['없는 팀']);
    assert.equal(input.value, '개발', 'the parent has not accepted the typed value');
    assert.equal(statusText(f.container), '1개 항목을 표시합니다.');
    await render('없는 팀');
    assert.equal(statusText(f.container), '검색 결과가 없습니다.');
    await act(async () => buttonNamed(f.container, '검색 초기화').click());
    assert.deepEqual(changes, ['없는 팀', '']);
    assert.equal(document.activeElement, input, 'clearing still returns focus to the field');
    await render('');
    assert.equal(statusText(f.container), '2개 항목을 표시합니다.');
  } finally { await f.dispose(); }
});

test('useDataState shares the controlled query options and keeps setQuery stable', async () => {
  const f = fixture(), seen = [], setters = new Set();
  function Probe({ query, onQueryChange }) {
    const state = useDataState({ load: async () => [], initialItems: ['디자인', '개발'], matches: (item, value) => item.includes(value), query, defaultQuery: '디', onQueryChange });
    setters.add(state.setQuery);
    seen.push([state.query, state.visibleItems.length, state.status]);
    return h('button', { type: 'button', onClick: () => state.setQuery('없는 팀') }, '검색');
  }
  try {
    const changes = [];
    await f.render(h(Probe, { onQueryChange: next => changes.push(next) }));
    assert.deepEqual(seen.at(-1), ['디', 1, 'success']);
    await act(async () => f.container.querySelector('button').click());
    assert.deepEqual(seen.at(-1), ['없는 팀', 0, 'no-results']);
    await f.render(h(Probe, { query: '개', onQueryChange: next => changes.push(`controlled:${next}`) }));
    assert.deepEqual(seen.at(-1), ['개', 1, 'success']);
    await act(async () => f.container.querySelector('button').click());
    assert.deepEqual(seen.at(-1), ['개', 1, 'success'], 'a controlled query waits for the parent');
    assert.deepEqual(changes, ['없는 팀', 'controlled:없는 팀'], 'the latest onQueryChange is called');
    assert.equal(setters.size, 1);
  } finally { await f.dispose(); }
});
