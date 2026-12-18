import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','Node','Event','MouseEvent','KeyboardEvent','WheelEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');const {createRoot}=await import('react-dom/client');const {Tabs}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

async function fixture(props={}){
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);const events=[];
  function Workspace(){const [items,setItems]=React.useState(['home','first','disabled','last']);const [value,setValue]=React.useState('last');return h(Tabs,{...props,label:'업무 화면',value,onValueChange:setValue,onTabClose:key=>{events.push(key);setItems(values=>values.filter(value=>value!==key));},items:items.map(key=>({value:key,label:key,closable:key!=='home',disabled:key==='disabled',content:h('input',{'aria-label':`${key} 입력`,defaultValue:''})}))});}
  await act(async()=>root.render(h(Workspace)));
  return {node,events,dispose:async()=>{await act(async()=>root.unmount());node.remove();}};
}
const click=async node=>{assert.ok(node);await act(async()=>node.click());};
const key=async(node,value)=>{await act(async()=>node.dispatchEvent(new KeyboardEvent('keydown',{key:value,bubbles:true})));};
const selected=node=>node.querySelector('[role=tab][aria-selected=true]');

test('closing the active tab selects and focuses the previous enabled tab, keeping home pinned',async()=>{
  const f=await fixture();try{
    assert.equal(f.node.querySelector('[aria-label="home 탭 닫기"]'),null);
    await click(f.node.querySelector('[aria-label="last 탭 닫기"]'));
    assert.deepEqual(f.events,['last']);assert.equal(selected(f.node).textContent,'first');assert.equal(document.activeElement,selected(f.node));
    await key(selected(f.node),'Delete');assert.equal(selected(f.node).textContent,'home');assert.equal(document.activeElement,selected(f.node));
    await key(selected(f.node),'Delete');assert.deepEqual(f.events,['last','first']);
    const panel=document.getElementById(selected(f.node).getAttribute('aria-controls'));assert.equal(panel.hidden,false);assert.equal(panel.getAttribute('aria-labelledby'),selected(f.node).id);
  }finally{await f.dispose();}
});

test('closing an inactive tab preserves the active screen and disabled tabs cannot close',async()=>{
  const f=await fixture();try{
    await click(f.node.querySelector('[aria-label="first 탭 닫기"]'));assert.equal(selected(f.node).textContent,'last');
    await click(f.node.querySelector('[aria-label="disabled 탭 닫기"]'));assert.deepEqual(f.events,['first']);
    assert.equal(f.node.querySelector('[aria-label="disabled 탭 닫기"]').disabled,true);
  }finally{await f.dispose();}
});

test('switching with arrow keys preserves panel inputs and skips disabled tabs',async()=>{
  const f=await fixture();try{
    const input=f.node.querySelector('[aria-label="last 입력"]');input.value='작성 중';
    await key(selected(f.node),'ArrowLeft');assert.equal(selected(f.node).textContent,'first');assert.equal(input.closest('[role=tabpanel]').hidden,true);
    await key(selected(f.node),'ArrowRight');assert.equal(selected(f.node).textContent,'last');assert.equal(f.node.querySelector('[aria-label="last 입력"]'),input);assert.equal(input.value,'작성 중');
    assert.equal(f.node.querySelector('button[role=tab] button'),null);
  }finally{await f.dispose();}
});

test('keyboard navigation focuses a tab after hidden tabs become selected',async()=>{
  const f=await fixture();try{
    const tabs=[...f.node.querySelectorAll('[role=tab]')];
    for(const tab of tabs){
      tab.focus=()=>{if(tab.getAttribute('aria-selected')==='true')HTMLElement.prototype.focus.call(tab);};
    }
    selected(f.node).focus();
    await key(selected(f.node),'ArrowLeft');
    assert.equal(selected(f.node).textContent,'first');
    assert.equal(document.activeElement,selected(f.node));
  }finally{await f.dispose();}
});

test('vertical tabs use up and down, skip disabled tabs and preserve panel inputs',async()=>{
  const f=await fixture({orientation:'vertical'});try{
    assert.equal(f.node.querySelector('[role=tablist]').getAttribute('aria-orientation'),'vertical');
    const input=f.node.querySelector('[aria-label="last 입력"]');input.value='작성 중';
    selected(f.node).focus();
    await key(selected(f.node),'ArrowUp');assert.equal(selected(f.node).textContent,'first');assert.equal(document.activeElement,selected(f.node));
    assert.equal(input.closest('[role=tabpanel]').hidden,true);
    await key(selected(f.node),'ArrowDown');assert.equal(selected(f.node).textContent,'last');assert.equal(input.value,'작성 중');
    await key(selected(f.node),'ArrowDown');assert.equal(selected(f.node).textContent,'home');
    await key(selected(f.node),'ArrowUp');assert.equal(selected(f.node).textContent,'last');
    await key(selected(f.node),'Home');assert.equal(selected(f.node).textContent,'home');
    await key(selected(f.node),'End');assert.equal(selected(f.node).textContent,'last');
    await key(selected(f.node),'ArrowLeft');await key(selected(f.node),'ArrowRight');assert.equal(selected(f.node).textContent,'last');
    await key(selected(f.node),'Delete');assert.equal(selected(f.node).textContent,'first');assert.equal(document.activeElement,selected(f.node));
  }finally{await f.dispose();}
});

test('closing the first enabled tab selects its next neighbour',async()=>{
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  function Example(){const [items,setItems]=React.useState(['a','b']);return h(Tabs,{label:'문서',onTabClose:value=>setItems(values=>values.filter(key=>key!==value)),items:items.map(value=>({value,label:value,closable:true,content:value}))});}
  try{await act(async()=>root.render(h(Example)));await click(node.querySelector('[aria-label="a 탭 닫기"]'));assert.equal(selected(node).textContent,'b');assert.equal(document.activeElement,selected(node));await key(selected(node),'Delete');assert.equal(node.querySelectorAll('[role=tab]').length,0);}finally{await act(async()=>root.unmount());node.remove();}
});

test('tabs expose namespaced slots and preserve the root className',async()=>{
  for(const orientation of ['horizontal','vertical']){
    const f=await fixture({orientation,className:'custom-tabs'});
    try{
      const root=f.node.firstElementChild;
      assert.ok(root.matches(`.idsTabs-root.idsTabs-${orientation}.custom-tabs`));
      assert.ok(root.querySelector(':scope > .idsTabs-list[role=tablist]'));
      assert.ok(selected(root).matches('.idsControl.idsTabs-tab[data-size=md]'));
      assert.ok(root.querySelector(':scope > .idsTabs-list > .idsTabs-item > .idsTabs-tab'));
      assert.ok(root.querySelector(':scope > .idsTabs-closeLayer > .idsTabs-closeSlot > .idsTabs-close'));
      assert.ok(root.querySelector(':scope > .idsTabs-panel[role=tabpanel]'));
    }finally{await f.dispose();}
  }
});

// Issue #38: a tablist may own only tabs. Generic wrappers are transparent and aria-hidden subtrees
// are skipped, as in axe-core's aria-required-children rule.
const implicitRole=node=>node.getAttribute('role')||({BUTTON:'button',A:node.hasAttribute('href')?'link':null,INPUT:'textbox',SELECT:'combobox',TEXTAREA:'textbox'})[node.tagName]||null;
function ownedRoles(list){
  const roles=[];
  const visit=node=>{for(const child of node.children){
    if(child.getAttribute('aria-hidden')==='true'||child.hidden)continue;
    const role=implicitRole(child);
    if(role&&role!=='none'&&role!=='presentation')roles.push(role);else visit(child);
  }};
  visit(list);return roles;
}

test('closable tabs keep only tabs in the tablist and expose one visible named close button per tab beside it',async()=>{
  const f=await fixture();try{
    const root=f.node.firstElementChild;
    const list=f.node.querySelector('[role=tablist]');
    assert.deepEqual(ownedRoles(list),['tab','tab','tab','tab']);
    assert.equal(list.querySelector('button:not([role=tab])'),null,'the tablist holds no buttons other than tabs');
    const group=root.querySelector(':scope > [role=group]');
    assert.equal(group.getAttribute('aria-label'),'업무 화면 탭 닫기');
    assert.equal(group.previousElementSibling,list,'the close buttons follow the tablist as its sibling');
    assert.deepEqual(ownedRoles(group),['button','button','button']);
    for(const label of ['first','disabled','last']){
      const tab=[...list.querySelectorAll('[role=tab]')].find(node=>node.textContent===label);
      const buttons=f.node.querySelectorAll(`[aria-label="${label} 탭 닫기"]`);
      assert.equal(buttons.length,1,`${label} has exactly one close button`);
      const [close]=buttons;
      assert.ok(close.matches('button.idsTabs-close')&&!list.contains(close));
      assert.equal(close.closest('[aria-hidden="true"], [hidden]'),null,'the close button is exposed to assistive technology');
      assert.equal(close.tabIndex,-1,'the tab keeps the only tab stop and closes with Delete');
      assert.equal(close.disabled,label==='disabled');
      assert.equal(close.hasAttribute('data-selected'),tab.getAttribute('aria-selected')==='true');
      assert.equal(tab.getAttribute('aria-keyshortcuts'),'Delete');
      if(label==='disabled')assert.equal(tab.hasAttribute('aria-describedby'),false);
      else assert.match(document.getElementById(tab.getAttribute('aria-describedby')).textContent,/Delete 키로 탭을 닫을 수 있습니다/);
    }
    const home=[...list.querySelectorAll('[role=tab]')].find(node=>node.textContent==='home');
    assert.equal(home.hasAttribute('aria-describedby'),false);
    assert.equal(home.hasAttribute('aria-keyshortcuts'),false);
    assert.equal(group.querySelectorAll('button').length,3);
  }finally{await f.dispose();}
});

test('the named close button closes by pointer without taking focus and follows selection and hover',async()=>{
  const f=await fixture();try{
    const close=f.node.querySelector('[aria-label="last 탭 닫기"]');
    const press=new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:0});
    close.dispatchEvent(press);
    assert.equal(press.defaultPrevented,true,'pressing the button keeps focus where it was');
    const first=[...f.node.querySelectorAll('[role=tab]')].find(node=>node.textContent==='first');
    const firstClose=f.node.querySelector('[aria-label="first 탭 닫기"]');
    await act(async()=>first.dispatchEvent(new MouseEvent('pointerover',{bubbles:true,relatedTarget:document.body})));
    await act(async()=>first.dispatchEvent(new MouseEvent('pointerenter',{bubbles:false})));
    assert.equal(firstClose.hasAttribute('data-tab-hover'),true,'pages can reveal the hovered tab\'s button');
    await act(async()=>first.dispatchEvent(new MouseEvent('pointerout',{bubbles:true,relatedTarget:document.body})));
    await act(async()=>first.dispatchEvent(new MouseEvent('pointerleave',{bubbles:false})));
    assert.equal(firstClose.hasAttribute('data-tab-hover'),false);
    await click(close);
    assert.deepEqual(f.events,['last']);
    assert.equal(selected(f.node).textContent,'first');
    assert.equal(document.activeElement,selected(f.node));
    assert.equal(f.node.querySelector('[aria-label="last 탭 닫기"]'),null,'the close button leaves with its tab');
    assert.equal(firstClose.hasAttribute('data-selected'),true);
    await click(firstClose);
    assert.deepEqual(f.events,['last','first']);
    assert.equal(selected(f.node).textContent,'home');
    assert.equal(document.activeElement,selected(f.node));
    assert.deepEqual(ownedRoles(f.node.querySelector('[role=tablist]')),['tab','tab']);
  }finally{await f.dispose();}
});

function layout(node,{tabs,list={left:10,top:5}}){
  const listNode=node.querySelector('[role=tablist]');
  const rect=({left,top,width=0,height=0})=>({left,top,width,height,right:left+width,bottom:top+height,x:left,y:top,toJSON(){}});
  listNode.getBoundingClientRect=()=>rect(list);
  listNode.getClientRects=()=>[rect(list)];
  for(const tab of listNode.querySelectorAll('[role=tab]')){
    const box=tabs[tab.textContent];
    tab.getBoundingClientRect=()=>rect(box||{left:0,top:0});
    tab.getClientRects=()=>box?[rect(box)]:[];
  }
  return listNode;
}

test('each close button is placed over its tab\'s end, follows scrolling and hides with its tab',async()=>{
  const f=await fixture();try{
    const list=layout(f.node,{tabs:{home:{left:10,top:5,width:60,height:36},first:{left:70,top:5,width:90,height:36},last:{left:200,top:5,width:80,height:36}}});
    await act(async()=>list.dispatchEvent(new Event('scroll')));
    const slot=label=>f.node.querySelector(`[aria-label="${label} 탭 닫기"]`).parentElement;
    // The style serializer may drop a zero y offset from translate().
    const offset=label=>{const [,x,y='0px']=/^translate\(([^,)]+)(?:,\s*([^)]+))?\)$/.exec(slot(label).style.transform)??[];return `${x}, ${y}`;};
    assert.equal(offset('first'),'60px, 0px');
    assert.equal(slot('first').style.width,'90px');
    assert.equal(slot('first').style.height,'36px');
    assert.equal(offset('last'),'190px, 0px');
    assert.equal(slot('disabled').hidden,true,'a tab hidden by page styles hides its close button');
    assert.equal(slot('first').hidden,false);
    layout(f.node,{tabs:{home:{left:-40,top:5,width:60,height:36},first:{left:20,top:5,width:90,height:36},last:{left:150,top:5,width:80,height:36}}});
    await act(async()=>list.dispatchEvent(new Event('scroll')));
    assert.equal(offset('first'),'10px, 0px','scrolling the tablist moves the close buttons with their tabs');
    assert.equal(offset('last'),'140px, 0px');
  }finally{await f.dispose();}
});

test('wheel and horizontal swipes over a close button scroll the tablist instead of closing the tab',async()=>{
  const f=await fixture();try{
    const list=f.node.querySelector('[role=tablist]');
    let scrollLeft=0;const scrolls=[];
    Object.defineProperties(list,{scrollWidth:{configurable:true,get:()=>600},clientWidth:{configurable:true,get:()=>200},scrollHeight:{configurable:true,get:()=>36},clientHeight:{configurable:true,get:()=>36},scrollLeft:{configurable:true,get:()=>scrollLeft,set:value=>{scrollLeft=value;}}});
    list.scrollBy=options=>{scrolls.push(options);scrollLeft+=options.left;};
    const close=f.node.querySelector('[aria-label="first 탭 닫기"]');
    const wheel=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaX:40});
    close.dispatchEvent(wheel);
    assert.equal(wheel.defaultPrevented,true);
    assert.deepEqual(scrolls,[{left:40,top:0,behavior:'instant'}]);
    scrollLeft=0;
    const back=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaX:-40});
    close.dispatchEvent(back);
    assert.equal(back.defaultPrevented,false,'a wheel the tablist cannot take reaches the page');
    const vertical=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:40});
    close.dispatchEvent(vertical);
    assert.equal(vertical.defaultPrevented,false,'vertical wheel over a horizontal tablist scrolls the page');
    const touch=(type,x,y)=>{const event=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(event,'touches',{value:type==='touchend'?[]:[{clientX:x,clientY:y}]});close.dispatchEvent(event);return event;};
    scrollLeft=100;
    touch('touchstart',150,10);touch('touchmove',140,11);touch('touchmove',90,12);
    assert.equal(scrollLeft,160,'dragging left reveals later tabs');
    assert.equal(touch('touchend').defaultPrevented,true,'the swipe does not turn into a click');
    touch('touchstart',150,10);touch('touchmove',151,40);touch('touchmove',100,80);
    assert.equal(scrollLeft,160,'a vertical swipe is left to the page');
    assert.equal(touch('touchend').defaultPrevented,false);
    touch('touchstart',150,10);
    assert.equal(touch('touchend').defaultPrevented,false,'a tap still closes the tab');
    assert.deepEqual(f.events,[]);
  }finally{await f.dispose();}
});

test('tabs without a close handler render no close actions and own only tabs',async()=>{
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  try{
    for(const onTabClose of [undefined,()=>{}]){
      await act(async()=>root.render(h(Tabs,{label:'일반 탭',onTabClose,items:[{value:'one',label:'하나',content:'1'},{value:'two',label:'둘',content:'2'}]})));
      const list=node.querySelector('[role=tablist]');
      assert.deepEqual(ownedRoles(list),['tab','tab']);
      assert.equal(node.querySelector('.idsTabs-closeLayer, .idsTabs-close, [role=group], [aria-describedby]'),null);
    }
  }finally{await act(async()=>root.unmount());node.remove();}
});
