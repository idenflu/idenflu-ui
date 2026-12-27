import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','Node','Event','MouseEvent','KeyboardEvent','WheelEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');const {createRoot}=await import('react-dom/client');const {Tabs}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

async function fixture(props={}){
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);const events=[];
  function Workspace(){const [items,setItems]=React.useState(['home','first','disabled','last']);const [value,setValue]=React.useState('last');return h(Tabs,{...props,label:'업무 화면',value,onValueChange:setValue,onClose:key=>{events.push(key);setItems(values=>values.filter(value=>value!==key));},items:items.map(key=>({value:key,label:key,closable:key!=='home',disabled:key==='disabled',content:h('input',{'aria-label':`${key} 입력`,defaultValue:''})}))});}
  await act(async()=>root.render(h(Workspace)));
  return {node,events,dispose:async()=>{await act(async()=>root.unmount());node.remove();}};
}
const click=async node=>{assert.ok(node);await act(async()=>node.click());};
const key=async(node,value)=>{await act(async()=>node.dispatchEvent(new KeyboardEvent('keydown',{key:value,bubbles:true})));};
const selected=node=>node.querySelector('[role=tab][aria-selected=true]');

test('removing the active tab focuses the first enabled tab when its value is no longer present',async()=>{
  const f=await fixture();try{
    assert.equal(f.node.querySelector('[aria-label="home 탭 닫기"]'),null);
    await click(f.node.querySelector('[aria-label="last 탭 닫기"]'));
    assert.deepEqual(f.events,['last']);assert.equal(selected(f.node).textContent,'home');assert.equal(document.activeElement,selected(f.node));
    await key(selected(f.node),'Delete');assert.deepEqual(f.events,['last']);
    const panel=document.getElementById(selected(f.node).getAttribute('aria-controls'));assert.equal(panel.hidden,false);assert.equal(panel.getAttribute('aria-labelledby'),selected(f.node).id);
  }finally{await f.dispose();}
});

test('the close button and Delete request removal without changing the selection', async () => {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const requests = [];
  const selections = [];
  const render = (value, items) => act(async () => root.render(h(Tabs, {
    label: '문서',
    value,
    items: items.map(key => ({value:key, label:key, content:key, closable:key !== 'home'})),
    onClose: key => requests.push(key),
    onValueChange: key => selections.push(key),
  })));

  try {
    await render('last', ['home', 'first', 'last']);
    await click(node.querySelector('[aria-label="last 탭 닫기"]'));
    assert.equal(selected(node).textContent, 'last');
    await key(selected(node), 'Delete');
    assert.deepEqual(requests, ['last', 'last']);
    assert.deepEqual(selections, []);
    assert.equal(selected(node).textContent, 'last');
    assert.equal(node.querySelectorAll('[role=tab]').length, 3);

    await render('first', ['home', 'first']);
    assert.equal(selected(node).textContent, 'first');
    assert.equal(document.activeElement, selected(node));
    assert.deepEqual(selections, []);
  } finally {
    await act(async () => root.unmount());
    node.remove();
  }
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
    await key(selected(f.node),'Delete');assert.equal(selected(f.node).textContent,'home');assert.equal(document.activeElement,selected(f.node));
  }finally{await f.dispose();}
});

test('removing the first enabled tab focuses the remaining tab',async()=>{
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  function Example(){const [items,setItems]=React.useState(['a','b']);return h(Tabs,{label:'문서',onClose:value=>setItems(values=>values.filter(key=>key!==value)),items:items.map(value=>({value,label:value,closable:true,content:value}))});}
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
    assert.equal(selected(f.node).textContent,'home');
    assert.equal(document.activeElement,selected(f.node));
    assert.equal(f.node.querySelector('[aria-label="last 탭 닫기"]'),null,'the close button leaves with its tab');
    assert.equal(firstClose.hasAttribute('data-selected'),false);
    await click(first);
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

// Issue #97: jsdom has no layout, so each list reports a fixed width and a content width.
// The all-tabs button is 36px wide, and the list's end margin narrows it by that much.
const offsetWidth=Object.getOwnPropertyDescriptor(dom.window.HTMLElement.prototype,'offsetWidth');
function withAllTabsWidth(){
  Object.defineProperty(dom.window.HTMLElement.prototype,'offsetWidth',{configurable:true,get(){return this.classList.contains('idsTabs-allTabs')?36:offsetWidth.get.call(this);}});
  return()=>Object.defineProperty(dom.window.HTMLElement.prototype,'offsetWidth',offsetWidth);
}
function measure(node,{width=324,content}){
  const list=node.querySelector('[role=tablist]');let size=content;
  Object.defineProperties(list,{clientWidth:{configurable:true,get:()=>width-(parseFloat(list.style.marginInlineStart)||0)-(parseFloat(list.style.marginInlineEnd)||0)},scrollWidth:{configurable:true,get:()=>Math.max(size,list.clientWidth)}});
  return async value=>{size=value;await act(async()=>window.dispatchEvent(new Event('resize')));};
}
const labels=['전체 프로젝트','진행 중 프로젝트','검토 요청','완료된 프로젝트','멤버 관리','워크스페이스 설정','알림 설정','프로젝트 검색','사용자 관리','역할 및 권한','설비 모니터링','시스템 환경 설정','작업 이력 조회','활동 기록'];
async function overflowing(props={}){
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);const changes=[];
  const render=extra=>act(async()=>root.render(h(Tabs,{label:'가로 스크롤 탭 예제',onValueChange:value=>changes.push(value),items:labels.map((label,index)=>({value:String(index),label,disabled:index===3,content:h('p',null,`${label} 화면입니다.`)})),...props,...extra})));
  await render();
  return {node,changes,render,resize:measure(node,{content:1355}),dispose:async()=>{await act(async()=>root.unmount());node.remove();}};
}
const allTabsButton=node=>node.querySelector('.idsTabs-allTabs button[aria-label="전체 탭"]');
const listItems=node=>[...node.querySelectorAll('.idsTabs-allList button')];
const press=async element=>{assert.ok(element);await act(async()=>{element.focus();element.click();});};

test('Tabs adds the app classes to all panels, tab buttons and available close buttons', async () => {
  const f = await fixture({ classNames: { list: 'list', tab: 'tab', panel: 'panel', closeButton: 'close' } });
  try {
    assert.equal(f.node.querySelectorAll('.list[role=tablist]').length, 1);
    assert.equal(f.node.querySelectorAll('.list .tab[role=tab]').length, 4);
    assert.equal(f.node.querySelectorAll('.panel[role=tabpanel][hidden]').length, 3);
    assert.equal(f.node.querySelector('.panel:not([hidden])').id, selected(f.node).getAttribute('aria-controls'));
    assert.equal(f.node.querySelectorAll('button.close').length, 3);
    assert.equal(f.node.querySelector('.close:disabled').getAttribute('aria-label'), 'disabled 탭 닫기');
    assert.equal(f.node.querySelector('.close[data-selected]').getAttribute('aria-label'), 'last 탭 닫기');
  } finally { await f.dispose(); }
});

test('overflow buttons can be hidden independently, releasing space and returning focus', async () => {
  const f = await overflowing({ classNames: { scrollButton: 'step' } });
  const list = f.node.querySelector('[role=tablist]');
  const all = () => f.node.querySelector('button[aria-label="전체 탭"]');
  const steps = () => f.node.querySelectorAll('button.step');
  const margins = () => [list.style.marginInlineStart, list.style.marginInlineEnd];
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true, get() {
      if (this.parentElement === list.parentElement) {
        if (this.querySelector('button.step')) return 28;
        if (this.querySelector('button[aria-label="전체 탭"]')) return 36;
      }
      return offsetWidth.get.call(this);
    },
  });
  try {
    await f.resize(1355);
    assert.deepEqual(margins(), ['28px', '64px']);
    assert.equal(steps().length, 2);
    await press(all());
    await f.render({ showAllTabsButton: false });
    assert.equal(all(), null);
    assert.equal(document.activeElement, selected(f.node));
    assert.equal(steps().length, 2);
    assert.deepEqual(margins(), ['28px', '28px']);
    await act(async () => steps()[1].focus());
    await f.render({ showScrollButtons: false });
    assert.equal(document.activeElement, selected(f.node));
    assert.equal(steps().length, 0);
    assert.ok(all());
    assert.deepEqual(margins(), ['', '36px']);
    await f.render({ showScrollButtons: false, showAllTabsButton: false });
    assert.equal(all(), null);
    assert.equal(steps().length, 0);
    assert.deepEqual(margins(), ['', '']);
    await key(selected(f.node), 'ArrowRight');
    assert.equal(document.activeElement, selected(f.node));
    assert.equal(selected(f.node).textContent, labels[1]);
    await f.render({});
    assert.deepEqual(margins(), ['28px', '64px']);
  } finally {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidth);
    await f.dispose();
  }
});

test('issue #97: the all-tabs button appears only while horizontal tabs overflow and never flickers at the boundary',async()=>{
  const restore=withAllTabsWidth();const f=await overflowing();
  try{
    const list=f.node.querySelector('[role=tablist]');
    assert.equal(f.node.querySelector('.idsTabs-allTabs'),null,'tabs that have not been measured take no extra room');
    await f.resize(310);
    assert.equal(allTabsButton(f.node),null);
    await f.resize(1355);
    const trigger=allTabsButton(f.node);
    assert.ok(trigger,'overflowing tabs offer the full list');
    assert.equal(trigger.getAttribute('aria-haspopup'),'dialog');
    assert.equal(trigger.getAttribute('aria-expanded'),'false');
    assert.equal(list.style.marginInlineEnd,'36px','the list gives the button its own room');
    assert.equal(list.contains(trigger),false);
    assert.deepEqual(ownedRoles(list),labels.map(()=>'tab'),'the tablist still owns only tabs');
    assert.equal(trigger.closest('.idsTabs-allTabs').parentElement,f.node.firstElementChild);
    for(const content of [1355,326,326,326]){
      await f.resize(content);
      assert.equal(f.node.querySelectorAll('.idsTabs-allTabs').length,1,`content ${content} still overflows the full width`);
    }
    for(const content of [325,325,320]){
      await f.resize(content);
      assert.equal(allTabsButton(f.node),null,`content ${content} fits without the button`);
      assert.equal(list.style.marginInlineEnd,'');
    }
    await f.resize(326);
    assert.ok(allTabsButton(f.node));
    await f.render({orientation:'vertical'});
    await f.resize(1355);
    assert.equal(f.node.querySelector('.idsTabs-allTabs'),null,'vertical tabs never show the button');
    assert.equal(list.style.marginInlineEnd,'');
  }finally{await f.dispose();restore();}
});

test('issue #97: the all-tabs list marks the current tab, skips disabled tabs and selects with focus',async()=>{
  const restore=withAllTabsWidth();const f=await overflowing();
  try{
    await f.resize(1355);
    const trigger=allTabsButton(f.node);
    await press(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'),'true');
    const dialog=document.getElementById(trigger.getAttribute('aria-controls'));
    assert.equal(dialog.getAttribute('role'),'dialog');
    assert.equal(dialog.getAttribute('aria-label'),'전체 탭');
    let items=listItems(f.node);
    assert.deepEqual(items.map(item=>item.textContent),labels);
    assert.deepEqual(items.filter(item=>item.getAttribute('aria-current')==='true').map(item=>item.textContent),['전체 프로젝트']);
    assert.ok(items[0].querySelector('.idsIcon-root'),'the current tab carries a check as well as its colour');
    assert.equal(items[3].disabled,true,'a disabled tab stays listed but cannot be chosen');
    assert.equal(document.activeElement,items[0],'the list opens on the current tab');
    await act(async()=>items[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})));
    assert.equal(document.activeElement,items[1]);
    await act(async()=>items[1].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})));
    await act(async()=>items[2].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})));
    assert.equal(document.activeElement,items[4],'arrow keys skip disabled tabs');
    await key(document.activeElement,'End');assert.equal(document.activeElement,items[13]);
    await key(document.activeElement,'ArrowDown');assert.equal(document.activeElement,items[0],'the list wraps around');
    await key(document.activeElement,'Home');assert.equal(document.activeElement,items[0]);
    await act(async()=>items[3].click());
    assert.deepEqual(f.changes,[]);
    await act(async()=>items[13].click());
    assert.deepEqual(f.changes,['13']);
    assert.equal(selected(f.node).textContent,'활동 기록');
    assert.equal(document.activeElement,selected(f.node),'the chosen tab takes focus so the browser scrolls it into view');
    assert.equal(document.getElementById(selected(f.node).getAttribute('aria-controls')).hidden,false);
    assert.equal(f.node.querySelector('.idsTabs-allList'),null);
    assert.equal(trigger.getAttribute('aria-expanded'),'false');

    await press(trigger);
    items=listItems(f.node);
    assert.equal(document.activeElement,items[13]);
    assert.equal(items[13].getAttribute('aria-current'),'true');
    await key(items[13],'ArrowUp');
    await key(document.activeElement,'Escape');
    assert.equal(f.node.querySelector('.idsTabs-allList'),null);
    assert.equal(document.activeElement,trigger,'Escape returns focus to the button that opened the list');
    assert.equal(selected(f.node).textContent,'활동 기록','Escape keeps the selection');
    assert.deepEqual(f.changes,['13']);
  }finally{await f.dispose();restore();}
});

test('issue #97: closing tabs, controlled values and a list that stops overflowing keep focus in the tabs',async()=>{
  const restore=withAllTabsWidth();const f=await fixture();
  try{
    const resize=measure(f.node,{content:900});
    await resize(900);
    await press(allTabsButton(f.node));
    assert.deepEqual(listItems(f.node).map(item=>item.textContent),['home','first','disabled','last']);
    await act(async()=>listItems(f.node)[1].click());
    assert.equal(selected(f.node).textContent,'first');
    assert.equal(document.activeElement,selected(f.node));
    await key(selected(f.node),'Delete');
    assert.deepEqual(f.events,['first']);
    assert.equal(selected(f.node).textContent,'home');
    assert.equal(document.activeElement,selected(f.node),'Delete still closes and moves focus with the list available');
    await press(allTabsButton(f.node));
    assert.deepEqual(listItems(f.node).map(item=>item.textContent),['home','disabled','last'],'the list follows closed tabs');
    await resize(200);
    assert.equal(f.node.querySelector('.idsTabs-allTabs'),null);
    assert.equal(document.activeElement,selected(f.node),'focus in a list that goes away returns to the selected tab');
  }finally{await f.dispose();restore();}
  const g=await overflowing({value:'0',onValueChange:()=>{}});
  const restoreAgain=withAllTabsWidth();
  try{
    await g.resize(1355);
    await press(allTabsButton(g.node));
    await act(async()=>listItems(g.node)[5].click());
    assert.equal(selected(g.node).textContent,'전체 프로젝트','an owner that keeps its value keeps the selection');
    assert.equal(document.activeElement,selected(g.node),'focus lands on the tab the owner kept');
  }finally{await g.dispose();restoreAgain();}
});

test('issue #224: scroll buttons sit outside the tablist and the Tab order, and follow the scroll position',async()=>{
  const restore=withAllTabsWidth();const f=await overflowing();
  try{
    assert.equal(f.node.querySelector('.idsTabs-scroll'),null,'tabs that fit show no scroll buttons');
    await f.resize(1355);
    const list=f.node.querySelector('[role=tablist]');
    let scrollLeft=0;const moves=[];
    Object.defineProperty(list,'scrollLeft',{configurable:true,get:()=>scrollLeft,set:value=>{scrollLeft=value;}});
    list.scrollTo=options=>moves.push(options);
    const buttons=[...f.node.querySelectorAll('.idsTabs-scroll button')];
    assert.deepEqual(buttons.map(button=>button.getAttribute('aria-label')),['이전 탭 보기','다음 탭 보기']);
    assert.deepEqual(buttons.map(button=>button.tabIndex),[-1,-1]);
    assert.equal(buttons.some(button=>list.contains(button)),false);
    assert.deepEqual(ownedRoles(list),labels.map(()=>'tab'));
    const state=()=>buttons.map(button=>button.getAttribute('aria-disabled')==='true');
    const scrollTo=async value=>{scrollLeft=value;await act(async()=>list.dispatchEvent(new Event('scroll')));};
    await scrollTo(0);
    assert.deepEqual(state(),[true,false]);
    assert.deepEqual([list.hasAttribute('data-scroll-start'),list.hasAttribute('data-scroll-end')],[false,true]);
    await click(buttons[0]);
    assert.deepEqual(moves,[],'a button at the end does nothing');
    await click(buttons[1]);
    assert.deepEqual(moves,[{left:list.clientWidth,behavior:'smooth'}]);
    await scrollTo(500);
    assert.deepEqual(state(),[false,false]);
    await scrollTo(1355-list.clientWidth);
    assert.deepEqual(state(),[false,true]);
    assert.deepEqual([list.hasAttribute('data-scroll-start'),list.hasAttribute('data-scroll-end')],[true,false]);
    assert.deepEqual(f.changes,[],'scrolling never selects a tab');
    const down=new MouseEvent('mousedown',{bubbles:true,cancelable:true});
    buttons[0].dispatchEvent(down);
    assert.equal(down.defaultPrevented,true,'a press leaves focus where it was');
    await act(async () => buttons[1].focus());
    await f.resize(200);
    assert.equal(f.node.querySelector('.idsTabs-scroll'),null);
    assert.equal(document.activeElement,selected(f.node),'focus on a button that goes away returns to the selected tab');
    assert.deepEqual([list.hasAttribute('data-scroll-start'),list.hasAttribute('data-scroll-end')],[false,false]);
  }finally{await f.dispose();restore();}
});

test('tabs without a close handler render no close actions and own only tabs',async()=>{
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  try{
    for(const onClose of [undefined,()=>{}]){
      await act(async()=>root.render(h(Tabs,{label:'일반 탭',onClose,items:[{value:'one',label:'하나',content:'1'},{value:'two',label:'둘',content:'2'}]})));
      const list=node.querySelector('[role=tablist]');
      assert.deepEqual(ownedRoles(list),['tab','tab']);
      assert.equal(node.querySelector('.idsTabs-closeLayer, .idsTabs-close, [role=group], [aria-describedby]'),null);
    }
  }finally{await act(async()=>root.unmount());node.remove();}
});

// onClose is a request: nothing changes until the owner removes the tab, and the owner also chooses the next value.
async function requests({controlled=true}={}){
  const node=document.createElement('div'),outside=document.createElement('input');document.body.append(node,outside);const root=createRoot(node);
  const log=[],touched=[],api={};
  function Owner(){
    const [items,setItems]=React.useState(['off','a','b','c','d']);const [value,setValue]=React.useState('c');
    api.remove=(key,next)=>{setItems(values=>values.filter(item=>item!==key));if(next)setValue(next);};
    return h(Tabs,{label:'문서',...(controlled?{value}:{defaultValue:'c'}),onValueChange:next=>{log.push(`select ${next}`);setValue(next);},onClose:key=>{log.push(`close ${key}`);api.onClose?.(key);},items:items.map(key=>({value:key,label:key,closable:true,disabled:key==='off',content:h('input',{'aria-label':`${key} 입력`})}))});
  }
  await act(async()=>root.render(h(React.StrictMode,null,h(Owner))));
  // Records every tab whose aria-selected changes and every panel that is shown or hidden.
  const note = records => {
    for (const { target } of records) {
      if (target.matches('[role=tab]')) touched.push(target.textContent);
      if (target.matches('[role=tabpanel]')) touched.push(target.querySelector('input').getAttribute('aria-label').split(' ')[0]);
    }
  };
  const watch=new dom.window.MutationObserver(note);watch.observe(node,{subtree:true,attributeFilter:['aria-selected','hidden']});
  const tab=label=>[...node.querySelectorAll('[role=tab]')].find(item=>item.textContent===label);
  return {node,outside,log,api,tab,
    // Names rather than elements, because a failed comparison of jsdom elements takes minutes to print.
    selected:()=>selected(node)?.textContent,
    focused:()=>document.activeElement===outside?'outside':document.activeElement.textContent,
    input:label=>node.querySelector(`[aria-label="${label} 입력"]`),
    touched:()=>{note(watch.takeRecords());return touched;},
    remove:(...args)=>act(async()=>api.remove(...args)),
    close:(label,how)=>how==='Delete'?key(tab(label),'Delete'):click(node.querySelector(`[aria-label="${label} 탭 닫기"]`)),
    dispose:async()=>{watch.disconnect();await act(async()=>root.unmount());node.remove();outside.remove();}};
}

for(const controlled of [true,false])for(const how of ['click','Delete']){
  test(`a close request keeps the tab until removal, then shows only the tab the owner chose or the first enabled one: ${controlled?'controlled':'uncontrolled'} ${how}`,async()=>{
    // Without a new value, the first enabled tab is shown past the disabled one in front.
    for(const next of controlled?['d',undefined]:[undefined])for(const immediate of [true,false]){
      const f=await requests({controlled});try{
        const shown=next??'a',kept=f.input(shown),draft=f.input('c');
        kept.value='남길 내용';draft.value='작성 중';f.tab('c').focus();
        if(immediate)f.api.onClose=key=>f.api.remove(key,next);
        await f.close('c',how);
        if(!immediate){
          assert.deepEqual(f.touched(),[],'a declined or waiting request changes no tab or panel');
          assert.equal(f.selected(),'c');assert.equal(f.focused(),'c');
          assert.ok(f.input('c')===draft);assert.equal(draft.value,'작성 중');
          await f.remove('c',next);
        }
        assert.deepEqual(f.log,['close c'],'removal does not report a selection');
        assert.deepEqual(f.touched(),[shown,shown],'only the shown tab and its panel change, once each');
        assert.equal(f.selected(),shown);assert.equal(f.focused(),shown);
        assert.ok(f.input(shown)===kept);assert.equal(kept.value,'남길 내용');
      }finally{await f.dispose();}
    }
  });
}

test('a tab the user chooses while a close waits stays selected after the removal',async()=>{
  for(const controlled of [true,false]){
    const f=await requests({controlled});try{
      await f.close('c');await click(f.tab('d'));await f.remove('c');
      assert.deepEqual(f.log,['close c','select d']);assert.equal(f.selected(),'d');
    }finally{await f.dispose();}
  }
});

test('a tab removed after a declined or waiting request leaves focus in an outside field',async()=>{
  // The field may already have focus when the close button is pressed, or receive it afterwards.
  for(const label of ['b','c'])for(const focusedBefore of [true,false]){
    const f=await requests();try{
      if(focusedBefore)f.outside.focus();
      await f.close(label);
      f.outside.focus();
      await f.remove(label);
      assert.equal(f.focused(),'outside',`closing ${label}`);
    }finally{await f.dispose();}
  }
});

test('external panels keep stable IDs, support no selection and leave panel mounting to the app', async () => {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const changes = [];
  const items = ['one','two','three'].map(value => ({
    value, label: value, disabled: value === 'one', tabId: 'tab-' + value, panelId: 'panel-' + value,
  }));
  const render = (value, options = items) => act(async () => root.render(h(Tabs, {
    label: '작업', value, items: options, onValueChange: key => changes.push(key),
  })));
  try {
    await render(null);
    assert.equal(node.querySelector('[role=tabpanel]'), null);
    assert.equal(selected(node), null);
    const second = node.querySelector('#tab-two');
    assert.equal(second.getAttribute('aria-controls'), 'panel-two');
    assert.equal(second.tabIndex, 0);
    second.focus();
    await key(second, 'ArrowRight');
    assert.deepEqual(changes, ['three']);
    assert.equal(selected(node), null);
    assert.equal(document.activeElement, node.querySelector('#tab-three'));
    await render('three', items.slice(1));
    assert.equal(selected(node).id, 'tab-three');
    assert.equal(selected(node).getAttribute('aria-controls'), 'panel-three');
    await render('missing');
    assert.equal(selected(node), second);
    await render(null, [{value: 'local', label: 'local', content: '내부 패널'}, ...items]);
    assert.equal(node.querySelectorAll('[role=tabpanel]').length, 1);
    assert.equal(node.querySelector('[role=tabpanel]').hidden, true);
    assert.equal(selected(node), null);
    assert.deepEqual(changes, ['three']);
  } finally {
    await act(async () => root.unmount());
    node.remove();
  }
});

test('an all-tabs choice follows a delayed selection unless focus left the list', async () => {
  const restore = withAllTabsWidth();
  const node = document.createElement('div');
  const outside = document.createElement('input');
  document.body.append(node, outside);
  const root = createRoot(node);
  const render = value => act(async () => root.render(h(Tabs, {
    value, label: '작업', classNames: {allTabsButton: 'all-work'},
    items: ['a', 'b'].map(key => ({value: key, label: key, tabId: key, panelId: 'panel-' + key})),
  })));
  try {
    await render('a');
    const resize = measure(node, {content: 900});
    await resize(900);
    assert.ok(allTabsButton(node).classList.contains('all-work'));
    await press(allTabsButton(node));
    await click(listItems(node)[1]);
    await render('a');
    assert.equal(document.activeElement.id, 'a');
    await render('b');
    assert.equal(document.activeElement.id, 'b');
    await press(allTabsButton(node));
    await click(listItems(node)[0]);
    outside.focus();
    await render('a');
    assert.equal(document.activeElement, outside);
  } finally {
    await act(async () => root.unmount());
    node.remove();
    outside.remove();
    restore();
  }
});

const allItems = node => [...node.querySelectorAll('.idsTabs-allList button')];
const actions = node => [...node.querySelectorAll('.idsTabs-allActions button')];
const action = (node, name) => actions(node).find(item => item.textContent === name);
const names = buttons => buttons.map(button => button.textContent);
async function mountTabs(props) {
  const node = document.createElement('div'); document.body.append(node); const root = createRoot(node);
  const render = next => act(async () => root.render(typeof next === 'function' ? h(next) : h(Tabs, { label: '열린 화면', ...next })));
  await render(props);
  return { node, render, dispose: async () => { await act(async () => root.unmount()); node.remove(); } };
}
const workTabs = [
  { value: 'home', label: '홈', content: '홈' },
  { value: 'a', label: 'A', closable: true, content: h('input', { 'aria-label': 'A 입력' }) },
  { value: 'b', label: 'B', closable: true, content: 'B' },
  { value: 'c', label: 'C', closable: true, disabled: true, content: 'C' },
];

test('issue #255: menu actions keep the all-tabs button when tabs fit, and an empty menu changes nothing', async () => {
  const restore = withAllTabsWidth(); const f = await overflowing();
  const list = f.node.querySelector('[role=tablist]');
  const menuItems = [{ value: 'copy', label: '탭 주소 복사', onSelect() {} }];
  try {
    for (const extra of [{}, { menuItems: [] }, { menuItems, showAllTabsButton: false }, { onCloseMany() {}, showAllTabsButton: false }]) {
      await f.render(extra); await f.resize(320);
      assert.equal(allTabsButton(f.node), null, 'tabs that fit show no button');
      assert.equal(list.style.marginInlineEnd, '');
      await f.resize(1355);
      assert.equal(!!allTabsButton(f.node), extra.showAllTabsButton !== false);
      if (allTabsButton(f.node)) {
        await press(allTabsButton(f.node));
        assert.equal(f.node.querySelector('.idsTabs-allActions'), null);
        await key(document.activeElement, 'Escape');
      }
    }
    for (const extra of [{ menuItems }, { onCloseMany() {} }]) {
      await f.render(extra);
      // The button always takes 36px of 324px, so tabs wider than 288px overflow.
      for (const [content, scrolls] of [[280, 0], [289, 0], [290, 2], [290, 2], [1355, 2], [289, 0]]) {
        await f.resize(content);
        assert.ok(allTabsButton(f.node), `content ${content} keeps the actions within reach`);
        assert.equal(list.style.marginInlineEnd, '36px');
        assert.equal(f.node.querySelectorAll('.idsTabs-scroll').length, scrolls, `content ${content}`);
      }
      await f.render({ ...extra, orientation: 'vertical' });
      assert.equal(allTabsButton(f.node), null, 'vertical tabs have no all-tabs menu');
    }
    await f.render({}); await f.resize(320);
    assert.equal(allTabsButton(f.node), null, 'the button goes away with its last action');
  } finally { await f.dispose(); restore(); }
});

test('issue #255: server markup leaves out the all-tabs button until it has room', async () => {
  const { renderToString } = await import('react-dom/server');
  const markup = renderToString(h(Tabs, { label: '열린 화면', items: workTabs, onCloseMany() {} }));
  assert.equal(markup.includes('idsTabs-allTabs'), false);
});

test('issue #255: an action receives the selected tab once without changing the selection', async () => {
  const calls = [], changes = [];
  const props = {
    items: workTabs, defaultValue: 'a', onValueChange: value => changes.push(value),
    // The same identifiers as the tabs and the built-in close actions must not collide.
    menuItems: ['a', 'others', 'all'].map(value => ({ value, label: `작업 ${value}`, onSelect: tab => calls.push([value, tab, document.activeElement?.getAttribute('aria-label')]) })).concat({ value: 'off', label: '비활성 작업', disabled: true, onSelect: () => calls.push('off') }),
    onCloseMany: () => calls.push('close'),
  };
  const errors = []; const { error } = console; console.error = (...args) => errors.push(args);
  const f = await mountTabs(props);
  try {
    const trigger = allTabsButton(f.node);
    await press(trigger);
    assert.deepEqual(names(allItems(f.node)), ['홈', 'A', 'B', 'C']);
    assert.deepEqual(names(actions(f.node)), ['작업 a', '작업 others', '작업 all', '비활성 작업', '다른 탭 닫기', '모두 닫기']);
    const group = f.node.querySelector('.idsTabs-allActions');
    assert.equal(group.getAttribute('role'), 'group');
    assert.equal(group.getAttribute('aria-label'), '탭 작업');
    await click(action(f.node, '비활성 작업'));
    assert.deepEqual(calls, []);
    await click(action(f.node, '작업 a'));
    assert.deepEqual(calls, [['a', 'a', '전체 탭']], 'focus is on the button before the app runs');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger);
    assert.equal(selected(f.node).textContent, 'A');

    await press(trigger);
    await click(allItems(f.node)[2]);
    assert.deepEqual(changes, ['b']);
    assert.equal(calls.length, 1, 'choosing a tab runs no action');
    await press(trigger);
    await click(action(f.node, '작업 others'));
    assert.deepEqual(calls[1].slice(0, 2), ['others', 'b']);
    assert.deepEqual(changes, ['b']);

    for (const extra of [{ value: null }, { items: [] }, { items: workTabs.map(item => ({ ...item, disabled: true })) }]) {
      await f.render({ ...props, ...extra });
      await press(allTabsButton(f.node));
      await click(action(f.node, '작업 a'));
      assert.deepEqual(calls.pop().slice(0, 2), ['a', null], 'no selected tab is reported as null');
    }
    assert.deepEqual(errors, [], 'no duplicate keys');
  } finally { console.error = error; await f.dispose(); }
});

test('issue #255: the keyboard moves through tabs and actions, skips disabled ones and Escape returns to the button', async () => {
  const f = await mountTabs({ items: workTabs, defaultValue: 'b', onCloseMany() {}, menuItems: [{ value: 'off', label: '비활성', disabled: true, onSelect() {} }, { value: 'copy', label: '복사', onSelect() {} }] });
  try {
    await press(allTabsButton(f.node));
    const at = () => document.activeElement.textContent;
    assert.equal(at(), 'B', 'the menu opens on the selected tab');
    const visited = [];
    for (let i = 0; i < 4; i++) { await key(document.activeElement, 'ArrowDown'); visited.push(at()); }
    assert.deepEqual(visited, ['복사', '다른 탭 닫기', '모두 닫기', '홈']);
    await key(document.activeElement, 'ArrowUp'); assert.equal(at(), '모두 닫기');
    await key(document.activeElement, 'Home'); assert.equal(at(), '홈');
    await key(document.activeElement, 'End'); assert.equal(at(), '모두 닫기');
    await key(document.activeElement, 'Escape');
    assert.equal(f.node.querySelector('.idsTabs-allActions'), null);
    assert.equal(document.activeElement, allTabsButton(f.node));
    assert.equal(selected(f.node).textContent, 'B');
  } finally { await f.dispose(); }
});

test('issue #256: closing many asks once with the closable tabs in order and leaves the tabs to the app', async () => {
  const calls = [];
  const props = { items: workTabs, value: 'b', onClose: value => calls.push(['close', value]), onCloseMany: (values, scope) => calls.push([scope, values]) };
  const f = await mountTabs(props);
  const run = async name => { await press(allTabsButton(f.node)); await click(action(f.node, name)); return calls.splice(0); };
  const disabled = async name => { await press(allTabsButton(f.node)); const off = action(f.node, name).disabled; await click(action(f.node, name)); await key(document.activeElement, 'Escape'); assert.deepEqual(calls.splice(0).length, off ? 0 : 1); return off; };
  try {
    assert.deepEqual(await run('다른 탭 닫기'), [['others', ['a']]]);
    assert.deepEqual(await run('모두 닫기'), [['all', ['a', 'b']]]);
    assert.deepEqual(names([...f.node.querySelectorAll('[role=tab]')]), ['홈', 'A', 'B', 'C']);
    assert.equal(selected(f.node).textContent, 'B');
    assert.equal(document.activeElement, allTabsButton(f.node));

    // Works without onClose, where tabs have no close buttons of their own.
    await f.render({ ...props, onClose: undefined, value: 'home' });
    assert.equal(f.node.querySelector('.idsTabs-close'), null);
    assert.deepEqual(await run('다른 탭 닫기'), [['others', ['a', 'b']]]);

    await f.render({ ...props, value: null });
    assert.equal(await disabled('다른 탭 닫기'), true, 'nothing is selected, so there is no tab to keep');
    assert.deepEqual(await run('모두 닫기'), [['all', ['a', 'b']]]);

    await f.render({ ...props, items: workTabs.filter(item => item.value !== 'a') });
    assert.equal(await disabled('다른 탭 닫기'), true);
    assert.equal(await disabled('모두 닫기'), false);
    await f.render({ ...props, items: workTabs.filter(item => !['a', 'b'].includes(item.value)) });
    assert.equal(await disabled('모두 닫기'), true, 'only pinned and disabled tabs are left');
  } finally { await f.dispose(); }
});

async function closingApp({ pinned = true } = {}) {
  const app = {};
  function App() {
    const [items, setItems] = React.useState(workTabs.filter(item => pinned || !['home', 'c'].includes(item.value)));
    const [value, setValue] = React.useState('b');
    const empty = React.useRef(null);
    Object.assign(app, { setItems, setValue, empty });
    React.useEffect(() => { if (!items.length) empty.current.focus(); }, [items.length]);
    return h('div', null,
      items.length ? h(Tabs, { label: '열린 화면', items, value, onValueChange: setValue, onCloseMany: values => { app.request = values; } }) : h('h2', { ref: empty, tabIndex: -1 }, '열린 탭이 없습니다'),
      h('input', { 'aria-label': '검색' }));
  }
  const f = await mountTabs(App);
  const ask = async name => { await press(allTabsButton(f.node)); await click(action(f.node, name)); };
  const remove = (values, value) => act(async () => { app.setItems(items => items.filter(item => !values.includes(item.value))); if (value) app.setValue(value); });
  return { ...f, app, ask, remove };
}

test('issue #256: an approved request moves focus from the menu button to the tab that is left', async () => {
  const f = await closingApp();
  try {
    await f.ask('다른 탭 닫기');
    await act(async () => f.app.setValue('b'));
    assert.equal(document.activeElement, allTabsButton(f.node), 'a declined or waiting request keeps focus');
    await f.remove(f.app.request);
    assert.deepEqual(names([...f.node.querySelectorAll('[role=tab]')]), ['홈', 'B', 'C']);
    assert.equal(selected(f.node).textContent, 'B');
    assert.equal(document.activeElement, selected(f.node));
    await f.ask('모두 닫기');
    await f.remove(f.app.request, 'home');
    assert.equal(document.activeElement, selected(f.node));
    assert.equal(selected(f.node).textContent, '홈');
  } finally { await f.dispose(); }
});

test('issue #256: tabs removed one by one keep focus in the tabs, and a late removal leaves other controls alone', async () => {
  const f = await closingApp();
  try {
    await f.ask('모두 닫기');
    await f.remove(['a']);
    assert.equal(selected(f.node).textContent, 'B');
    assert.equal(document.activeElement, selected(f.node));
    await f.remove(['b'], 'home');
    assert.equal(document.activeElement, selected(f.node), 'the tab that had focus went away too');
  } finally { await f.dispose(); }
  const g = await closingApp();
  try {
    await g.ask('모두 닫기');
    const search = g.node.querySelector('[aria-label="검색"]');
    await act(async () => search.focus());
    await g.remove(g.app.request, 'home');
    assert.equal(document.activeElement, search);
  } finally { await g.dispose(); }
  const k = await closingApp();
  try {
    await k.ask('모두 닫기');
    await press(allTabsButton(k.node));
    const focused = document.activeElement;
    assert.equal(focused.textContent, 'B');
    await k.remove(['a']);
    assert.equal(document.activeElement, focused, 'a menu opened again keeps focus');
    assert.equal(allTabsButton(k.node).getAttribute('aria-expanded'), 'true');
  } finally { await k.dispose(); }
});

test('issue #256: closing every tab lets the app focus its empty screen', async () => {
  const f = await closingApp({ pinned: false });
  try {
    await f.ask('모두 닫기');
    assert.deepEqual(f.app.request, ['a', 'b']);
    await f.remove(f.app.request);
    assert.equal(document.activeElement.textContent, '열린 탭이 없습니다');
  } finally { await f.dispose(); }
});

test('issues #255 and #256: the public types describe menu actions and close requests', async () => {
  const { default: ts } = await import('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./tabs.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(item => `${item.file?.fileName}: ${ts.flattenDiagnosticMessageText(item.messageText, '\n')}`), []);
});
