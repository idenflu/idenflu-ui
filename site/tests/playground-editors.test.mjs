import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';

// The playground page renders the editors of the component documents. This keeps its list complete.
const {build}=packageRequire('esbuild');
const React=packageRequire('react');
const {renderToStaticMarkup}=packageRequire('react-dom/server');
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-playground-editors-'));
after(()=>rm(temporary,{recursive:true,force:true}));
const result=await build({
  stdin:{resolveDir:join(siteRoot,'pages/getting-started/playground'),loader:'ts',contents:`
    export * from './editors';
    export {documentSections} from './documents';
    export {PlaygroundPage} from './page';
  `},
  bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
  alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
  plugins:[{name:'shared-react-runtime',setup(build){
    build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
  }}],
});
const filename=join(temporary,'editors.mjs');
await writeFile(filename,result.outputFiles[0].text);
const {playgroundEditors,playgroundDocuments,documentSections,findEditor,searchPlayground,PlaygroundPage}=await import(pathToFileURL(filename).href);
const names=query=>searchPlayground(query).filter(({kind})=>kind==='editor').map(({name})=>name);
/** What Enter opens: an editor by name, or a document as route?section. */
const target=query=>{
  const [item]=searchPlayground(query);
  return item && (item.kind==='editor' ? item.name : [item.route,item.section].filter(Boolean).join('?'));
};

test('every props editor of the component documents is in the playground under its own address',async()=>{
  const documented=[];
  for(const entry of await readdir(join(siteRoot,'pages/components'),{recursive:true})) {
    if(!entry.endsWith('playground-demo.tsx')) continue;
    const source=await readFile(join(siteRoot,'pages/components',entry),'utf8');
    documented.push(...[...source.matchAll(/\bid="([\w-]+-playground)"/g)].map(([,id])=>id));
  }
  assert.ok(documented.length>20);
  assert.deepEqual(playgroundEditors.map(({id})=>id).sort(),documented.sort());
});

test('each entry renders one section with the id shared links use and the editor of that component, whose code can be rewritten in the document',()=>{
  for(const {id,name,Demo} of playgroundEditors) {
    const markup=renderToStaticMarkup(React.createElement(Demo));
    assert.deepEqual([...markup.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map(([,value])=>value).filter(value=>value.endsWith('-playground')),[id],name);
    assert.ok(markup.includes(`aria-label="${name} 조합 편집기"`),name);
    // Rendered without the playground page around it, as the document does.
    assert.equal(markup.split('코드 직접 수정</').length-1,1,name);
  }
});

test('an address or a query finds an editor by name, an exact name first, or by its document words',()=>{
  assert.equal(findEditor('text-field-playground-title')?.name,'TextField');
  assert.equal(findEditor('text-field-playground')?.route,'components/text-fields');
  for(const section of [undefined,'','button','toString','__proto__']) assert.equal(findEditor(section),undefined);
  assert.equal(names('').length,playgroundEditors.length);
  assert.deepEqual(names('select'),['Select','SearchSelect','MultiSelect']);
  assert.deepEqual(names(' DATAGRID '),['DataGrid']);
  for (const [name, slug, query] of [['GanttChart', 'gantt-chart', '간트 차트'], ['KanbanBoard', 'kanban-board', '칸반 보드']]) {
    assert.equal(target(query), name);
    assert.equal(findEditor(slug + '-playground-title')?.route, 'components/' + slug);
  }
  assert.ok(names('버튼').includes('Button'));
  assert.deepEqual(searchPlayground('없는컴포넌트'),[]);
});

test('an exact component name opens its own editor, or its document, never the editor of a similar one',()=>{
  for(const {name} of playgroundEditors) assert.equal(target(name),name);
  for(const {name,route,section} of playgroundDocuments) assert.equal(target(name),[route,section].filter(Boolean).join('?'),name);
  const every=[...playgroundEditors,...playgroundDocuments].map(({name})=>name);
  assert.equal(new Set(every).size,every.length,'one place for each name');
  // Written as in code, in words or in lower case.
  for(const query of ['ComboChart','combo chart','combo-chart',' COMBOCHART ']) assert.equal(target(query),'ComboChart',query);
  for(const [query,expected] of [
    ['ConfirmDialog','ConfirmDialog'],['SearchSelect','SearchSelect'],['FileUpload','FileUpload'],
    ['Toast','components/toast'],['ButtonLink','components/buttons?button-link'],['Pagination','components/table?pagination-jump'],
    ['DialogTitle','components/dialog?dialog-api'],['RadioGroup','components/selection?selection-group'],
  ]) assert.equal(target(query),expected,query);
});

test('part of a name and Korean words keep finding editors, and name a document where there is none',()=>{
  for(const [query,expected] of [
    ['combo','ComboChart'],['confirm','ConfirmDialog'],['upload','FileUpload'],['sel','Select'],['date','DatePicker'],
    ['라디오','Radio'],['스위치','Switch'],['파이','PieChart'],['체크','Checkbox'],['버튼','Button'],['기간','DateRangePicker'],['검색','FilterBar'],['그리드','DataGrid'],
    ['복합 차트','ComboChart'],['확인창','ConfirmDialog'],['서버 검색','SearchSelect'],['파일 첨부','FileUpload'],
    ['토스트','components/toast'],['진행률','components/progress'],['툴팁','components/tooltip'],['단계','components/stepper'],['페이지네이션','components/table?pagination-jump'],
  ]) assert.equal(target(query),expected,query);
  // Rows and cells do not crowd the list of Table, and still answer to their own name.
  assert.deepEqual(searchPlayground('table').map(({name})=>name),['Table']);
  assert.ok(searchPlayground('tablec').every(({name})=>/^TableC/.test(name)));
  assert.deepEqual(searchPlayground('').map(({kind})=>kind).filter(kind=>kind!=='editor'),[]);
});

test('every section named for a component exists, and no documented component is left out',async()=>{
  // The index site:build writes, as the page reads routes.json from there.
  const sections=JSON.parse(await readFile(join(siteRoot,'dist/search-index.json'),'utf8'));
  for(const {name,route,section} of documentSections) assert.ok(sections.some(item=>item.route===route && item.section===section),`${name}: ${route}?${section}`);
  // A numbered section moves when a heading is added before it, so its title is compared too.
  for(const [name,title] of Object.entries({
    DateTimeRangePicker:'날짜·시간 범위',Slides:'슬라이드',SelectableList:'선택 목록',CircleProgress:'형태별 사용',SegmentedProgress:'형태별 사용',
  })) {
    const {route,section}=documentSections.find(item=>item.name===name);
    assert.equal(sections.find(item=>item.route===route && item.section===section).title,title,name);
  }
  // Components named by a title or the search words of a document. A new one is compared once it has a document.
  const components=Object.entries(await import(publicAliases['@idenflu/idf-ui-react']))
    .filter(([name,value])=>/^[A-Z]/.test(name) && value).map(([name])=>name);
  const routes=JSON.parse(await readFile(join(siteRoot,'dist/routes.json'),'utf8'));
  const documented=new Set(routes.flatMap(({title,searchTerms})=>`${title} ${searchTerms}`.split(/[\s·]+/)));
  const known=new Set([...playgroundEditors,...playgroundDocuments].map(({name})=>name));
  assert.deepEqual(components.filter(name=>documented.has(name) && !known.has(name)),[]);
  for(const {name} of documentSections) assert.ok(components.includes(name),`${name} is not exported`);
});

test('the first link on screen is where Enter goes, and Back returns to the component left there',async()=>{
  const {JSDOM}=packageRequire('jsdom');
  const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/#/playground?section=badge-playground-title',pretendToBeVisual:true});
  const {window}=dom;
  for(const name of ['window','document','location','history','navigator','sessionStorage','localStorage','HTMLElement','Node','Element','Event','CustomEvent','MouseEvent','KeyboardEvent','MutationObserver'])
    Object.defineProperty(globalThis,name,{configurable:true,value:name==='window' ? window : window[name]});
  globalThis.requestAnimationFrame=window.requestAnimationFrame.bind(window);
  globalThis.getComputedStyle=window.getComputedStyle.bind(window);
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=packageRequire('react-dom/client');
  const {act}=React;
  // The shell shows the page only while the address names it.
  function Shell() {
    const [hash,setHash]=React.useState(location.hash);
    React.useEffect(()=>{
      const change=()=>setHash(location.hash);
      window.addEventListener('hashchange',change);
      return ()=>window.removeEventListener('hashchange',change);
    },[]);
    const [path,query]=hash.replace('#/','').split('?');
    return path==='playground' ? React.createElement(PlaygroundPage,{section:new URLSearchParams(query).get('section') ?? undefined}) : null;
  }
  const container=document.createElement('div');document.body.append(container);
  const root=createRoot(container);
  await act(async()=>root.render(React.createElement(Shell)));
  const moved=run=>act(async()=>{
    const done=new Promise(resolve=>window.addEventListener('hashchange',()=>setTimeout(resolve,20),{once:true}));
    run();
    await done;
  });
  const search=async query=>{
    const input=container.querySelector('input[type="search"]');
    await act(async()=>{
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,query);
      input.dispatchEvent(new window.Event('input',{bubbles:true}));
    });
    return {
      links:[...container.querySelectorAll('.playground-picker-list a')],
      groups:[...container.querySelectorAll('.playground-picker-group')].map(node=>node.textContent),
      status:container.querySelector('.playground-picker-panel [role="status"]').textContent,
      enter:()=>moved(()=>container.querySelector('form[role="search"]').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))),
    };
  };
  const title=()=>container.querySelector('.playground-editor h2').textContent;
  const documents='문서로 이동 · 조합 편집기 없음';
  try {
    assert.equal(title(),'Badge');
    await act(async()=>container.querySelector('[role="switch"], .site-playground-controls button[aria-pressed="false"]').click());
    const code=container.querySelector('.site-playground pre, .site-playground code').textContent;
    // Editors and documents together, with either of them first, and one kind alone.
    for(const [query,first,both] of [['date','DatePicker',true],['버튼','Button',true],['단계','Stepper 문서',true],['툴팁','Tooltip 문서',true],['토스트','Toast 문서',false],['DialogTitle','DialogTitle Dialog 문서',false],['ComboChart','ComboChart',false]]) {
      const found=await search(query);
      assert.equal(found.links[0].textContent,first,query);
      assert.equal(found.groups.includes(documents) && found.groups.length>1,both,query);
      if(both) assert.match(found.status,/^조합 편집기 \d+개와 문서 \d+개를 찾았습니다\.$/,query);
      const href=found.links[0].getAttribute('href');
      await found.enter();
      assert.equal(location.hash,href,query);
      if(/문서$/.test(first)) assert.equal(container.innerHTML,'','the document replaces the page');
      else assert.equal(title(),first);
      await moved(()=>history.back());
      assert.equal(location.hash,'#/playground?section=badge-playground-title',query);
      assert.equal(title(),'Badge',query);
      assert.equal(container.querySelector('.site-playground pre, .site-playground code').textContent,code,`${query} keeps the props`);
    }
    const nothing=await search('없는 이름');
    assert.equal(nothing.links.length,0);
    assert.match(nothing.status,/문서 검색에서 찾아보세요/);
  } finally {
    await act(async()=>root.unmount());
    window.close();
  }
});
