import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { act, createElement:h, createRef } = await import('react');
const { createRoot } = await import('react-dom/client');
after(() => dom.window.close());
const { CommandPalette, LocaleProvider } = await import('../dist/index.js');
const items = [
  { id:'one', label:'기획', group:'프로젝트', description:'PRJ-001' },
  { id:'two', label:'멤버 배정', group:'작업', keywords:['담당자'] },
  { id:'three', label:'개발', group:'프로젝트' },
];

function fixture(t) {
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const ref = createRef();
  const selected = [];
  const render = (props={}) => act(async () => root.render(h(LocaleProvider,{locale:'en'},
    h(CommandPalette, {ref,items,label:'검색',onSelect:item=>selected.push(item.id),...props}))));
  const active = () => document.getElementById(ref.current.getAttribute('aria-activedescendant'));
  const key = (key,extra) => act(async () => ref.current.dispatchEvent(
    new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key,...extra})));
  t.after(async () => { await act(async () => root.unmount()); node.remove(); });
  return { node, ref, render, key, active, selected };
}

test('arrow order follows rendered groups; selection survives reorder but never targets a removed row', async t => {
  const f = fixture(t);
  await f.render();
  assert.equal(f.ref.current.role,'combobox');
  assert.equal(document.getElementById(f.ref.current.getAttribute('aria-controls')).role,'listbox');
  assert.match(f.active().textContent,/기획/);
  await f.key('ArrowDown');
  assert.equal(f.active().textContent,'개발');
  await f.render({items:items.slice().reverse()});
  assert.equal(f.active().textContent,'개발');
  await f.render({items:[items[1]]});
  assert.equal(f.active().textContent,'멤버 배정');
  await f.key('Enter',{isComposing:true});
  await f.key('Enter',{keyCode:229});
  await f.key('Enter',{repeat:true});
  assert.deepEqual(f.selected,[]);
  await f.key('Enter');
  await act(async () => f.active().click());
  assert.deepEqual(f.selected,['two','two']);
  await f.render({items:[]});
  assert.equal(f.ref.current.hasAttribute('aria-activedescendant'),false);
  await f.key('Enter');
  assert.equal(f.selected.length,2);
  assert.equal(f.node.querySelector('[role=status]').textContent,'No results found.');
});

test('search supports aliases, group labels and external results with a controlled query', async t => {
  const f = fixture(t);
  await f.render({defaultQuery:'담 당자'});
  assert.equal(f.active().textContent,'멤버 배정');
  await f.render({query:'prj-001'});
  assert.match(f.active().textContent,/기획/);
  await f.render({query:'프로젝트'});
  assert.equal(f.node.querySelectorAll('[role=option]').length,2);
  await f.render({query:'server',emptyText:'없음'});
  assert.equal(f.node.querySelector('[role=status]').textContent,'없음');
  const queries = [];
  await f.render({query:'server',filter:false,onQueryChange:v=>queries.push(v)});
  assert.equal(f.node.querySelectorAll('[role=option]').length,3);
  await act(async () => f.node.querySelector('.idsField-action').click());
  assert.deepEqual(queries,['']);
  assert.equal(f.ref.current.value,'server');
});
