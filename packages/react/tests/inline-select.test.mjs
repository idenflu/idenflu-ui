import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis,name,{ configurable:true,value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { MultiSelect } = await import('../dist/index.js');
const h = React.createElement;
const options = [{value:'design',label:'디자인'},{value:'development',label:'개발'}];
after(() => dom.window.close());

async function fixture(props) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await React.act(async () => root.render(h(MultiSelect,{label:'참여 팀',options,presentation:'inline',clearable:true,...props})));
  return {container,async dispose() { await React.act(async () => root.unmount()); container.remove(); }};
}
async function click(element) { assert.ok(element); await React.act(async () => element.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))); }

for (const searchable of [false,true]) {
  test(`inline MultiSelect opens from empty space and keeps keyboard focus, searchable=${searchable}`,async () => {
    const f = await fixture({searchable});
    try {
      const trigger = f.container.querySelector('.idsSelect-inlineTrigger');
      const placeholder = f.container.querySelector('.idsSelect-placeholder');
      await click(placeholder);
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
      const focused = searchable ? f.container.querySelector('.idsSelect-popupInput') : trigger;
      assert.equal(document.activeElement,focused);
      await React.act(async () => focused.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})));
      const active = focused.getAttribute('aria-activedescendant');
      await click(f.container.querySelector('.idsSelect-tags'));
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
      assert.equal(document.activeElement,focused);
      assert.equal(focused.getAttribute('aria-activedescendant'),active);
      await React.act(async () => focused.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})));
      assert.ok(f.container.querySelector('[aria-label="개발 제거"]'));
      await React.act(async () => focused.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})));
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      assert.equal(document.activeElement,trigger);
    } finally { await f.dispose(); }
  });

  test(`inline MultiSelect keeps chip, clear and caret actions independent, searchable=${searchable}`,async () => {
    const f = await fixture({searchable,defaultValue:['design','development'],prefixIcon:h('svg',null,h('path',null))});
    try {
      const trigger = f.container.querySelector('.idsSelect-inlineTrigger');
      await click(f.container.querySelector('.idsSelect-tag .idsSelect-tagLabel'));
      assert.equal(f.container.querySelector('select').selectedOptions.length,2);
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      await click(f.container.querySelector('[aria-label="디자인 제거"]'));
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      await click(f.container.querySelector('.idsSelect-inlineClear .idsSelect-clearIcon'));
      assert.equal(f.container.querySelectorAll('.idsSelect-tag').length,0);
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      await click(f.container.querySelector('.idsSelect-prefixIcon path'));
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
      await click(f.container.querySelector('.idsSelect-prefixIcon path'));
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
      await click(trigger.querySelector('.idsSelect-chevron'));
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      await click(trigger.querySelector('.idsSelect-chevron'));
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
    } finally { await f.dispose(); }
  });
}

test('disabled inline MultiSelect ignores the empty area, placeholder and prefix',async () => {
  const f = await fixture({disabled:true,searchable:true,prefixIcon:h('span',null,'★')});
  try {
    for (const selector of ['.idsSelect-inlineControl','.idsSelect-tags','.idsSelect-placeholder','.idsSelect-prefixIcon']) {
      await click(f.container.querySelector(selector));
      assert.equal(f.container.querySelector('.idsSelect-inlineTrigger').getAttribute('aria-expanded'),'false');
      assert.equal(f.container.contains(document.activeElement),false);
    }
  } finally { await f.dispose(); }
});

for (const limit of [0,2]) {
  test(`inline tag limit ${limit} changes only the presentation and opens all selected options`,async () => {
    const many = Array.from({length:10},(_,index)=>({value:String(index),label:`팀 ${index+1}`}));
    const f = await fixture({options:many,defaultValue:many.map(item=>item.value),maxVisibleTags:limit,searchable:true});
    try {
      const trigger=f.container.querySelector('.idsSelect-inlineTrigger');
      assert.equal(f.container.querySelectorAll('.idsSelect-tag').length,limit);
      assert.equal(f.container.querySelector('button.idsSelect-more').textContent,`+${10-limit}개`);
      assert.equal(f.container.querySelector('select').selectedOptions.length,10);
      assert.equal(f.container.querySelector('[maxvisibletags]'),null);
      await click(f.container.querySelector('button.idsSelect-more'));
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
      assert.equal(document.activeElement,f.container.querySelector('.idsSelect-popupInput'));
      assert.equal(f.container.querySelectorAll('[role="option"][aria-selected="true"]').length,10);
      await click(f.container.querySelectorAll('[role="option"]')[9]);
      assert.equal(f.container.querySelector('select').selectedOptions.length,9);
      assert.equal(f.container.querySelector('button.idsSelect-more').textContent,`+${9-limit}개`);
      await click(f.container.querySelector('.idsSelect-inlineClear'));
      assert.equal(f.container.querySelector('select').selectedOptions.length,0);
      assert.equal(f.container.querySelector('button.idsSelect-more'),null);
      assert.ok(f.container.querySelector('.idsSelect-placeholder'));
    } finally { await f.dispose(); }
  });
}

// Issue #32: a disabled field cannot open its list, so it shows every value instead of a count.
for (const limit of [0,1]) {
  test(`disabled tags with limit ${limit} show every selected value but cannot open or change`,async () => {
    const f=await fixture({defaultValue:['design','development'],maxVisibleTags:limit,disabled:true});
    try {
      const tags=[...f.container.querySelectorAll('.idsSelect-tag')];
      assert.deepEqual(tags.map(tag=>tag.querySelector('.idsSelect-tagLabel').textContent),['디자인','개발']);
      assert.equal(f.container.querySelector('.idsSelect-more'),null,'no count hides a value');
      assert.equal(f.container.querySelector('.idsSelect-tags').hasAttribute('data-overflow'),false);
      for (const remove of f.container.querySelectorAll('.idsSelect-tag button')) assert.equal(remove.disabled,true);
      for (const target of [...tags, f.container.querySelector('.idsSelect-inlineControl')]) await click(target);
      const trigger=f.container.querySelector('.idsSelect-inlineTrigger');
      assert.equal(trigger.disabled,true);
      assert.equal(trigger.getAttribute('aria-expanded'),'false');
      assert.equal(f.container.querySelector('.idsSelect-valuesPopup'),null,'the read-only value list is not offered while disabled');
      assert.equal(f.container.querySelector('select').selectedOptions.length,2);
    } finally { await f.dispose(); }
  });
}

async function readOnlyFixture(props) {
  const container=document.createElement('div');
  document.body.append(container);
  const root=createRoot(container), changes=[];
  const render=extra=>React.act(async () => root.render(h('form',null,h(MultiSelect,{label:'참여 팀',name:'teams',options:teams,presentation:'inline',defaultValue:teams.map(team=>team.value),readOnly:true,onValueChange:value=>changes.push(value),...props,...extra}))));
  await render();
  return {container,changes,render,form:container.querySelector('form'),async dispose() { await React.act(async () => root.unmount()); container.remove(); }};
}
const teams=[{value:'design',label:'디자인'},{value:'development',label:'개발'},{value:'marketing',label:'마케팅'}];
const keydown=async(target,key)=>React.act(async () => target.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true})));

// Issue #32: read-only fields keep the combobox closed but list every value from the count.
for (const limit of [0,1]) {
  test(`read-only count with limit ${limit} lists every selected value without changing the selection`,async () => {
    const f=await readOnlyFixture({maxVisibleTags:limit});
    try {
      const trigger=f.container.querySelector('.idsSelect-inlineTrigger');
      const more=f.container.querySelector('button.idsSelect-more');
      assert.equal(f.container.querySelectorAll('.idsSelect-tag').length,limit);
      assert.equal(f.container.querySelectorAll('.idsSelect-tag button').length,0,'read-only tags have no remove action');
      assert.equal(more.textContent,`+${3-limit}개`);
      assert.equal(more.disabled,false);
      assert.equal(more.getAttribute('aria-label'),`참여 팀 선택 항목 ${3-limit}개 더 보기`);
      assert.equal(more.getAttribute('aria-expanded'),'false');
      assert.equal(more.hasAttribute('aria-haspopup'),false,'the count discloses a value list, not the listbox');
      const panel=document.getElementById(more.getAttribute('aria-controls'));
      assert.ok(panel?.classList.contains('idsSelect-valuesPopup'));
      assert.equal(panel.hidden,true);

      await click(more);
      assert.equal(more.getAttribute('aria-expanded'),'true');
      assert.equal(panel.hidden,false);
      const list=panel.querySelector('ul.idsSelect-values');
      assert.equal(list.getAttribute('aria-label'),'참여 팀 선택 항목 3개');
      assert.equal(list.tabIndex,0,'a long list can be scrolled from the keyboard');
      assert.deepEqual([...list.querySelectorAll('li')].map(item=>item.textContent),['디자인','개발','마케팅']);
      assert.equal(panel.querySelector('[role="option"], button, input'),null,'values are plain text');
      assert.equal(trigger.getAttribute('aria-expanded'),'false','the read-only combobox stays closed');
      assert.equal(trigger.getAttribute('aria-readonly'),'true');

      // Escape closes the panel and returns focus to the count.
      await React.act(async () => list.focus());
      await keydown(list,'Escape');
      assert.equal(panel.hidden,true);
      assert.equal(more.getAttribute('aria-expanded'),'false');
      assert.equal(document.activeElement,more);

      // The count toggles the panel, and a pointer or focus outside the field closes it.
      await click(more);
      await click(more);
      assert.equal(panel.hidden,true);
      await click(more);
      await React.act(async () => document.body.dispatchEvent(new window.Event('pointerdown',{bubbles:true})));
      assert.equal(panel.hidden,true);
      await click(more);
      const outside=document.createElement('button');
      document.body.append(outside);
      await React.act(async () => outside.focus());
      assert.equal(panel.hidden,true);
      outside.remove();

      assert.deepEqual(new window.FormData(f.form).getAll('teams'),['design','development','marketing']);
      await React.act(async () => f.form.reset());
      assert.deepEqual(new window.FormData(f.form).getAll('teams'),['design','development','marketing']);
      assert.deepEqual(f.changes,[]);

      // Leaving read-only removes the value list and restores the editable count.
      await click(more);
      await f.render({readOnly:false});
      const editable=f.container.querySelector('button.idsSelect-more');
      assert.equal(f.container.querySelector('.idsSelect-valuesPopup'),null);
      assert.equal(editable.getAttribute('aria-haspopup'),'listbox');
      await click(editable);
      assert.equal(trigger.getAttribute('aria-expanded'),'true');
    } finally { await f.dispose(); }
  });
}

test('read-only tags keep native text selection while editable empty space keeps focus on the trigger',async () => {
  const press=target=>{
    const event=new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const f=await readOnlyFixture({maxVisibleTags:1});
  try {
    assert.equal(press(f.container.querySelector('.idsSelect-tag .idsSelect-tagLabel')),false);
    assert.equal(press(f.container.querySelector('.idsSelect-tags')),false);
    await f.render({readOnly:false});
    assert.equal(press(f.container.querySelector('.idsSelect-tags')),true);
  } finally { await f.dispose(); }
});
