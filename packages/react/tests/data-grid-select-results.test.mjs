import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';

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
const button=(node,name)=>[...node.querySelectorAll('button')].find(element=>(element.getAttribute('aria-label')||element.textContent.trim())===name);
const checkbox=(node,name)=>[...node.querySelectorAll('label')].find(element=>element.textContent.trim()===name)?.querySelector('input');
const scope=node=>node.querySelector('.idsDataGrid-selectionScope');
const scopeText=node=>scope(node)?.querySelector('p').textContent;
const scopeButton=node=>scope(node)?.querySelector('button');
const heading=node=>node.querySelector('.idsDataGrid-heading > span').textContent;
const pad=value=>String(value).padStart(2,'0');
// 12 matching rows (one locked) and two rows outside the search result.
const rows=[
  ...Array.from({length:12},(_,index)=>({id:`a${pad(index+1)}`,name:`Alpha ${pad(index+1)}`,locked:index===6})),
  {id:'b1',name:'Beta 1',locked:false},{id:'b2',name:'Beta 2',locked:false},
];
const columns=[{id:'name',header:'이름',accessor:row=>row.name}];
const base={label:'결과 선택',rows,columns,getRowId:row=>row.id,getRowLabel:row=>row.name,selectable:true,isRowSelectable:row=>!row.locked,defaultPageSize:5,defaultQuery:'alpha'};
const matching=rows.filter(row=>row.name.startsWith('Alpha')&&!row.locked).map(row=>row.id);

test('without the option the header keeps selecting the current page only',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,onSelectedRowIdsChange:ids=>changes.push(ids)});
    await click(checkbox(f.node,'현재 페이지 전체 선택'));
    assert.deepEqual(changes.at(-1),['a01','a02','a03','a04','a05']);
    assert.equal(scope(f.node),null);
    await f.render({...base,showSelectAllResults:true,pagination:false});
    assert.ok(checkbox(f.node,'검색 결과 전체 선택'),'unpaginated grids already select the whole result');
    assert.equal(scope(f.node),null);
  }finally{await f.dispose();}
});

test('a separate action selects every selectable search result and names both scopes and counts',async()=>{
  const f=fixture(),changes=[],previous=window.showSaveFilePicker;let csv='';
  window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async blob=>{csv=await blob.text();},close:async()=>{}})});
  try{
    await f.render({...base,showSelectAllResults:true,defaultSelectedRowIds:['b1'],onSelectedRowIdsChange:ids=>changes.push(ids),exportable:true});
    assert.equal(scope(f.node),null,'the offer appears only after the page is selected');
    await click(checkbox(f.node,'현재 페이지 전체 선택'));
    assert.equal(scope(f.node).getAttribute('aria-label'),'선택 범위');
    assert.equal(scopeText(f.node),'현재 페이지 5건 선택됨');
    const action=scopeButton(f.node);
    assert.equal(action.textContent,'검색 결과 전체 11건 선택');
    action.focus();
    await click(action);
    assert.deepEqual([...changes.at(-1)].sort(),['b1',...matching].sort());
    assert.equal(changes.at(-1).includes('a07'),false,'isRowSelectable is respected');
    assert.equal(heading(f.node),'12개 선택됨');
    assert.match(f.node.querySelector('.idsDataGrid-status').textContent,/12개 선택됨/);
    assert.equal(scopeText(f.node),'검색 결과 전체 11건 선택됨');
    assert.equal(scopeButton(f.node),action,'the same control changes its action');
    assert.equal(action.textContent,'검색 결과 선택 해제');
    assert.equal(document.activeElement,action);
    await click(button(f.node,'선택한 행 내보내기'));
    assert.equal(csv.trimEnd().split('\r\n').length-1,12,'selected export matches the selected count, including b1');
  }finally{window.showSaveFilePicker=previous;await f.dispose();}
});

test('individual exclusion, paging, condition changes and result-only clearing follow the documented policy',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...base,showSelectAllResults:true,defaultSelectedRowIds:['b1'],onSelectedRowIdsChange:ids=>changes.push(ids)});
    await click(checkbox(f.node,'현재 페이지 전체 선택'));
    await click(scopeButton(f.node));
    await click(checkbox(f.node,'Alpha 02 선택'));
    assert.equal(changes.at(-1).includes('a02'),false);
    assert.equal(scope(f.node),null,'a partially selected page hides the offer');
    await click(button(f.node,'2페이지'));
    assert.equal(scopeText(f.node),'검색 결과 11건 중 10건 선택됨');
    assert.equal(scopeButton(f.node).textContent,'검색 결과 전체 11건 선택');
    await click(scopeButton(f.node));
    assert.equal(changes.at(-1).length,12);
    // Narrowing the search keeps earlier selections; the new result fits one page.
    await f.render({...base,showSelectAllResults:true,query:'alpha 1',onSelectedRowIdsChange:ids=>changes.push(ids)});
    assert.equal(heading(f.node),'12개 선택됨');
    assert.equal(scope(f.node),null);
    await f.render({...base,showSelectAllResults:true,query:'alpha',onSelectedRowIdsChange:ids=>changes.push(ids)});
    await click(scopeButton(f.node));
    assert.deepEqual(changes.at(-1),['b1'],'clearing the result keeps selections outside it');
    assert.equal(scope(f.node),null);
    assert.equal(document.activeElement,checkbox(f.node,'현재 페이지 전체 선택'));
    assert.equal(heading(f.node),'1개 선택됨');
  }finally{await f.dispose();}
});

test('controlled selection IDs drive the scope summary and blocked grids hide it',async()=>{
  const f=fixture(),changes=[];
  const props={...base,showSelectAllResults:true,onSelectedRowIdsChange:ids=>changes.push(ids)};
  try{
    await f.render({...props,selectedRowIds:['a01','a02','a03','a04','a05']});
    await click(scopeButton(f.node));
    assert.equal(changes.at(-1).length,11);
    assert.equal(scopeText(f.node),'현재 페이지 5건 선택됨','the parent has not applied the request yet');
    await f.render({...props,selectedRowIds:changes.at(-1)});
    assert.equal(scopeText(f.node),'검색 결과 전체 11건 선택됨');
    await f.render({...props,selectedRowIds:changes.at(-1),loading:true});
    assert.equal(scope(f.node),null);
  }finally{await f.dispose();}
});

test('virtualized pages select matching rows outside the rendered window',async()=>{
  const prototype=dom.window.HTMLElement.prototype;
  const original=['clientWidth','clientHeight'].map(key=>[key,Object.getOwnPropertyDescriptor(prototype,key)]);
  const previousScrollTo=prototype.scrollTo;
  for(const [key] of original)Object.defineProperty(prototype,key,{configurable:true,get(){return this.classList.contains('idsDataGrid-scroll')?(key==='clientWidth'?640:400):0;}});
  prototype.scrollTo=function(options){if(typeof options==='object'&&options.top!==undefined)this.scrollTop=options.top;};
  const many=Array.from({length:300},(_,index)=>({id:`v${index}`,name:`Row ${index}`,kind:index%2?'odd':'even',locked:index===10}));
  const f=fixture(),changes=[];
  try{
    await f.render({label:'가상 결과 선택',rows:many,columns:[{id:'name',header:'이름',accessor:row=>row.name},{id:'kind',header:'구분',accessor:row=>row.kind,filter:'select',filterOptions:[{value:'even',label:'짝수'},{value:'odd',label:'홀수'}]}],
      getRowId:row=>row.id,selectable:true,isRowSelectable:row=>!row.locked,virtualized:true,pagination:true,defaultPageSize:100,
      defaultFilters:{kind:'even'},defaultSelectedRowIds:['v1'],showSelectAllResults:true,onSelectedRowIdsChange:ids=>changes.push(ids)});
    assert.ok(f.node.querySelectorAll('tbody tr[data-grid-row-id]').length<50,'only a window of the page is mounted');
    await click(checkbox(f.node,'현재 페이지 전체 선택'));
    assert.equal(changes.at(-1).length,100,'99 selectable page rows and the existing odd row');
    assert.equal(scopeText(f.node),'현재 페이지 99건 선택됨');
    await click(scopeButton(f.node));
    assert.equal(scopeButton(f.node).textContent,'검색 결과 선택 해제');
    const ids=new Set(changes.at(-1));
    assert.equal(ids.size,150,'149 selectable even rows and v1');
    assert.ok(ids.has('v298')&&ids.has('v1')&&!ids.has('v10')&&!ids.has('v3'));
  }finally{
    await f.dispose();prototype.scrollTo=previousScrollTo;
    for(const [key,descriptor] of original){if(descriptor)Object.defineProperty(prototype,key,descriptor);else delete prototype[key];}
  }
});
