import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis,name,{ configurable:true,value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Only the measured widths matter: a tag is its text plus the remove button.
let available = 0;
const { prototype } = dom.window.HTMLElement;
Object.defineProperty(prototype,'clientWidth',{ configurable:true,get() { return this.dataset.idsInlineTags ? available : 0; } });
prototype.getBoundingClientRect = function () {
  const width = this.hasAttribute('data-tag-metric')
    ? this.textContent.length * 13 + (this.querySelector('button') ? 40 : 16)
    : this.hasAttribute('data-more-metric') ? 46 : 0;
  return { width,height:24,left:0,right:width,top:0,bottom:24,x:0,y:0 };
};

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { MultiSelect } = await import('../dist/index.js');
const h = React.createElement;
const options = [
  {value:'active',label:'진행 중'},{value:'review',label:'검토 중'},{value:'done',label:'완료'},
  {value:'long',label:'아주 긴 이름을 가진 프로젝트 진행 상태'},
];
after(() => dom.window.close());

async function fixture(width,props) {
  available = width;
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await React.act(async () => root.render(h(MultiSelect,{label:'상태',options,presentation:'inline',clearable:true,...props})));
  return {
    node,
    trigger:node.querySelector('[role="combobox"]'),
    // What the field shows, without the hidden copies used for measuring.
    shown:() => [...node.querySelector('.idsSelect-tags').children].filter(child => !child.matches('.idsSelect-metrics')).map(child => child.textContent),
    removable:() => node.querySelectorAll('.idsSelect-tag button').length,
    resize:next => React.act(async () => { available = next; window.dispatchEvent(new dom.window.Event('resize')); }),
    dispose:async () => { await React.act(async () => root.unmount()); node.remove(); },
  };
}
const click = element => React.act(async () => element.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
const withFixture = (name,width,props,run) => test(name,async () => {
  const f = await fixture(width,props);
  try { await run(f); } finally { await f.dispose(); }
});

withFixture('a narrow field keeps the only name and drops its remove button first',60,{defaultValue:['active']},async f => {
  assert.deepEqual(f.shown(),['진행 중']);
  assert.equal(f.removable(),0);
  assert.equal(f.trigger.getAttribute('aria-label'),'상태: 진행 중');
  await f.resize(200);
  assert.deepEqual(f.shown(),['진행 중']);
  assert.equal(f.removable(),1,'the remove button returns with the room');
});

withFixture('several values show the first name and the exact remaining count',60,{defaultValue:['active','review','done']},async f => {
  assert.deepEqual(f.shown(),['진행 중','+2개']);
  assert.equal(f.removable(),0);
  assert.equal(f.trigger.getAttribute('aria-label'),'상태: 진행 중, 검토 중, 완료');
  await f.resize(400);
  assert.deepEqual(f.shown(),['진행 중','검토 중','완료']);
  assert.equal(f.removable(),3);
  await f.resize(60);
  assert.deepEqual(f.shown(),['진행 중','+2개']);
  assert.deepEqual([...f.node.querySelector('select').selectedOptions].map(option => option.value),['active','review','done']);
});

withFixture('the shortened name opens the list, where the value can be removed',60,{defaultValue:['active']},async f => {
  await click(f.node.querySelector('.idsSelect-tagLabel'));
  assert.equal(f.trigger.getAttribute('aria-expanded'),'true');
  await click(f.node.querySelector('[role="option"][aria-selected="true"]'));
  assert.equal(f.node.querySelector('.idsSelect-tag'),null);
  assert.equal(f.node.querySelector('select').selectedOptions.length,0);
});

withFixture('focus moves to the trigger when the focused remove button is dropped',400,{defaultValue:['active','review']},async f => {
  f.node.querySelector('.idsSelect-tag button').focus();
  await f.resize(60);
  assert.equal(document.activeElement,f.trigger);
  await f.resize(400);
  assert.equal(document.activeElement,f.trigger);
});

withFixture('a long name stays the first name with the count',120,{options:[options[3],options[0]],defaultValue:['long','active']},async f => {
  assert.deepEqual(f.shown().slice(1),['+1개']);
  assert.equal(f.node.querySelector('.idsSelect-tag .idsSelect-tagLabel').textContent,options[3].label);
  assert.equal(f.removable(),0);
});

withFixture('an explicit count stays a count',60,{defaultValue:['active','review'],maxVisibleTags:0},async f => {
  assert.deepEqual(f.shown(),['+2개']);
});

withFixture('a read-only field keeps the count that lists every value',60,{defaultValue:['active','review'],readOnly:true},async f => {
  assert.deepEqual(f.shown(),['+2개']);
  assert.equal(f.node.querySelector('[data-compact]'),null);
});

test('an unavailable value keeps its remove button, because the list cannot remove it',async () => {
  const f = await fixture(110,{options:[{...options[3],disabled:true},options[0]],defaultValue:['long','active']});
  try {
    assert.equal(f.removable(),1);
    assert.deepEqual(f.shown().slice(1),['+1개']);
  } finally { await f.dispose(); }
});
