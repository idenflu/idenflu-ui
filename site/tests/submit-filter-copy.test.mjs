import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';

// #304 #306 #307: the copied search, driven by responses that arrive in the order each test picks.
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FocusEvent','MutationObserver','FormData']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
dom.window.HTMLElement.prototype.scrollIntoView=()=>{};
const React=packageRequire('react');
const {createRoot}=packageRequire('react-dom/client');
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-submit-filter-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});

async function load(name,contents) {
  const result=await build({
    stdin:{contents,loader:'tsx',resolveDir:join(siteRoot,'pages/components/filter-bar')},
    bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',loader:{'.css':'empty'},
    alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
    plugins:[{name:'site-test',setup(build){
      build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
      build.onResolve({filter:/\/styles\.css$/},()=>({path:'styles',namespace:'empty'}));
      build.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:''}));
    }}],
  });
  const file=join(temporary,`${name}.mjs`);
  await writeFile(file,result.outputFiles[0].text);
  return import(pathToFileURL(file).href);
}
const {submitFilterUsage}=await load('demo',"export { submitFilterUsage } from './submit-demo';");
const {ProjectSearch}=await load('copy',submitFilterUsage);

const act=run=>React.act(async()=>{await run();});
const notApplied='변경한 조건이 아직 적용되지 않았습니다.';

async function fixture() {
  const node=document.createElement('div');document.body.append(node);
  const root=createRoot(node),calls=[];
  const fetchProjects=(criteria,signal)=>new Promise((resolve,reject)=>calls.push({criteria,signal,resolve,reject}));
  await act(()=>root.render(React.createElement(ProjectSearch,{fetchProjects})));
  const button=name=>[...node.querySelectorAll('button')].find(item=>(item.getAttribute('aria-label')??item.textContent).trim()===name);
  const f={
    node,calls,button,
    keyword:node.querySelector('input[type="search"]'),
    note:()=>node.querySelector('p[role="status"]').textContent.trim(),
    applied:()=>[...node.querySelectorAll('li')].map(item=>item.textContent.trim()),
    click:target=>act(()=>target.click()),
    remove:text=>act(()=>[...node.querySelectorAll('[data-ids-remove-filter]')].find(item=>item.closest('li').textContent.includes(text)).click()),
    type:value=>act(()=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(f.keyword,value);
      f.keyword.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
    }),
    choose:async(label,...names)=>{
      const trigger=node.querySelector(`[role="combobox"][aria-label^="${label}:"]`);
      await f.click(trigger);
      for(const name of names)await f.click([...node.querySelectorAll('[role="option"]')].find(item=>item.textContent.trim()===name));
      if(trigger.getAttribute('aria-expanded')==='true')await f.click(trigger);
    },
    submit:()=>act(()=>node.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}))),
    settle:(index,succeed=true)=>act(()=>succeed?calls[index].resolve():calls[index].reject(new Error('offline'))),
    dispose:async()=>{await act(()=>root.unmount());node.remove();},
  };
  return f;
}
const copyTest=(name,run)=>test(name,async()=>{const f=await fixture();try{await run(f);}finally{await f.dispose();}});

copyTest('removals in a row add up and only the last response counts',async f=>{
  await f.type('PRJ-00');
  await f.choose('담당 팀','프로덕트 디자인');
  await f.choose('상태','진행 중');
  await f.submit();
  await f.submit();
  assert.equal(f.calls.length,1,'a running search is not submitted twice');
  await f.settle(0);
  assert.equal(f.applied().length,3);
  await f.type('PRJ-003');
  await f.remove('PRJ-00');
  await f.remove('프로덕트 디자인');
  assert.deepEqual(f.calls.at(-1).criteria,{keyword:'',team:'all',statuses:['active']});
  assert.equal(f.calls[1].signal.aborted,true);
  const count=f.calls.length;
  await f.remove('PRJ-00');
  assert.equal(f.calls.length,count,'a condition that is already being removed is not queried again');
  await f.settle(2);
  await f.settle(1);
  assert.equal(f.applied().length,1);
  assert.match(f.applied()[0],/진행 중/);
  assert.equal(f.keyword.value,'PRJ-003');
  assert.equal(f.note(),notApplied);
});

copyTest('the note follows real differences and tells loading, failure and edits apart',async f=>{
  assert.equal(f.note(),'');
  await f.type('  ');
  assert.equal(f.note(),'','spaces around the keyword change nothing');
  await f.type('포털');
  assert.equal(f.note(),notApplied);
  await f.type('');
  assert.equal(f.note(),'');
  await f.choose('상태','진행 중','완료');
  assert.equal(f.note(),notApplied);
  await f.submit();
  assert.equal(f.note(),'조회 중…');
  await f.type('포털');
  assert.equal(f.note(),`조회 중… ${notApplied}`);
  await f.settle(0);
  assert.equal(f.note(),notApplied);
  await f.type('');
  assert.equal(f.note(),'');
  await f.choose('상태','진행 중','진행 중');
  assert.equal(f.note(),'','the order of the statuses changes nothing');
  await f.type('포털');
  await f.submit();
  await f.settle(1,false);
  assert.equal(f.note(),`조회하지 못했습니다. 마지막 결과를 유지합니다. ${notApplied}`);
  assert.equal(f.applied().length,2,'a failure keeps the applied conditions');
});

copyTest('a reset leaves nothing for an earlier response to bring back',async f=>{
  const reset=f.button('초기화'),search=f.button('검색');
  assert.ok(reset.compareDocumentPosition(search)&Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(reset.type,'button');
  assert.equal(search.type,'submit');
  await f.type('포털');
  await f.submit();
  await f.click(reset);
  assert.equal(f.calls.length,1,'reset does not submit');
  await f.settle(0);
  assert.deepEqual(f.applied(),[]);
  assert.equal(f.keyword.value,'');
  assert.equal(f.note(),'');
});
