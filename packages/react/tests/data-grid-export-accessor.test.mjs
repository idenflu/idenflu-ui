import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';

// #186: files may store another value than the table sorts, filters and shows.
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');
const {createRoot}=await import('react-dom/client');
const {DataGrid,createDataGridCsv,createDataGridXlsx}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

const names={A:'사용',I:'중지',X:'삭제'};
const rows=[
  {id:'1',name:'프린터',status:'I',amount:0},
  {id:'2',name:'스캐너',status:'A',amount:-1500},
  {id:'3',name:'복합기',status:'X',amount:null},
];
const columns=[
  {id:'name',header:'장비',accessor:row=>row.name},
  {id:'status',header:'상태',accessor:row=>row.status,cell:row=>names[row.status],exportAccessor:row=>names[row.status],filter:'select',filterOptions:Object.entries(names).map(([value,label])=>({value,label}))},
  {id:'amount',header:'금액',accessor:row=>row.amount,exportAccessor:row=>row.amount},
  {id:'action',header:'작업',accessor:()=>'',exportable:false,cell:()=>h('button',{type:'button'},'열기')},
];

const lines=csv=>csv.replace(/^\uFEFF/,'').trimEnd().split('\r\n');
/** Cell text or numbers of the sheet, read from the stored worksheet part. */
function sheet(bytes){
  const xml=new TextDecoder().decode(bytes).match(/<sheetData>[\s\S]*<\/sheetData>/)[0];
  return [...new dom.window.DOMParser().parseFromString(xml,'application/xml').getElementsByTagName('row')].map(row=>[...row.getElementsByTagName('c')].map(cell=>cell.getAttribute('t')==='n'?Number(cell.textContent):cell.textContent));
}

test('CSV and Excel store the export value, keep blanks, zero and negatives, and skip excluded columns',()=>{
  const expected=[['장비','상태','금액'],['프린터','중지',0],['스캐너','사용',-1500],['복합기','삭제','']];
  assert.deepEqual(lines(createDataGridCsv({rows,columns})),expected.map(row=>row.join(',')));
  assert.deepEqual(sheet(createDataGridXlsx({rows,columns})),expected);
});

test('an export value that is missing stays blank instead of falling back to the raw value',()=>{
  const missing=[{header:'상태',accessor:()=>'A',exportAccessor:row=>row},{header:'원본',accessor:row=>row}];
  assert.deepEqual(lines(createDataGridCsv({rows:[null,undefined,''],columns:missing})),['상태,원본',',',',',',']);
  assert.deepEqual(sheet(createDataGridXlsx({rows:[null,undefined,''],columns:missing})),[['상태','원본'],['',''],['',''],['','']]);
});

test('formula-like export values stay text in both formats',()=>{
  const formula=[{header:'이름',accessor:()=>'안전한 값',exportAccessor:()=>'=1+1'}];
  assert.deepEqual(lines(createDataGridCsv({rows:[{}],columns:formula})),['이름',"'=1+1"]);
  const xlsx=createDataGridXlsx({rows:[{}],columns:formula});
  assert.deepEqual(sheet(xlsx),[['이름'],['=1+1']]);
  assert.doesNotMatch(new TextDecoder().decode(xlsx),/<f>/);
});

function fixture(props){
  const node=document.createElement('div');document.body.append(node);
  const root=createRoot(node),files=[];
  dom.window.showSaveFilePicker=async({suggestedName})=>({createWritable:async()=>({write:async blob=>files.push({name:suggestedName,bytes:new Uint8Array(await blob.arrayBuffer())}),close:async()=>{},abort:async()=>{}})});
  return {node,files,render:next=>act(async()=>root.render(h(DataGrid,{label:'장비 목록',rows,columns,getRowId:row=>row.id,exportable:true,exportFormats:['csv','xlsx'],...props,...next}))),async dispose(){delete dom.window.showSaveFilePicker;await act(async()=>root.unmount());node.remove();}};
}
const button=(node,name)=>[...node.querySelectorAll('button')].find(element=>element.getAttribute('aria-label')===name);
const click=async element=>{assert.ok(element,'expected a control');await act(async()=>{element.click();await new Promise(resolve=>setTimeout(resolve,20));});};
const bodyText=node=>[...node.querySelectorAll('tbody tr')].map(row=>[...row.querySelectorAll('td')].slice(1).map(cell=>cell.textContent));

test('the grid shows, sorts and filters raw values while exports use the file values',async()=>{
  const f=fixture({selectable:true,selectedRowIds:['1','2','3']});
  try{
    // Raw codes sort A, I, X. Their names would sort 사용, 삭제, 중지.
    await f.render({sort:{columnId:'status',direction:'asc'}});
    assert.deepEqual(bodyText(f.node).map(row=>row[1]),['사용','중지','삭제']);
    await f.render({sort:null,filters:{status:'I'}});
    assert.deepEqual(bodyText(f.node).map(row=>row[0]),['프린터'],'the filter compares the raw value');
    await f.render({sort:null,filters:{}});
    // Every row is selected in its original order, so both exports hold the same content.
    for(const format of ['CSV','Excel']){
      f.files.length=0;
      await click(button(f.node,`${format} 내보내기`));
      await click(button(f.node,format==='Excel'?'선택한 행 Excel 내보내기':'선택한 행 내보내기'));
      assert.equal(f.files.length,2);
      assert.deepEqual(f.files[0].bytes,f.files[1].bytes);
      const expected=[['장비','상태','금액'],['프린터','중지',0],['스캐너','사용',-1500],['복합기','삭제','']];
      if(format==='CSV')assert.deepEqual(lines(new TextDecoder().decode(f.files[0].bytes)),expected.map(row=>row.join(',')));
      else assert.deepEqual(sheet(f.files[0].bytes),expected);
    }
  }finally{await f.dispose();}
});

test('hidden columns are stored in screen order only when every column is requested',async()=>{
  const wide=[{id:'memo',header:'메모',accessor:row=>`메모 ${row.id}`},...columns.slice(0,1).map(column=>({...column,pinned:'start'})),...columns.slice(1)];
  const f=fixture({columns:wide,selectable:true,selectedRowIds:['2'],hiddenColumnIds:['memo','amount']});
  const saved=async name=>{f.files.length=0;await click(button(f.node,name));const [{name:file,bytes}]=f.files;return file.endsWith('.csv')?lines(new TextDecoder().decode(bytes)):sheet(bytes).map(row=>row.join(','));};
  try{
    await f.render();
    assert.deepEqual((await saved('CSV 내보내기'))[0],'장비,상태');
    await f.render({exportColumns:'all'});
    // The pinned column leads, as it does on screen. The excluded action column stays out.
    for(const name of ['CSV 내보내기','Excel 내보내기'])assert.deepEqual(await saved(name),['장비,메모,상태,금액','프린터,메모 1,중지,0','스캐너,메모 2,사용,-1500','복합기,메모 3,삭제,']);
    for(const name of ['선택한 행 내보내기','선택한 행 Excel 내보내기'])assert.deepEqual(await saved(name),['장비,메모,상태,금액','스캐너,메모 2,사용,-1500']);
    await f.render({exportColumns:'all',hiddenColumnIds:['memo','name','status','amount']});
    assert.equal(button(f.node,'CSV 내보내기').disabled,false,'hidden columns can still be exported while only the action column shows');
    await f.render({exportColumns:'visible',hiddenColumnIds:['memo','name','status','amount']});
    assert.equal(button(f.node,'CSV 내보내기').disabled,true);
  }finally{await f.dispose();}
});

test('export buttons are disabled while only excluded columns are visible',async()=>{
  const f=fixture({selectable:true,selectedRowIds:['1']});
  const buttons=()=>['CSV 내보내기','Excel 내보내기','선택한 행 내보내기','선택한 행 Excel 내보내기'].map(name=>button(f.node,name).disabled);
  try{
    await f.render();
    assert.deepEqual(buttons(),[false,false,false,false]);
    await f.render({hiddenColumnIds:['name','status','amount']});
    assert.deepEqual(buttons(),[true,true,true,true]);
  }finally{await f.dispose();}
});
