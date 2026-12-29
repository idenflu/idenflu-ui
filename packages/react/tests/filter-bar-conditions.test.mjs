// Groups of applied conditions, detailed fields that open and close, and where the actions stand.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { Button, FilterBar, LocaleProvider, TextField } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: element => act(async () => root.render(element)),
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const activate = element => act(async () => { element.focus(); element.click(); });
const button = (node, name) => [...node.querySelectorAll('button')].find(element => (element.getAttribute('aria-label') || element.textContent.trim()) === name);
const removers = node => [...node.querySelectorAll('button[data-ids-remove-filter]')].map(element => element.getAttribute('aria-label'));
/** Each entry of the summary: a plain chip as text, a group as its name and values. */
const entries = node => [...node.querySelectorAll('[role="group"] > ul > li')].map(item => {
  const list = item.querySelector('ul');
  if (!list) return item.textContent;
  return [document.getElementById(list.getAttribute('aria-labelledby')).textContent, ...[...list.children].map(value => value.textContent)];
});
const toggle = node => node.querySelector('button[aria-expanded]');
const details = node => document.getElementById(toggle(node).getAttribute('aria-controls'));

const conditions = [
  { id:'scope', label:'조회 범위', value:'내 프로젝트', removable:false },
  { id:'s1', label:'상태', value:'준비 중', group:'project-state' },
  { id:'team', label:'담당 팀', value:'플랫폼 개발' },
  { id:'d1', label:'상태', value:'배송 완료', group:'delivery-state' },
  { id:'s2', label:'상태', value:'진행 중', group:'project-state' },
];

test('conditions of one group share a label at the place of the first one, apart from a field with the same name', async () => {
  const f = fixture(), removed = [];
  let clears = 0;
  function Bar() {
    const [filters, setFilters] = React.useState(conditions);
    return h(FilterBar, {
      label:'검색', filters, filtersLabel:'적용된 조건',
      onFilterRemove:filter => { removed.push(filter); setFilters(current => current.filter(item => item !== filter)); },
      onFiltersClear:() => { clears++; setFilters(current => current.filter(item => item.removable === false)); },
    }, h(TextField, { label:'검색어' }));
  }
  try {
    await f.render(h(Bar));
    assert.deepEqual(entries(f.node), [
      '조회 범위 · 내 프로젝트', ['상태', '준비 중', '진행 중'], '담당 팀 · 플랫폼 개발', ['상태', '배송 완료'],
    ]);
    assert.deepEqual(removers(f.node), [
      '상태 필터 해제: 준비 중', '상태 필터 해제: 진행 중', '담당 팀 필터 해제: 플랫폼 개발', '상태 필터 해제: 배송 완료',
    ]);

    // Focus follows the order on screen, also from one group to the next entry.
    await activate(button(f.node, '상태 필터 해제: 진행 중'));
    assert.deepEqual(removed, [conditions[4]], 'only the pressed condition is passed back');
    assert.equal(document.activeElement.getAttribute('aria-label'), '담당 팀 필터 해제: 플랫폼 개발');
    await activate(button(f.node, '상태 필터 해제: 준비 중'));
    assert.deepEqual(entries(f.node), ['조회 범위 · 내 프로젝트', '담당 팀 · 플랫폼 개발', ['상태', '배송 완료']], 'an empty group goes away');
    await activate(button(f.node, '상태 필터 해제: 배송 완료'));
    assert.equal(document.activeElement.getAttribute('aria-label'), '담당 팀 필터 해제: 플랫폼 개발');

    await activate(button(f.node, '필터 초기화'));
    assert.equal(clears, 1);
    assert.deepEqual(entries(f.node), ['조회 범위 · 내 프로젝트'], 'the fixed condition stays');
  } finally { await f.dispose(); }
});

test('only the given details open and close, keep their values and never search', async () => {
  const f = fixture(), changes = [];
  let submitted = null;
  const bar = props => h(FilterBar, {
    label:'검색', onDetailsOpenChange:open => changes.push(open),
    onSubmit:event => { submitted = Object.fromEntries(new FormData(event.currentTarget)); },
    details:h(TextField, { label:'담당자', name:'owner', defaultValue:'김민수' }),
    actions:h(Button, { type:'submit' }, '검색'), ...props,
  }, h(TextField, { label:'프로젝트명', name:'name', defaultValue:'포털' }));
  try {
    await f.render(bar());
    assert.equal(toggle(f.node).textContent, '상세 필터');
    assert.equal(toggle(f.node).type, 'button');
    assert.equal(toggle(f.node).getAttribute('aria-expanded'), 'false');
    assert.equal(details(f.node).hidden, true);
    const owner = f.node.querySelector('[name="owner"]');

    await activate(toggle(f.node));
    assert.equal(details(f.node).hidden, false);
    assert.equal(details(f.node).getAttribute('aria-label'), '상세 필터');
    assert.equal(document.activeElement, toggle(f.node));
    await activate(toggle(f.node));
    assert.deepEqual(changes, [true, false]);
    assert.equal(submitted, null, 'opening and closing does not search');
    assert.equal(f.node.querySelector('[name="owner"]'), owner, 'the field is not replaced');
    await act(async () => button(f.node, '검색').click());
    assert.deepEqual(submitted, { name:'포털', owner:'김민수' }, 'a closed condition is part of the search');

    // The app can own the state. Closing it from a field inside keeps focus in the bar.
    await f.render(bar({ detailsOpen:true, detailsLabel:'조건 더 보기' }));
    assert.equal(toggle(f.node).textContent, '조건 더 보기');
    await act(async () => owner.focus());
    await f.render(bar({ detailsOpen:false }));
    assert.equal(details(f.node).hidden, true);
    assert.equal(document.activeElement, toggle(f.node));

    await f.render(h(LocaleProvider, { locale:'en' }, h(FilterBar, { label:'Search', details:'Owner', defaultDetailsOpen:true })));
    assert.equal(toggle(f.node).textContent, 'More filters');
    assert.equal(details(f.node).hidden, false);
    await f.render(h(FilterBar, { label:'검색', details:false }));
    assert.equal(toggle(f.node), null, 'no button without details');
  } finally { await f.dispose(); }
});

test('an invalid closed field opens the details before the browser looks for the field to focus', async () => {
  const f = fixture();
  let submits = 0;
  const seen = [];
  function Bar({ controlled }) {
    const [open, setOpen] = React.useState(false);
    return h(FilterBar, {
      label:'검색', onSubmit:() => submits++, ...(controlled && { detailsOpen:open, onDetailsOpenChange:setOpen }),
      details:h(TextField, { label:'담당자', name:'owner', required:true, onInvalid:event => seen.push(event.currentTarget.closest('[hidden]')) }),
      actions:h(Button, { type:'submit' }, '검색'),
    }, h(TextField, { label:'프로젝트명' }));
  }
  try {
    for (const controlled of [false, true]) {
      await f.render(h(Bar, { key:String(controlled), controlled }));
      assert.equal(details(f.node).hidden, true);
      await act(async () => button(f.node, '검색').click());
      assert.equal(submits, 0);
      assert.equal(details(f.node).hidden, false);
      assert.equal(seen.pop(), null, 'the field is already visible while its event runs');
    }
  } finally { await f.dispose(); }
});

test('actionLayout changes only the place of the actions', async () => {
  const f = fixture();
  const actions = h(React.Fragment, null, h(Button, null, '초기화'), h(Button, { type:'submit' }, '검색'));
  try {
    const outside = [];
    for (const actionLayout of [undefined, 'auto', 'bottom', 'stretch']) {
      await f.render(h(FilterBar, { label:'검색', actions, actionLayout, classNames:{ actions:'app-actions' } }, h(TextField, { id:'name', label:'이름' })));
      const area = f.node.querySelector('.app-actions');
      assert.deepEqual([...area.children].map(element => element.textContent), ['초기화', '검색']);
      outside.push(area.className);
    }
    assert.equal(outside[0], outside[1], 'auto is the default');
    assert.equal(new Set(outside).size, 3);
    for (const actionLayout of ['auto', 'bottom', 'stretch']) {
      const actions = h(Button, { type:'submit' }, '검색');
      await f.render(h(FilterBar, { label:'검색', actionLayout, actions }, h(TextField, { label:'이름' })));
      const area = f.node.querySelector('.idsFilterBar-actions');
      assert.equal(area.children.length, 1);
      assert.equal(area.firstElementChild.type, 'submit');
    }
    await f.render(h(FilterBar, { label:'검색', actionLayout:'stretch' }, h(TextField, { label:'이름' })));
    assert.equal(f.node.querySelector('form').children.length, 1, 'no empty row without actions');
  } finally { await f.dispose(); }
});
