// Further search results: the end of the list requests the next page once, a failure keeps what is
// already there, and virtualized lists keep only part of their options in the document.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { LocaleProvider, MultiSelect, SearchSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const items = (count, from = 0, name = '항목') => Array.from({ length:count }, (_, index) => ({ value:`${name}${from + index}`, label:`${name} ${from + index}` }));
const variants = [
  { name:'SearchSelect', Component:SearchSelect, props:{} },
  { name:'MultiSelect', Component:MultiSelect, props:{ searchable:true, showSelectAll:true } },
  { name:'virtualized MultiSelect', Component:MultiSelect, props:{ searchable:true, showSelectAll:true, virtualized:true } },
];

/** Renders a field whose props the test changes, like an app that answers its requests. */
async function mount(Component, initial, wrap = element => element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  let props = { label:'거래처', ...initial };
  const set = async next => {
    props = { ...props, ...next };
    await act(async () => root.render(wrap(h('form', null, h(Component, props)))));
  };
  await set({});
  const control = node.querySelector('[id$="-trigger"]');
  await act(async () => { control.focus(); control.click(); });
  const input = node.querySelector('.idsSelect-popupInput') ?? control;
  return {
    node, set, input,
    active:() => document.getElementById(input.getAttribute('aria-activedescendant')),
    options:() => [...node.querySelectorAll('[role="option"]')],
    status:() => node.querySelector('.idsSelect-empty')?.textContent ?? null,
    announced:() => node.querySelector('.idsSelect-visuallyHidden[role="status"]')?.textContent ?? null,
    bulk:() => node.querySelector('.idsSelect-bulkAction'),
    retry:() => node.querySelector('.idsSelect-retry'),
    key:async (key, times = 1) => { for (let i = 0; i < times; i++) await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true }))); },
    type:async value => act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles:true }));
    }),
    click:async element => act(async () => element.click()),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
  };
}

for (const { name, Component, props } of variants) {
  test(`${name} requests the next page once when the keyboard nears the end`, async () => {
    const calls = [];
    const view = await mount(Component, { ...props, searchMode:'server', options:items(12), hasMore:true, onLoadMore:query => calls.push(query) });
    assert.deepEqual(calls, [], 'the first options are far from the end');
    await view.key('ArrowDown', 6);
    assert.deepEqual(calls, []);
    await view.key('ArrowDown');
    assert.deepEqual(calls, ['']);
    // Neither moving on nor rendering again asks for the page that is on its way.
    await view.set({ loadMoreStatus:'loading' });
    await view.key('ArrowDown', 9);
    assert.equal(view.active().textContent, '항목 11', 'the last option does not wrap to the first one');
    assert.deepEqual(calls, ['']);
    assert.match(view.announced(), /불러오는 중/);

    await view.set({ options:items(24), loadMoreStatus:'idle' });
    assert.equal(view.active().textContent, '항목 11');
    assert.match(view.announced(), /12개/);
    assert.deepEqual(calls, ['']);
    await view.key('ArrowDown', 8);
    assert.equal(view.active().textContent, '항목 19');
    assert.deepEqual(calls, ['', '']);

    // The last page ends the requests, and the list goes round again.
    await view.set({ options:items(26), hasMore:false });
    await view.key('ArrowDown', 7);
    assert.equal(view.active().textContent, '항목 0');
    assert.deepEqual(calls, ['', '']);
    await view.dispose();
  });

  test(`${name} keeps its results after a failure and retries only on request`, async () => {
    const calls = [], values = [], queries = [];
    const view = await mount(Component, {
      ...props, searchMode:'server', options:items(6), hasMore:true, onLoadMore:query => calls.push(query),
      onQueryChange:query => queries.push(query), onValueChange:value => values.push(value),
    });
    await view.type('항');
    await view.key('ArrowDown', 3);
    calls.length = 0;
    await view.set({ loadMoreStatus:'loading' });
    const before = view.active().textContent;
    await view.set({ loadMoreStatus:'error' });
    assert.equal(view.options().length, 6);
    assert.equal(view.active().textContent, before);
    assert.equal(view.input.value, '항');
    assert.match(view.status(), /다음 결과를 불러오지 못했습니다/);
    await view.key('ArrowDown', 5);
    assert.deepEqual(calls, [], 'no request without the user asking for it');
    await view.click(view.retry());
    assert.deepEqual(calls, ['항']);
    assert.equal(document.activeElement, view.input);
    assert.deepEqual(queries, ['항'], 'the search itself did not run again');
    assert.deepEqual(values, []);
    await view.set({ loadMoreStatus:'loading' });
    assert.equal(view.retry(), null);
    await view.set({ loadMoreStatus:'idle', options:items(9), hasMore:false });
    assert.equal(view.options().length, 9);
    await view.dispose();
  });
}

test('results that arrive while the first page is loading or failed request nothing', async () => {
  const calls = [];
  const view = await mount(SearchSelect, { searchMode:'server', options:items(3), hasMore:true, searchStatus:'loading', onLoadMore:query => calls.push(query) });
  await view.set({ searchStatus:'error', onRetry:() => {} });
  await view.key('ArrowDown', 2);
  assert.deepEqual(calls, []);
  // A new search text asks again, also when it finds as many options as the one before.
  await view.set({ searchStatus:'success' });
  assert.deepEqual(calls, ['']);
  await view.type('항');
  await view.set({ searchStatus:'loading' });
  await view.set({ searchStatus:'success', options:items(3, 50) });
  assert.equal(calls.at(-1), '항');
  await view.dispose();
});

test('an answer without new options is not requested again and again', async () => {
  for (const options of [items(3), []]) {
    const calls = [];
    const view = await mount(SearchSelect, { searchMode:'server', options, hasMore:true, onLoadMore:query => calls.push(query) });
    const answer = async (next, status = 'idle') => {
      await view.set({ loadMoreStatus:'loading' });
      await view.set({ loadMoreStatus:status, options:next });
    };
    assert.deepEqual(calls, ['']);
    await answer([...options]);
    await answer([...options]);
    await view.key('ArrowDown', 3);
    assert.deepEqual(calls, [''], 'nor by moving on');
    assert.equal(view.node.querySelector('.idsSelect-more')?.textContent ?? '', '', 'nothing claims to load');
    if (!options.length) assert.match(view.status(), /검색어를 입력하세요/);

    // After a failure the button asks each time, and an answer without new options ends there too.
    await answer([...options], 'error');
    assert.deepEqual(calls, ['']);
    await view.click(view.retry());
    assert.equal(calls.length, 2);
    await answer([...options], 'error');
    await view.click(view.retry());
    assert.equal(calls.length, 3);
    await answer([...options]);
    assert.equal(calls.length, 3);

    // Other results ask again, also when there are as many of them.
    await answer(items(3, 60));
    assert.equal(calls.length, 4);
    await answer(items(4, 60));
    assert.equal(calls.length, 5);
    await view.dispose();
  }
});

test('a new search and opening the list again ask for the next page of the same results', async () => {
  const calls = [];
  const view = await mount(SearchSelect, { searchMode:'server', options:items(3), hasMore:true, onLoadMore:query => calls.push(query) });
  const search = async text => {
    // The app reports the search as loading together with the new text.
    await view.set({ searchStatus:'loading' });
    await view.type(text);
    await view.set({ searchStatus:'success' });
  };
  await search('항');
  const before = calls.length;
  assert.equal(calls.at(-1), '항');
  await search('항목');
  await search('항');
  assert.deepEqual(calls.slice(before), ['항목', '항']);
  await view.key('Escape');
  await view.key('ArrowDown');
  assert.equal(calls.length, before + 3);
  await view.dispose();
});

test('without load-more or a server search nothing changes', async () => {
  const calls = [];
  for (const props of [{ hasMore:true }, { searchMode:'local', hasMore:true, onLoadMore:() => calls.push(1) }, { searchMode:'server' }, { searchMode:'server', readOnly:true, hasMore:true, onLoadMore:() => calls.push(1) }]) {
    const view = await mount(SearchSelect, { options:items(3), ...props });
    await view.key('ArrowDown', 3);
    if (!props.readOnly) assert.equal(view.active().textContent, '항목 0');
    assert.equal(view.node.querySelector('.idsSelect-more'), null);
    assert.equal(view.node.querySelector('[aria-setsize]'), null);
    await view.dispose();
  }
  assert.deepEqual(calls, []);
});

test('select all names the loaded results and leaves the others alone', async () => {
  const values = [];
  const loaded = [...items(3), { value:'closed', label:'휴업', disabled:true }];
  const view = await mount(MultiSelect, {
    searchable:true, showSelectAll:true, name:'partner', searchMode:'server', options:loaded, hasMore:true, loadMoreStatus:'loading',
    onLoadMore:() => {}, defaultValue:['saved'], selectedOptions:[{ value:'saved', label:'저장한 거래처' }], onValueChange:value => values.push(value),
  });
  assert.equal(view.bulk().textContent, '불러온 결과 3개 선택');
  await view.click(view.bulk());
  assert.deepEqual(values.at(-1), ['saved', '항목0', '항목1', '항목2']);
  assert.equal(view.bulk().textContent, '불러온 결과 3개 해제');
  await view.set({ options:[...loaded, ...items(2, 3)], hasMore:false, loadMoreStatus:'idle' });
  assert.equal(view.bulk().textContent, '검색 결과 5개 선택', 'the new results are not selected');
  assert.deepEqual(new FormData(view.node.querySelector('form')).getAll('partner'), ['saved', '항목0', '항목1', '항목2']);
  await view.dispose();
});

test('the texts of further results are translated', async () => {
  const view = await mount(MultiSelect, { searchable:true, showSelectAll:true, searchMode:'server', options:items(1), hasMore:true, loadMoreStatus:'error', onLoadMore:() => {} }, element => h(LocaleProvider, { locale:'en' }, element));
  assert.equal(view.bulk().textContent, 'Select 1 loaded result');
  assert.equal(view.status(), "Couldn't load more results.");
  await view.dispose();
});

test('a virtualized list searches, moves and selects across all options', async () => {
  const values = [];
  const options = items(3000).map((option, index) => index === 2999 ? { ...option, disabled:true } : option);
  const view = await mount(MultiSelect, { searchable:true, showSelectAll:true, virtualized:true, options, defaultValue:['항목1500'], onValueChange:value => values.push(value) });
  assert.ok(view.options().length < 60, `${view.options().length} options in the document`);
  assert.equal(view.active().textContent, '항목 1500', 'the list opens on its selection');
  assert.equal(view.active().getAttribute('aria-posinset'), '1501');
  assert.equal(view.active().getAttribute('aria-setsize'), '3000');
  await view.type('항목 29');
  assert.equal(view.bulk().textContent, '검색 결과 110개 선택');
  await view.click(view.bulk());
  assert.equal(values.at(-1).length, 111);
  await view.type('');
  // From the first option up to the last one that can be chosen.
  while (view.active().textContent !== '항목 0') await view.key('ArrowUp', 1500);
  await view.key('ArrowUp');
  assert.equal(view.active().textContent, '항목 2998');
  assert.ok(view.options().length < 60);
  await view.dispose();
});
