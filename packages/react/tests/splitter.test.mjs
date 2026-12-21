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
