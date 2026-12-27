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
const { Splitter } = await import('../dist/index.js');

function fixture(t) {
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const ref = createRef();
  const changes = [];
  const render = (props={}) => act(async () => root.render(h(Splitter,{
    ref, label:'너비', start:h('input',{defaultValue:'draft'}), end:'상세',
    onValueChange:n=>changes.push(n),...props,
  })));
  const now = () => Number(ref.current.getAttribute('aria-valuenow'));
  const key = (key) => act(async () => ref.current.dispatchEvent(
    new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key})));
  t.after(async () => { await act(async () => root.unmount()); node.remove(); });
  return {node,ref,render,changes,now,key};
}

// jsdom has no layout or pointer capture. Both panels share 200px, whichever is shown.
function layout(f) {
  const handle = f.ref.current;
  handle.setPointerCapture = () => {};
  handle.releasePointerCapture = () => {};
  const [start, end] = [handle.previousElementSibling, handle.nextElementSibling];
  start.getBoundingClientRect = () => ({width:start.hidden ? 0 : end.hidden ? 200 : 100});
  end.getBoundingClientRect = () => ({width:end.hidden ? 0 : start.hidden ? 200 : 100});
  const pointer = (type, clientX=0) => act(async () => {
    const event = new MouseEvent(type,{bubbles:true,cancelable:true,clientX,button:0});
    Object.defineProperty(event,'pointerId',{value:1});
    handle.dispatchEvent(event);
  });
  return {handle,start,end,pointer};
}

function storage(t, saved={}) {
  const values = new Map(Object.entries(saved)), writes = [];
  const previous = Object.getOwnPropertyDescriptor(window,'localStorage');
  const area = {getItem:key => values.get(key) ?? null, setItem:(key,value) => { writes.push([key,JSON.parse(value)]); values.set(key,value); }};
  Object.defineProperty(window,'localStorage',{configurable:true,get:() => area});
  t.after(() => previous ? Object.defineProperty(window,'localStorage',previous) : delete window.localStorage);
  return {values,writes,area};
}

test('the separator controls its own start panel and preserves children and focus on resize', async t=>{
  const f = fixture(t);
  const other = fixture(t);
  await f.render();
  await other.render();
  const handle = f.ref.current;
  const input = f.node.querySelector('input');
  assert.equal(handle.role,'separator');
  assert.equal(handle.tabIndex,0);
  assert.equal(document.getElementById(handle.getAttribute('aria-controls')),input.parentElement);
  assert.notEqual(handle.getAttribute('aria-controls'),other.ref.current.getAttribute('aria-controls'));
  handle.focus();
  input.value = 'edited';
  await f.key('ArrowRight');
  assert.equal(f.now(),51);
  await f.key('End');
  await f.key('Home');
  await f.key('ArrowLeft');
  await f.key('Enter');
  await f.key('Tab');
  assert.deepEqual(f.changes,[51,90,10,50]);
  assert.equal(document.activeElement,handle);
  assert.equal(input,f.node.querySelector('input'));
  assert.equal(input.value,'edited');
  assert.equal(other.now(),50);
});

test('only the pointer that started a drag marks and moves the handle', async t=>{
  const f = fixture(t);
  await f.render();
  const handle = f.ref.current;
  // jsdom has no layout or pointer capture.
  handle.setPointerCapture = () => {};
  for (const panel of [handle.previousElementSibling, handle.nextElementSibling]) panel.getBoundingClientRect = () => ({width:100});
  const pointer = (type, pointerId, clientX=0, button=0) => act(async () => {
    const event = new MouseEvent(type,{bubbles:true,cancelable:true,clientX,button});
    Object.defineProperty(event,'pointerId',{value:pointerId});
    handle.dispatchEvent(event);
  });
  const dragging = () => handle.hasAttribute('data-dragging');
  assert.equal(dragging(),false);
  await pointer('pointerdown',1,0,2);
  assert.equal(dragging(),false,'a secondary button does not drag');
  for (const finish of ['pointerup','pointercancel','lostpointercapture']) {
    await pointer('pointerdown',1);
    assert.equal(dragging(),true,finish);
    await pointer(finish,2);
    assert.equal(dragging(),true,'another pointer does not end the drag');
    await pointer(finish,1);
    assert.equal(dragging(),false,finish);
  }
  assert.deepEqual(f.changes,[]);
  await pointer('pointerdown',1,100);
  await pointer('pointermove',2,150);
  await pointer('pointermove',1,120);
  assert.deepEqual(f.changes,[60]);
  await pointer('pointerup',1,120);
  assert.equal(f.now(),60);
});

test('controlled values, fractional steps and reset targets stay within current limits', async t=>{
  const f = fixture(t);
  const props = {min:28,max:57,defaultValue:36,value:56.9,step:0.2};
  await f.render(props);
  await f.key('ArrowRight');
  await f.key('ArrowLeft');
  await f.key('Enter');
  await act(async () => f.ref.current.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));
  assert.deepEqual(f.changes,[57,56.7,36,36]);
  assert.equal(f.now(),56.9);
  await f.render({...props,max:34});
  assert.equal(f.now(),34);
  await f.key('Enter');
  assert.equal(f.changes.length,4);
  await f.render({...props,min:70,max:30});
  assert.equal(f.now(),70);
  assert.equal(f.ref.current.getAttribute('aria-valuemax'),'70');
});

test('collapsing a panel hides it, keeps its input and ratio, and reopens at that ratio', async t=>{
  const f = fixture(t);
  const states = [];
  const props = {min:20,max:80,onCollapsedChange:next=>states.push(next)};
  await f.render({...props,collapsed:null});
  await f.key('ArrowRight');
  const input = f.node.querySelector('input');
  input.value = 'edited';
  const {handle,start,end} = layout(f);
  assert.deepEqual([start.hidden,end.hidden],[false,false]);
  for (const [collapsed,now,limits] of [['start',0,['0','80']],['end',100,['20','100']]]) {
    await f.render({...props,collapsed});
    assert.deepEqual([start.hidden,end.hidden],[collapsed==='start',collapsed==='end']);
    assert.equal(f.now(),now);
    assert.deepEqual([handle.getAttribute('aria-valuemin'),handle.getAttribute('aria-valuemax')],limits);
    assert.equal(f.node.querySelector('input'),input);
    assert.equal(input.value,'edited');
  }
  await f.render({...props,collapsed:null});
  assert.deepEqual([start.hidden,end.hidden,f.now()],[false,false,51]);
  assert.deepEqual(f.changes,[51],'collapsing does not report a ratio');
  assert.deepEqual(states,[],'the app changed the state itself');
});

test('the handle reopens a collapsed panel with Enter, a double click or the arrow that points away from it', async t=>{
  const cases = [
    ['start','Enter',40,[]],['start','ArrowRight',40,[]],['start','End',80,[80]],['start','Home',20,[20]],
    ['end','ArrowLeft',40,[]],['end','dblclick',40,[]],
  ];
  for (const [defaultCollapsed,action,now,changes] of cases) {
    const f = fixture(t);
    const states = [];
    await f.render({defaultValue:40,min:20,max:80,defaultCollapsed,onCollapsedChange:next=>states.push(next)});
    await f.key(defaultCollapsed==='start' ? 'ArrowLeft' : 'ArrowRight');
    assert.deepEqual(states,[],'the arrow toward the collapsed panel does nothing');
    f.ref.current.focus();
    if (action==='dblclick') await act(async () => f.ref.current.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));
    else await f.key(action);
    assert.deepEqual(states,[null],action);
    assert.equal(f.now(),now,action);
    assert.deepEqual(f.changes,changes,action);
    assert.equal(document.activeElement,f.ref.current,'focus stays on the handle that was used');
  }
});

test('a drag opens a collapsed panel past half of its smallest width and Escape cancels a drag', async t=>{
  const f = fixture(t);
  const states = [];
  const escaped = [];
  const listen = event => escaped.push(event.key);
  document.addEventListener('keydown',listen);
  t.after(() => document.removeEventListener('keydown',listen));
  await f.render({defaultValue:40,min:20,max:80,defaultCollapsed:'start',onCollapsedChange:next=>states.push(next)});
  const {handle,pointer} = layout(f);
  await pointer('pointerdown',0);
  await pointer('pointermove',18);
  assert.deepEqual([f.now(),states],[0,[]]);
  await pointer('pointermove',20);
  assert.deepEqual([f.now(),states],[20,[null]]);
  await pointer('pointermove',120);
  assert.equal(f.now(),60);
  await f.key('Escape');
  assert.equal(handle.hasAttribute('data-dragging'),false);
  assert.deepEqual([f.now(),states],[0,[null,'start']],'back to the collapsed panel');
  await pointer('pointermove',160);
  assert.equal(f.now(),0,'the cancelled pointer moves nothing');
  await f.key('Enter');
  assert.equal(f.now(),40);
  assert.deepEqual(escaped,['Enter'],'Escape during a drag does not reach a dialog around it');
  await f.key('Escape');
  assert.deepEqual(escaped,['Enter','Escape']);
});

test('an app that collapses a panel during a drag ends the drag', async t=>{
  const f = fixture(t);
  await f.render({collapsed:null});
  const {handle,pointer} = layout(f);
  await pointer('pointerdown',0);
  await f.render({collapsed:'end'});
  assert.equal(handle.hasAttribute('data-dragging'),false);
  await pointer('pointermove',-40);
  assert.deepEqual(f.changes,[]);
});

test('focus leaves a collapsed panel for the handle and returns when another control opens it', async t=>{
  const f = fixture(t);
  const reports = [];
  const props = {start:h('button',{id:'close'},'접기'),end:h('button',{id:'other'},'상세'),
    onFocus:()=>reports.push('focus'),onBlur:()=>reports.push('blur')};
  await f.render({...props,collapsed:null});
  const button = f.node.querySelector('#close');
  button.focus();
  await f.render({...props,collapsed:'start'});
  assert.equal(document.activeElement,f.ref.current);
  await f.render({...props,collapsed:null});
  assert.equal(document.activeElement,button);
  // The control that opens the panel disappears with the collapsed state.
  await f.render({...props,collapsed:'start',end:h('button',{id:'open'},'펼치기')});
  f.node.querySelector('#open').focus();
  await f.render({...props,collapsed:null,end:'상세'});
  assert.equal(document.activeElement,button);
  // Focus elsewhere in the other panel stays there.
  await f.render({...props,collapsed:null});
  f.node.querySelector('#other').focus();
  await f.render({...props,collapsed:'start'});
  await f.render({...props,collapsed:null});
  assert.equal(document.activeElement.id,'other');
  assert.deepEqual(reports,['focus'],'the whole time counts as one visit');
});

test('a panel dragged or set to no width leaves the Tab order', async t=>{
  const f = fixture(t);
  await f.render({min:0,max:100});
  const {start,end} = layout(f);
  await f.key('Home');
  assert.deepEqual([f.now(),start.hidden,end.hidden],[0,true,false]);
  await f.key('ArrowRight');
  assert.deepEqual([f.now(),start.hidden],[1,false]);
  await f.key('End');
  assert.deepEqual([f.now(),end.hidden],[100,true]);
  await f.key('Enter');
  assert.deepEqual([f.now(),start.hidden,end.hidden],[50,false,false]);
});

test('storageKey saves a finished change and restores uncontrolled and controlled layouts', async t=>{
  const {writes,values} = storage(t);
  const f = fixture(t);
  await f.render({storageKey:'a'});
  assert.deepEqual(writes,[],'opening the screen saves nothing');
  const {pointer} = layout(f);
  await pointer('pointerdown',0);
  await pointer('pointermove',10);
  await pointer('pointermove',20);
  assert.deepEqual(writes,[],'a drag is not saved on every move');
  await pointer('pointerup',20);
  assert.deepEqual(writes,[['a',{value:60,collapsed:null}]]);

  const again = fixture(t);
  await again.render({storageKey:'a',defaultCollapsed:'end'});
  assert.equal(again.now(),60);
  await again.render({storageKey:'b',defaultCollapsed:'end'});
  assert.equal(again.now(),100,'a key without a saved layout starts from the defaults');
  await again.key('Enter');
  assert.equal(again.now(),50);

  values.set('c',JSON.stringify({value:95,collapsed:'start'}));
  const controlled = fixture(t);
  const states = [];
  await controlled.render({storageKey:'c',value:30,collapsed:null,onCollapsedChange:next=>states.push(next)});
  assert.deepEqual([controlled.changes,states],[[90],['start']],'the app receives the layout within its limits');
  assert.equal(controlled.now(),30);
  await controlled.render({storageKey:'c',value:90,collapsed:'start'});
  assert.equal(controlled.now(),0);
});

test('bad saved layouts and blocked storage leave the defaults usable', async t=>{
  const {values,area} = storage(t);
  for (const saved of ['{','null','[]','"x"','{"value":"40","collapsed":"left"}','{"value":-1}','{"value":1e999}']) {
    values.set('bad',saved);
    const f = fixture(t);
    await f.render({storageKey:'bad'});
    assert.equal(f.now(),50,saved);
  }
  values.set('bad','{"value":"40","collapsed":"end"}');
  const half = fixture(t);
  await half.render({storageKey:'bad'});
  assert.equal(half.now(),100,'one bad part does not discard the other');
  area.getItem = area.setItem = () => { throw new Error('blocked'); };
  const f = fixture(t);
  await f.render({storageKey:'blocked'});
  await f.key('ArrowRight');
  assert.equal(f.now(),51);
  Object.defineProperty(window,'localStorage',{configurable:true,get:() => { throw new Error('denied'); }});
  await f.key('ArrowRight');
  assert.equal(f.now(),52);
});

test('a server-rendered Splitter hydrates without a mismatch and then applies the saved layout', async t=>{
  const {renderToString} = await import('react-dom/server');
  const {hydrateRoot} = await import('react-dom/client');
  storage(t,{ssr:'{"value":70,"collapsed":null}'});
  const element = h(Splitter,{label:'너비',start:'목록',end:'상세',storageKey:'ssr'});
  const node = document.body.appendChild(document.createElement('div'));
  node.innerHTML = renderToString(element);
  assert.equal(node.querySelector('[role=separator]').getAttribute('aria-valuenow'),'50');
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(node,element,{onRecoverableError:error=>errors.push(error)}); });
  assert.deepEqual(errors,[]);
  assert.equal(node.querySelector('[role=separator]').getAttribute('aria-valuenow'),'70');
  await act(async () => root.unmount());
  node.remove();
});
