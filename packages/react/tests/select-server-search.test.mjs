// Server search: SearchSelect and searchable MultiSelect show the results the app fetched for the
// search text, tell loading, failure and empty results apart, retry the same search and keep the
// chosen labels and form values when later results no longer contain them.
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
const { MultiSelect, SearchSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

// Employee numbers and teams live in the description, so a label filter would drop server matches.
const people = [
  { value:'kim', label:'김하늘', description:'E101 · 디자인팀' },
  { value:'lee', label:'이도윤', description:'E102 · 개발팀' },
  { value:'park', label:'박서연', description:'E103 · 개발팀' },
  { value:'jung', label:'정하린', description:'E104 · 개인정보보호팀' },
  { value:'choi', label:'최유진', description:'E105 · 운영팀', disabled:true },
];
const match = query => people.filter(person => `${person.label} ${person.description}`.includes(query));
const variants = [
  { name:'SearchSelect', Component:SearchSelect, multiple:false, props:{} },
  { name:'default MultiSelect', Component:MultiSelect, multiple:true, props:{ searchable:true } },
  { name:'inline MultiSelect', Component:MultiSelect, multiple:true, props:{ searchable:true, presentation:'inline' } },
];
const text = {
  prompt:'검색어를 입력하세요.',
  loading:'검색 결과를 불러오는 중입니다.',
  failed:'검색 결과를 불러오지 못했습니다.',
  empty:'검색 결과가 없습니다.',
};

/** Holds each request until the test answers it, so responses can arrive in any order. */
function createServer() {
  const requests = [];
  return {
    requests,
    search: query => new Promise((resolve, reject) => {
      requests.push({ query, resolve:() => resolve(match(query)), reject:() => reject(new Error(`${query} 검색 실패`)) });
    }),
  };
}

/** The app side: requests results for each search text and applies only the latest response. */
function App({ Component, server, events, controlled = false, initial, ...props }) {
  const [options, setOptions] = React.useState([]);
  const [status, setStatus] = React.useState('success');
  const [value, setValue] = React.useState(initial);
  const latest = React.useRef(null);
  const load = query => {
    latest.current?.abort();
    latest.current = null;
    if (!query.trim()) {
      setOptions([]);
      setStatus('success');
      return;
    }
    const request = new AbortController();
    latest.current = request;
    setStatus('loading');
    server.search(query).then(
      items => { if (!request.signal.aborted) { setOptions(items); setStatus('success'); } },
      () => { if (!request.signal.aborted) setStatus('error'); }
    );
  };
  const valueProps = controlled
    ? { value, onValueChange:next => { events.values.push(next); setValue(next); } }
    : { defaultValue:initial, onValueChange:next => events.values.push(next) };
  return h(Component, {
    ...props, ...valueProps, searchMode:'server', options, searchStatus:status,
    onQueryChange:query => { events.queries.push(query); load(query); },
    onRetry:query => { events.retries.push(query); load(query); },
  });
}

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
const createEvents = () => ({ values:[], queries:[], retries:[] });
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function focus(element) { assert.ok(element); await act(async () => element.focus()); }
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
async function key(element, value, init = {}) {
  const event = new KeyboardEvent('keydown', { key:value, bubbles:true, cancelable:true, ...init });
  for (const property of ['isComposing', 'keyCode']) {
    if (property in init && event[property] !== init[property]) Object.defineProperty(event, property, { value:init[property] });
  }
  await act(async () => element.dispatchEvent(event));
  return event;
}
async function respond(request, ok = true) {
  await act(async () => {
    if (ok) request.resolve(); else request.reject();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}
const composingEnter = { isComposing:true, keyCode:229 };
const control = node => node.querySelector('[id$="-trigger"]');
const expanded = node => control(node).getAttribute('aria-expanded');
const listbox = node => node.querySelector('[role="listbox"]');
const statusText = node => node.querySelector('.idsSelect-empty')?.textContent ?? null;
const retryButton = node => node.querySelector('.idsSelect-retry');
const bulk = node => node.querySelector('.idsSelect-bulkAction');
const optionLabels = node => [...node.querySelectorAll('[role="option"] .idsSelect-optionLabel')].map(label => label.textContent);
const activeLabel = input => document.getElementById(input.getAttribute('aria-activedescendant'))?.querySelector('.idsSelect-optionLabel').textContent;
const searchInput = (node, variant) => variant.multiple ? node.querySelector('.idsSelect-popupInput') : control(node);
async function openSearch(node, variant) {
  // A press moves focus to the SearchSelect input before its click opens the list.
  if (!variant.multiple) await focus(control(node));
  await click(control(node));
  assert.equal(expanded(node), 'true');
  const input = searchInput(node, variant);
  assert.equal(document.activeElement, input);
  return input;
}
/** What the field shows for the selection: the input text, the trigger labels or the tags. */
function shown(node, variant) {
  if (!variant.multiple) return control(node).value;
  if (variant.props.presentation === 'inline') return [...node.querySelectorAll('.idsSelect-tag .idsSelect-tagLabel')].map(tag => tag.textContent).join(', ');
  return node.querySelector('.idsSelect-valueText').textContent;
}
const formValue = (form, variant, name) => variant.multiple ? new FormData(form).getAll(name) : new FormData(form).get(name);

for (const controlled of [false, true]) {
  test(`${controlled ? 'controlled' : 'uncontrolled'} SearchSelect shows server results as given and keeps the chosen label after they change`, async () => {
    const f = fixture(), server = createServer(), events = createEvents();
    try {
      await f.render(h('form', null, h(App, { Component:SearchSelect, server, events, controlled, initial:'', label:'담당자', name:'owner', required:true })));
      const form = f.node.querySelector('form');
      const input = await openSearch(f.node, variants[0]);
      assert.equal(statusText(f.node), text.prompt, 'an empty search without results asks for a search text');

      await type(input, 'E102');
      assert.deepEqual(events.queries, ['E102']);
      assert.equal(server.requests.length, 1);
      assert.equal(statusText(f.node), text.loading);
      assert.equal(listbox(f.node).getAttribute('aria-busy'), 'true');
      assert.deepEqual(optionLabels(f.node), []);
      const pending = await key(input, 'Enter');
      assert.equal(pending.defaultPrevented, true, 'Enter does not submit the form while results load');
      assert.deepEqual(events.values, [], 'nothing can be chosen while results load');

      await respond(server.requests[0]);
      assert.deepEqual(optionLabels(f.node), ['이도윤'], 'the employee number is not part of the label');
      assert.equal(statusText(f.node), null);
      assert.equal(listbox(f.node).hasAttribute('aria-busy'), false);
      assert.equal(activeLabel(input), '이도윤', 'new results start from the first enabled result');

      await key(input, 'Enter', composingEnter);
      assert.deepEqual(events.values, [], 'a composing Enter belongs to the input method');
      assert.equal(input.value, 'E102');

      await key(input, 'Enter');
      assert.deepEqual(events.values, ['lee']);
      assert.equal(expanded(f.node), 'false');
      assert.equal(input.value, '이도윤');
      assert.deepEqual(events.queries, ['E102', ''], 'closing the list reports the cleared search');
      assert.deepEqual(new FormData(form).get('owner'), 'lee');
      assert.equal(form.checkValidity(), true);

      // The next results do not contain the chosen person.
      await type(input, '디자인');
      await respond(server.requests[1]);
      assert.deepEqual(optionLabels(f.node), ['김하늘']);
      assert.equal(f.node.querySelector('[role="option"][aria-selected="true"]'), null);
      await key(input, 'Escape');
      assert.equal(expanded(f.node), 'false');
      assert.equal(input.value, '이도윤');
      assert.equal(new FormData(form).get('owner'), 'lee');
      assert.equal(form.checkValidity(), true);
      assert.deepEqual(events.values, ['lee'], 'searching never changes the selection');
    } finally { await f.dispose(); }
  });
}

for (const variant of variants) {
  test(`${variant.name} keeps the results of the latest search when an earlier response arrives late`, async () => {
    const f = fixture(), server = createServer(), events = createEvents();
    try {
      await f.render(h(App, { Component:variant.Component, server, events, initial:variant.multiple ? [] : '', label:'담당자', ...variant.props }));
      const input = await openSearch(f.node, variant);
      await type(input, '개');
      await type(input, '개발');
      assert.deepEqual(server.requests.map(request => request.query), ['개', '개발']);
      assert.equal(statusText(f.node), text.loading);

      await respond(server.requests[1]);
      assert.deepEqual(optionLabels(f.node), ['이도윤', '박서연']);
      await respond(server.requests[0]);
      assert.deepEqual(optionLabels(f.node), ['이도윤', '박서연'], 'the late response for 개 is ignored');
      assert.equal(input.value, '개발');
      assert.equal(statusText(f.node), null);
      assert.deepEqual(events.values, []);
    } finally { await f.dispose(); }
  });

  test(`${variant.name} tells a failed search apart and retries the same search text`, async () => {
    const f = fixture(), server = createServer(), events = createEvents();
    try {
      await f.render(h(App, { Component:variant.Component, server, events, initial:variant.multiple ? [] : '', label:'담당자', ...variant.props }));
      const input = await openSearch(f.node, variant);
      await type(input, '개발');
      await respond(server.requests[0], false);
      assert.equal(statusText(f.node), text.failed);
      assert.equal(f.node.querySelector('.idsSelect-empty').dataset.status, 'error');
      assert.equal(listbox(f.node).hidden, true, 'retry is available without exposing an empty listbox');
      assert.deepEqual(optionLabels(f.node), [], 'the previous results cannot be chosen after a failure');
      assert.equal(retryButton(f.node).textContent, '다시 시도');
      assert.equal(retryButton(f.node).type, 'button');

      await key(input, 'Enter', composingEnter);
      assert.equal(server.requests.length, 1, 'a composing Enter does not retry');

      await key(input, 'Enter');
      assert.deepEqual(events.retries, ['개발']);
      assert.deepEqual(server.requests.map(request => request.query), ['개발', '개발']);
      assert.equal(input.value, '개발', 'the search text stays');
      assert.equal(statusText(f.node), text.loading);
      assert.equal(retryButton(f.node), null);

      await respond(server.requests[1], false);
      await focus(retryButton(f.node));
      await click(retryButton(f.node));
      assert.deepEqual(events.retries, ['개발', '개발']);
      assert.equal(document.activeElement, input, 'focus returns to the search when the retry action leaves');
      assert.equal(input.value, '개발');
      assert.equal(expanded(f.node), 'true');

      await respond(server.requests[2]);
      assert.deepEqual(optionLabels(f.node), ['이도윤', '박서연']);
      assert.equal(retryButton(f.node), null);

      await type(input, '없는 사람');
      await respond(server.requests[3]);
      assert.equal(statusText(f.node), text.empty, 'only a successful search without results is empty');
      assert.equal(f.node.querySelector('.idsSelect-empty').hasAttribute('data-status'), false);
      assert.equal(listbox(f.node).hidden, true, 'only the empty-result message is exposed');
      assert.equal(retryButton(f.node), null);

      await key(input, 'Escape');
      assert.equal(expanded(f.node), 'false');
      assert.deepEqual(events.values, [], 'searching, failing and retrying never change the selection');
      assert.equal(events.queries.at(-1), '');
    } finally { await f.dispose(); }
  });

  test(`${variant.name} reaches the retry action with Tab and closes from it with Tab or Escape`, async () => {
    const f = fixture(), server = createServer(), events = createEvents();
    try {
      await f.render(h(App, { Component:variant.Component, server, events, initial:variant.multiple ? [] : '', label:'담당자', ...variant.props }));
      let input = await openSearch(f.node, variant);
      await type(input, '개발');
      await respond(server.requests[0], false);

      let event = await key(input, 'Tab');
      assert.equal(event.defaultPrevented, false, 'the browser moves focus toward the retry action');
      assert.equal(expanded(f.node), 'true');
      await focus(retryButton(f.node));
      event = await key(retryButton(f.node), 'Tab', { shiftKey:true });
      assert.equal(expanded(f.node), 'true', 'Shift+Tab returns toward the search');
      event = await key(retryButton(f.node), 'Tab');
      assert.equal(event.defaultPrevented, false);
      assert.equal(expanded(f.node), 'false', 'Tab after the retry action closes the list');
      assert.equal(events.queries.at(-1), '');

      input = await openSearch(f.node, variant);
      await type(input, '개발');
      await respond(server.requests[1], false);
      await focus(retryButton(f.node));
      await key(retryButton(f.node), 'Escape');
      assert.equal(expanded(f.node), 'false');
      assert.equal(document.activeElement, control(f.node), 'Escape returns focus to the field control');
      assert.equal(expanded(f.node), 'false', 'returning focus does not reopen the list');
      assert.deepEqual(events.retries, []);

      // Without onRetry a failure shows no action and Tab leaves the list at once.
      await f.render(h(variant.Component, { key:'plain', label:'담당자', searchMode:'server', options:[], searchStatus:'error', ...variant.props }));
      input = await openSearch(f.node, variant);
      assert.equal(statusText(f.node), text.failed);
      assert.equal(retryButton(f.node), null);
      await key(input, 'Tab');
      assert.equal(expanded(f.node), 'false');
    } finally { await f.dispose(); }
  });
}

for (const variant of variants.slice(1)) {
  for (const controlled of [false, true]) {
    test(`${controlled ? 'controlled' : 'uncontrolled'} ${variant.name} keeps labels, tags and form values across results and applies bulk actions to the current results`, async () => {
      const f = fixture(), server = createServer(), events = createEvents();
      try {
        await f.render(h('form', null, h(App, {
          Component:MultiSelect, server, events, controlled, initial:['kim'], label:'참여자', name:'people',
          showSelectAll:true, clearable:true, selectedOptions:[{ value:'kim', label:'김하늘' }], ...variant.props,
        })));
        const form = f.node.querySelector('form');
        assert.equal(shown(f.node, variant), '김하늘', 'a saved value shows its label before any search');
        assert.deepEqual(formValue(form, variant, 'people'), ['kim']);

        const input = await openSearch(f.node, variant);
        assert.equal(statusText(f.node), text.prompt);
        assert.equal(bulk(f.node).disabled, true);

        await type(input, '개발');
        assert.equal(bulk(f.node).disabled, true, 'the bulk action waits for the results');
        assert.equal(bulk(f.node).textContent, '검색 결과 0개 선택');
        await key(input, 'Enter');
        assert.deepEqual(events.values, []);

        await respond(server.requests[0]);
        assert.deepEqual(optionLabels(f.node), ['이도윤', '박서연']);
        assert.equal(bulk(f.node).textContent, '검색 결과 2개 선택');
        await key(input, 'Enter', composingEnter);
        assert.deepEqual(events.values, []);
        await key(input, 'Enter');
        assert.deepEqual(events.values, [['kim', 'lee']]);
        assert.equal(expanded(f.node), 'true', 'multiple selection keeps the list open');

        await click(bulk(f.node));
        assert.deepEqual(events.values.at(-1), ['kim', 'lee', 'park']);
        assert.equal(shown(f.node, variant), '김하늘, 이도윤, 박서연');
        assert.equal(bulk(f.node).textContent, '검색 결과 2개 해제');

        // New results without lee and park keep their labels, order and form values.
        await type(input, '디자인');
        await respond(server.requests[1]);
        assert.deepEqual(optionLabels(f.node), ['김하늘']);
        assert.equal(shown(f.node, variant), '김하늘, 이도윤, 박서연');
        assert.deepEqual(formValue(form, variant, 'people'), ['kim', 'lee', 'park']);
        assert.equal(bulk(f.node).textContent, '검색 결과 1개 해제');
        await click(bulk(f.node));
        assert.deepEqual(events.values.at(-1), ['lee', 'park'], 'only the current result is deselected');
        assert.equal(shown(f.node, variant), '이도윤, 박서연');

        // A disabled match is not part of the bulk action.
        await type(input, '팀');
        await respond(server.requests[2]);
        assert.deepEqual(optionLabels(f.node), ['김하늘', '이도윤', '박서연', '정하린', '최유진']);
        assert.equal(bulk(f.node).textContent, '검색 결과 4개 선택');

        await key(input, 'Escape');
        assert.equal(expanded(f.node), 'false');
        assert.equal(shown(f.node, variant), '이도윤, 박서연');
        assert.deepEqual(formValue(form, variant, 'people'), ['lee', 'park']);
        assert.equal(control(f.node).getAttribute('aria-label'), '참여자: 이도윤, 박서연');

        await click(f.node.querySelector(variant.props.presentation === 'inline' ? '.idsSelect-inlineClear' : '.idsSelect-clear'));
        assert.deepEqual(events.values.at(-1), []);
        assert.deepEqual(formValue(form, variant, 'people'), []);
      } finally { await f.dispose(); }
    });
  }
}

test('selectedOptions labels saved values, a missing label falls back to the value, and the form keeps both', async () => {
  const f = fixture();
  try {
    const render = props => f.render(h('form', null, h(SearchSelect, { label:'담당자', name:'owner', required:true, options:[], ...props })));
    await render({ key:'known', searchMode:'server', defaultValue:'kim', selectedOptions:[{ value:'kim', label:'김하늘' }] });
    const form = () => f.node.querySelector('form');
    assert.equal(control(f.node).value, '김하늘');
    assert.equal(new FormData(form()).get('owner'), 'kim');
    assert.equal(form().checkValidity(), true, 'a value missing from the results still counts as selected');
    await render({ key:'known', searchMode:'server', defaultValue:'kim', options:[{ value:'lee', label:'이도윤' }] });
    assert.equal(control(f.node).value, '김하늘', 'the initial label survives when only the next page of results is supplied');
    assert.equal(new FormData(form()).get('owner'), 'kim');

    await render({ key:'unknown', searchMode:'server', defaultValue:'kim' });
    assert.equal(control(f.node).value, 'kim', 'without a label the value stays visible instead of disappearing');
    assert.equal(new FormData(form()).get('owner'), 'kim');

    await render({ key:'local', defaultValue:'kim', selectedOptions:[{ value:'kim', label:'김하늘' }] });
    assert.equal(control(f.node).value, '', 'local search keeps treating values outside options as unselected');
    assert.equal(new FormData(form()).get('owner'), '');
    let valid;
    // The invalid event shows the required error and focuses the field, which updates state.
    await act(async () => { valid = form().checkValidity(); });
    assert.equal(valid, false);

    await f.render(h('form', null, h(MultiSelect, {
      label:'참여자', name:'people', searchable:true, presentation:'inline', searchMode:'server', options:[people[2]],
      defaultValue:['lee', 'park', 'unknown'], selectedOptions:[{ value:'lee', label:'이도윤' }, { value:'park', label:'예전 이름' }],
    })));
    assert.deepEqual([...f.node.querySelectorAll('.idsSelect-tag .idsSelect-tagLabel')].map(tag => tag.textContent), ['이도윤', '박서연', 'unknown'], 'current results win over selectedOptions and the selection order stays');
    assert.deepEqual(new FormData(form()).getAll('people'), ['lee', 'park', 'unknown']);
  } finally { await f.dispose(); }
});

test('form reset restores the saved selection and reports the cleared search', async () => {
  const f = fixture(), server = createServer(), events = createEvents();
  try {
    await f.render(h('form', null, h(App, { Component:SearchSelect, server, events, initial:'kim', label:'담당자', name:'owner', selectedOptions:[{ value:'kim', label:'김하늘' }] })));
    const form = f.node.querySelector('form');
    const input = await openSearch(f.node, variants[0]);
    await type(input, '개발');
    await respond(server.requests[0]);
    await key(input, 'ArrowDown');
    await key(input, 'Enter');
    assert.deepEqual(events.values, ['park']);
    assert.equal(input.value, '박서연');

    await type(input, 'E10');
    assert.equal(events.queries.at(-1), 'E10');
    await act(async () => form.reset());
    assert.equal(expanded(f.node), 'false');
    assert.equal(input.value, '김하늘');
    assert.equal(new FormData(form).get('owner'), 'kim');
    assert.equal(events.queries.at(-1), '', 'the reset search is reported so the app can drop its pending request');
  } finally { await f.dispose(); }
});

test('local search stays the default and reports the search text without a server', async () => {
  const f = fixture(), queries = [], values = [];
  try {
    await f.render(h(SearchSelect, { label:'담당자', options:people, onQueryChange:query => queries.push(query), onValueChange:value => values.push(value) }));
    const input = await openSearch(f.node, variants[0]);
    await type(input, 'E102');
    assert.deepEqual(optionLabels(f.node), []);
    assert.equal(statusText(f.node), text.empty, 'local search filters by label');
    await type(input, '이도');
    assert.deepEqual(optionLabels(f.node), ['이도윤']);
    await key(input, 'Escape');
    assert.deepEqual(queries, ['E102', '이도', '']);
    assert.deepEqual(values, []);

    for (const variant of variants.slice(1)) {
      await f.render(h(MultiSelect, { key:variant.name, label:'참여자', options:people, ...variant.props }));
      const search = await openSearch(f.node, variant);
      await type(search, 'E102');
      assert.equal(statusText(f.node), text.empty);
      await type(search, '팀');
      assert.deepEqual(optionLabels(f.node), [], '팀 appears only in descriptions');
      await key(search, 'Escape');
    }

    // A loading status also holds back locally filtered options.
    await f.render(h(SearchSelect, { key:'loading', label:'담당자', options:people, searchStatus:'loading' }));
    await openSearch(f.node, variants[0]);
    assert.deepEqual(optionLabels(f.node), []);
    assert.equal(statusText(f.node), text.loading);
  } finally { await f.dispose(); }
});

test('read-only and disabled fields show no retry action', async () => {
  const f = fixture(), retries = [];
  try {
    for (const state of [{ readOnly:true }, { disabled:true }]) {
      await f.render(h(MultiSelect, { key:Object.keys(state)[0], label:'참여자', searchable:true, searchMode:'server', options:[], searchStatus:'error', onRetry:query => retries.push(query), ...state }));
      assert.equal(retryButton(f.node), null);
    }
    assert.deepEqual(retries, []);
  } finally { await f.dispose(); }
});
