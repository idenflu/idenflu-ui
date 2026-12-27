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
/** Picking the same file again yields a new File with the same name, size and modification time. */
const stamped=(name,lastModified,content='%PDF')=>new dom.window.File([content],name,{type:'application/pdf',lastModified});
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
const triggerText=node=>node.querySelector('.idsFileUpload-trigger > span').textContent;
const description=input=>(input.getAttribute('aria-describedby')||'').split(' ').filter(Boolean).map(id=>document.getElementById(id).textContent);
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

test('append adds dialog picks and drops after the listed files and tells that the next pick adds',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render(inForm({...accept,multiple:true,append:true,helperText:'PDF만 추가합니다.',onFilesChange:files=>changes.push(files.map(file=>file.name))}));
    assert.equal(triggerText(f.node),'파일 선택','an empty field has nothing to add to');
    assert.deepEqual(description(f.input),['PDF만 추가합니다.']);
    await choose(f.input,[pdf('a.pdf'),pdf('b.pdf')]);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.equal(triggerText(f.node),'파일 추가');
    assert.deepEqual(description(f.input),['파일 추가','PDF만 추가합니다.'],'the hidden trigger text reaches screen readers');
    await choose(f.input,[pdf('c.pdf')]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],changes);
    await drop(f.node,[pdf('d.pdf')]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf','d.pdf'],changes);
    await act(async()=>f.node.querySelector('button[aria-label="b.pdf 제거"]').click());
    assertSelection(f,['a.pdf','c.pdf','d.pdf'],changes);
    assert.equal(document.activeElement,f.input);
    assert.equal(changes.length,4);
    await reset(f.form);
    assertSelection(f,[]);
    assert.equal(changes.length,4,'an uncontrolled reset stays silent');
    assert.equal(triggerText(f.node),'파일 선택');
  }finally{await f.dispose();}
});

test('without append or multiple a new pick still replaces the files and the trigger keeps its label',async()=>{
  for(const props of [{multiple:true},{append:true},{multiple:true,append:false}]){
    const f=fixture(),changes=[];
    try{
      await f.render(inForm({...accept,...props,onFilesChange:files=>changes.push(files.map(file=>file.name))}));
      await choose(f.input,props.multiple?[pdf('a.pdf'),pdf('b.pdf')]:[pdf('a.pdf')]);
      await choose(f.input,[pdf('c.pdf')]);
      assertSelection(f,['c.pdf'],changes);
      await drop(f.node,[pdf('d.pdf')]);
      assertSelection(f,['d.pdf'],changes);
      assert.equal(triggerText(f.node),'파일 선택');
      assert.equal(f.input.hasAttribute('aria-describedby'),false);
    }finally{await f.dispose();}
  }
  const g=fixture();
  try{
    await g.render(inForm({...accept,multiple:true,append:true,triggerLabel:'증빙 고르기'}));
    await choose(g.input,[pdf('a.pdf')]);
    assert.equal(triggerText(g.node),'증빙 고르기','an explicit trigger label wins');
  }finally{await g.dispose();}
});

test('append skips a file with the same name, size and modification time and reports no change when nothing is added',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render(inForm({...accept,multiple:true,append:true,onFilesChange:files=>changes.push(files.map(file=>file.name))}));
    const first=stamped('a.pdf',1);
    await choose(f.input,[first]);
    await choose(f.input,[stamped('a.pdf',1)]);
    assert.equal(changes.length,1,'picking the same file again changes nothing');
    assertSelection(f,['a.pdf'],changes);
    assert.equal(f.input.files[0],first,'the listed file stays in input.files');
    await drop(f.node,[stamped('a.pdf',1),stamped('b.pdf',1),stamped('b.pdf',1)]);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    // Same name from another folder: a different size or modification time is another file.
    await choose(f.input,[stamped('a.pdf',2),stamped('a.pdf',1,'%PDF-2')]);
    assertSelection(f,['a.pdf','b.pdf','a.pdf','a.pdf'],changes);
    assert.equal(changes.length,3);
  }finally{await f.dispose();}
});

test('append validates only added files: keep preserves the accumulated list, clear empties it and an empty pick changes nothing',async()=>{
  const f=fixture(),changes=[],errors=[];
  try{
    await f.render(inForm({...accept,multiple:true,append:true,invalidFileBehavior:'keep',onFilesChange:files=>changes.push(files.map(file=>file.name)),onInvalidFiles:message=>errors.push(message)}));
    await choose(f.input,[pdf('a.pdf'),pdf('b.pdf')]);
    await choose(f.input,[pdf('c.pdf'),text('note.txt')]);
    assert.deepEqual(errors,['지원하지 않는 파일 형식입니다.']);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.equal(alertText(f.node),'지원하지 않는 파일 형식입니다. 기존 파일 2개를 유지합니다.');
    assert.equal(f.input.checkValidity(),true);
    await drop(f.node,[large('big.pdf')]);
    assert.deepEqual(errors.at(-1),'파일 크기가 허용 범위를 초과합니다.');
    assertSelection(f,['a.pdf','b.pdf'],changes);
    // Older browsers report a cancelled dialog as an empty pick.
    await choose(f.input,[]);
    assertSelection(f,['a.pdf','b.pdf'],changes);
    assert.match(alertText(f.node),/기존 파일 2개를 유지합니다/,'a cancelled dialog keeps the notice');
    assert.equal(changes.length,1);
    await choose(f.input,[pdf('c.pdf')]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],changes);
    assert.equal(alertText(f.node),'');
  }finally{await f.dispose();}
  const g=fixture(),cleared=[];
  try{
    await g.render(inForm({...accept,multiple:true,append:true,onFilesChange:files=>cleared.push(files.map(file=>file.name))}));
    await choose(g.input,[pdf('a.pdf'),pdf('b.pdf')]);
    await drop(g.node,[text('note.txt')]);
    assertSelection(g,[],cleared);
    assert.equal(g.input.getAttribute('aria-invalid'),'true');
    assert.equal(g.input.checkValidity(),false);
    assert.equal(triggerText(g.node),'파일 선택');
    await choose(g.input,[]);
    assert.equal(g.input.checkValidity(),false,'a cancelled dialog keeps the clear error');
    await choose(g.input,[pdf('c.pdf')]);
    assertSelection(g,['c.pdf'],cleared);
    assert.equal(g.input.checkValidity(),true);
  }finally{await g.dispose();}
});

test('controlled append publishes the accumulated files, reverts ignored changes and requests [] on form reset',async()=>{
  const f=fixture(),log=[];
  try{
    await f.render(h(Owner,{...accept,multiple:true,append:true,invalidFileBehavior:'keep',initial:[pdf('a.pdf')],log}));
    assert.equal(triggerText(f.node),'파일 추가');
    await choose(f.input,[pdf('b.pdf')]);
    assertSelection(f,['a.pdf','b.pdf'],log);
    await drop(f.node,[pdf('c.pdf')]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],log);
    await choose(f.input,[text('note.txt')]);
    assertSelection(f,['a.pdf','b.pdf','c.pdf'],log);
    await act(async()=>f.node.querySelector('button[aria-label="b.pdf 제거"]').click());
    assertSelection(f,['a.pdf','c.pdf'],log);
    await reset(f.form);
    assertSelection(f,[],log);
  }finally{await f.dispose();}
  const g=fixture(),ignored=[];
  try{
    await g.render(h(Owner,{...accept,multiple:true,append:true,ignore:true,initial:[pdf('a.pdf')],log:ignored}));
    await choose(g.input,[pdf('b.pdf')]);
    assert.deepEqual(ignored,[['a.pdf','b.pdf']]);
    assertSelection(g,['a.pdf']);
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

test('a disabled fieldset locks drag and drop like the disabled prop',async()=>{
  const f=fixture(),changes=[];
  try{
    await f.render(h('form',null,h('fieldset',{disabled:true},h(FileUpload,{label:'첨부',name:'attachments',onFilesChange:files=>changes.push(files)}))));
    const over=new Event('dragover',{bubbles:true,cancelable:true});
    Object.defineProperty(over,'dataTransfer',{value:{types:['Files']}});
    await act(async()=>f.node.querySelector('.idsFileUpload-dropzone').dispatchEvent(over));
    assert.equal(over.defaultPrevented,false,'the area does not offer a drop');
    await drop(f.node,[pdf('a.pdf')]);
    assert.deepEqual(changes,[]);
    assert.deepEqual(listed(f.node),[]);
    f.node.querySelector('fieldset').disabled=false;
    await drop(f.node,[pdf('a.pdf')]);
    assert.deepEqual(listed(f.node),['a.pdf']);
  }finally{await f.dispose();}
});

test('opening the dialog empties the input so an edited file with the same path is read again',async()=>{
  const f=fixture(),changes=[],clicks=[];
  const open=()=>act(async()=>f.input.click());
  try{
    await f.render(inForm({onClick:()=>clicks.push(1),onFilesChange:files=>changes.push(files.map(file=>file.lastModified))}));
    await choose(f.input,[stamped('a.pdf',1)]);
    await open();
    assert.deepEqual(selected(f.input),[],'the next pick of the same path reports a change');
    assert.equal(clicks.length,1,'the app onClick still runs');
    // Closing the dialog without a pick gives the listed file back.
    await act(async()=>f.input.dispatchEvent(new Event('cancel',{bubbles:true})));
    assertSelection(f,['a.pdf']);
    await open();
    await choose(f.input,[stamped('a.pdf',1)]);
    assert.deepEqual(changes,[[1]],'an unchanged file is not reported again');
    assertSelection(f,['a.pdf']);
    await open();
    await choose(f.input,[stamped('a.pdf',2)]);
    assert.deepEqual(changes,[[1],[2]]);
    assertSelection(f,['a.pdf']);
  }finally{await f.dispose();}
});

test('a render while the dialog is open keeps the input empty, and a prevented click leaves it',async()=>{
  const f=fixture();
  try{
    await f.render(inForm({}));
    await choose(f.input,[pdf('a.pdf')]);
    await act(async()=>f.input.click());
    await f.render(inForm({helperText:'다시 그림'}));
    assert.deepEqual(selected(f.input),[]);
    await act(async()=>f.input.dispatchEvent(new Event('cancel',{bubbles:true})));
    await f.render(inForm({onClick:event=>event.preventDefault()}));
    await act(async()=>f.input.click());
    assert.deepEqual(selected(f.input),['a.pdf']);
  }finally{await f.dispose();}
});
