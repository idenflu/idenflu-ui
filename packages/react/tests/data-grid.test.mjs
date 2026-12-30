import { assertIcon } from './assert-icon.mjs';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DataGrid } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = async element => { assert.ok(element, 'expected a clickable control'); await act(async () => element.click()); };
const shiftClick = async element => { assert.ok(element, 'expected a sortable header'); await act(async () => element.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}))); };
function button(node, name) {
  return [...node.querySelectorAll('button')].find(element => {
    if (element.hasAttribute('aria-label')) return element.getAttribute('aria-label') === name;
    const copy = element.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach(item => item.remove());
    return copy.textContent.trim() === name;
  });
}
function control(node, name) {
  const direct = [...node.querySelectorAll('input,select')].find(element => element.getAttribute('aria-label') === name);
  if (direct) return direct;
  const label = [...node.querySelectorAll('label')].find(element => element.textContent.trim() === name);
  return label?.control || label?.querySelector('input,select') || null;
}
async function input(element, value) {
  assert.ok(element, 'expected an editable control');
  await act(async () => {
    const prototype = element.tagName === 'SELECT' ? dom.window.HTMLSelectElement.prototype : dom.window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles:true }));
  });
}
async function key(element, value, extras = {}) {
  assert.ok(element, 'expected a keyboard target');
  const event = new KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true,...extras});
  await act(async () => element.dispatchEvent(event));
  return event;
}
async function choose(node, label, optionLabel) {
  const trigger=[...node.querySelectorAll('[role="combobox"]')].find(element => element.getAttribute('aria-label')?.startsWith(`${label}:`));
  await click(trigger);
  const list=document.getElementById(trigger.getAttribute('aria-controls'));
  await click([...list.querySelectorAll('[role="option"]')].find(element => element.textContent.trim() === optionLabel));
}
function names(node, selectable = false) {
  return [...node.querySelectorAll('tbody tr')]
    .filter(row => row.querySelectorAll('td').length > 1)
    .map(row => row.querySelectorAll('td')[selectable ? 1 : 0].textContent.trim());
}
const columns = [
  { id:'name', header:'이름', accessor:row => row.name },
  { id:'amount', header:'금액', accessor:row => row.amount, align:'end' },
  { id:'team', header:'팀', accessor:row => row.team },
];
const rows = [
  { id:'a', name:'Alpha', amount:10, team:'디자인' },
  { id:'b', name:'Beta', amount:2, team:'개발' },
  { id:'c', name:'Gamma', amount:null, team:'디자인' },
  { id:'d', name:'Delta', amount:2, team:'개발' },
];
const props = {label:'프로젝트 목록', rows, columns, getRowId:row => row.id, getRowLabel:row => row.name};

test('footer context tracks all matching rows, page rows and valid selection across filters', async () => {
  const f=fixture();let context;
  const base={...props,selectable:true,isRowSelectable:row=>row.id!=='b',defaultSelectedRowIds:['a','b','removed'],
    columns:columns.map(column=>column.id==='team'?{...column,filter:'select',filterOptions:[{value:'디자인',label:'디자인'},{value:'개발',label:'개발'}]}:column),
    defaultFilters:{team:'디자인'},defaultSort:{columnId:'name',direction:'desc'},defaultPageSize:1,defaultPage:2,
    footer:state=>{context=state;return h('span',null,`조회 ${state.filteredCount} · 선택 ${state.selectedCount}`);}};
  try {
    await f.render(h(DataGrid,base));
    assert.equal(context.totalCount,4);assert.equal(context.filteredCount,2);
    assert.deepEqual(context.filteredRows.map(row=>row.id),['c','a']);
    assert.deepEqual(context.pageRows.map(row=>row.id),['a']);
    assert.deepEqual(context.selectedRows.map(row=>row.id),['a']);
    assert.equal(context.selectedCount,1);assert.equal(context.page,2);assert.equal(context.pageCount,2);
    assert.equal(f.node.querySelector('.idsDataGrid-footer .idsPagination-root'),null);
    await input(control(f.node,'검색'),'Gamma');
    assert.equal(context.filteredCount,1);assert.equal(context.page,1);
    assert.deepEqual(context.filteredRows.map(row=>row.id),['c']);
    assert.deepEqual(context.selectedRows.map(row=>row.id),['a']);
    await input(control(f.node,'검색'),'');
    await choose(f.node,'팀 필터','개발');
    assert.deepEqual(context.filteredRows.map(row=>row.id),['d','b']);
    await click(control(f.node,'Delta 선택'));
    assert.equal(context.selectedCount,2);assert.deepEqual(context.selectedRows.map(row=>row.id),['a','d']);
    await f.render(h(DataGrid,{...base,rows:rows.filter(row=>row.id!=='a')}));
    assert.equal(context.totalCount,3);assert.equal(context.selectedCount,1);
    assert.deepEqual(context.selectedRows.map(row=>row.id),['d']);
  } finally {await f.dispose();}
});

test('footer context hides stale results while loading or errored and supports unpaginated results',async()=>{
  const f=fixture();let context;
  const base={...props,pagination:false,selectable:true,defaultSelectedRowIds:['a'],footer:state=>{context=state;return h('span',null,'요약');}};
  try {
    await f.render(h(DataGrid,base));
    assert.equal(context.pagination,false);assert.equal(context.page,1);assert.equal(context.pageCount,1);
    assert.equal(context.pageRows.length,4);assert.equal(context.filteredRows.length,4);
    for(const state of [{loading:true},{error:'조회 실패'}]) {
      await f.render(h(DataGrid,{...base,...state}));
      assert.equal(context.filteredCount,0);assert.deepEqual(context.filteredRows,[]);assert.deepEqual(context.pageRows,[]);
      assert.equal(context.selectedCount,1);assert.equal(context.totalCount,4);
      assert.equal(context.loading,!!state.loading);assert.equal(context.hasError,!!state.error);
    }
    await f.render(h(DataGrid,{...base,selectable:false}));
    assert.equal(context.filteredCount,4);assert.equal(context.selectedCount,0);assert.deepEqual(context.selectedRows,[]);
  } finally {await f.dispose();}
});

test('footer accepts static content or hides the whole footer without losing live status',async()=>{
  const f=fixture();let calls=0;
  try {
    await f.render(h(DataGrid,props));
    assert.ok(f.node.querySelector('.idsDataGrid-footer .idsDataGrid-pageTools'));
    const liveId=f.node.querySelector('.idsDataGrid-footer [role="status"]').id;
    await f.render(h(DataGrid,{...props,footer:h('button',{onClick:()=>calls++},'다시 조회')}));
    await click(button(f.node,'다시 조회'));assert.equal(calls,1);
    assert.ok(f.node.querySelector(`#${liveId}`).classList.contains('idsDataGrid-visuallyHidden'));
    for(const footer of [null,false,()=>null,()=>false]) {
      await f.render(h(DataGrid,{...props,footer}));
      assert.equal(f.node.querySelector('.idsDataGrid-footer'),null);
      assert.match(f.node.querySelector(`#${liveId}`).textContent,/4개 항목/);
      assert.equal(f.node.querySelectorAll('[role="status"]').length,1);
    }
    await f.render(h(DataGrid,{...props,footer:0}));
    assert.equal(f.node.querySelector('.idsDataGrid-footer').textContent,'0');
    await f.render(h(DataGrid,props));
    assert.ok(f.node.querySelector('.idsDataGrid-footer .idsDataGrid-pageTools'));
  } finally {await f.dispose();}
});

test('virtual footer receives full result and offscreen selection rather than rendered rows',async()=>{
  const f=fixture();let context;
  const data=Array.from({length:300},(_,index)=>({id:String(index),name:`프로젝트 ${index}`,amount:index,team:'개발'}));
  try {
    await f.render(h(DataGrid,{...props,rows:data,virtualized:true,selectable:true,defaultSelectedRowIds:['299'],
      footer:state=>{context=state;return h('span',null,`${state.filteredCount}건`);}}));
    assert.equal(context.pagination,false);assert.equal(context.filteredRows.length,300);assert.equal(context.pageRows.length,300);
    assert.equal(context.selectedCount,1);assert.equal(context.selectedRows[0].id,'299');
    assert.ok(f.node.querySelectorAll('tbody tr[data-grid-row-id]').length<300);
  } finally {await f.dispose();}
});

function xlsxRows(bytes) {
  const zip=Buffer.from(bytes),files=new Map();
  let end=zip.length-22;
  while(end>=0&&zip.readUInt32LE(end)!==0x06054b50)end--;
  assert.ok(end>=0,'XLSX must contain a complete ZIP directory');
  let position=zip.readUInt32LE(end+16);
  for(let i=0;i<zip.readUInt16LE(end+10);i++){
    assert.equal(zip.readUInt32LE(position),0x02014b50);
    const method=zip.readUInt16LE(position+10),size=zip.readUInt32LE(position+20);
    const nameLength=zip.readUInt16LE(position+28),extraLength=zip.readUInt16LE(position+30),commentLength=zip.readUInt16LE(position+32);
    const name=zip.toString('utf8',position+46,position+46+nameLength),local=zip.readUInt32LE(position+42);
    const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28),content=zip.subarray(start,start+size);
    assert.ok(method===0||method===8,'standard stored or deflated XLSX member');
    files.set(name,(method===8?inflateRawSync(content):content).toString('utf8'));
    position+=46+nameLength+extraLength+commentLength;
  }
  const parse=text=>new dom.window.DOMParser().parseFromString(text,'application/xml');
  const shared=files.has('xl/sharedStrings.xml')?[...parse(files.get('xl/sharedStrings.xml')).getElementsByTagName('si')].map(item=>item.textContent):[];
  assert.ok(files.has('xl/worksheets/sheet1.xml'),'workbook contains a worksheet');
  const worksheet=parse(files.get('xl/worksheets/sheet1.xml'));
  assert.equal(worksheet.getElementsByTagName('parsererror').length,0,'worksheet is valid XML');
  const result=[...worksheet.getElementsByTagName('row')].map(row=>{
    const values=[];
    for(const cell of row.getElementsByTagName('c')){
      const letters=cell.getAttribute('r').match(/^[A-Z]+/)[0];
      let index=0;for(const letter of letters)index=index*26+letter.charCodeAt(0)-64;
      const type=cell.getAttribute('t'),value=cell.getElementsByTagName('v')[0]?.textContent;
      values[index-1]=type==='s'?shared[Number(value)]:type==='inlineStr'?[...cell.getElementsByTagName('t')].map(item=>item.textContent).join(''):value==null?'':type==='str'?value:Number(value);
    }
    return values;
  });
  const width=result[0]?.length??0;
  return result.map(row=>Array.from({length:width},(_,index)=>row[index]??''));
}

test('DataGrid sorts numbers stably, keeps missing values last and restores source order', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, props));
    const header = [...f.node.querySelectorAll('th')].find(element => element.textContent.includes('금액'));
    assert.equal(f.node.querySelector('table').getAttribute('role'), null);
    assert.equal(f.node.querySelector('caption').textContent, '프로젝트 목록');
    await click(button(f.node,'금액'));
    assert.equal(header.getAttribute('aria-sort'),'ascending');
    assert.deepEqual(names(f.node),['Beta','Delta','Alpha','Gamma']);
    await click(button(f.node,'금액'));
    assert.equal(header.getAttribute('aria-sort'),'descending');
    assert.deepEqual(names(f.node),['Alpha','Beta','Delta','Gamma']);
    await click(button(f.node,'금액'));
    assert.equal(header.getAttribute('aria-sort'),'none');
    assert.deepEqual(names(f.node),rows.map(row => row.name));
  } finally { await f.dispose(); }
});

test('Shift-click sorts tied values by ordered conditions and renumbers priorities when one is removed', async () => {
  const f=fixture(),models=[];
  try {
    await f.render(h(DataGrid,{...props,pagination:false,onSortModelChange:model=>models.push(model)}));
    await click(button(f.node,'금액'));
    await shiftClick(button(f.node,'이름'));
    assert.deepEqual(names(f.node),['Beta','Delta','Alpha','Gamma']);
    assert.deepEqual(models.at(-1),[{columnId:'amount',direction:'asc'},{columnId:'name',direction:'asc'}]);
    assert.deepEqual([...f.node.querySelectorAll('.idsDataGrid-sortPriority')].map(item=>item.textContent),['2','1']);
    assert.equal(f.node.querySelectorAll('th[aria-sort="ascending"]').length,1);
    await shiftClick(button(f.node,'이름'));
    assert.deepEqual(names(f.node),['Delta','Beta','Alpha','Gamma']);
    await shiftClick(button(f.node,'팀'));
    await shiftClick(button(f.node,'금액'));
    assert.deepEqual(names(f.node),['Alpha','Delta','Beta','Gamma']);
    await shiftClick(button(f.node,'금액'));
    assert.deepEqual(models.at(-1),[{columnId:'name',direction:'desc'},{columnId:'team',direction:'asc'}]);
    assert.match(f.node.textContent,/1순위 내림차순/);
    assert.match(f.node.textContent,/2순위 오름차순/);
    await click(button(f.node,'팀'));
    assert.deepEqual(models.at(-1),[{columnId:'team',direction:'desc'}]);
    assert.equal(f.node.querySelectorAll('.idsDataGrid-sortPriority').length,0);
  } finally {await f.dispose();}
});

test('multi-sort keeps missing values last at every level and exports the complete sorted result', async () => {
  const f=fixture(),originalPicker=window.showSaveFilePicker;
  const data=[
    {id:'1',name:'One',amount:null,team:'A'},
    {id:'2',name:'Two',amount:2,team:'A'},
    {id:'3',name:'Three',amount:2,team:'A'},
    {id:'4',name:'Four',amount:10,team:'A'},
    {id:'5',name:'Five',amount:1,team:null},
    {id:'6',name:'Six',amount:null,team:null},
  ];
  let csv;
  try {
    window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async blob=>{csv=await blob.text();},close:async()=>{}})});
    await f.render(h(DataGrid,{...props,rows:data,exportable:true,defaultPageSize:2,defaultSortModel:[{columnId:'team',direction:'desc'},{columnId:'amount',direction:'desc'}]}));
    assert.deepEqual(names(f.node),['Four','Two']);
    await click(button(f.node,'CSV 내보내기'));
    assert.deepEqual(csv.trimEnd().split('\r\n').slice(1).map(line=>line.split(',')[0]),['Four','Two','Three','One','Five','Six']);
  } finally {window.showSaveFilePicker=originalPicker;await f.dispose();}
});

test('controlled sortModel resets pages and preserves legacy primary-sort callbacks', async () => {
  const f=fixture(),models=[],primary=[],pages=[];
  function Harness() {
    const [sortModel,setSortModel]=React.useState([{columnId:'amount',direction:'asc'}]);
    return h(DataGrid,{...props,sortModel,sort:{columnId:'name',direction:'desc'},defaultPageSize:2,
      onSortModelChange:model=>{models.push(model);setSortModel(model);},
      onSortChange:value=>primary.push(value),onPageChange:value=>pages.push(value)});
  }
  try {
    await f.render(h(Harness));
    assert.deepEqual(names(f.node),['Beta','Delta']);
    await click(button(f.node,'다음'));
    await shiftClick(button(f.node,'이름'));
    assert.equal(pages.at(-1),1);
    assert.equal(models.at(-1).length,2);
    assert.equal(primary.length,0,'secondary sorts do not alter the legacy primary sort');
    await shiftClick(button(f.node,'이름'));
    assert.deepEqual(names(f.node),['Delta','Beta']);
    await click(button(f.node,'이름'));
    assert.deepEqual(primary.at(-1),null);
    assert.deepEqual(names(f.node),['Alpha','Beta']);
  } finally {await f.dispose();}
});

test('sort models ignore unavailable, duplicate and non-sortable columns', async () => {
  const f=fixture();
  try {
    await f.render(h(DataGrid,{...props,pagination:false,columns:columns.map(column=>column.id==='team'?{...column,sortable:false}:column),
      defaultSortModel:[{columnId:'missing',direction:'asc'},{columnId:'team',direction:'asc'},{columnId:'amount',direction:'asc'},{columnId:'amount',direction:'desc'},{columnId:'name',direction:'desc'}]}));
    assert.deepEqual(names(f.node),['Delta','Beta','Alpha','Gamma']);
    assert.equal(button(f.node,'팀'),undefined);
    assert.equal(f.node.querySelectorAll('.idsDataGrid-sortPriority').length,2);
  } finally {await f.dispose();}
});

test('DataGrid searches additional display text while keeping the underlying value', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid, {
      label:'검색 대상', rows, getRowId:row => row.id,
      columns:[{...columns[0],searchAccessor:row => `[${row.name}]`}, columns[1]],
    }));
    await input(control(f.node,'검색'),'[alpha]');
    assert.deepEqual(names(f.node), ['Alpha']);
    await input(control(f.node,'검색'),'Beta');
    assert.deepEqual(names(f.node), ['Beta']);
  } finally {
    await f.dispose();
  }
});

test('DataGrid searches underlying values, resets pagination and recovers from no results', async () => {
  const f = fixture(); const pages=[];
  try {
    const decorated = columns.map(column => column.id === 'team' ? {...column,cell:() => h('span',null,'표시 전용')} : column);
    await f.render(h(DataGrid,{...props,columns:decorated,defaultPageSize:2,pageSizeOptions:[2,4],onPageChange:page => pages.push(page)}));
    await click(button(f.node,'다음'));
    assert.deepEqual(names(f.node),['Gamma','Delta']);
    await input(control(f.node,'검색'),'디자인');
    assert.deepEqual(names(f.node),['Alpha','Gamma']);
    assert.equal(pages.at(-1),1);
    await input(control(f.node,'검색'),'ALPHA');
    assert.deepEqual(names(f.node),['Alpha']);
    await input(control(f.node,'검색'),'없는 프로젝트');
    assert.deepEqual(names(f.node),[]);
    assert.match(f.node.textContent,/검색 결과/);
    await click(button(f.node,'검색 초기화'));
    assert.equal(control(f.node,'검색').value,'');
    assert.deepEqual(names(f.node),['Alpha','Beta']);
  } finally { await f.dispose(); }
});

test('DataGrid saves filtered rows across pages and selected rows with their suggested names', async () => {
  const f=fixture(), originalPicker=window.showSaveFilePicker, saved=[];
  try {
    window.showSaveFilePicker=async options => {
      const file={name:options.suggestedName}; saved.push(file);
      return {createWritable:async () => ({write:async blob => {file.csv=await blob.text();},close:async () => {}})};
    };
    await f.render(h(DataGrid,{...props,exportable:true,exportFileName:'projects.csv',selectable:true,defaultSelectedRowIds:['b'],defaultQuery:'디자인',defaultPageSize:1,defaultHiddenColumnIds:['team']}));
    await click(button(f.node,'CSV 내보내기'));
    assert.deepEqual(saved[0],{name:'projects.csv',csv:'이름,금액\r\nAlpha,10\r\nGamma,\r\n'});
    await click(button(f.node,'선택한 행 내보내기'));
    assert.deepEqual(saved[1],{name:'projects-selected.csv',csv:'이름,금액\r\nBeta,2\r\n'});
  } finally { window.showSaveFilePicker=originalPicker; await f.dispose(); }
});

test('DataGrid disables duplicate exports, treats cancellation quietly, and recovers from save errors', async () => {
  const f=fixture(), originalPicker=window.showSaveFilePicker;
  let cancel;
  try {
    window.showSaveFilePicker=() => new Promise((resolve,reject) => {cancel=reject;});
    await f.render(h(DataGrid,{...props,exportable:true,selectable:true,defaultSelectedRowIds:['a']}));
    await click(button(f.node,'CSV 내보내기'));
    assert.equal(button(f.node,'CSV 내보내기').disabled,true);
    assert.equal(button(f.node,'선택한 행 내보내기').disabled,true);
    await act(async () => cancel(new dom.window.DOMException('Cancelled','AbortError')));
    assert.equal(f.node.querySelector('[role="alert"]'),null);
    assert.equal(button(f.node,'CSV 내보내기').disabled,false);
    window.showSaveFilePicker=async () => {throw new Error('Save failed');};
    await click(button(f.node,'CSV 내보내기'));
    assert.match(f.node.querySelector('[role="alert"]').textContent,/CSV 파일을 저장하지 못했습니다/);
    assert.equal(button(f.node,'CSV 내보내기').disabled,false);
    window.showSaveFilePicker=async () => ({createWritable:async () => ({write:async () => {},close:async () => {}})});
    await click(button(f.node,'CSV 내보내기'));
    assert.equal(f.node.querySelector('[role="alert"]'),null);
  } finally { window.showSaveFilePicker=originalPicker; await f.dispose(); }
});

test('DataGrid export formats preserve CSV defaults and expose Excel icons only when requested',async()=>{
  const f=fixture();
  try{
    await f.render(h(DataGrid,{...props,exportable:true,selectable:true,defaultSelectedRowIds:['a']}));
    assert.ok(button(f.node,'CSV 내보내기'));
    assert.equal(button(f.node,'Excel 내보내기'),undefined);
    await f.render(h(DataGrid,{...props,exportable:true,exportFormats:['xlsx'],selectable:true,defaultSelectedRowIds:['a']}));
    assert.equal(button(f.node,'CSV 내보내기'),undefined);
    assert.equal(button(f.node,'선택한 행 내보내기'),undefined);
    assertIcon(button(f.node,'Excel 내보내기').querySelector('svg'), 'excel');
    assertIcon(button(f.node,'선택한 행 Excel 내보내기').querySelector('svg'), 'excel');
    await f.render(h(DataGrid,{...props,exportable:true,exportFormats:['csv','xlsx','xlsx'],selectable:true,defaultSelectedRowIds:['a']}));
    assert.equal(f.node.querySelectorAll('button[aria-label="Excel 내보내기"]').length,1);
    assert.ok(button(f.node,'CSV 내보내기'));
    await f.render(h(DataGrid,{...props,exportable:false,exportFormats:['csv','xlsx']}));
    assert.equal(button(f.node,'CSV 내보내기'),undefined);
    assert.equal(button(f.node,'Excel 내보내기'),undefined);
  }finally{await f.dispose();}
});

test('Excel exports filtered sorted results across pages and selected original rows using visible columns',async()=>{
  const f=fixture(),originalPicker=window.showSaveFilePicker,saved=[];
  try{
    window.showSaveFilePicker=async options=>{
      const file={name:options.suggestedName};saved.push(file);
      return{createWritable:async()=>({write:async blob=>{file.type=blob.type;file.bytes=await blob.arrayBuffer();},close:async()=>{}})};
    };
    await f.render(h(DataGrid,{...props,exportable:true,exportFormats:['csv','xlsx'],exportFileName:'projects.csv',selectable:true,defaultSelectedRowIds:['b'],defaultQuery:'디자인',defaultSort:{columnId:'name',direction:'desc'},defaultPageSize:1,defaultHiddenColumnIds:['team']}));
    await click(button(f.node,'Excel 내보내기'));
    assert.equal(saved[0].name,'projects.xlsx');
    assert.equal(saved[0].type,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    assert.deepEqual(xlsxRows(saved[0].bytes),[['이름','금액'],['Gamma',''],['Alpha',10]]);
    await click(button(f.node,'선택한 행 Excel 내보내기'));
    assert.equal(saved[1].name,'projects-selected.xlsx');
    assert.deepEqual(xlsxRows(saved[1].bytes),[['이름','금액'],['Beta',2]]);
    await click(button(f.node,'CSV 내보내기'));
    assert.equal(saved[2].name,'projects.csv');
    assert.equal(new TextDecoder().decode(saved[2].bytes),'이름,금액\r\nGamma,\r\nAlpha,10\r\n');
  }finally{window.showSaveFilePicker=originalPicker;await f.dispose();}
});

test('Excel export shares the busy guard, cancels quietly, and recovers after a saving error',async()=>{
  const f=fixture(),originalPicker=window.showSaveFilePicker;
  let cancel;
  const labels=['CSV 내보내기','Excel 내보내기','선택한 행 내보내기','선택한 행 Excel 내보내기'];
  try{
    window.showSaveFilePicker=()=>new Promise((resolve,reject)=>{cancel=reject;});
    await f.render(h(DataGrid,{...props,exportable:true,exportFormats:['csv','xlsx'],selectable:true,defaultSelectedRowIds:['a']}));
    await click(button(f.node,'Excel 내보내기'));
    for(const label of labels)assert.equal(button(f.node,label).disabled,true,label);
    await act(async()=>cancel(new dom.window.DOMException('Cancelled','AbortError')));
    assert.equal(f.node.querySelector('[role="alert"]'),null);
    for(const label of labels)assert.equal(button(f.node,label).disabled,false,label);
    window.showSaveFilePicker=async()=>{throw new Error('Save failed');};
    await click(button(f.node,'Excel 내보내기'));
    assert.match(f.node.querySelector('[role="alert"]').textContent,/Excel|엑셀|XLSX/i);
    assert.equal(button(f.node,'Excel 내보내기').disabled,false);
    window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async()=>{},close:async()=>{}})});
    await click(button(f.node,'Excel 내보내기'));
    assert.equal(f.node.querySelector('[role="alert"]'),null);
    await f.render(h(DataGrid,{...props,exportable:true,exportFormats:['xlsx'],rows:[]}));
    assert.equal(button(f.node,'Excel 내보내기').disabled,true);
  }finally{window.showSaveFilePicker=originalPicker;await f.dispose();}
});

test('DataGrid clamps its page when rows shrink and resets on sort and page size changes', async () => {
  const f = fixture();
  try {
    const base = {...props,defaultPageSize:2,pageSizeOptions:[2,4]};
    await f.render(h(DataGrid,base));
    await click(button(f.node,'다음'));
    assert.deepEqual(names(f.node),['Gamma','Delta']);
    await f.render(h(DataGrid,{...base,rows:rows.slice(0,1)}));
    assert.deepEqual(names(f.node),['Alpha']);
    await f.render(h(DataGrid,base));
    await click(button(f.node,'다음'));
    await click(button(f.node,'이름'));
    assert.deepEqual(names(f.node),['Alpha','Beta']);
    await click(button(f.node,'다음'));
    await choose(f.node,'페이지당 행 수','4개');
    assert.deepEqual(names(f.node),['Alpha','Beta','Delta','Gamma']);
    assert.equal(button(f.node,'다음').disabled,true);
  } finally { await f.dispose(); }
});

test('DataGrid selects only selectable rows on the current page and keeps selection across pages and search', async () => {
  const f = fixture(), changes=[];
  try {
    await f.render(h(DataGrid,{...props,selectable:true,isRowSelectable:row => row.id !== 'b',defaultPageSize:2,pageSizeOptions:[2,4],onSelectedRowIdsChange:ids => changes.push(ids)}));
    await click(control(f.node,'현재 페이지 전체 선택'));
    assert.deepEqual(changes.at(-1),['a']);
    assert.equal(control(f.node,'Beta 선택').disabled,true);
    await click(button(f.node,'다음'));
    await click(control(f.node,'Gamma 선택'));
    assert.equal(control(f.node,'현재 페이지 전체 선택').indeterminate,true);
    await click(control(f.node,'현재 페이지 전체 선택'));
    assert.deepEqual([...changes.at(-1)].sort(),['a','c','d']);
    await click(button(f.node,'이전'));
    assert.equal(control(f.node,'Alpha 선택').checked,true);
    assert.equal(control(f.node,'현재 페이지 전체 선택').checked,true);
    await click(control(f.node,'현재 페이지 전체 선택'));
    assert.deepEqual([...changes.at(-1)].sort(),['c','d']);
    await input(control(f.node,'검색'),'Delta');
    assert.equal(control(f.node,'Delta 선택').checked,true);
    await click(button(f.node,'선택 해제'));
    assert.deepEqual(changes.at(-1),[]);
    assert.equal(control(f.node,'Delta 선택').checked,false);
  } finally { await f.dispose(); }
});

test('row clicks toggle selectable records once and move keyboard focus to their checkbox', async () => {
  const f=fixture(),changes=[];
  try {
    await f.render(h(DataGrid,{...props,selectable:true,isRowSelectable:row=>row.id!=='b',onSelectedRowIdsChange:ids=>changes.push(ids)}));
    const row=id=>f.node.querySelector(`tr[data-grid-row-id="${id}"]`);
    await click(row('a').querySelectorAll('td')[1]);
    assert.deepEqual(changes,[['a']]);
    assert.equal(control(f.node,'Alpha 선택').checked,true);
    assert.equal(document.activeElement,control(f.node,'Alpha 선택'));
    await click(row('a').querySelectorAll('td')[2]);
    assert.deepEqual(changes.at(-1),[]);
    await click(control(f.node,'Alpha 선택'));
    assert.equal(changes.length,3,'checkbox activation must not also toggle its row');
    assert.deepEqual(changes.at(-1),['a']);
    await click(row('b').querySelectorAll('td')[1]);
    assert.equal(changes.length,3,'disabled records cannot be selected by a row click');
    await f.render(h(DataGrid,{...props,selectable:true,selectOnRowClick:false,onSelectedRowIdsChange:ids=>changes.push(ids)}));
    await click(row('c').querySelectorAll('td')[1]);
    assert.equal(changes.length,3,'row click selection can be disabled');
    await click(control(f.node,'Gamma 선택'));
    assert.deepEqual(changes.at(-1),['a','c']);
  } finally {await f.dispose();}
});

test('row selection ignores interactive descendants, editing and text selection', async () => {
  const f=fixture(),changes=[];
  const richColumns=[
    {...columns[0],editable:true},
    {...columns[1],cell:()=>h('div',null,
      h('button',null,h('span',null,'작업')),
      h('a',{href:'#details',onClick:event=>event.preventDefault()},'상세'),
      h('span',{'data-grid-ignore-row-click':true},'제외 영역'),
      h('span',{role:'button',tabIndex:0},'사용자 컨트롤'))},
  ];
  try {
    await f.render(h(DataGrid,{...props,columns:richColumns,selectable:true,onCellEdit:()=>{},onSelectedRowIdsChange:ids=>changes.push(ids)}));
    const row=f.node.querySelector('tr[data-grid-row-id="a"]');
    for(const selector of ['td:nth-child(3) button span','a','[data-grid-ignore-row-click]','[role="button"]']) await click(row.querySelector(selector));
    await click(button(f.node,'Alpha 이름 편집'));
    await click(control(f.node,'이름'));
    await key(control(f.node,'이름'),'Escape');
    assert.equal(changes.length,0,'cell controls and editor actions must leave selection alone');
    const text=row.querySelector('.idsDataGrid-cellContent > span').firstChild;
    const selection=window.getSelection(),range=document.createRange();
    range.selectNodeContents(text);selection.removeAllRanges();selection.addRange(range);
    await click(row.querySelectorAll('td')[1]);
    assert.equal(changes.length,0,'copying text must not select the row');
    selection.removeAllRanges();
    await click(row.querySelectorAll('td')[1]);
    assert.deepEqual(changes.at(-1),['a']);
  } finally {window.getSelection().removeAllRanges();await f.dispose();}
});

test('row click selection honors controlled values until the parent updates them', async () => {
  const f=fixture(),changes=[];
  try {
    const base={...props,selectable:true,onSelectedRowIdsChange:ids=>changes.push(ids)};
    await f.render(h(DataGrid,{...base,selectedRowIds:[]}));
    await click(f.node.querySelector('tr[data-grid-row-id="a"] td:nth-child(2)'));
    assert.deepEqual(changes.at(-1),['a']);
    assert.equal(control(f.node,'Alpha 선택').checked,false);
    await f.render(h(DataGrid,{...base,selectedRowIds:['a']}));
    assert.equal(control(f.node,'Alpha 선택').checked,true);
  } finally {await f.dispose();}
});

test('density is an internal toolbar toggle and supports controlled and read-only values', async () => {
  const f=fixture(),changes=[];
  try {
    await f.render(h(DataGrid,{...props,defaultDensity:'compact'}));
    const toggle=button(f.node,'촘촘한 행 간격');
    assert.equal(f.node.querySelector('.idsDataGrid-root').dataset.density,'compact');
    assert.equal(f.node.querySelector('table').dataset.density,'sm');
    assert.equal(toggle.getAttribute('aria-pressed'),'true');
    assert.ok(f.node.querySelector('.idsDataGrid-toolbar').contains(toggle));
    await click(toggle);
    assert.equal(f.node.querySelector('.idsDataGrid-root').dataset.density,'default');
    assert.equal(f.node.querySelector('table').dataset.density,'md');
    await f.render(h(DataGrid,{...props,density:'default',onDensityChange:value=>changes.push(value)}));
    await click(button(f.node,'촘촘한 행 간격'));
    assert.deepEqual(changes,['compact']);
    assert.equal(f.node.querySelector('.idsDataGrid-root').dataset.density,'default');
    await f.render(h(DataGrid,{...props,density:'compact',onDensityChange:value=>changes.push(value)}));
    assert.equal(button(f.node,'촘촘한 행 간격').getAttribute('aria-pressed'),'true');
    await f.render(h(DataGrid,{...props,density:'compact'}));
    assert.equal(button(f.node,'촘촘한 행 간격'),undefined);
    await f.render(h(DataGrid,{...props,showDensityToggle:false}));
    assert.equal(button(f.node,'촘촘한 행 간격'),undefined);
  } finally {await f.dispose();}
});

test('scroll reset requests preserve density, sorting, selection and the mounted grid', async () => {
  const f=fixture();
  const base={...props,pagination:false,selectable:true,defaultSelectedRowIds:['a'],defaultDensity:'compact',defaultSort:{columnId:'name',direction:'desc'}};
  try {
    await f.render(h(DataGrid,{...base,scrollResetKey:0}));
    await click(button(f.node,'촘촘한 행 간격'));
    const viewport=f.node.querySelector('.idsDataGrid-scroll');
    viewport.scrollTop=240;viewport.scrollLeft=160;
    await f.render(h(DataGrid,{...base,scrollResetKey:0}));
    assert.equal(viewport.scrollTop,240);assert.equal(viewport.scrollLeft,160);
    for(const scrollResetKey of [1,2]){
      await f.render(h(DataGrid,{...base,scrollResetKey}));
      assert.equal(f.node.querySelector('.idsDataGrid-scroll'),viewport);
      assert.equal(viewport.scrollTop,0);assert.equal(viewport.scrollLeft,0);
      assert.equal(f.node.querySelector('.idsDataGrid-root').dataset.density,'default');
      assert.equal(control(f.node,'Alpha 선택').checked,true);
      assert.equal(f.node.querySelector('th[aria-sort="descending"]').textContent.includes('이름'),true);
      viewport.scrollTop=240;viewport.scrollLeft=160;
    }
  } finally {await f.dispose();}
});

test('hideLabel keeps the grid name and the total or selection count', async () => {
  const f=fixture();
  try {
    await f.render(h(DataGrid,props));
    const heading=f.node.querySelector('.idsDataGrid-heading');
    assert.equal(heading.querySelector('strong').textContent,props.label);
    const count=heading.querySelector('span').textContent;
    await f.render(h(DataGrid,{...props,hideLabel:true,selectable:true}));
    assert.equal(f.node.querySelector('.idsDataGrid-root').getAttribute('aria-label'),props.label);
    assert.equal(heading.textContent,count);
    await click(control(f.node,'Alpha 선택'));
    assert.equal(heading.textContent,'1개 선택됨');
  } finally {await f.dispose();}
});

test('selection summary and actions stay in the header and clearing restores checkbox focus', async () => {
  const f=fixture();
  try {
    await f.render(h(DataGrid,{...props,selectable:true,exportable:true}));
    await click(control(f.node,'Alpha 선택'));
    const toolbar=f.node.querySelector('.idsDataGrid-toolbar');
    assert.match(toolbar.querySelector('.idsDataGrid-selectionCount').textContent,/1개 선택됨/);
    assert.ok(toolbar.contains(button(f.node,'선택한 행 내보내기')));
    assert.ok(toolbar.contains(button(f.node,'선택 해제')));
    assert.equal(f.node.querySelector('.idsDataGrid-root > .idsDataGrid-selection'),null);
    await click(button(f.node,'선택 해제'));
    assert.equal(toolbar.querySelector('.idsDataGrid-selectionCount'),null);
    assert.equal(document.activeElement,control(f.node,'현재 페이지 전체 선택'));
  } finally {await f.dispose();}
});

test('custom selection actions appear with selected rows and remain usable', async () => {
  const f=fixture(); let calls=0;
  try {
    await f.render(h(DataGrid,{...props,selectable:true,selectionActions:h('button',{type:'button',onClick:()=>calls++},'선택 처리')}));
    assert.equal(button(f.node,'선택 처리'),undefined);
    await click(control(f.node,'Alpha 선택'));
    assert.ok(f.node.querySelector('.idsDataGrid-selection').contains(button(f.node,'선택 처리')));
    await click(button(f.node,'선택 처리'));
    assert.equal(calls,1);
    await click(button(f.node,'선택 해제'));
    assert.equal(button(f.node,'선택 처리'),undefined);
  } finally {await f.dispose();}
});

test('DataGrid controlled state follows parent updates for search, sorting, pagination and selection', async () => {
  const f = fixture(), changes={query:[],sort:[],page:[],pageSize:[],selected:[]};
  function Harness() {
    const [query,setQuery]=React.useState('');
    const [sort,setSort]=React.useState(null);
    const [page,setPage]=React.useState(1);
    const [pageSize,setPageSize]=React.useState(2);
    const [selected,setSelected]=React.useState([]);
    return h(DataGrid,{...props,selectable:true,query,sort,page,pageSize,selectedRowIds:selected,pageSizeOptions:[2,4],
      onQueryChange:value => {changes.query.push(value);setQuery(value);},
      onSortChange:value => {changes.sort.push(value);setSort(value);},
      onPageChange:value => {changes.page.push(value);setPage(value);},
      onPageSizeChange:value => {changes.pageSize.push(value);setPageSize(value);},
      onSelectedRowIdsChange:value => {changes.selected.push(value);setSelected(value);},
    });
  }
  try {
    await f.render(h(Harness));
    await click(button(f.node,'다음'));
    assert.equal(changes.page.at(-1),2);
    assert.deepEqual(names(f.node,true),['Gamma','Delta']);
    await click(button(f.node,'금액'));
    assert.deepEqual(changes.sort.at(-1),{columnId:'amount',direction:'asc'});
    assert.deepEqual(names(f.node,true),['Beta','Delta']);
    assert.equal(changes.page.at(-1),1);
    await click(control(f.node,'Beta 선택'));
    assert.deepEqual(changes.selected.at(-1),['b']);
    await choose(f.node,'페이지당 행 수','4개');
    assert.equal(changes.pageSize.at(-1),4);
    assert.equal(names(f.node,true).length,4);
    await input(control(f.node,'검색'),'개발');
    assert.equal(changes.query.at(-1),'개발');
    assert.deepEqual(names(f.node,true),['Beta','Delta']);
    assert.equal(control(f.node,'Beta 선택').checked,true);
  } finally { await f.dispose(); }
});

test('DataGrid keeps a visible column and applies initial hidden columns to headers and cells', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid,{...props,defaultHiddenColumnIds:['team']}));
    assert.equal([...f.node.querySelectorAll('th')].some(element => element.textContent.includes('팀')),false);
    assert.equal(f.node.querySelector('tbody tr').querySelectorAll('td').length,2);
    await click(button(f.node,'표시 열'));
    await click(control(f.node,'금액'));
    assert.equal(f.node.querySelector('tbody tr').querySelectorAll('td').length,1);
    assert.equal(control(f.node,'이름').disabled,true);
    await click(control(f.node,'팀'));
    assert.equal(control(f.node,'이름').disabled,false);
    assert.equal(f.node.querySelector('tbody tr').querySelectorAll('td').length,2);
  } finally { await f.dispose(); }
});

test('DataGrid hides stale rows while loading or errored and exposes retry and empty states', async () => {
  const f = fixture(); let retries=0;
  try {
    await f.render(h(DataGrid,{...props,loading:true}));
    assert.deepEqual(names(f.node),[]);
    assert.ok(f.node.querySelector('[aria-busy="true"]'));
    assert.match(f.node.textContent,/불러오는|로딩/);
    await f.render(h(DataGrid,{...props,error:'서버 연결 실패',onRetry:() => retries++}));
    assert.deepEqual(names(f.node),[]);
    assert.match(f.node.textContent,/서버 연결 실패/);
    await click(button(f.node,'다시 시도'));
    assert.equal(retries,1);
    await f.render(h(DataGrid,{...props,rows:[],emptyMessage:'새 프로젝트를 등록하세요.'}));
    assert.deepEqual(names(f.node),[]);
    assert.match(f.node.textContent,/새 프로젝트를 등록하세요/);
    await f.render(h(DataGrid,props));
    assert.deepEqual(names(f.node),rows.map(row => row.name));
  } finally { await f.dispose(); }
});

test('DataGrid ignores removed or unselectable IDs when selection changes', async () => {
  const f = fixture(), changes=[];
  try {
    await f.render(h(DataGrid,{...props,selectable:true,defaultSelectedRowIds:['removed','b'],isRowSelectable:row => row.id !== 'b',onSelectedRowIdsChange:ids => changes.push(ids)}));
    assert.equal(control(f.node,'Beta 선택').checked,false);
    await click(control(f.node,'Alpha 선택'));
    assert.deepEqual(changes.at(-1),['a']);
  } finally { await f.dispose(); }
});

test('DataGrid combines global, text, select and numeric column filters with AND semantics', async () => {
  const f = fixture(), filterChanges=[];
  const filterColumns = [
    {...columns[0],filter:'text'},
    {...columns[1],filter:'number'},
    {...columns[2],filter:'select',filterOptions:[{value:'디자인',label:'디자인'},{value:'개발',label:'개발'}]},
  ];
  try {
    await f.render(h(DataGrid,{...props,columns:filterColumns,defaultPageSize:2,pageSizeOptions:[2,4],onFiltersChange:value => filterChanges.push(value)}));
    await click(button(f.node,'다음'));
    await input(control(f.node,'이름 필터'),'a');
    await choose(f.node,'팀 필터','디자인');
    assert.deepEqual(names(f.node),['Alpha','Gamma']);
    await input(control(f.node,'금액 최솟값'),'5');
    await input(control(f.node,'금액 최댓값'),'15');
    assert.deepEqual(names(f.node),['Alpha']);
    assert.deepEqual(filterChanges.at(-1).amount,{min:'5',max:'15'});
    await input(control(f.node,'검색'),'개발');
    assert.deepEqual(names(f.node),[]);
    await input(control(f.node,'검색'),'Alpha');
    assert.deepEqual(names(f.node),['Alpha']);
    await input(control(f.node,'금액 최솟값'),'11');
    assert.deepEqual(names(f.node),[]);
    assert.match(f.node.textContent,/검색 결과/);
    await click(button(f.node,'조건 초기화'));
    assert.deepEqual(names(f.node),['Alpha','Beta']);
    assert.equal(control(f.node,'검색').value,'');
    assert.equal(control(f.node,'이름 필터').value,'');
    assert.equal(control(f.node,'금액 최솟값').value,'');
    assert.deepEqual(filterChanges.at(-1),{});
  } finally { await f.dispose(); }
});

test('DataGrid numeric bounds include zero and exclude missing numeric values', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid,{...props,
      rows:[...rows,{id:'zero',name:'Zero',amount:0,team:'디자인'},{id:'negative',name:'Negative',amount:-5,team:'디자인'}],
      columns:columns.map(column => column.id === 'amount' ? {...column,filter:'number'} : column),
      defaultFilters:{amount:{min:'0',max:'0'}},
    }));
    assert.deepEqual(names(f.node),['Zero']);
    await input(control(f.node,'금액 최솟값'),'-5');
    assert.deepEqual(names(f.node),['Zero','Negative']);
  } finally { await f.dispose(); }
});

test('DataGrid controlled column filters publish changes and follow external replacements', async () => {
  const f = fixture(), changes=[];
  const base={...props,columns:columns.map(column => column.id === 'name' ? {...column,filter:'text'} : column),filters:{},onFiltersChange:value => changes.push(value)};
  try {
    await f.render(h(DataGrid,base));
    await input(control(f.node,'이름 필터'),'Alpha');
    assert.deepEqual(changes.at(-1),{name:'Alpha'});
    assert.deepEqual(names(f.node),rows.map(row => row.name));
    await f.render(h(DataGrid,{...base,filters:changes.at(-1)}));
    assert.deepEqual(names(f.node),['Alpha']);
    assert.equal(control(f.node,'이름 필터').value,'Alpha');
    await f.render(h(DataGrid,base));
    assert.deepEqual(names(f.node),rows.map(row => row.name));
    assert.equal(control(f.node,'이름 필터').value,'');
  } finally { await f.dispose(); }
});

test('column filter toggles are opt-in, require filter columns, and follow blocked states', async () => {
  const f=fixture();
  const base={...props,columns:[{...columns[0],filter:'text'},...columns.slice(1)]};
  try {
    await f.render(h(DataGrid,base));
    assert.equal(button(f.node,'컬럼 필터'),undefined);
    assert.ok(control(f.node,'이름 필터'),'existing filter rows remain visible without the toggle option');
    await f.render(h(DataGrid,{...base,showColumnFilterToggle:true}));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'false','opt-in filter toggles start off');
    assert.equal(f.node.querySelector('.idsDataGrid-filterRow'),null);
    assert.equal(button(f.node,'컬럼 필터').disabled,false);
    await click(button(f.node,'컬럼 필터'));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'true');
    assert.ok(control(f.node,'이름 필터'));
    await f.render(h(DataGrid,{...base,showColumnFilterToggle:true,loading:true}));
    assert.equal(button(f.node,'컬럼 필터').disabled,true);
    await f.render(h(DataGrid,{...base,showColumnFilterToggle:true,error:'조회 실패'}));
    assert.equal(button(f.node,'컬럼 필터').disabled,true);
    await f.render(h(DataGrid,{...props,showColumnFilterToggle:true}));
    assert.equal(button(f.node,'컬럼 필터'),undefined,'columns without filters do not expose an empty toggle');
  } finally {await f.dispose();}
});

test('turning column filters off clears uncontrolled criteria and restores the result set', async () => {
  const f=fixture(),changes=[];
  try {
    await f.render(h(DataGrid,{...props,columns:[{...columns[0],filter:'text'},...columns.slice(1)],showColumnFilterToggle:true,onFiltersChange:value=>changes.push(value)}));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'false');
    assert.equal(control(f.node,'이름 필터'),null);
    await click(button(f.node,'컬럼 필터'));
    await input(control(f.node,'이름 필터'),'Alpha');
    assert.deepEqual(names(f.node),['Alpha']);
    await click(button(f.node,'컬럼 필터'));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'false');
    assert.equal(f.node.querySelector('.idsDataGrid-filterRow'),null);
    assert.equal(control(f.node,'이름 필터'),null);
    assert.deepEqual(changes.at(-1),{});
    assert.deepEqual(names(f.node),rows.map(row=>row.name));
    assert.equal(button(f.node,'필터 초기화'),undefined);
    await click(button(f.node,'컬럼 필터'));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'true');
    assert.equal(control(f.node,'이름 필터').value,'');
    assert.deepEqual(names(f.node),rows.map(row=>row.name));
  } finally {await f.dispose();}
});

test('disabled column filtering ignores controlled criteria until the filter row is enabled again', async () => {
  const f=fixture(),changes=[];
  const base={...props,columns:[{...columns[0],filter:'text'},...columns.slice(1)],showColumnFilterToggle:true,onFiltersChange:value=>changes.push(value)};
  try {
    await f.render(h(DataGrid,{...base,filters:{name:'Alpha'}}));
    assert.equal(button(f.node,'컬럼 필터').getAttribute('aria-pressed'),'false');
    assert.equal(control(f.node,'이름 필터'),null);
    assert.deepEqual(names(f.node),rows.map(row=>row.name),'initially disabled filtering does not apply controlled criteria');
    await click(button(f.node,'컬럼 필터'));
    assert.deepEqual(names(f.node),['Alpha']);
    await click(button(f.node,'컬럼 필터'));
    assert.deepEqual(changes,[{}],'the owner is asked to clear its controlled filter model');
    assert.deepEqual(names(f.node),rows.map(row=>row.name),'off must work even when the owner ignores the clear request');
    await f.render(h(DataGrid,{...base,filters:{name:'Beta'}}));
    assert.deepEqual(names(f.node),rows.map(row=>row.name),'external replacements do not reapply hidden filters');
    await click(button(f.node,'컬럼 필터'));
    assert.deepEqual(names(f.node),['Beta'],'the controlled owner remains authoritative when filtering is enabled');
    assert.equal(control(f.node,'이름 필터').value,'Beta');
  } finally {await f.dispose();}
});

test('toggling filter rows updates virtual table header counts and accessible row positions', async () => {
  const f=fixture(),prototype=dom.window.HTMLElement.prototype,previousScrollTo=prototype.scrollTo;
  const dimensions=['clientWidth','clientHeight'].map(property=>[property,Object.getOwnPropertyDescriptor(prototype,property)]);
  // JSDOM has no layout; give the virtualizer a real-sized scrolling viewport.
  // Row measurements still use the production estimate rather than a mocked row list.
  for(const [property] of dimensions)Object.defineProperty(prototype,property,{configurable:true,get(){return this.classList.contains('idsDataGrid-scroll')?(property==='clientWidth'?640:480):0;}});
  prototype.scrollTo=function(options){if(typeof options==='object'&&options.top!==undefined)this.scrollTop=options.top;};
  try {
    await f.render(h(DataGrid,{...props,columns:[{...columns[0],filter:'text'},...columns.slice(1)],showColumnFilterToggle:true,virtualized:true}));
    const table=f.node.querySelector('table');
    const firstRow=()=>f.node.querySelector('tbody tr[data-grid-row-id]');
    assert.equal(f.node.querySelectorAll('thead tr').length,1);
    assert.equal(table.getAttribute('aria-rowcount'),'5');
    assert.equal(firstRow().getAttribute('aria-rowindex'),'2');
    await click(button(f.node,'컬럼 필터'));
    assert.equal(table.getAttribute('aria-rowcount'),'6');
    assert.equal(firstRow().getAttribute('aria-rowindex'),'3');
    await click(button(f.node,'컬럼 필터'));
    assert.equal(f.node.querySelectorAll('thead tr').length,1);
    assert.equal(table.getAttribute('aria-rowcount'),'5');
    assert.equal(firstRow().getAttribute('aria-rowindex'),'2');
    await click(button(f.node,'컬럼 필터'));
    assert.equal(f.node.querySelectorAll('thead tr').length,2);
    assert.equal(table.getAttribute('aria-rowcount'),'6');
    assert.equal(firstRow().getAttribute('aria-rowindex'),'3');
  } finally {
    await f.dispose();
    prototype.scrollTo=previousScrollTo;
    for(const [property,descriptor] of dimensions){if(descriptor)Object.defineProperty(prototype,property,descriptor);else delete prototype[property];}
  }
});

test('DataGrid criteria resets respect controlled page ownership and notify once', async () => {
  const criteriaCases=[
    {name:'query',next:{query:'a'},expected:['Alpha'],controlledExpected:['Beta']},
    {name:'filters',next:{filters:{team:'디자인'}},expected:['Alpha'],controlledExpected:['Gamma']},
    {name:'sort',next:{sort:{columnId:'amount',direction:'desc'}},expected:['Alpha'],controlledExpected:['Beta']},
    {name:'pageSize',next:{pageSize:2},expected:['Alpha','Beta'],controlledExpected:['Gamma','Delta']},
  ];
  for (const controlledPage of [false,true]) for (const scenario of criteriaCases) {
    const f=fixture(), pages=[];
    const base={...props,query:'',filters:{},sort:null,pageSize:1,pageSizeOptions:[1,2],defaultPage:2,
      ...(controlledPage ? {page:2} : {}),
      columns:columns.map(column => column.id === 'team' ? {...column,filter:'select',filterOptions:[{value:'디자인',label:'디자인'},{value:'개발',label:'개발'}]} : column),
      onPageChange:page => pages.push(page),
    };
    const description=`${scenario.name}, ${controlledPage ? 'controlled page ignored by owner' : 'defaultPage=2'}`;
    try {
      await f.render(h(DataGrid,base));
      assert.deepEqual(names(f.node),['Beta'],description);
      const next={...base,...scenario.next};
      await f.render(h(DataGrid,next));
      const expected=controlledPage ? scenario.controlledExpected : scenario.expected;
      assert.deepEqual(names(f.node),expected,description);
      assert.deepEqual(pages,[1],description);
      // The controlled page remains the source of truth until its owner updates it.
      // An unrelated render must not repeat the reset callback or change that page.
      await f.render(h(DataGrid,{...next,className:'unrelated-parent-render'}));
      assert.deepEqual(names(f.node),expected,description);
      assert.deepEqual(pages,[1],description);
      if (controlledPage) {
        await f.render(h(DataGrid,{...next,page:1}));
        assert.deepEqual(names(f.node),scenario.expected,description);
        assert.deepEqual(pages,[1],description);
      }
    } finally { await f.dispose(); }
  }
  const f=fixture(), pages=[];
  function IgnoringPageOwner() {
    const [query,setQuery]=React.useState('');
    return h(DataGrid,{...props,query,onQueryChange:setQuery,page:2,pageSize:1,pageSizeOptions:[1,2],onPageChange:page => pages.push(page)});
  }
  try {
    await f.render(h(IgnoringPageOwner));
    await input(control(f.node,'검색'),'a');
    assert.deepEqual(names(f.node),['Beta']);
    assert.deepEqual(pages,[1], 'UI handler and criteria effect must not request the same reset twice');
  } finally { await f.dispose(); }
});

test('DataGrid column separators resize by keyboard and respect configured bounds', async () => {
  const f = fixture();
  try {
    await f.render(h(DataGrid,{...props,columns:[{...columns[0],resizable:true,width:140,minWidth:100,maxWidth:180},columns[1]]}));
    const separator=f.node.querySelector('[role="separator"][aria-label="이름 열 너비"]');
    assert.ok(separator);
    assert.equal(separator.getAttribute('aria-orientation'),'vertical');
    assert.equal(separator.getAttribute('aria-valuenow'),'140');
    assert.equal((await key(separator,'ArrowRight')).defaultPrevented,true);
    assert.equal(separator.getAttribute('aria-valuenow'),'150');
    await key(separator,'ArrowRight',{shiftKey:true});
    assert.equal(separator.getAttribute('aria-valuenow'),'151');
    await key(separator,'Home');
    assert.equal(separator.getAttribute('aria-valuenow'),'100');
    await key(separator,'ArrowLeft');
    assert.equal(separator.getAttribute('aria-valuenow'),'100');
    await key(separator,'End');
    assert.equal(separator.getAttribute('aria-valuenow'),'180');
    await key(separator,'ArrowRight');
    assert.equal(separator.getAttribute('aria-valuenow'),'180');
  } finally { await f.dispose(); }
});

test('DataGrid validates editable cells, commits through the parent and cancels without changing rows', async () => {
  const f = fixture(), edits=[];
  function Harness() {
    const [items,setItems]=React.useState(rows);
    return h(DataGrid,{...props,rows:items,columns:[
      {...columns[0],editable:row => row.id !== 'b',validate:value => value.trim() ? undefined : '이름을 입력해주세요.'},
      columns[1],
    ],onCellEdit:edit => {
      edits.push(edit);
      setItems(current => current.map(row => row.id === edit.rowId ? {...row,name:edit.value} : row));
    }});
  }
  try {
    await f.render(h(Harness));
    assert.equal(button(f.node,'Beta 이름 편집'),undefined);
    await click(button(f.node,'Alpha 이름 편집'));
    await input(control(f.node,'이름'),'   ');
    await key(control(f.node,'이름'),'Enter');
    assert.equal(edits.length,0);
    assert.match(f.node.textContent,/이름을 입력해주세요/);
    await input(control(f.node,'이름'),'Renamed');
    await key(control(f.node,'이름'),'Enter');
    assert.equal(edits.length,1);
    assert.equal(edits[0].rowId,'a');
    assert.equal(edits[0].columnId,'name');
    assert.equal(edits[0].value,'Renamed');
    assert.equal(names(f.node)[0],'Renamed');
    assert.equal(document.activeElement.getAttribute('aria-label'),'Renamed 이름 편집');
    await click(button(f.node,'Renamed 이름 편집'));
    await input(control(f.node,'이름'),'Discarded');
    await key(control(f.node,'이름'),'Escape');
    assert.equal(edits.length,1);
    assert.equal(names(f.node)[0],'Renamed');
    assert.equal(document.activeElement.getAttribute('aria-label'),'Renamed 이름 편집');
  } finally { await f.dispose(); }
});

test('DataGrid restores table focus after an active editor disappears without stealing focus from other controls', async () => {
  for (const transition of ['remove-row','loading']) for (const focusTarget of ['editor','search','outside']) {
    const f=fixture(), edits=[];
    const base={...props,columns:[{...columns[0],editable:true},columns[1]],onCellEdit:edit => edits.push(edit)};
    const render=values => f.render(h('div',null,h(DataGrid,values),h('button',{type:'button',id:'outside-control'},'다른 작업')));
    const description=`${transition}, focus on ${focusTarget}`;
    try {
      await render(base);
      await click(button(f.node,'Alpha 이름 편집'));
      assert.equal(document.activeElement,control(f.node,'이름'),description);
      const destination=focusTarget === 'search' ? control(f.node,'검색') : focusTarget === 'outside' ? f.node.querySelector('#outside-control') : null;
      if (destination) await act(async () => destination.focus());
      await render({...base,...(transition === 'remove-row' ? {rows:rows.filter(row => row.id !== 'a')} : {loading:true})});
      assert.equal(f.node.querySelector('[role="group"][aria-label="이름 편집"]'),null,description);
      assert.equal(edits.length,0,description);
      assert.equal(document.activeElement,destination || f.node.querySelector('[role="region"][aria-label="프로젝트 목록 표"]'),description);
    } finally { await f.dispose(); }
  }
});

test('DataGrid renders on the server without browser globals', () => {
  const entry = new URL('../dist/index.js',import.meta.url).href;
  const source = `import React from 'react';
import { renderToString } from 'react-dom/server';
import { DataGrid } from ${JSON.stringify(entry)};
if (typeof window !== 'undefined' || typeof document !== 'undefined') throw new Error('browser globals should be absent');
console.log(renderToString(React.createElement(DataGrid, {label:'서버 목록',rows:[{id:'one',name:'Alpha'}],columns:[{id:'name',header:'이름',accessor:row => row.name}],getRowId:row => row.id})));`;
  const output = execFileSync(process.execPath,['--input-type=module','-e',source],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
  assert.match(output,/서버 목록/);
  assert.match(output,/Alpha/);
  assert.match(output,/<table/);
});

test('custom toolbar keeps search and export controls, action order, focus and selection state', async () => {
  const f = fixture();
  let received;
  function Toolbar(context) {
    received = context;
    const { heading, order, tools } = context;
    return h('section', null, heading, order.map(item => h(React.Fragment, { key: item }, tools[item])));
  }
  const grid = extra => h(DataGrid, {
    ...props, selectable: true, exportable: true, toolbarOrder: ['actions', 'search'],
    toolbarActions: h('button', null, '등록'), selectionActions: h('button', null, '검토'),
    slots: { toolbar: Toolbar },
    classNames: { toolbar: 'bar', tools: 'tools', search: 'search', selection: 'selection', toolbarActions: 'actions' },
    ...extra,
  });
  try {
    await f.render(grid());
    const tools = f.node.querySelector('.bar .tools section');
    const search = tools.querySelector('.search input');
    assert.equal(tools.querySelector('.actions button').textContent, '등록');
    assert.equal(tools.querySelector('button,input').textContent, '등록');
    assert.equal(received.canExport, true);
    assert.equal(received.canExportSelected, false);
    await act(async () => search.focus());
    await input(search, 'Alpha');
    assert.equal(received.totalCount, rows.length);
    assert.equal(received.filteredCount, 1);
    assert.equal(document.activeElement, search);
    await click(f.node.querySelector('tbody input[type=checkbox]'));
    assert.equal(received.selectedCount, 1);
    assert.equal(received.canExportSelected, true);
    assert.ok(button(tools.querySelector('.selection'), '검토'));
    assert.equal(tools.querySelector('.search input'), search);
    await f.render(grid({ loading: true }));
    assert.equal(received.loading, true);
    assert.equal(received.filteredCount, 0);
    assert.equal(received.canExport, false);
    assert.equal(received.canExportSelected, false);
    assert.equal(button(tools, 'CSV 내보내기').disabled, true);
    await f.render(grid({ error: '실패' }));
    assert.equal(received.hasError, true);
    assert.equal(button(tools, '선택한 행 내보내기').disabled, true);
  } finally { await f.dispose(); }
});

test('empty slot distinguishes no rows and no matches, preserving retry and a single live status', async () => {
  const f = fixture();
  let retries = 0;
  function Empty({ message, reason, onReset }) {
    return h('section', { 'data-reason': reason }, message, onReset && h('button', { onClick: onReset }, '다시 찾기'));
  }
  const grid = extra => h(DataGrid, { ...props, emptyMessage: '미등록', slots: { emptyState: Empty }, ...extra });
  try {
    await f.render(grid({ rows: [] }));
    assert.equal(f.node.querySelector('[data-reason=empty]').textContent, '미등록');
    assert.equal(f.node.querySelectorAll('[role=status]').length, 1);
    await f.render(grid({ query: '없는 항목' }));
    assert.ok(button(f.node.querySelector('[data-reason=noResults]'), '다시 찾기'));
    await f.render(grid({ loading: true }));
    assert.equal(f.node.querySelector('[data-reason]'), null);
    await f.render(grid({ error: '오류', onRetry: () => retries++ }));
    assert.equal(f.node.querySelector('[data-reason]'), null);
    await click(button(f.node, '다시 시도'));
    assert.equal(retries, 1);
    await f.render(grid({ rows: [], slots: { emptyState: null, toolbar: null, pagination: null } }));
    assert.equal(f.node.querySelector('input[type=search], nav, [data-reason]'), null);
    assert.equal(f.node.querySelectorAll('[role=status]').length, 1);
    assert.equal(f.node.querySelector('[role=status]').textContent, '미등록');
  } finally { await f.dispose(); }
});

test('custom empty state resets controlled and uncontrolled conditions once and restores focus', async () => {
  for (const controlled of [true, false]) {
    const f = fixture(), queries = [], filters = [];
    function Empty({ onReset }) { return h('button', { onClick: onReset }, '조건 지우기'); }
    function Owner() {
      const [query, setQuery] = React.useState('없는 이름');
      const [filter, setFilter] = React.useState({ name: 'Beta' });
      return h(DataGrid, {
        ...props, columns: [{ ...columns[0], filter: 'text' }, columns[1]], slots: { emptyState: Empty },
        ...(controlled ? { query, filters: filter } : { defaultQuery: query, defaultFilters: filter }),
        onQueryChange: value => { queries.push(value); setQuery(value); },
        onFiltersChange: value => { filters.push(value); setFilter(value); },
      });
    }
    try {
      await f.render(h(Owner));
      const clear = button(f.node, '조건 지우기');
      await act(async () => clear.focus());
      await click(clear);
      assert.deepEqual(queries, ['']);
      assert.deepEqual(filters, [{}]);
      assert.equal(clear.isConnected, false);
      assert.equal(document.activeElement, f.node.querySelector('input[type=search]'));
      assert.deepEqual(names(f.node), rows.map(row => row.name));
      assert.equal(f.node.querySelectorAll('[role=status]').length, 1);
    } finally { await f.dispose(); }
  }
});

test('replacement page navigation respects bounds, edit refusal, disabled pagination and footer priority', async () => {
  const f = fixture(), calls = [];
  let nav;
  function Pages(context) {
    nav = context;
    return h('nav', { 'aria-label': context.label }, h('button', {
      disabled: !context.canNext, onClick: () => context.onPageChange(context.page + 1),
    }, '더 보기'));
  }
  const grid = extra => h(DataGrid, {
    ...props, columns: [{ ...columns[0], editable: true }, columns[1]], defaultPageSize: 2,
    onCellEdit() {}, onPageChange: page => calls.push(page), slots: { pagination: Pages }, ...extra,
  });
  try {
    await f.render(grid());
    assert.equal(nav.page, 1);
    assert.equal(nav.pageCount, 2);
    assert.equal(nav.canPrevious, false);
    assert.ok(f.node.querySelector('[role=combobox]'), 'page size remains available');
    for (const page of [-1, 0, 1, 1.2, 3, NaN]) await act(async () => nav.onPageChange(page));
    assert.deepEqual(calls, []);
    await click(button(f.node, 'Alpha 이름 편집'));
    const editor = control(f.node, '이름');
    await input(editor, '미저장');
    await click(button(f.node, '더 보기'));
    assert.deepEqual(calls, []);
    assert.equal(document.activeElement, editor);
    await key(editor, 'Escape');
    await click(button(f.node, '더 보기'));
    assert.deepEqual(calls, [2]);
    assert.equal(nav.canPrevious, true);
    assert.equal(nav.canNext, false);
    for (const extra of [{ footer: '합계' }, { footer: null }, { pagination: false }, { virtualized: true },
      { slots: { pagination: null } }, { loading: true }, { error: '실패' }]) {
      await f.render(grid(extra));
      assert.equal(f.node.querySelector('nav'), null);
      assert.equal(f.node.querySelectorAll('[role=status]').length, 1);
    }
    await f.render(grid({ virtualized: true, pagination: true }));
    assert.ok(button(f.node, '더 보기'));
  } finally { await f.dispose(); }
});

test('conditional formatting preserves cell output, numeric sorting and raw exports', async () => {
  const f = fixture(), originalPicker = window.showSaveFilePicker;
  let csv;
  const amount = {
    ...columns[1],
    cell: row => row.amount === null ? '미집계' : row.amount + '개',
    conditionalFormat: row => row.amount === null ? null : row.amount < 10
      ? {tone:'warning', label:'부족'} : {tone:'success', label:'충분'},
  };
  try {
    window.showSaveFilePicker = async () => ({createWritable:async () => ({
      write:async blob => {csv = await blob.text();}, close:async () => {},
    })});
    await f.render(h(DataGrid, {...props, exportable:true, columns:[columns[0],amount]}));
    assert.equal(f.node.querySelector('tbody .idsChip-success').textContent, '10개 · 충분');
    assert.equal(f.node.querySelectorAll('tbody .idsChip-warning svg[aria-hidden="true"]').length, 2);
    await click(button(f.node, '금액'));
    assert.deepEqual(names(f.node), ['Beta','Delta','Alpha','Gamma']);
    assert.equal(f.node.querySelector('tbody tr:last-child td:last-child').textContent.trim(), '미집계');
    await click(button(f.node, 'CSV 내보내기'));
    assert.deepEqual(csv.trimEnd().split('\r\n').slice(1), ['Beta,2','Delta,2','Alpha,10','Gamma,']);
    await f.render(h(DataGrid, {...props, columns:[columns[0],{...amount, conditionalFormat:() => undefined}]}));
    assert.equal(f.node.querySelectorAll('tbody .idsChip-root').length, 0);
  } finally {
    window.showSaveFilePicker = originalPicker;
    await f.dispose();
  }
});
