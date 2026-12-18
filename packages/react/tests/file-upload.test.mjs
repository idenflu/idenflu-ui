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
const {FileUpload}=await import('../dist/index.js');
const {act,createElement:h}=React;
after(()=>dom.window.close());

const pdf=name=>new dom.window.File(['%PDF'],name,{type:'application/pdf'});
const text=name=>new dom.window.File(['text'],name,{type:'text/plain'});
const large=name=>new dom.window.File(['0123456789'],name,{type:'application/pdf'});
const accept={accept:'application/pdf',maxSizeBytes:8};
function fixture(){
  const node=document.createElement('div');document.body.append(node);const root=createRoot(node);
  return{node,
    get input(){return node.querySelector('input[type="file"]');},
    get form(){return node.querySelector('form');},
    async render(element){await act(async()=>root.render(element));},
    async dispose(){await act(async()=>root.unmount());node.remove();}};
}
const inForm=props=>h('form',null,h(FileUpload,{label:'첨부',name:'attachments',...props}));
/** Owns the controlled files like an app would, optionally ignoring changes. */
function Owner({initial=[],ignore=false,log,...props}){
  const [files,setFiles]=React.useState(initial);
  Owner.set=setFiles;
  return h('form',null,h(FileUpload,{label:'첨부',name:'attachments',...props,files,onFilesChange:next=>{log?.push(next.map(file=>file.name));if(!ignore)setFiles(next);}}));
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
const listed=node=>[...node.querySelectorAll('.idsFileUpload-fileName')].map(element=>element.textContent);
const selected=input=>Array.from(input.files).map(file=>file.name);
const submitted=form=>new dom.window.FormData(form).getAll('attachments').map(file=>file.name).filter(Boolean);
const alertText=node=>node.querySelector('[role="alert"]')?.textContent??'';
/** The screen list, input.files, FormData and the last callback value describe one selection. */
function assertSelection(f,names,log){
  assert.deepEqual(listed(f.node),names);
  assert.deepEqual(selected(f.input),names);
  assert.deepEqual(submitted(f.form),names);
  if(log)assert.deepEqual(log.at(-1)??[],names);
}

test('default clear behavior and single-argument callbacks are unchanged for dialog and drop',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...accept,multiple:true,onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:(...args)=>errors.push(args)}));
    await choose(f.input,[pdf('a.pdf'),pdf('b.pdf')]);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    await drop(f.node,[text('note.txt')]);
    assert.deepEqual(errors,[['지원하지 않는 파일 형식입니다.']]);
    assertSelection(f,[],changes);
    assert.equal(f.input.getAttribute('aria-invalid'),'true');
    assert.equal(f.input.checkValidity(),false);
    assert.equal(alertText(f.node),'지원하지 않는 파일 형식입니다.');
    await choose(f.input,[pdf('a.pdf'),large('big.pdf')]);
    assert.deepEqual(errors.at(-1),['파일 크기가 허용 범위를 초과합니다.']);
    assertSelection(f,[],changes);
    await choose(f.input,[pdf('retry.pdf')]);
    assertSelection(f,['retry.pdf'],changes);
    assert.equal(f.input.hasAttribute('aria-invalid'),false);
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('uncontrolled form reset clears the list and input without calling onFilesChange',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render(inForm({...accept,multiple:true,onFilesChange:files=>changes.push(files.map(file=>file.name))}));
    await choose(f.input,[pdf('a.pdf')]);
    await drop(f.node,[text('bad.txt')]);
    assert.equal(changes.length,2);
    await choose(f.input,[pdf('b.pdf')]);
    await reset(f.form);
    assert.equal(changes.length,3,'reset keeps the existing silent callback contract');
    assertSelection(f,[]);
    assert.equal(alertText(f.node),'');
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('keep rejects a mixed or oversized selection from the dialog and drop and preserves the previous valid files',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...accept,multiple:true,invalidFileBehavior:'keep',onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:(...args)=>errors.push(args)}));
    await choose(f.input,[pdf('a.pdf'),pdf('b.pdf')]);
    await choose(f.input,[pdf('c.pdf'),text('note.txt')]);
    assert.deepEqual(errors,[['지원하지 않는 파일 형식입니다.']]);
    assert.equal(changes.length,1,'a rejected selection does not change the value');
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.equal(alertText(f.node),'지원하지 않는 파일 형식입니다. 기존 파일 2개를 유지합니다.');
    assert.equal(f.input.getAttribute('aria-describedby'),f.node.querySelector('[role="alert"]').id);
    assert.equal(f.input.hasAttribute('aria-invalid'),false,'the kept files remain a valid value');
    assert.equal(f.input.checkValidity(),true);
    await drop(f.node,[large('big.pdf')]);
    assert.deepEqual(errors.at(-1),['파일 크기가 허용 범위를 초과합니다.']);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.match(alertText(f.node),/크기.*기존 파일 2개를 유지합니다/);
    await drop(f.node,[pdf('c.pdf')]);
    assertSelection(f,['c.pdf'],changes);
    assert.equal(alertText(f.node),'');
  }finally{await f.dispose();}
});

test('keep with no previous files reports the error and leaves required validation to the empty value',async()=>{
  const f=fixture();
  try{
    await f.render(inForm({...accept,required:true,invalidFileBehavior:'keep'}));
    await choose(f.input,[text('note.txt')]);
    assertSelection(f,[]);
    assert.equal(alertText(f.node),'지원하지 않는 파일 형식입니다.');
    assert.equal(f.input.validity.customError,false);
    assert.equal(f.input.validity.valueMissing,true);
    await choose(f.input,[pdf('a.pdf')]);
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('individual removal keeps every view of the selection aligned and returns focus to the input',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render(inForm({...accept,multiple:true,invalidFileBehavior:'keep',onFilesChange:files=>changes.push(files.map(file=>file.name))}));
    await choose(f.input,[pdf('a.pdf'),pdf('b.pdf'),pdf('c.pdf')]);
    await drop(f.node,[text('bad.txt')]);
    await act(async()=>f.node.querySelector('button[aria-label="b.pdf 제거"]').click());
    assertSelection(f,['a.pdf','c.pdf'],changes);
    assert.equal(alertText(f.node),'','removal replaces the rejection notice');
    assert.equal(document.activeElement,f.input);
  }finally{await f.dispose();}
});

test('controlled files sync input.files, clear after an upload and drop a stale keep notice and validity',async()=>{
  const f=fixture(),log=[];
  try{
    await f.render(h(Owner,{...accept,multiple:true,required:true,invalidFileBehavior:'keep',initial:[pdf('a.pdf'),pdf('b.pdf')],log}));
    assertSelection(f,['a.pdf','b.pdf']);
    await choose(f.input,[text('note.txt')]);
    assert.match(alertText(f.node),/기존 파일 2개를 유지합니다/);
    assertSelection(f,['a.pdf','b.pdf']);
    // The app uploads the kept files and clears the field.
    await act(async()=>Owner.set([]));
    assertSelection(f,[]);
    assert.equal(alertText(f.node),'');
    assert.equal(f.input.validity.customError,false);
    assert.equal(f.input.validity.valueMissing,true);
    await choose(f.input,[pdf('c.pdf')]);
    assertSelection(f,['c.pdf'],log);
    assert.equal(f.input.checkValidity(),true);
  }finally{await f.dispose();}
});

test('controlled clear errors persist after the owner applies [] and leave when the owner supplies new files',async()=>{
  const f=fixture(),log=[];
  try{
    await f.render(h(Owner,{...accept,initial:[pdf('a.pdf')],log}));
    await choose(f.input,[text('note.txt')]);
    assert.deepEqual(log,[[]]);
    assertSelection(f,[]);
    assert.equal(alertText(f.node),'지원하지 않는 파일 형식입니다.');
    assert.equal(f.input.validity.customError,true);
    await act(async()=>Owner.set([pdf('server.pdf')]));
    assertSelection(f,['server.pdf']);
    assert.equal(alertText(f.node),'');
    assert.equal(f.input.validity.customError,false);
  }finally{await f.dispose();}
});

test('a controlled owner decides the value: ignored changes are reverted and form reset requests []',async()=>{
  const f=fixture(),log=[];
  try{
    await f.render(h(Owner,{...accept,multiple:true,ignore:true,initial:[pdf('a.pdf')],log}));
    await choose(f.input,[pdf('b.pdf')]);
    assert.deepEqual(log,[['b.pdf']]);
    assertSelection(f,['a.pdf']);
    await act(async()=>f.node.querySelector('button[aria-label="a.pdf 제거"]').click());
    assert.deepEqual(log.at(-1),[]);
    assertSelection(f,['a.pdf']);
    await reset(f.form);
    assert.deepEqual(log.at(-1),[]);
    assert.equal(log.length,3);
    assertSelection(f,['a.pdf'],null);
  }finally{await f.dispose();}
  const g=fixture(),applied=[];
  try{
    await g.render(h(Owner,{...accept,initial:[pdf('a.pdf')],log:applied}));
    await reset(g.form);
    assert.deepEqual(applied,[[]]);
    assertSelection(g,[]);
  }finally{await g.dispose();}
});

test('disabled fields ignore drops and removal and are excluded from FormData',async()=>{
  const f=fixture(),log=[];
  try{
    await f.render(h(Owner,{...accept,disabled:true,initial:[pdf('a.pdf')],log}));
    await drop(f.node,[pdf('b.pdf')]);
    const remove=f.node.querySelector('button[aria-label="a.pdf 제거"]');
    assert.equal(remove.disabled,true);
    await act(async()=>remove.click());
    assert.deepEqual(log,[]);
    assert.deepEqual(listed(f.node),['a.pdf']);
    assert.deepEqual(selected(f.input),['a.pdf']);
    assert.equal(f.input.disabled,true);
    assert.deepEqual(submitted(f.form),[]);
    await act(async()=>Owner.set([]));
    assert.deepEqual(selected(f.input),[],'external clearing still applies while disabled');
  }finally{await f.dispose();}
});
