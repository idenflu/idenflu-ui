import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';

// #185: apps can save hidden columns and widths, restore them later and refuse a change.
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');
const {createRoot}=await import('react-dom/client');
const {renderToString}=await import('react-dom/server');
const {DataGrid}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

function fixture(){const node=document.createElement('div');document.body.append(node);const root=createRoot(node);return{node,async render(props,strict=false){const grid=h(DataGrid,props);await act(async()=>root.render(strict?h(React.StrictMode,null,grid):grid));},async dispose(){await act(async()=>root.unmount());node.remove();}};}
const click=async element=>{assert.ok(element,'expected a control');await act(async()=>element.click());};
const nameOf=element=>element.getAttribute('aria-label')||element.textContent.trim();
const button=(node,name)=>[...node.querySelectorAll('button')].find(element=>nameOf(element)===name);
const popover=node=>node.querySelector('.idsDataGrid-columnOptions').closest('[role="dialog"]');
const checkbox=(node,name)=>[...popover(node).querySelectorAll('label')].find(element=>element.textContent.trim()===name)?.querySelector('input');
const headers=node=>[...node.querySelectorAll('thead tr:first-child .idsDataGrid-sort > span:first-child')].map(element=>element.textContent);
const separator=(node,column)=>node.querySelector(`[role="separator"][aria-label="${column} 열 너비"]`);
const width=(node,column)=>Number(separator(node,column).getAttribute('aria-valuenow'));
const key=async(node,column,value,shiftKey=false)=>act(async()=>separator(node,column).dispatchEvent(new KeyboardEvent('keydown',{key:value,shiftKey,bubbles:true,cancelable:true})));
const pointer=async(node,column,type,clientX=0)=>act(async()=>{const event=new MouseEvent(type,{clientX,button:0,bubbles:true,cancelable:true});Object.defineProperty(event,'pointerId',{value:1});separator(node,column).dispatchEvent(event);});
// jsdom has no pointer capture. The grid only needs to know that it holds none.
for(const name of ['hasPointerCapture','setPointerCapture','releasePointerCapture'])dom.window.Element.prototype[name]=()=>false;

const rows=[{id:'a',name:'Alpha',team:'design',status:'active'},{id:'b',name:'Beta',team:'dev',status:'review'}];
const columns=[
  {id:'name',header:'이름',accessor:row=>row.name,width:200},
  {id:'team',header:'팀',accessor:row=>row.team,width:120},
  {id:'status',header:'상태',accessor:row=>row.status,width:120,minWidth:100,maxWidth:300},
];
const base={label:'작업 목록',rows,columns,getRowId:row=>row.id};

test('hidden columns report each change once and restore from the saved IDs',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,onHiddenColumnIdsChange:ids=>changes.push(ids)},true);
    assert.deepEqual(changes,[],'the first render is not a change');
    await click(checkbox(f.node,'팀'));
    await click(checkbox(f.node,'상태'));
    assert.deepEqual(changes,[['team'],['team','status']]);
    assert.deepEqual(headers(f.node),['이름']);
    await click(checkbox(f.node,'팀'));
    assert.deepEqual(changes.at(-1),['status']);
    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(changes.at(-1),[]);
    const count=changes.length;
    await click(button(f.node,'기본 열 복원'));
    assert.equal(changes.length,count,'restoring the default again changes nothing');
  }finally{await f.dispose();}
  const g=fixture();
  try{
    await g.render({...base,hiddenColumnIds:['status']});
    assert.deepEqual(headers(g.node),['이름','팀']);
  }finally{await g.dispose();}
});

test('controlled hidden columns follow the app, including a refused change',async()=>{
  const f=fixture(),changes=[];
  const props={...base,defaultHiddenColumnIds:['status'],onHiddenColumnIdsChange:ids=>changes.push(ids)};
  try{
    await f.render({...props,hiddenColumnIds:['team']});
    assert.deepEqual(headers(f.node),['이름','상태'],'the controlled value wins over the default');
    await click(checkbox(f.node,'상태'));
    assert.deepEqual(changes,[['team','status']]);
    assert.deepEqual(headers(f.node),['이름','상태']);
    assert.equal(checkbox(f.node,'상태').checked,true,'the refused checkbox keeps its state');
    await f.render({...props,hiddenColumnIds:['team','status']});
    assert.deepEqual(headers(f.node),['이름']);
    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(changes.at(-1),['status'],'the default columns stay the restore target');
  }finally{await f.dispose();}
});

test('unknown hidden IDs are ignored on screen and stay in the saved list',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,hiddenColumnIds:['old'],onHiddenColumnIdsChange:ids=>changes.push(ids)});
    assert.deepEqual(headers(f.node),['이름','팀','상태']);
    await click(checkbox(f.node,'팀'));
    assert.deepEqual(changes,[['old','team']]);
  }finally{await f.dispose();}
});

test('keyboard width changes report once per key press and never at a limit',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,onColumnWidthsChange:widths=>changes.push(widths)},true);
    assert.deepEqual(changes,[]);
    await key(f.node,'팀','ArrowRight');
    await key(f.node,'팀','ArrowRight',true);
    assert.deepEqual(changes,[{team:130},{team:131}]);
    await key(f.node,'상태','End');
    assert.deepEqual(changes.at(-1),{team:131,status:300});
    await key(f.node,'상태','End');
    await key(f.node,'상태','ArrowRight');
    assert.equal(changes.length,3,'a column at its maximum does not change');
    await key(f.node,'팀','Enter');
    assert.deepEqual(changes.at(-1),{status:300});
    assert.equal(width(f.node,'팀'),120);
    await key(f.node,'팀','Enter');
    assert.equal(changes.length,4,'an unchanged column has nothing to reset');
  }finally{await f.dispose();}
});

test('a drag updates the screen while moving and reports once when it ends',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,onColumnWidthsChange:widths=>changes.push(widths)},true);
    await pointer(f.node,'팀','pointerdown',100);
    await pointer(f.node,'팀','pointermove',130);
    await pointer(f.node,'팀','pointermove',150);
    assert.equal(width(f.node,'팀'),170);
    assert.deepEqual(changes,[]);
    await pointer(f.node,'팀','pointerup',150);
    await pointer(f.node,'팀','lostpointercapture',150);
    assert.deepEqual(changes,[{team:170}]);
    assert.equal(width(f.node,'팀'),170);
    await pointer(f.node,'팀','pointerdown',100);
    await pointer(f.node,'팀','pointermove',120);
    await pointer(f.node,'팀','pointermove',100);
    await pointer(f.node,'팀','pointerup',100);
    assert.equal(changes.length,1,'returning to the start is not a change');
    await pointer(f.node,'팀','pointerdown',100);
    await pointer(f.node,'팀','pointermove',90);
    await pointer(f.node,'팀','pointercancel',90);
    assert.deepEqual(changes.at(-1),{team:160});
    assert.equal(changes.length,2);
  }finally{await f.dispose();}
});

test('controlled widths follow the app, including a refused drag and key press',async()=>{
  const f=fixture(),changes=[];
  const props={...base,onColumnWidthsChange:widths=>changes.push(widths)};
  try{
    await f.render({...props,columnWidths:{team:180}});
    assert.equal(width(f.node,'팀'),180);
    await pointer(f.node,'팀','pointerdown',100);
    await pointer(f.node,'팀','pointermove',140);
    assert.equal(width(f.node,'팀'),220);
    await pointer(f.node,'팀','pointerup',140);
    assert.deepEqual(changes,[{team:220}]);
    assert.equal(width(f.node,'팀'),180);
    await key(f.node,'팀','ArrowLeft');
    assert.deepEqual(changes.at(-1),{team:170});
    assert.equal(width(f.node,'팀'),180);
    await key(f.node,'팀','Enter');
    assert.deepEqual(changes.at(-1),{});
    assert.equal(width(f.node,'팀'),180);
    await f.render({...props,columnWidths:{}});
    assert.equal(width(f.node,'팀'),120);
  }finally{await f.dispose();}
});

test('saved widths stay within the column limits and skip unknown or invalid entries',async()=>{
  const f=fixture(),changes=[];
  const saved={status:900,name:20,team:NaN,old:240,['__proto__x']:1};
  try{
    await f.render({...base,defaultColumnWidths:saved,onColumnWidthsChange:widths=>changes.push(widths)});
    assert.equal(width(f.node,'상태'),300);
    assert.equal(width(f.node,'이름'),96);
    assert.equal(width(f.node,'팀'),120);
    await key(f.node,'팀','ArrowRight');
    assert.deepEqual(changes[0],{status:900,name:20,old:240,['__proto__x']:1,team:130},'widths of absent columns are kept');
    assert.deepEqual(saved,{status:900,name:20,team:NaN,old:240,['__proto__x']:1},'the given object is not changed');
    // A default only applies to the first render.
    await f.render({...base,defaultColumnWidths:{team:300}});
    assert.equal(width(f.node,'팀'),130);
  }finally{await f.dispose();}
});

test('restoring the default columns keeps the widths, and saved settings are in the server markup',async()=>{
  const f=fixture(),widths=[];
  try{
    await f.render({...base,defaultHiddenColumnIds:['status'],defaultColumnWidths:{team:180},onColumnWidthsChange:value=>widths.push(value)});
    await click(checkbox(f.node,'팀'));
    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(headers(f.node),['이름','팀']);
    assert.equal(width(f.node,'팀'),180);
    assert.deepEqual(widths,[]);
  }finally{await f.dispose();}
  const html=renderToString(h(DataGrid,{...base,hiddenColumnIds:['status'],columnWidths:{team:180}}));
  assert.match(html,/aria-valuenow="180"/);
  assert.doesNotMatch(html,/상태 열 너비/);
});
