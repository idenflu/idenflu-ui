import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';
import {createCompleteExamples} from '../scripts/complete-examples.mjs';

// #295: the request order shared by the copied query examples. Every answer is sent by the test.
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/'});
for(const name of ['window','document','navigator','HTMLElement','Node','Event']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=packageRequire('react');
const {createRoot}=packageRequire('react-dom/client');
const {act}=React;
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-latest-request-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});
const result=await build({
  entryPoints:[join(siteRoot,'pages/patterns/latest-request.tsx')],bundle:true,write:false,format:'esm',platform:'node',
  plugins:[{name:'shared-react',setup(build){
    build.onResolve({filter:/^react$/},()=>({path:pathToFileURL(packageRequire.resolve('react')).href,external:true}));
  }}],
});
await writeFile(join(temporary,'hook.mjs'),result.outputFiles[0].text);
const {useLatestRequest}=await import(pathToFileURL(join(temporary,'hook.mjs')).href);

/** Mounts one hook per name. Each request waits in calls until it is answered. */
async function mount(names=['list'],initial,strict=false) {
  const calls=[],queries={};
  function Screen() {
    for(const name of names) queries[name]=useLatestRequest((args,signal)=>new Promise((resolve,reject)=>{
      calls.push({name,args,signal,resolve:data=>act(async()=>resolve(data)),reject:error=>act(async()=>reject(error))});
    }),initial);
    return null;
  }
  const root=createRoot(document.createElement('div'));
  const screen=React.createElement(Screen);
  await act(async()=>root.render(strict?React.createElement(React.StrictMode,null,screen):screen));
  const state=(name=names[0])=>{const {status,args,data}=queries[name];return {status,args,data};};
  return {calls,queries,state,run:(args,name=names[0])=>act(async()=>{void queries[name].run(args);}),
    retry:()=>act(async()=>queries[names[0]].retry()),clear:()=>act(async()=>queries[names[0]].clear()),
    unmount:()=>act(async()=>root.unmount())};
}

for(const late of ['success','failure']) {
  const answer=call=>late==='success'?call.resolve('A의 결과'):call.reject(new Error('A 실패'));
  test(`a late ${late} of A changes neither the pending nor the finished B`,async()=>{
    const f=await mount();
    await f.run('A');
    await f.run('B');
    const [a,b]=f.calls;
    assert.equal(a.signal.aborted,true);
    assert.equal(b.signal.aborted,false);
    await answer(a);
    assert.deepEqual(f.state(),{status:'loading',args:'B',data:undefined},'B is still pending');
    await b.resolve('B의 결과');
    assert.deepEqual(f.state(),{status:'success',args:'B',data:'B의 결과'});
    await f.run('C');await f.run('D');
    await f.calls[3].resolve('D의 결과');
    await answer(f.calls[2]);
    assert.deepEqual(f.state(),{status:'success',args:'D',data:'D의 결과'});
    await f.unmount();
  });
}

test('a failure keeps the last result, and a retry sends the failed conditions again',async()=>{
  const f=await mount(['list'],{args:'처음',data:'처음 결과'});
  assert.deepEqual(f.state(),{status:'success',args:'처음',data:'처음 결과'});
  assert.equal(f.calls.length,0,'the initial result needs no request');
  await f.run('A');
  assert.deepEqual(f.state(),{status:'loading',args:'A',data:'처음 결과'});
  const error=new Error('통신 실패');
  await f.calls[0].reject(error);
  assert.deepEqual(f.state(),{status:'error',args:'A',data:'처음 결과'});
  assert.equal(f.queries.list.error,error);
  await f.retry();
  assert.equal(f.calls[1].args,'A');
  assert.equal(f.queries.list.error,undefined);
  await f.calls[1].resolve('A의 결과');
  assert.deepEqual(f.state(),{status:'success',args:'A',data:'A의 결과'});
  await f.unmount();
});

test('clearing the target aborts its request, and its answer never comes back',async()=>{
  const f=await mount();
  await f.retry();
  assert.equal(f.calls.length,0,'there is nothing to retry yet');
  await f.run('A');
  await f.clear();
  assert.equal(f.calls[0].signal.aborted,true);
  await f.calls[0].resolve('A의 결과');
  assert.deepEqual(f.state(),{status:'idle',args:undefined,data:undefined});
  await f.retry();
  assert.equal(f.calls.length,1);
  await f.unmount();
});

test('leaving the screen aborts the request',async()=>{
  const f=await mount(['list'],undefined,true);
  await f.run('A');
  assert.equal(f.calls.at(-1).signal.aborted,false,'strict mode keeps the mounted screen usable');
  await f.unmount();
  assert.equal(f.calls.at(-1).signal.aborted,true);
  await f.calls.at(-1).resolve('A의 결과');
});

test('separate queries on one screen do not cancel each other',async()=>{
  const f=await mount(['list','detail']);
  await f.run('목록 조건','list');
  await f.run('PRJ-001','detail');
  await f.run('PRJ-002','detail');
  const [list,first,second]=f.calls;
  assert.deepEqual([list,first,second].map(call=>call.signal.aborted),[false,true,false]);
  await second.resolve('상세');
  assert.equal(f.state('list').status,'loading');
  await list.resolve('목록');
  assert.deepEqual(f.state('list'),{status:'success',args:'목록 조건',data:'목록'});
  assert.deepEqual(f.state('detail'),{status:'success',args:'PRJ-002',data:'상세'});
  await f.unmount();
});

test('a request that throws at once is a failure as well',async()=>{
  let query;
  function Screen() { query=useLatestRequest(()=>{throw new Error('주소 오류');});return null; }
  const root=createRoot(document.createElement('div'));
  await act(async()=>root.render(React.createElement(Screen)));
  await act(async()=>{void query.run('A');});
  assert.equal(query.status,'error');
  await act(async()=>root.unmount());
});

test('the copied examples carry the hook once and no local import',async()=>{
  const examples=await createCompleteExamples();
  for(const route of ['patterns/project-list','patterns/master-detail','patterns/data-states/latest-request']) {
    assert.equal(examples[route].match(/function useLatestRequest</g)?.length,1,route);
    assert.doesNotMatch(examples[route],/from\s+['"]\./,route);
  }
});
