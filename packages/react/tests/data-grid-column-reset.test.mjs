import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';

// #98: the column popover restores the initial defaultHiddenColumnIds and changes nothing else.
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');
const {createRoot}=await import('react-dom/client');
const {DataGrid}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

function fixture(){const node=document.createElement('div');document.body.append(node);const root=createRoot(node);return{node,async render(props){await act(async()=>root.render(h(DataGrid,props)));},async dispose(){await act(async()=>root.unmount());node.remove();}};}
const click=async element=>{assert.ok(element,'expected a control');await act(async()=>element.click());};
const nameOf=element=>element.getAttribute('aria-label')||element.textContent.trim();
const button=(node,name)=>[...node.querySelectorAll('button')].find(element=>nameOf(element)===name);
const checkbox=(node,name)=>[...node.querySelectorAll('label')].find(element=>element.textContent.trim()===name)?.querySelector('input');
const input=async(element,value)=>{assert.ok(element,'expected an input');await act(async()=>{Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(element,value);element.dispatchEvent(new Event('input',{bubbles:true}));});};
const key=async(element,value)=>{assert.ok(element,'expected a keyboard target');await act(async()=>element.dispatchEvent(new KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true})));};
const popover=node=>node.querySelector('.idsDataGrid-columnOptions').closest('[role="dialog"]');
const openColumns=async node=>{if(button(node,'표시 열').getAttribute('aria-expanded')!=='true')await click(button(node,'표시 열'));assert.equal(popover(node).hidden,false);};
const headers=node=>[...node.querySelectorAll('thead tr:first-child .idsDataGrid-sort > span:first-child')].map(element=>element.textContent);
const checked=node=>Object.fromEntries([...popover(node).querySelectorAll('input[type="checkbox"]')].map(element=>[element.closest('label').textContent.trim(),element.disabled?'disabled':element.checked]));
const width=(node,column)=>Number(node.querySelector(`[role="separator"][aria-label="${column} 열 너비"]`).getAttribute('aria-valuenow'));
const ids=node=>[...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row=>row.dataset.gridRowId);
const chips=node=>[...node.querySelectorAll('.idsDataGrid-hiddenFilters .idsChip-label')].map(chip=>chip.textContent);
const rows=[
  {id:'a',name:'Alpha',team:'design',status:'active',hours:10},
  {id:'b',name:'Beta',team:'dev',status:'active',hours:20},
  {id:'c',name:'Gamma',team:'design',status:'review',hours:30},
  {id:'d',name:'Delta',team:'plan',status:'ready',hours:40},
  {id:'e',name:'Alpine',team:'design',status:'active',hours:50},
];
const columns=[
  {id:'name',header:'이름',accessor:row=>row.name,width:200,filter:'text'},
  {id:'team',header:'팀',accessor:row=>row.team,width:120},
  {id:'status',header:'상태',accessor:row=>row.status,width:120},
  {id:'hours',header:'시간',accessor:row=>row.hours,width:120,filter:'number'},
];
const base={label:'작업 목록',rows,columns,getRowId:row=>row.id,getRowLabel:row=>row.name};

test('restoring with no initial hidden columns shows every column and keeps focus in the open popover',async()=>{
  const f=fixture();
  try{
    await f.render(base);
    await openColumns(f.node);
    await click(checkbox(f.node,'팀'));
    await click(checkbox(f.node,'시간'));
    assert.deepEqual(headers(f.node),['이름','상태']);
    const restore=button(f.node,'기본 열 복원');
    assert.equal(restore.type,'button');
    assert.ok(popover(f.node).contains(restore),'the action sits with the column rows');
    restore.focus();
    await click(restore);
    assert.deepEqual(headers(f.node),['이름','팀','상태','시간']);
    assert.deepEqual(checked(f.node),{이름:true,팀:true,상태:true,시간:true});
    assert.equal(document.activeElement,restore,'focus stays on the action');
    assert.equal(button(f.node,'기본 열 복원'),restore);
    assert.equal(restore.disabled,false);
    assert.equal(popover(f.node).hidden,false);
    assert.equal(button(f.node,'표시 열').getAttribute('aria-expanded'),'true');
    // Pressing again at the default is harmless, and the rows remain selectable afterwards.
    await click(restore);
    assert.deepEqual(headers(f.node),['이름','팀','상태','시간']);
    await click(checkbox(f.node,'상태'));
    assert.deepEqual(headers(f.node),['이름','팀','시간']);
  }finally{await f.dispose();}
});

test('restoring returns to the initial hidden IDs, ignores unknown IDs and always keeps one column',async()=>{
  const f=fixture();
  try{
    await f.render({...base,defaultHiddenColumnIds:['team','missing']});
    await openColumns(f.node);
    await click(checkbox(f.node,'팀'));
    await click(checkbox(f.node,'이름'));
    await click(checkbox(f.node,'상태'));
    assert.deepEqual(headers(f.node),['팀','시간']);
    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(headers(f.node),['이름','상태','시간']);
    assert.deepEqual(checked(f.node),{이름:true,팀:false,상태:true,시간:true});
    // A later defaultHiddenColumnIds does not move the restore target, like other default props.
    await f.render({...base,defaultHiddenColumnIds:['status']});
    await click(checkbox(f.node,'팀'));
    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(headers(f.node),['이름','상태','시간']);
  }finally{await f.dispose();}
  const g=fixture(),props={...base,defaultHiddenColumnIds:columns.map(column=>column.id)};
  try{
    await g.render(props);
    assert.deepEqual(headers(g.node),['이름'],'hiding every column still shows the first one');
    await openColumns(g.node);
    await click(checkbox(g.node,'시간'));
    await click(button(g.node,'기본 열 복원'));
    assert.deepEqual(headers(g.node),['이름']);
    assert.deepEqual(checked(g.node),{이름:'disabled',팀:false,상태:false,시간:false},'the checks match the restored table');
    // Columns removed and added later: unknown IDs are ignored and one column stays visible.
    await g.render({...props,columns:[columns[1],columns[2]]});
    await click(button(g.node,'기본 열 복원'));
    assert.deepEqual(headers(g.node),['팀']);
    assert.deepEqual(checked(g.node),{팀:'disabled',상태:false});
    await g.render({...props,columns:[...columns,{id:'due',header:'마감',accessor:()=>'',width:120}]});
    await click(button(g.node,'기본 열 복원'));
    assert.deepEqual(headers(g.node),['마감'],'a column added later was not hidden at first');
  }finally{await g.dispose();}
});

test('restoring keeps the query, filters, sort, selection, page and resized widths and summarizes filters it hides',async()=>{
  const f=fixture(),changes={query:[],filters:[],sort:[],page:[],selected:[]};
  try{
    await f.render({...base,selectable:true,defaultHiddenColumnIds:['hours'],defaultPageSize:2,
      onQueryChange:value=>changes.query.push(value),onFiltersChange:value=>changes.filters.push(value),
      onSortModelChange:value=>changes.sort.push(value),onPageChange:value=>changes.page.push(value),
      onSelectedRowIdsChange:value=>changes.selected.push(value)});
    await openColumns(f.node);
    await click(checkbox(f.node,'시간'));
    await input(f.node.querySelector('input[type="search"]'),'e');
    await input(f.node.querySelector('input[aria-label="시간 최솟값"]'),'20');
    await click([...f.node.querySelectorAll('.idsDataGrid-sort')].find(element=>element.textContent.startsWith('이름')));
    await click(button(f.node,'다음'));
    assert.deepEqual(ids(f.node),['d','c']);
    await click(checkbox(f.node,'Delta 선택'));
    await key(f.node.querySelector('[role="separator"][aria-label="이름 열 너비"]'),'ArrowRight');
    await key(f.node.querySelector('[role="separator"][aria-label="시간 열 너비"]'),'ArrowRight');
    assert.equal(width(f.node,'이름'),210);
    assert.equal(width(f.node,'시간'),130);
    await openColumns(f.node);
    await click(checkbox(f.node,'팀'));
    const counts=JSON.stringify(Object.values(changes).map(list=>list.length));

    await click(button(f.node,'기본 열 복원'));
    assert.deepEqual(headers(f.node),['이름','팀','상태']);
    assert.equal(JSON.stringify(Object.values(changes).map(list=>list.length)),counts,'no state change is published');
    assert.equal(f.node.querySelector('input[type="search"]').value,'e');
    assert.equal(f.node.querySelector('.idsDataGrid-sort').closest('th').getAttribute('aria-sort'),'ascending');
    assert.deepEqual(ids(f.node),['d','c'],'the current page stays');
    assert.equal(f.node.querySelector('.idsDataGrid-status').textContent,'3–4 / 4개 항목 · 1개 선택됨');
    assert.equal(checkbox(f.node,'Delta 선택').checked,true);
    assert.deepEqual(chips(f.node),['시간 · 20 이상'],'the hidden filter is listed with the other hidden criteria');
    assert.equal(width(f.node,'이름'),210,'a resized visible column keeps its width');
    await click(checkbox(f.node,'시간'));
    assert.equal(width(f.node,'시간'),130,'a column hidden by the restore keeps its width when shown again');
    assert.equal(f.node.querySelector('input[aria-label="시간 최솟값"]').value,'20');
  }finally{await f.dispose();}
});
