import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';

const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','Node','Event','MouseEvent','KeyboardEvent'])Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
// jsdom has no DataTransfer constructor. Back it with a real FileList so input.files and FormData see the files.
const {implForWrapper}=createRequire(import.meta.url)('jsdom/lib/generated/idl/webidl2js-api.js');
class DataTransfer{
  constructor(){const holder=document.createElement('input');holder.type='file';this.files=holder.files;this.items={add:file=>{implForWrapper(this.files).push(implForWrapper(file));}};}
}
Object.defineProperty(globalThis,'DataTransfer',{configurable:true,value:DataTransfer});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');
const {createRoot}=await import('react-dom/client');
const {FileUpload,LocaleProvider}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

/** A file of exactly `bytes` bytes. The same name, size and lastModified is the same file to append. */
const sized=(name,bytes,lastModified=1)=>new dom.window.File(['x'.repeat(bytes)],name,{type:'application/pdf',lastModified});
const text=name=>new dom.window.File(['text'],name,{type:'text/plain'});
const TOO_MANY='파일 개수가 허용 범위(최대 3개)를 초과합니다.';
const TOO_LARGE_TOTAL='파일 크기 합계가 허용 범위(최대 1,000 B)를 초과합니다.';
const limits={multiple:true,maxFiles:3,maxTotalSizeBytes:1000};
function fixture(){
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  return{node,
    get input(){return node.querySelector('input[type="file"]');},
    get form(){return node.querySelector('form');},
    async render(element){await act(async()=>root.render(element));},
    async dispose(){await act(async()=>root.unmount());node.remove();}};
}
const inForm=props=>h('form',null,h(FileUpload,{label:'증빙 자료',name:'evidence',...props}));
/** Owns the controlled files like an app would. */
function Owner({initial=[],log,...props}){
  const [files,setFiles]=React.useState(initial);
  Owner.set=setFiles;
  return h('form',null,h(FileUpload,{label:'증빙 자료',name:'evidence',...props,files,onFilesChange:next=>{log?.push(next.map(file=>file.name));setFiles(next);}}));
}
async function choose(input,files){
  const transfer=new DataTransfer();files.forEach(file=>transfer.items.add(file));
  input.files=transfer.files;
  await act(async()=>input.dispatchEvent(new Event('change',{bubbles:true})));
}
async function drop(node,files){
  const event=new Event('drop',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'dataTransfer',{value:{files,types:['Files']}});
  await act(async()=>node.querySelector('.idsFileUpload-dropzone').dispatchEvent(event));
}
async function reset(form){await act(async()=>{form.reset();await Promise.resolve();});}
const remove=async(node,name)=>act(async()=>node.querySelector(`button[aria-label="${name} 제거"]`).click());
const listed=node=>[...node.querySelectorAll('.idsFileUpload-fileName')].map(element=>element.textContent);
const selected=input=>Array.from(input.files).map(file=>file.name);
const submitted=form=>new dom.window.FormData(form).getAll('evidence').map(file=>file.name).filter(Boolean);
const alertText=node=>node.querySelector('[role="alert"]')?.textContent??'';
const usage=node=>node.querySelector('.idsFileUpload-usage')?.textContent??null;
const description=input=>(input.getAttribute('aria-describedby')||'').split(' ').filter(Boolean).map(id=>document.getElementById(id).textContent);
/** The screen list, input.files, FormData and the last callback value describe one selection. */
function assertSelection(f,names,log){
  assert.deepEqual(listed(f.node),names);
  assert.deepEqual(selected(f.input),names);
  assert.deepEqual(submitted(f.form),names);
  if(log)assert.deepEqual(log.at(-1)??[],names);
}

test('three files of 1,000 bytes in total are accepted and the usage is shown and described',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...limits,helperText:'최대 3개, 합계 1,000바이트',onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:(...args)=>errors.push(args)}));
    assert.equal(usage(f.node),'0/3개 · 0 B/1,000 B');
    assert.deepEqual(description(f.input),['0/3개 · 0 B/1,000 B','최대 3개, 합계 1,000바이트']);
    await choose(f.input,[sized('a.pdf',400),sized('b.pdf',300),sized('c.pdf',300)]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],changes);
    assert.equal(usage(f.node),'3/3개 · 1,000 B/1,000 B');
    assert.deepEqual(description(f.input),['3/3개 · 1,000 B/1,000 B','최대 3개, 합계 1,000바이트']);
    assert.deepEqual(errors,[]);
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('a fourth file or a 1,001st byte is rejected with its reason for the dialog and drops, and clear calls each callback once',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...limits,onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:(...args)=>errors.push(args)}));
    await choose(f.input,[sized('a.pdf',1),sized('b.pdf',1)]);
    await choose(f.input,['a','b','c','d'].map(name=>sized(`${name}.pdf`,10)));
    assert.deepEqual(errors,[[TOO_MANY]],'onInvalidFiles receives only the message');
    assert.equal(changes.length,2,'one onFilesChange([]) for the rejection');
    assertSelection(f,[],changes);
    assert.equal(alertText(f.node),TOO_MANY);
    assert.equal(f.input.getAttribute('aria-invalid'),'true');
    assert.equal(f.input.checkValidity(),false);
    assert.equal(usage(f.node),'0/3개 · 0 B/1,000 B');

    await drop(f.node,[sized('big.pdf',600),sized('bigger.pdf',401)]);
    assert.deepEqual(errors.at(-1),[TOO_LARGE_TOTAL]);
    assert.equal(errors.length,2);
    assert.equal(changes.length,3);
    assertSelection(f,[],changes);
    assert.equal(alertText(f.node),TOO_LARGE_TOTAL);

    await drop(f.node,[sized('big.pdf',600),sized('fits.pdf',400)]);
    assertSelection(f,['big.pdf','fits.pdf'],changes);
    assert.equal(alertText(f.node),'');
    assert.equal(f.input.checkValidity(),true);
    assert.equal(usage(f.node),'2/3개 · 1,000 B/1,000 B');
  }finally{await f.dispose();}
});

test('accept and maxSizeBytes are still checked first, then the count and the total',async()=>{
  const f=fixture(),errors=[];
  try{
    await f.render(inForm({...limits,accept:'application/pdf',maxSizeBytes:500,invalidFileBehavior:'keep',onInvalidFiles:message=>errors.push(message)}));
    const five=['a','b','c','d','e'].map(name=>sized(`${name}.pdf`,10));
    await choose(f.input,[...five,text('note.txt')]);
    await choose(f.input,[...five,sized('huge.pdf',501)]);
    await choose(f.input,[...five,sized('f.pdf',10)]);
    await choose(f.input,[sized('a.pdf',500),sized('b.pdf',500),sized('c.pdf',1)]);
    assert.deepEqual(errors,['지원하지 않는 파일 형식입니다.','파일 크기가 허용 범위를 초과합니다.',TOO_MANY,TOO_LARGE_TOTAL]);
    assertSelection(f,[]);
  }finally{await f.dispose();}
});

test('a single limit works alone and shows only its usage',async()=>{
  const f=fixture(),errors=[];
  try{
    await f.render(inForm({multiple:true,maxFiles:2,onInvalidFiles:message=>errors.push(message)}));
    assert.equal(usage(f.node),'0/2개');
    await choose(f.input,[sized('a.pdf',5000),sized('b.pdf',5000)]);
    assertSelection(f,['a.pdf','b.pdf']);
    assert.equal(usage(f.node),'2/2개');
    await choose(f.input,[sized('a.pdf',1),sized('b.pdf',1),sized('c.pdf',1)]);
    assert.deepEqual(errors,['파일 개수가 허용 범위(최대 2개)를 초과합니다.']);
  }finally{await f.dispose();}
  const g=fixture(),totals=[];
  try{
    await g.render(inForm({multiple:true,maxTotalSizeBytes:1000,onInvalidFiles:message=>totals.push(message)}));
    assert.equal(usage(g.node),'0 B/1,000 B');
    await choose(g.input,['a','b','c','d','e'].map(name=>sized(`${name}.pdf`,200)));
    assertSelection(g,['a.pdf','b.pdf','c.pdf','d.pdf','e.pdf']);
    assert.equal(usage(g.node),'1,000 B/1,000 B');
    await choose(g.input,[sized('one.pdf',1001)]);
    assert.deepEqual(totals,[TOO_LARGE_TOTAL]);
  }finally{await g.dispose();}
});

test('append counts the listed files after duplicates: re-picks and cancels add nothing, keep preserves the list and removal frees room',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...limits,append:true,invalidFileBehavior:'keep',onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:message=>errors.push(message)}));
    await choose(f.input,[sized('a.pdf',400),sized('b.pdf',300)]);
    assert.equal(usage(f.node),'2/3개 · 700 B/1,000 B');
    await choose(f.input,[sized('a.pdf',400)]);
    await choose(f.input,[]);
    assert.equal(changes.length,1,'a duplicate pick and a cancelled dialog change nothing');
    assert.equal(usage(f.node),'2/3개 · 700 B/1,000 B');
    assertSelection(f,['a.pdf','b.pdf'],changes);

    await drop(f.node,[sized('c.pdf',300)]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],changes);
    assert.equal(usage(f.node),'3/3개 · 1,000 B/1,000 B');
    // At the limit, picking a listed file again is neither a change nor an error.
    await choose(f.input,[sized('c.pdf',300)]);
    assert.deepEqual(errors,[]);
    assert.equal(changes.length,2);

    // The duplicate is skipped, but the new file would be a fourth one.
    await choose(f.input,[sized('a.pdf',400),sized('d.pdf',1)]);
    assert.deepEqual(errors,[TOO_MANY]);
    assert.equal(changes.length,2,'keep does not call onFilesChange');
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],changes);
    assert.equal(alertText(f.node),`${TOO_MANY} 기존 파일 3개를 유지합니다.`);
    assert.equal(f.input.checkValidity(),true,'the kept files remain a valid value');

    await remove(f.node,'b.pdf');
    assertSelection(f,['a.pdf','c.pdf'],changes);
    assert.equal(usage(f.node),'2/3개 · 700 B/1,000 B');
    await drop(f.node,[sized('d.pdf',301)]);
    assert.deepEqual(errors.at(-1),TOO_LARGE_TOTAL);
    assertSelection(f,['a.pdf','c.pdf'],changes);
    await drop(f.node,[sized('d.pdf',300)]);
    assertSelection(f,['a.pdf','c.pdf','d.pdf'],changes);
    assert.equal(usage(f.node),'3/3개 · 1,000 B/1,000 B');
    assert.equal(errors.length,2);

    await reset(f.form);
    assertSelection(f,[]);
    assert.equal(usage(f.node),'0/3개 · 0 B/1,000 B');
  }finally{await f.dispose();}
});

test('append with clear empties the accumulated files when a limit is exceeded, as for an invalid file',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...limits,append:true,onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:message=>errors.push(message)}));
    await choose(f.input,[sized('a.pdf',400),sized('b.pdf',400)]);
    await drop(f.node,[sized('c.pdf',201)]);
    assert.deepEqual(errors,[TOO_LARGE_TOTAL]);
    assert.deepEqual(changes,[['a.pdf','b.pdf'],[]]);
    assertSelection(f,[],changes);
    assert.equal(f.input.checkValidity(),false);
    assert.equal(usage(f.node),'0/3개 · 0 B/1,000 B');
    await choose(f.input,[]);
    assert.equal(f.input.checkValidity(),false,'a cancelled dialog keeps the clear error');
    await choose(f.input,[sized('c.pdf',201)]);
    assertSelection(f,['c.pdf'],changes);
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('replacing with keep checks only the new files and restores the previous list and input.files when they exceed a limit',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...limits,invalidFileBehavior:'keep',onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:message=>errors.push(message)}));
    await choose(f.input,[sized('a.pdf',500),sized('b.pdf',500)]);
    await choose(f.input,[sized('c.pdf',600),sized('d.pdf',500)]);
    assert.deepEqual(errors,[TOO_LARGE_TOTAL]);
    assert.equal(changes.length,1);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.equal(usage(f.node),'2/3개 · 1,000 B/1,000 B');
    // Replacing does not add to the listed files, so a full list can be swapped.
    await choose(f.input,[sized('c.pdf',1000)]);
    assertSelection(f,['c.pdf'],changes);
    assert.equal(usage(f.node),'1/3개 · 1,000 B/1,000 B');
    assert.equal(alertText(f.node),'');
  }finally{await f.dispose();}
});

test('controlled files keep the list, input.files, FormData and usage aligned through rejection, clearing and reset',async()=>{
  const f=fixture(),log=[],errors=[];
  try{
    await f.render(h(Owner,{multiple:true,append:true,maxFiles:2,maxTotalSizeBytes:1000,invalidFileBehavior:'keep',initial:[sized('a.pdf',100)],log,onInvalidFiles:message=>errors.push(message)}));
    assert.equal(usage(f.node),'1/2개 · 100 B/1,000 B');
    await choose(f.input,[sized('b.pdf',100)]);
    assertSelection(f,['a.pdf','b.pdf'],log);
    assert.equal(usage(f.node),'2/2개 · 200 B/1,000 B');
    await drop(f.node,[sized('c.pdf',100)]);
    assert.deepEqual(errors,['파일 개수가 허용 범위(최대 2개)를 초과합니다.']);
    assert.equal(log.length,1);
    assertSelection(f,['a.pdf','b.pdf'],log);
    // The app uploads the files and clears the field.
    await act(async()=>Owner.set([]));
    assertSelection(f,[]);
    assert.equal(usage(f.node),'0/2개 · 0 B/1,000 B');
    assert.equal(alertText(f.node),'');
    await choose(f.input,[sized('d.pdf',500),sized('e.pdf',500)]);
    assertSelection(f,['d.pdf','e.pdf'],log);
    assert.equal(usage(f.node),'2/2개 · 1,000 B/1,000 B');
    await reset(f.form);
    assert.deepEqual(log.at(-1),[]);
    assertSelection(f,[],log);
    assert.equal(usage(f.node),'0/2개 · 0 B/1,000 B');
  }finally{await f.dispose();}
});

test('without limits no usage is rendered, described or passed to the input',async()=>{
  const f=fixture();
  try{
    await f.render(inForm({multiple:true}));
    assert.equal(usage(f.node),null);
    assert.equal(f.input.hasAttribute('aria-describedby'),false);
    await choose(f.input,['a','b','c','d','e'].map(name=>sized(`${name}.pdf`,1000)));
    assertSelection(f,['a.pdf','b.pdf','c.pdf','d.pdf','e.pdf']);
    assert.equal(usage(f.node),null);
    await f.render(inForm({multiple:true,maxFiles:3,maxTotalSizeBytes:1000}));
    for(const name of ['maxfiles','maxtotalsizebytes'])assert.equal(f.input.hasAttribute(name),false,name);
  }finally{await f.dispose();}
});

test('usage and limit messages follow LocaleProvider with 1,024-based units',async()=>{
  const f=fixture(),errors=[];
  try{
    await f.render(h(LocaleProvider,{locale:'en'},h('form',null,h(FileUpload,{multiple:true,maxFiles:1,maxTotalSizeBytes:2048,onInvalidFiles:message=>errors.push(message)}))));
    assert.equal(usage(f.node),'0/1 file · 0 B/2 KB');
    await choose(f.input,[sized('a.pdf',1),sized('b.pdf',1)]);
    await choose(f.input,[sized('c.pdf',3000)]);
    assert.deepEqual(errors,['You can attach up to 1 file.','The files add up to more than 2 KB.']);
    await choose(f.input,[sized('d.pdf',1536)]);
    assert.equal(usage(f.node),'1/1 file · 1.5 KB/2 KB');
  }finally{await f.dispose();}
  const g=fixture();
  try{
    await g.render(inForm({maxTotalSizeBytes:20*1024*1024}));
    assert.equal(usage(g.node),'0 B/20 MB');
  }finally{await g.dispose();}
});
