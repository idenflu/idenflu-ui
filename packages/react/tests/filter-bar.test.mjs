// FilterBar lays out search fields, actions and the conditions applied to the results.
// A submitting screen queries once per submission and shows only the conditions of the
// last query; a live screen applies the fields at once and never submits. Removing a
// condition keeps keyboard focus in the bar so the next step can continue.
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
const { Button, FilterBar, LocaleProvider, Select, TextField } = await import('../dist/index.js');
const { act, createElement:h, Fragment } = React;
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
// Keyboard users focus a button before Enter or Space activates it.
const activate = async element => { await focus(element); await click(element); };
// jsdom has no implicit submission, so requestSubmit stands in for Enter in a text field.
const submit = async form => { await act(async () => form.requestSubmit()); };
async function key(element, value) {
  const event = new KeyboardEvent('keydown', { key:value, bubbles:true, cancelable:true });
  await act(async () => element.dispatchEvent(event));
  return event;
}
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const nameOf = element => element?.getAttribute('aria-label') || element?.textContent.trim();
const button = (node, name) => [...node.querySelectorAll('button')].find(element => nameOf(element) === name);
const bar = node => node.querySelector('form[role="search"]');
const summary = node => node.querySelector('.idsFilterBar-filters');
const chips = node => [...node.querySelectorAll('.idsFilterBar-filter')].map(chip => (chip.querySelector('.idsChip-label') ?? chip).textContent);
const removers = node => [...(summary(node)?.querySelectorAll('button[data-ids-remove-filter]') ?? [])];
const searchInput = node => node.querySelector('input[type="search"]');
const trigger = node => node.querySelector('button.idsSelect-trigger');

const teams = [
  { value:'all', label:'전체 팀' },
  { value:'product', label:'프로덕트 디자인' },
  { value:'platform', label:'플랫폼 개발' },
  { value:'brand', label:'브랜드 디자인' },
];
const statusLabels = { active:'진행 중', review:'검토 중', done:'완료' };
const teamLabel = value => teams.find(option => option.value === value)?.label ?? value;

// Opens the list, moves to the next option and chooses it with Enter, like a keyboard user.
async function chooseNext(node) {
  await click(trigger(node));
  assert.equal(trigger(node).getAttribute('aria-expanded'), 'true');
  await key(trigger(node), 'ArrowDown');
  const enter = await key(trigger(node), 'Enter');
  assert.equal(trigger(node).getAttribute('aria-expanded'), 'false');
  return enter;
}

test('FilterBar names its search landmark and keeps fields, actions and applied conditions in their own areas', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h(FilterBar, {
      ref, id:'projects', label:'프로젝트 검색', className:'panel',
      actions:h(Button, { type:'submit' }, '검색'),
      filters:[{ id:'team', label:'담당 팀', value:'플랫폼 개발' }], filtersLabel:'적용된 조건',
    }, h(TextField, { label:'프로젝트명', type:'search' })));
    const form = bar(f.node);
    assert.equal(ref.current, form, 'ref points to the search form');
    assert.equal(form.getAttribute('aria-label'), '프로젝트 검색');
    assert.equal(form.id, 'projects');
    assert.equal(form.className, 'idsFilterBar-root panel');
    assert.deepEqual([...form.children].map(child => child.className), ['idsFilterBar-fields', 'idsFilterBar-actions', 'idsFilterBar-filters']);
    assert.equal(summary(f.node).getAttribute('role'), 'group');
    assert.equal(summary(f.node).getAttribute('aria-labelledby'), 'projects-filters');
    assert.equal(document.getElementById('projects-filters').textContent, '적용된 조건');
    assert.equal(summary(f.node).querySelector('ul > li > .idsFilterBar-filter') !== null, true, 'conditions are list items');
    assert.deepEqual(chips(f.node), ['담당 팀 · 플랫폼 개발']);
    assert.equal(form.hasAttribute('tabindex'), false, 'the landmark is not a tab stop');

    // Without applied conditions or actions only the fields remain.
    await f.render(h(FilterBar, { label:'프로젝트 검색', filters:[] }, h(TextField, { label:'프로젝트명' })));
    assert.deepEqual([...bar(f.node).children].map(child => child.className), ['idsFilterBar-fields']);
    assert.equal(summary(f.node), null);
  } finally { await f.dispose(); }
});

test('a submission calls onSubmit once without navigating, and a live bar submits nothing', async () => {
  const f = fixture(), submits = [];
  let prevented = null;
  const watch = event => { prevented = event.defaultPrevented; };
  document.addEventListener('submit', watch);
  try {
    await f.render(h(FilterBar, {
      label:'프로젝트 검색', onSubmit:event => submits.push(event.type),
      actions:h(Button, { type:'submit' }, '검색'),
    }, h(TextField, { label:'프로젝트명', type:'search' })));
    await click(button(f.node, '검색'));
    assert.deepEqual(submits, ['submit']);
    assert.equal(prevented, true, 'the page does not navigate');
    await submit(bar(f.node));
    assert.equal(submits.length, 2, 'Enter submits the same search once');

    prevented = null;
    await f.render(h(FilterBar, { label:'멤버 검색' }, h(TextField, { label:'멤버', type:'search' })));
    await submit(bar(f.node));
    assert.equal(prevented, true, 'Enter in a live bar neither navigates nor submits');
    assert.equal(submits.length, 2);
  } finally {
    document.removeEventListener('submit', watch);
    await f.dispose();
  }
});

test('conditions take remove names from the locale and stay plain text when they cannot be removed', async () => {
  const f = fixture(), removed = [];
  const filters = [
    { id:'team', label:'담당 팀', value:'플랫폼 개발' },
    { id:'scope', label:'조회 범위', value:'내 프로젝트', removable:false },
  ];
  try {
    await f.render(h(FilterBar, { label:'검색', filters, filtersLabel:'적용된 조건', onFilterRemove:filter => removed.push(filter) }));
    assert.deepEqual(chips(f.node), ['담당 팀 · 플랫폼 개발', '조회 범위 · 내 프로젝트']);
    assert.deepEqual(removers(f.node).map(nameOf), ['담당 팀 필터 해제: 플랫폼 개발']);
    assert.ok(removers(f.node).every(element => element.type === 'button'), 'removing never submits the search');
    const fixed = f.node.querySelectorAll('.idsFilterBar-filter')[1];
    assert.equal(fixed.tagName, 'SPAN');
    assert.ok(fixed.classList.contains('idsFilterBar-staticFilter'));
    assert.equal(fixed.querySelector('button'), null);
    await click(removers(f.node)[0]);
    assert.deepEqual(removed, [filters[0]], 'the removed condition is passed back as given');
    assert.equal(button(f.node, '필터 초기화'), undefined, 'no clear button without onFiltersClear');

    // Without onFilterRemove the summary only shows the conditions.
    await f.render(h(FilterBar, { label:'검색', filters, filtersLabel:'적용된 조건' }));
    assert.equal(summary(f.node).querySelector('button'), null);

    await f.render(h(LocaleProvider, { locale:'en' }, h(FilterBar, {
      label:'Search', filters:[{ id:'team', label:'Team', value:'Platform' }], filtersLabel:'Applied',
      onFilterRemove() {}, onFiltersClear() {},
    })));
    assert.deepEqual(removers(f.node).map(nameOf), ['Remove Team filter: Platform']);
    assert.ok(button(f.node, 'Reset filters'));
    await f.render(h(FilterBar, {
      label:'검색', filters, filtersLabel:'적용된 조건', onFilterRemove() {}, onFiltersClear() {}, clearFiltersLabel:'조건 모두 해제',
    }));
    assert.ok(button(f.node, '조건 모두 해제'));
  } finally { await f.dispose(); }
});

function RemovableConditions({ initial, onClear, fields = true }) {
  const [filters, setFilters] = React.useState(initial);
  return h(FilterBar, {
    label:'검색', filters, filtersLabel:'적용된 조건',
    onFilterRemove:filter => setFilters(current => current.filter(item => item.id !== filter.id)),
    onFiltersClear:onClear && (() => { onClear(); setFilters([]); }),
  }, fields ? h(TextField, { label:'검색어', type:'search' }) : null);
}
const three = [
  { id:'a', label:'담당 팀', value:'플랫폼 개발' },
  { id:'b', label:'상태', value:'진행 중' },
  { id:'c', label:'상태', value:'완료' },
];

test('removing a condition by keyboard moves focus to the next condition, the previous one, then the first field', async () => {
  const f = fixture();
  try {
    await f.render(h(RemovableConditions, { initial:three }));
    for (const item of removers(f.node)) item.className = 'renamed';
    await activate(removers(f.node)[1]);
    assert.deepEqual(chips(f.node), ['담당 팀 · 플랫폼 개발', '상태 · 완료']);
    assert.equal(nameOf(document.activeElement), '상태 필터 해제: 완료', 'the next condition takes its place');
    await activate(document.activeElement);
    assert.equal(nameOf(document.activeElement), '담당 팀 필터 해제: 플랫폼 개발', 'the last condition hands focus back');
    await activate(document.activeElement);
    assert.equal(summary(f.node), null);
    assert.equal(document.activeElement, searchInput(f.node), 'the first field continues the search');
  } finally { await f.dispose(); }
});

test('clearing all conditions runs once and returns focus to the first field', async () => {
  const f = fixture();
  let clears = 0;
  try {
    await f.render(h(RemovableConditions, { initial:three, onClear:() => clears++ }));
    const clear = button(f.node, '필터 초기화');
    assert.equal(clear.type, 'button');
    await activate(clear);
    assert.equal(clears, 1);
    assert.equal(summary(f.node), null);
    assert.equal(document.activeElement, searchInput(f.node));
  } finally { await f.dispose(); }
});

test('a bar without controls focuses its landmark only while it needs to', async () => {
  const f = fixture();
  try {
    await f.render(h(RemovableConditions, { initial:three.slice(0, 1), fields:false }));
    await activate(removers(f.node)[0]);
    const form = bar(f.node);
    assert.equal(document.activeElement, form);
    assert.equal(form.getAttribute('tabindex'), '-1');
    await act(async () => form.blur());
    assert.equal(form.hasAttribute('tabindex'), false);
  } finally { await f.dispose(); }
});

test('a removal the owner applies after its query moves focus only if the user stayed', async () => {
  const f = fixture(), removed = [];
  const render = filters => f.render(h(FilterBar, {
    label:'검색', filters, filtersLabel:'적용된 조건', onFilterRemove:filter => removed.push(filter.id),
  }, h(TextField, { label:'검색어', type:'search' })));
  try {
    await render(three.slice(0, 2));
    const first = removers(f.node)[0];
    await activate(first);
    assert.deepEqual(removed, ['a']);
    assert.equal(document.activeElement, first, 'the condition stays until the query succeeds');
    await render(three.slice(1, 2));
    assert.equal(nameOf(document.activeElement), '상태 필터 해제: 진행 중');

    await activate(removers(f.node)[0]);
    assert.deepEqual(removed, ['a', 'b']);
    await focus(searchInput(f.node));
    await act(async () => searchInput(f.node).blur());
    await render([]);
    assert.equal(document.activeElement, document.body, 'focus is not taken back after the user moved on');
  } finally { await f.dispose(); }
});

// The project list: fields hold the next query, the summary holds the last one.
function ProjectSearch({ initial, log }) {
  const [keyword, setKeyword] = React.useState(initial.keyword);
  const [team, setTeam] = React.useState(initial.team);
  const [statuses, setStatuses] = React.useState(initial.statuses);
  const [applied, setApplied] = React.useState(initial);
  const query = next => { log.push(next); setApplied(next); };
  const filters = applied ? [
    ...(applied.keyword ? [{ id:'keyword', label:'검색어', value:applied.keyword }] : []),
    ...(applied.team !== 'all' ? [{ id:'team', label:'담당 팀', value:teamLabel(applied.team) }] : []),
    ...applied.statuses.map(status => ({ id:`status:${status}`, label:'상태', value:statusLabels[status] })),
  ] : [];
  return h(FilterBar, {
    label:'프로젝트 검색',
    onSubmit:() => query({ keyword:keyword.trim(), team, statuses }),
    filters, filtersLabel:'적용된 조건',
    onFilterRemove:filter => {
      const status = filter.id.startsWith('status:') ? filter.id.slice(7) : null;
      query({
        keyword:filter.id === 'keyword' ? '' : applied.keyword,
        team:filter.id === 'team' ? 'all' : applied.team,
        statuses:applied.statuses.filter(value => value !== status),
      });
      if (status) setStatuses(current => current.filter(value => value !== status));
    },
    actions:h(Fragment, null,
      // This screen's reset clears the bound results until the next search.
      h(Button, { variant:'outline', onClick:() => { setKeyword(''); setTeam('all'); setStatuses([]); setApplied(null); } }, '초기화'),
      h(Button, { type:'submit' }, '검색')),
  },
  h(TextField, { label:'프로젝트명', type:'search', value:keyword, onChange:event => setKeyword(event.target.value) }),
  h(Select, { label:'담당 팀', value:team, onValueChange:setTeam, options:teams }));
}

test('a submitting screen keeps its applied conditions while editing and queries once per search, removal and never on reset', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(ProjectSearch, { log, initial:{ keyword:'', team:'platform', statuses:['active', 'done'] } }));
    assert.deepEqual(chips(f.node), ['담당 팀 · 플랫폼 개발', '상태 · 진행 중', '상태 · 완료']);

    // Choosing a team with Enter in the open list edits the field only.
    const enter = await chooseNext(f.node);
    assert.equal(enter.defaultPrevented, true, 'Enter in the open list never submits the search');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '담당 팀: 브랜드 디자인');
    await type(searchInput(f.node), ' 포털 ');
    assert.deepEqual(log, [], 'editing does not query');
    assert.deepEqual(chips(f.node), ['담당 팀 · 플랫폼 개발', '상태 · 진행 중', '상태 · 완료'], 'the summary keeps the last query');

    await click(button(f.node, '검색'));
    assert.deepEqual(log, [{ keyword:'포털', team:'brand', statuses:['active', 'done'] }]);
    assert.deepEqual(chips(f.node), ['검색어 · 포털', '담당 팀 · 브랜드 디자인', '상태 · 진행 중', '상태 · 완료']);

    // Removing one status queries the other applied conditions once.
    await activate(button(f.node, '상태 필터 해제: 진행 중'));
    assert.equal(log.length, 2);
    assert.deepEqual(log[1], { keyword:'포털', team:'brand', statuses:['done'] });
    assert.deepEqual(chips(f.node), ['검색어 · 포털', '담당 팀 · 브랜드 디자인', '상태 · 완료']);
    assert.equal(nameOf(document.activeElement), '상태 필터 해제: 완료');

    await click(button(f.node, '초기화'));
    assert.equal(log.length, 2, 'reset does not query');
    assert.equal(summary(f.node), null);
    assert.equal(searchInput(f.node).value, '');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '담당 팀: 전체 팀');
    await submit(bar(f.node));
    assert.deepEqual(log.at(-1), { keyword:'', team:'all', statuses:[] }, 'the next search uses the defaults');
    assert.equal(log.length, 3);
  } finally { await f.dispose(); }
});

// The member list: every field change updates the list, and the summary mirrors the fields.
function MemberSearch({ log }) {
  const [query, setQuery] = React.useState('');
  const [team, setTeam] = React.useState('all');
  const keyword = query.trim();
  React.useEffect(() => { log.push({ keyword, team }); }, [keyword, team, log]);
  const filters = [
    ...(keyword ? [{ id:'query', label:'검색어', value:keyword }] : []),
    ...(team !== 'all' ? [{ id:'team', label:'소속 팀', value:teamLabel(team) }] : []),
  ];
  return h(FilterBar, {
    label:'멤버 필터', filters, filtersLabel:'적용된 조건',
    onFilterRemove:filter => filter.id === 'query' ? setQuery('') : setTeam('all'),
    onFiltersClear:() => { setQuery(''); setTeam('all'); },
  },
  h(TextField, { label:'멤버 검색', type:'search', value:query, onChange:event => setQuery(event.target.value) }),
  h(Select, { label:'소속 팀', value:team, onValueChange:setTeam, options:teams }));
}

test('a live screen updates on every change, never submits and clears both conditions in one update', async () => {
  const f = fixture(), log = [];
  let prevented = null;
  const watch = event => { prevented = event.defaultPrevented; };
  document.addEventListener('submit', watch);
  try {
    await f.render(h(MemberSearch, { log }));
    assert.equal(log.length, 1);
    assert.equal(bar(f.node).querySelector('[type="submit"]'), null, 'no search button');
    await type(searchInput(f.node), 'minsu@example.com');
    assert.deepEqual(log.at(-1), { keyword:'minsu@example.com', team:'all' });
    assert.deepEqual(chips(f.node), ['검색어 · minsu@example.com']);

    const enter = await chooseNext(f.node);
    assert.equal(enter.defaultPrevented, true, 'Enter in the open list never submits');
    assert.deepEqual(log.at(-1), { keyword:'minsu@example.com', team:'product' });
    assert.equal(log.length, 3);

    await submit(bar(f.node));
    assert.equal(prevented, true);
    assert.equal(log.length, 3, 'Enter in the field changes nothing');

    await activate(button(f.node, '필터 초기화'));
    assert.deepEqual(log.at(-1), { keyword:'', team:'all' });
    assert.equal(log.length, 4, 'both conditions return to their defaults in one update');
    assert.equal(summary(f.node), null);
    assert.equal(document.activeElement, searchInput(f.node));

    // Removing the last condition by keyboard leaves focus in the bar for the next search.
    await type(searchInput(f.node), '박지훈');
    await activate(button(f.node, '검색어 필터 해제: 박지훈'));
    assert.equal(searchInput(f.node).value, '');
    assert.equal(document.activeElement, searchInput(f.node));
    assert.ok(bar(f.node).contains(document.activeElement));
  } finally {
    document.removeEventListener('submit', watch);
    await f.dispose();
  }
});
