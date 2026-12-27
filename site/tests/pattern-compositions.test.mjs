import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {completeExampleEntries,createCompleteExamples} from '../scripts/complete-examples.mjs';

// #141: ten screen compositions on Patterns Overview, each with a live screen and copied code.
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLButtonElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FocusEvent','CustomEvent','MutationObserver','FormData','File']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame=dom.window.cancelAnimationFrame.bind(dom.window);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
// jsdom has no layout and no modal dialogs.
dom.window.HTMLElement.prototype.scrollIntoView=()=>{};
dom.window.HTMLDialogElement.prototype.showModal=function showModal() { this.setAttribute('open',''); };
dom.window.HTMLDialogElement.prototype.close=function close() { this.removeAttribute('open'); };
const React=packageRequire('react');
const {createRoot}=packageRequire('react-dom/client');
const examples=await createCompleteExamples();
const routes=JSON.parse(await readFile(join(siteRoot,'routes.json'),'utf8')).map(item=>item.route);
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-compositions-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});

let modules=0;
async function load(options) {
  const result=await build({
    ...options,bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
    alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
    plugins:[{name:'site-test',setup(build){
      build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
      // Read the sources as they are now instead of the last site build.
      build.onLoad({filter:/dist[\\/]complete-examples\.json$/},()=>({contents:JSON.stringify(examples),loader:'json'}));
    }}],
  });
  const filename=join(temporary,`module-${modules++}.mjs`);
  await writeFile(filename,result.outputFiles[0].text);
  return import(pathToFileURL(filename).href);
}
const page=await load({stdin:{
  contents:'export * from "./compositions"; export { CompositionSection } from "./composition-section";',
  loader:'ts',resolveDir:join(siteRoot,'pages/patterns/overview'),
}});
const {compositions,compositionKeys,usedComponents}=page;

async function mount(component) {
  const container=document.createElement('div');document.body.append(container);
  const root=createRoot(container);
  await React.act(async()=>root.render(React.createElement(component)));
  return {container,async dispose(){await React.act(async()=>root.unmount());container.remove();}};
}
// Only the source text reaches this module, the way it reaches an app.
async function mountCopy(name) {
  const {source}=compositions[name];
  const code=examples[source];
  assert.doesNotMatch(code,/from\s+['"]\./,source);
  const module=await load({stdin:{contents:code.replace(/^import '@idenflu\/idf-ui-react\/[^']+\.css';$/gm,''),loader:'tsx',resolveDir:temporary}});
  return mount(module[completeExampleEntries[source][2]]);
}
const act=callback=>React.act(async()=>{callback();});
const wait=time=>React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,time));});
const visible=node=>!node.closest('[hidden]');
function named(root,selector,name) {
  const node=[...root.querySelectorAll(selector)].find(item=>visible(item) && (item.getAttribute('aria-label') ?? item.textContent).trim()===name);
  assert.ok(node,`${selector} ${name}`);
  return node;
}
// A pointer press moves focus to the button first, which element.click() alone does not.
const click=(root,name,selector='button')=>act(()=>{const node=named(root,selector,name);node.focus();node.click();});
function field(root,label) {
  const node=[...root.querySelectorAll('label')].find(item=>visible(item) && item.textContent.replace(/[\s*]+$/,'').startsWith(label));
  assert.ok(node,`필드 ${label}`);
  return node.htmlFor ? document.getElementById(node.htmlFor) : node.querySelector('input');
}
const type=(input,value)=>act(()=>{
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,value);
  input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
});
const press=(node,key)=>act(()=>node.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true})));
const choose=async(root,label,option)=>{
  await act(()=>field(root,label).click());
  await act(()=>[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent.trim()===option).click());
};
const status=root=>[...root.querySelectorAll('[role="status"]')].filter(visible).map(item=>item.textContent).join('\n');
const bodyRows=(root,label)=>[...named(root,'[role="region"]',label).querySelectorAll('tbody tr')];

test('ten compositions name a copied source, its components and regions that all exist',()=>{
  assert.deepEqual(compositionKeys.map(key=>compositions[key].title),[
    '기본 조회형','마스터·디테일형','상하 분할형','트리·목록형','검색·탭형',
    '목록·Drawer형','기본 입력형','복합 입력형','카드 목록형','대시보드형',
  ]);
  assert.equal(new Set(compositionKeys.map(key=>compositions[key].source)).size,10);
  for(const key of compositionKeys) {
    const {source,areas,blocks,pattern}=compositions[key];
    assert.ok(examples[source],source);
    const used=usedComponents(examples[source]);
    assert.ok(used.length>=5,source);
    for(const {name,route} of used) assert.ok(routes.includes(route),`${source}: ${name} 문서`);
    // Every region in the schematic is drawn once, and no block misses its place.
    assert.deepEqual([...new Set(areas.match(/[a-z]+/g))].sort(),blocks.map(block=>block.area).sort(),source);
    if(pattern) assert.ok(routes.includes(pattern.href.replace('#/','')),pattern.href);
  }
  assert.deepEqual(usedComponents('import { RotateIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";'),[{name:'Icons',route:'foundations/icons'}]);
  assert.deepEqual(usedComponents('import {\n  Drawer, DrawerTitle, SelectableListItem, TableRow, type ChipColor,\n} from "@idenflu/idf-ui-react";').map(item=>item.name),['Drawer','SelectableList','Table']);
});

// The behavior each card names, run on the copied code.
const behaviors={
  async query(root) {
    const rows=()=>root.querySelectorAll('tbody tr[data-grid-row-id]').length;
    assert.equal(rows(),5);
    await type(field(root,'검색어'),'결제');
    assert.equal(rows(),5,'editing alone keeps the result');
    // The settings are folded, but the unapplied input is announced outside them.
    const details=root.querySelector('details');
    const summary=()=>named(root,'[role="group"]','결과 요약').textContent;
    const notice=()=>[...root.querySelectorAll('[role="status"]')].find(item=>item.textContent.includes('아직 적용하지 않았습니다'));
    assert.equal(details.open,false);
    assert.ok(notice() && !details.contains(notice()));
    assert.equal(summary(),'전체 · 기본 순서 · 1페이지');
    // Hold the simulated response until the pending state has been inspected.
    // Rendering under concurrent browser tests can outlast the 400 ms response.
    const schedule=window.setTimeout;
    let respond;
    window.setTimeout=(callback,delay,...args)=>{
      if (delay!==400) return schedule.call(window,callback,delay,...args);
      respond=()=>callback(...args);
      return 0;
    };
    try {
      await click(root,'조회');
      assert.equal(notice(),undefined);
      assert.equal(summary(),'조회 중 · 검색어 결제');
      assert.equal(typeof respond,'function');
    } finally {
      window.setTimeout=schedule;
    }
    await act(respond);
    assert.equal(rows(),1);
    assert.equal(summary(),'검색어 결제 · 기본 순서 · 1페이지');
    assert.match(root.querySelector('tbody').textContent,/결제 흐름 개선/);
  },
  async masterDetail(root) {
    const pick=async name=>{
      await act(()=>[...root.querySelectorAll('button[aria-current]')].find(item=>item.textContent.includes(name)).click());
      await wait(500);
      return named(root,'section','프로젝트 상세').textContent;
    };
    assert.match(await pick('파트너 포털'),/파트너 포털[\s\S]*48%/);
    assert.match(await pick('접근성 점검'),/접근성 점검[\s\S]*84%/);
  },
  async topBottom(root) {
    assert.equal(bodyRows(root,'주문 품목 표').length,3);
    await click(root,'SO-2611-012');
    assert.equal(bodyRows(root,'주문 품목 표').length,4);
    assert.match(status(root),/SO-2611-012 · 대성오토메이션 · 품목 4종/);
    assert.equal(named(root,'[role="region"]','주문 품목 표').querySelector('tfoot td').textContent,'4,224,000원');
    assert.deepEqual([...root.querySelectorAll('[aria-pressed="true"]')].map(item=>item.textContent),['SO-2611-012']);
    // The rest of the row is a pointer target for the same order.
    await act(()=>bodyRows(root,'주문 목록 표')[3].querySelector('td').click());
    assert.match(status(root),/SO-2611-011/);
  },
  async treeList(root) {
    assert.equal(bodyRows(root,'사용자 목록').length,9);
    await click(root,'플랫폼 개발팀','[role="treeitem"]');
    assert.deepEqual(bodyRows(root,'사용자 목록').map(row=>row.textContent.match(/박지훈|최유진|한도윤/)?.[0]),['박지훈','최유진','한도윤']);
    assert.match(status(root),/플랫폼 개발팀 사용자 3명/);
  },
  async searchTabs(root) {
    await type(field(root,'검색어'),'출고');
    await click(root,'조회');
    const tabs=()=>[...root.querySelectorAll('[role="tab"]')].map(tab=>tab.textContent);
    assert.deepEqual(tabs(),['전체 4','접수 1','진행 중 2','완료 1']);
    await click(root,'진행 중 2','[role="tab"]');
    assert.equal(field(root,'검색어').value,'출고');
    assert.match(root.querySelector('form').textContent,/검색어[\s\S]*출고/);
    assert.deepEqual(bodyRows(root,'진행 중 요청 목록').map(row=>row.querySelector('td').textContent),['REQ-106','REQ-101']);
    assert.match(status(root),/진행 중 요청 2건/);
  },
  async listDrawer(root) {
    const opener=root.querySelectorAll('button[data-project-id]')[2];
    const id=opener.dataset.projectId;
    await act(()=>{opener.focus();opener.click();});
    const drawer=root.querySelector('dialog');
    assert.ok(drawer.hasAttribute('open'));
    await click(drawer,'수정');
    await click(drawer,'상세 닫기');
    assert.equal(drawer.hasAttribute('open'),false);
    assert.equal(document.activeElement.dataset.projectId,id);
  },
  async basicForm(root) {
    const name=()=>field(root,'거래처명');
    // Lines separate the three groups; there is none above the first one.
    assert.deepEqual([...root.querySelectorAll('form > section')].map(section=>/border-top:[^;]*--ids-border-subtle/.test(section.getAttribute('style'))),[false,true,true]);
    // Only Save submits the form.
    assert.equal(named(root,'button','취소').type,'button');
    assert.equal(named(root,'button','저장').type,'submit');
    await type(name(),'새 거래처');
    assert.match(status(root),/저장하지 않은 변경/);
    await click(root,'취소');
    assert.equal(name().value,'한빛물산');
    await type(name(),'');
    await click(root,'저장');
    assert.equal(document.activeElement,name());
    assert.match(root.textContent,/거래처명을 입력해주세요/);
    await type(name(),'새 거래처');
    assert.doesNotMatch(root.textContent,/거래처명을 입력해주세요/);
    await click(root,'저장');
    assert.match(status(root),/새 거래처 정보를 저장했습니다/);
    // Saved values are what a later cancel returns to.
    await type(name(),'다른 이름');
    await click(root,'취소');
    assert.equal(name().value,'새 거래처');
  },
  async orderForm(root) {
    const total=()=>root.querySelector('output').textContent;
    // The basis and the total are read in this order, before the button.
    const summary=()=>[...root.querySelectorAll('dl')].map(list=>[...list.querySelectorAll('dt, dd')].map(item=>item.textContent));
    assert.deepEqual(summary(),[['공급가액','3,170,000원','부가세 (10%)','317,000원'],['총 주문 금액','3,487,000원']]);
    assert.ok(root.querySelector('output').compareDocumentPosition(named(root,'button','주문 등록')) & 4);
    const quantity=()=>field(root,'광전 센서 수량');
    assert.equal(total(),'3,487,000원');
    // The field reports a quantity when focus leaves it, by Enter or by its step buttons.
    const enter=async value=>{ await act(()=>quantity().focus()); await type(quantity(),value); await act(()=>quantity().blur()); };
    await enter('20');
    assert.equal(total(),'4,015,000원');
    assert.deepEqual(summary()[0],['공급가액','3,650,000원','부가세 (10%)','365,000원']);
    await click(root,'광전 센서 수량 증가');
    assert.equal(total(),'4,067,800원');
    // A quantity out of range is not ordered with the previous one.
    for(const value of ['0','']) {
      await enter(value);
      await click(root,'주문 등록');
      assert.equal(document.activeElement,quantity(),`수량 ${value || '없음'}`);
      assert.ok(quantity().getAttribute('aria-invalid'));
      assert.doesNotMatch(status(root),/등록했습니다/);
    }
    await enter('20');
    await click(root,'주문 등록');
    assert.match(status(root),/합계 4,015,000원 주문을 등록했습니다/);
    // A row added and removed again leaves the others and the total as they were.
    await click(root,'품목 추가');
    assert.equal(bodyRows(root,'주문 품목 표').length,4);
    assert.equal(document.activeElement,bodyRows(root,'주문 품목 표')[3].querySelector('[role="combobox"]'));
    await click(root,'주문 등록');
    assert.doesNotMatch(status(root),/등록했습니다/);
    await act(()=>named(root,'button','4번 품목 삭제').click());
    assert.equal(document.activeElement,bodyRows(root,'주문 품목 표')[2].querySelector('[role="combobox"]'));
    assert.equal(total(),'4,015,000원');
  },
  async cardList(root) {
    const cards=()=>root.querySelectorAll('[role="listitem"]').length;
    assert.equal(cards(),8);
    await click(root,'점검 2');
    assert.equal(cards(),2);
    assert.match(status(root),/8대 중 2대/);
    await type(field(root,'설비 검색'),'없는 설비');
    await click(root,'조건 초기화');
    assert.equal(cards(),8);
    assert.equal(document.activeElement,field(root,'설비 검색'));
  },
  async dashboard(root) {
    const read=()=>({
      metrics:root.querySelector('[role="list"][aria-label="핵심 지표"]')?.textContent,
      chart:[...root.querySelectorAll('p')].map(item=>item.textContent).find(text=>text.startsWith('접수는')),
      table:root.querySelector('tfoot')?.textContent,
    });
    await wait(700);
    const before=read();
    assert.equal(before.chart,'접수는 1주 42건에서 4주 58건으로 늘었습니다. 가장 많이 접수된 주는 4주(58건)입니다.');
    // Shown numbers are removed with their period. Renaming the region while it still holds
    // them would announce November as October, even if only until the next commit.
    const region=named(root,'[role="region"]','2026년 11월 지표');
    const renamed=[];
    const observer=new MutationObserver(records=>renamed.push(...records));
    observer.observe(region,{attributes:true,attributeFilter:['aria-label']});
    await choose(root,'조회 기간','2026년 10월');
    renamed.push(...observer.takeRecords());
    observer.disconnect();
    assert.deepEqual(renamed.map(record=>record.target.getAttribute('aria-label')),[]);
    assert.equal(region.isConnected,false);
    assert.deepEqual(read(),{metrics:undefined,chart:undefined,table:undefined});
    await wait(700);
    const after=read();
    for(const area of ['metrics','chart','table']) {
      assert.ok(after[area],area);
      assert.notEqual(after[area],before[area],area);
    }
    assert.match(after.metrics,/169건/);
    assert.match(after.table,/169/);
    assert.equal(after.chart,'접수는 1주 36건에서 4주 49건으로 늘었습니다. 가장 많이 접수된 주는 4주(49건)입니다.');
    // Choosing the period already shown does not ask again.
    await choose(root,'조회 기간','2026년 10월');
    assert.deepEqual(read(),after);
  },
};

test('the project list document renders without matchMedia, on a server and in Node',async()=>{
  assert.equal(typeof globalThis.matchMedia,'undefined');
  const {ProjectListPattern}=await load({entryPoints:[join(siteRoot,'pages/patterns/project-list/page.tsx')]});
  const {renderToString}=packageRequire('react-dom/server');
  assert.match(renderToString(React.createElement(ProjectListPattern)),/idenflu-ui-section-description">담당 팀에서[\s\S]*예제 설정 및 조회 상태/);
  const view=await mount(ProjectListPattern);
  try { assert.equal(view.container.querySelectorAll('tbody tr[data-grid-row-id]').length,5); } finally { await view.dispose(); }
});

test('every composition has a behavior check',()=>assert.deepEqual(Object.keys(behaviors),compositionKeys));
for(const [name,run] of Object.entries(behaviors)) test(`copied code of ${compositions[name].title} keeps its behavior`,async()=>{
  const view=await mountCopy(name);
  try { await run(view.container); } finally { await view.dispose(); }
});

test('a card opens its screen over the document, keeps its state beside the code and returns focus',async()=>{
  const view=await mount(page.CompositionSection);
  try {
    const {container}=view;
    assert.equal(container.querySelectorAll('.composition-card').length,10);
    assert.equal(container.querySelector('[role="dialog"]'),null,'no screen runs before it is opened');
    const opener=named(container,'button','카드 목록형 전체 화면으로 열기');
    await act(()=>opener.click());
    const dialog=()=>container.querySelector('[role="dialog"]');
    assert.equal(document.activeElement,dialog());
    assert.equal(document.getElementById(dialog().getAttribute('aria-labelledby')).textContent,'카드 목록형');
    assert.ok(container.querySelector('#patterns-overview-compositions').inert);
    await click(dialog(),'점검 2');
    await click(dialog(),'컴포넌트와 코드','[role="tab"]');
    const code=[...dialog().querySelectorAll('[aria-label="카드 목록형 React 코드"]')][0];
    assert.equal(code.textContent,examples['patterns/overview/equipment-cards']);
    const links=[...dialog().querySelectorAll('.composition-components a')].map(link=>link.getAttribute('href'));
    assert.ok(links.includes('#/components/segmented') && links.includes('#/components/card'));
    await click(dialog(),'화면','[role="tab"]');
    assert.equal(dialog().querySelectorAll('[role="listitem"]').length,2,'the filter is kept');

    // A filled search box takes the first Escape; the next one closes the view.
    await type(field(dialog(),'설비 검색'),'포장');
    const search=field(dialog(),'설비 검색');
    await act(()=>{
      search.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(search,'');
      search.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
    });
    await wait(10);
    assert.ok(dialog());
    await press(search,'Escape');
    assert.equal(dialog(),null);
    assert.equal(document.activeElement,opener);
    assert.ok(!container.querySelector('#patterns-overview-compositions').inert);
    assert.equal(document.documentElement.classList.contains('site-example-expanded'),false);

    // Moving on from a composition returns to the card last shown, by the same kind of button.
    await click(container,'대시보드형 코드 보기');
    await click(dialog(),'다음 구성');
    assert.match(status(dialog()),/10개 구성 중 1번째, 기본 조회형/);
    assert.equal(document.activeElement.getAttribute('aria-label'),'다음 구성');
    assert.ok(named(dialog(),'[aria-label="기본 조회형 React 코드"]','기본 조회형 React 코드'));
    await click(dialog(),'전체 화면 닫기');
    assert.equal(document.activeElement.getAttribute('aria-label'),'기본 조회형 코드 보기');

    // Escape closes an open Drawer first and leaves the full screen view.
    await click(container,'목록·Drawer형 전체 화면으로 열기');
    await act(()=>dialog().querySelector('button[data-project-id]').click());
    const drawer=dialog().querySelector('dialog');
    assert.ok(drawer.hasAttribute('open'));
    await press(drawer,'Escape');
    assert.equal(drawer.hasAttribute('open'),false);
    assert.ok(dialog());
  } finally { await view.dispose(); }
  assert.equal(document.documentElement.classList.contains('site-example-expanded'),false,'leaving the page releases the document');
});
