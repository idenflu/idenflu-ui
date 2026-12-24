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
const nameOf=element=>element.getAttribute('aria-label')||element.textContent.trim();
const button=(node,name)=>[...node.querySelectorAll('button')].find(element=>nameOf(element)===name);
const checkbox=(node,name)=>[...node.querySelectorAll('label')].find(element=>element.textContent.trim()===name)?.querySelector('input');
const names=node=>[...node.querySelectorAll('tbody tr[data-grid-row-id]')].map(row=>row.dataset.gridRowId);
const summary=node=>node.querySelector('.idsDataGrid-hiddenFilters');
const chips=node=>[...(summary(node)?.querySelectorAll('.idsChip-root')||[])].map(chip=>chip.querySelector('.idsChip-label').textContent);
const removers=node=>[...(summary(node)?.querySelectorAll('button[data-ids-remove-filter]')||[])];
const rows=[
  {id:'a',name:'Alpha',team:'design',status:'active',hours:10},
  {id:'b',name:'Beta',team:'dev',status:'active',hours:20},
  {id:'c',name:'Gamma',team:'design',status:'review',hours:30},
  {id:'d',name:'Delta',team:'plan',status:'ready',hours:40},
  {id:'e',name:'Alpine',team:'design',status:'active',hours:50},
];
const columns=[
  {id:'name',header:'이름',accessor:row=>row.name,filter:'text'},
  {id:'team',header:'팀',accessor:row=>row.team,filter:'select',filterOptions:[{value:'design',label:'디자인'},{value:'dev',label:'개발'},{value:'plan',label:'기획'}]},
  {id:'status',header:'상태',accessor:row=>row.status,filter:'multi-select',filterOptions:[{value:'active',label:'진행 중'},{value:'review',label:'검토 중'},{value:'ready',label:'준비 중'}]},
  {id:'hours',header:'시간',accessor:row=>row.hours,filter:'number'},
];
const base={label:'숨김 필터',rows,columns,getRowId:row=>row.id,pagination:false};
const hideCriteria={...base,defaultHiddenColumnIds:['team','status','hours'],defaultFilters:{name:'al',team:'design',status:['active','review'],hours:{min:'10',max:'30'}}};

test('hidden columns summarize text, select, multi-select and numeric criteria with their display labels',async()=>{
  const f=fixture();
  try{
    await f.render(hideCriteria);
    assert.deepEqual(names(f.node),['a']);
    assert.equal(summary(f.node).getAttribute('role'),'group');
    assert.equal(document.getElementById(summary(f.node).getAttribute('aria-labelledby')).textContent,'숨긴 열 필터');
    assert.deepEqual(chips(f.node),['팀 · 디자인','상태 · 진행 중, 검토 중','시간 · 10–30']);
    assert.deepEqual(removers(f.node).map(nameOf),['팀 필터 해제: 디자인','상태 필터 해제: 진행 중, 검토 중','시간 필터 해제: 10–30']);
    assert.ok(removers(f.node).every(element=>element.type==='button'&&!element.disabled),'native buttons are reachable and operable from the keyboard');
  }finally{await f.dispose();}
  // Hidden columns are initial state, so a new grid hides the text column instead.
  const g=fixture(),controlled={...base,defaultHiddenColumnIds:['name','hours','team']};
  try{
    await g.render({...controlled,filters:{name:' Al ',hours:{min:'15'},team:'unknown'}});
    assert.deepEqual(chips(g.node),['이름 · Al','팀 · unknown','시간 · 15 이상']);
    await g.render({...controlled,filters:{hours:{max:' 30 '}}});
    assert.deepEqual(chips(g.node),['시간 · 30 이하']);
    // Criteria that do not narrow the result are not summarized.
    await g.render({...controlled,filters:{name:'  ',hours:['invalid-model'],team:''}});
    assert.equal(summary(g.node),null);
    assert.deepEqual(names(g.node),rows.map(row=>row.id));
  }finally{await g.dispose();}
});

test('each summary removes only its criterion, publishes the controlled model and keeps keyboard focus nearby',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render({...hideCriteria,onFiltersChange:value=>changes.push(value)});
    const [team,status]=removers(f.node);
    for (const item of removers(f.node)) item.className='renamed';
    status.focus();
    await click(status);
    assert.deepEqual(changes.at(-1),{name:'al',team:'design',hours:{min:'10',max:'30'}});
    assert.equal('status' in changes.at(-1),false);
    assert.deepEqual(chips(f.node),['팀 · 디자인','시간 · 10–30']);
    assert.equal(document.activeElement,removers(f.node)[1],'focus moves to the next summary');
    await click(removers(f.node)[1]);
    assert.equal(document.activeElement,team,'the last summary hands focus to the previous one');
    assert.deepEqual(names(f.node),['a','e']);
    await click(team);
    assert.equal(summary(f.node),null);
    assert.equal(document.activeElement,button(f.node,'표시 열'));
    assert.deepEqual(changes.at(-1),{name:'al'});
    assert.ok(button(f.node,'필터 초기화'),'visible criteria remain resettable');
  }finally{await f.dispose();}
});

test('controlled owners decide whether a summary is removed',async()=>{
  const f=fixture(),changes=[];
  const filters=Object.freeze({team:'dev',hours:Object.freeze({min:'15'})});
  try{
    await f.render({...base,defaultHiddenColumnIds:['team','hours'],filters,onFiltersChange:value=>changes.push(value)});
    await click(removers(f.node)[0]);
    assert.deepEqual(changes,[{hours:{min:'15'}}]);
    assert.deepEqual(filters,{team:'dev',hours:{min:'15'}},'the controlled model is not mutated');
    assert.deepEqual(chips(f.node),['팀 · 개발','시간 · 15 이상']);
    await f.render({...base,defaultHiddenColumnIds:['team','hours'],filters:changes.at(-1),onFiltersChange:value=>changes.push(value)});
    assert.deepEqual(chips(f.node),['시간 · 15 이상']);
    assert.deepEqual(names(f.node),['b','c','d','e']);
  }finally{await f.dispose();}
});

test('showing a column again restores its filter input without duplicating the summary',async()=>{
  const f=fixture();
  try{
    await f.render({...base,defaultHiddenColumnIds:['team'],defaultFilters:{name:'a',team:'design'}});
    assert.deepEqual(chips(f.node),['팀 · 디자인']);
    const before=names(f.node);
    await click(button(f.node,'표시 열'));
    await click(checkbox(f.node,'팀'));
    assert.equal(summary(f.node),null);
    assert.ok([...f.node.querySelectorAll('[role="combobox"]')].some(element=>element.getAttribute('aria-label')==='팀 필터: 디자인'));
    assert.deepEqual(names(f.node),before);
    await click(checkbox(f.node,'팀'));
    assert.deepEqual(chips(f.node),['팀 · 디자인']);
    assert.deepEqual(names(f.node),before);
  }finally{await f.dispose();}
});

test('counts, exports, sorting, reset and the column filter toggle agree with hidden criteria',async()=>{
  const f=fixture(),previous=window.showSaveFilePicker;let csv='';
  window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async blob=>{csv=await blob.text();},close:async()=>{}})});
  try{
    const props={...base,exportable:true,defaultHiddenColumnIds:['team'],defaultFilters:{team:'design'}};
    await f.render(props);
    assert.equal(f.node.querySelector('.idsDataGrid-status').textContent,'3개 항목');
    await click(button(f.node,'CSV 내보내기'));
    const lines=csv.trimEnd().split('\r\n');
    assert.equal(lines.length-1,3,'the exported result matches the count');
    assert.doesNotMatch(lines[0],/팀/);
    assert.doesNotMatch(csv,/Beta|Delta/);
    await click([...f.node.querySelectorAll('.idsDataGrid-sort')].find(element=>element.textContent==='이름'));
    assert.deepEqual(names(f.node),['a','e','c']);
    assert.deepEqual(chips(f.node),['팀 · 디자인']);
    await click(button(f.node,'필터 초기화'));
    assert.equal(summary(f.node),null);
    assert.equal(names(f.node).length,rows.length);
  }finally{window.showSaveFilePicker=previous;await f.dispose();}
  const g=fixture(),props={...base,showColumnFilterToggle:true,defaultHiddenColumnIds:['team'],defaultFilters:{team:'design'}};
  try{
    await g.render(props);
    assert.equal(summary(g.node),null,'disabled column filters are neither applied nor summarized');
    await click(button(g.node,'컬럼 필터'));
    assert.deepEqual(chips(g.node),['팀 · 디자인']);
    await g.render({...props,loading:true});
    assert.equal(removers(g.node)[0].disabled,true);
  }finally{await g.dispose();}
});
