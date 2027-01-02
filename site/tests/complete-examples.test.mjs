import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {requirePackage,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {createCompleteExamples,completeExampleEntries,exampleStyles,inlineSharedModules} from '../scripts/complete-examples.mjs';
import {checkCompleteExamples,checkExampleClasses,exampleClassNames} from '../scripts/check-complete-examples.mjs';
import {collectDemoSources,collectInlineExamples} from '../scripts/inline-examples.mjs';

const {build}=requirePackage('esbuild');
const {JSDOM}=requirePackage('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','CustomEvent','MutationObserver','FormData','File']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=requirePackage('react');
const {createRoot}=requirePackage('react-dom/client');
const examples=await createCompleteExamples();
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-copied-examples-'));
const components=new Map();
async function compile(route,code) {
  const filename=join(temporary,route.replaceAll(/[/:]/g,'-')+'.mjs');
  const executable=code.replace(/^import '@idenflu\/idf-ui-react\/[^']+\.css';$/gm,'');
  const result=await build({
    stdin:{contents:executable,loader:'tsx',resolveDir:temporary},
    bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
    alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
    plugins:[{name:'shared-react-runtime',setup(build){
      // Keep React and React DOM shared with the renderer without relying on
      // node_modules above this temporary directory or a private source import.
      build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(requirePackage.resolve(path)).href,external:true}));
    }}],
  });
  await writeFile(filename,result.outputFiles[0].text);
  return import(pathToFileURL(filename).href);
}
for(const [route,code] of Object.entries(examples)) components.set(route,(await compile(route,code))[completeExampleEntries[route][2]]);
const inlineExamples=await collectInlineExamples();
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});

async function mount(route,component=components.get(route)) {
  const container=document.createElement('div');document.body.append(container);
  const reactRoot=createRoot(container);
  await React.act(async()=>reactRoot.render(React.createElement(component)));
  return {container,async dispose(){await React.act(async()=>reactRoot.unmount());container.remove();}};
}
async function click(node) {assert.ok(node);await React.act(async()=>node.click());}
function button(node,text) {return [...node.querySelectorAll('button')].find(item=>item.textContent===text);}
async function submit(node) {await React.act(async()=>node.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));}

test('every class a complete example renders is styled by styles.css or the example styles',()=>{
  assert.equal(checkExampleClasses(examples),33);
  const table=exampleClassNames(examples['components/table']);
  for(const name of ['idenflu-ui-section','idenflu-ui-section-title']) assert.ok(table.has(name),name);
  const form=exampleClassNames(examples['patterns/form/basic']);
  for(const name of ['form-pattern-required','form-pattern-optional']) assert.ok(form.has(name),name);
  assert.throws(()=>checkExampleClasses({'components/demo':'export const Demo=()=><div className={`site-only ${"x"}`} />;'}),/components\/demo: site-only/);
});

test('copied section titles keep the size and weight of the documents at both widths',async()=>{
  // The first rule is the default and the second one sits in the narrow media query.
  const titles=css=>{
    const text=css.replace(/\/\*[\s\S]*?\*\//g,'');
    const block=text.slice(text.indexOf('.idenflu-ui-section-title'),text.indexOf('.idenflu-ui-section-description'));
    assert.match(block,/@media \(max-width:\s*600px\)/);
    return block.split('@media').map(part=>Object.fromEntries([...part.matchAll(/(font-size|line-height|font-weight|letter-spacing):\s*([^;]+);/g)].map(match=>[match[1],match[2]])));
  };
  const documented=titles(await readFile(join(siteRoot,'components/section.css'),'utf8'));
  assert.equal(documented.length,2);
  assert.deepEqual(titles(exampleStyles),documented);
});

test('all complete examples typecheck against public package declarations and have no private imports',()=>{
  assert.equal(checkCompleteExamples(examples),33);
  for(const [route,code] of Object.entries(examples)) {
    assert.doesNotMatch(code,/from\s+['"]\./);
    assert.deepEqual(
      [...code.matchAll(/^import '@idenflu\/idf-ui-react\/([^']+\.css)';$/gm)].map(match => match[1]),
      ['styles.css'],
    );
    if (completeExampleEntries[route][1] === null) {
      assert.doesNotMatch(code,/const exampleStyles/);
      assert.equal(typeof components.get(route), 'function', route);
    } else assert.match(code,/const exampleStyles/);
  }
  assert.throws(()=>checkCompleteExamples({'broken':'export function Broken() { return <MissingComponent />; }'}),/MissingComponent/);
});

test('inline copy examples in docs site pages typecheck against public package declarations',async()=>{
  const entries=Object.entries(inlineExamples);
  assert.ok(entries.length>=30,`인라인 복사 예제 ${entries.length}개`);
  assert.equal(checkCompleteExamples(inlineExamples),entries.length);
  for(const [source,code] of entries) assert.doesNotMatch(code,/from\s+['"]\./,source);
  // Template substitutions are resolved, so the checked code is the copied code.
  const codeBlock=entries.find(([source])=>source.startsWith('pages/components/code-block/'));
  assert.match(codeBlock[1],/code=\{"\{\\"targets\\"/);
  // An unknown prop such as the former Avatar variant fails the check.
  const avatar=entries.find(([source])=>source.startsWith('pages/components/avatar/'))[1];
  assert.match(avatar,/<Avatar size="md" role="img"/);
  assert.throws(()=>checkCompleteExamples({'avatar-variant':avatar.replace('size="md"','variant="circle"')}),/variant/);
});

test('inline example collection fails on substitutions it cannot resolve',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'idf-ui-site-inline-examples-'));
  try {
    await writeFile(join(folder,'page.tsx'),"const label = String(Date.now());\nexport const code = `import { Button } from '@idenflu/idf-ui-react';\nexport function Example() { return <Button>${label}</Button>; }`;\n");
    // The error names the unresolved expression where it is declared.
    await assert.rejects(collectInlineExamples(folder),/: page\.tsx:1 String\(Date\.now\(\)\)$/);
  }finally{await rm(folder,{recursive:true,force:true});}
});

test('copied Avatar example renders the default circle shape',async()=>{
  const [source,code]=Object.entries(inlineExamples).find(([key])=>key.startsWith('pages/components/avatar/'));
  const f=await mount(source,(await compile(source,code)).AvatarExample);try {
    const avatar=f.container.querySelector('[role="img"][aria-label="김민수"]');
    assert.ok(avatar.classList.contains('idsAvatar-circle'));
    assert.equal(avatar.hasAttribute('shape'),false);
  }finally{await f.dispose();}
});

test('copied Popover example shows the settings icon in its trigger and applies the choices',async()=>{
  const [source,code]=Object.entries(inlineExamples).find(([key])=>key.startsWith('pages/components/popover/'));
  assert.match(code,/^import \{[^}]*\bSettingsIcon\b[^}]*\} from '@idenflu\/idf-ui-react\/icons';$/m);
  const f=await mount(source,(await compile(source,code)).DisplaySettingsExample);try {
    const trigger=button(f.container,'표시 설정');
    assert.ok(trigger);
    // The icon sits directly in the Button, so it follows the label color in every state.
    assert.ok(trigger.querySelector(':scope > svg.idsIcon-root'));
    const status=f.container.querySelector('[role="status"]');
    assert.equal(status.textContent,'설명과 상태 표시 중');
    const description=[...f.container.querySelectorAll('input[type="checkbox"]')].find(input=>input.closest('label')?.textContent==='설명');
    await click(description);
    await click(button(f.container,'적용'));
    assert.equal(status.textContent,'상태 표시 중');
  }finally{await f.dispose();}
});

test('every copied example mounts using only the package and its included local styles',async()=>{
  for(const route of components.keys()) {
    const f=await mount(route);
    try {
      if (completeExampleEntries[route][1] !== null)
        assert.ok(f.container.querySelector('.idenflu-ui-copy-example style'),route);
      const content=route==='components/box' ? 'section[aria-label="프로젝트 정보"]' : 'input,button,table';
      assert.ok(f.container.querySelector(content),route);
    }finally{await f.dispose();}
  }
});

test('copied Table supports selection, all selection and pagination without missing handlers',async()=>{
  const f=await mount('components/table');try {
    const fileTable=f.container.querySelector('[aria-label="공유 파일 목록"]');
    const sizeCell=fileTable.querySelector('tbody tr td:nth-child(4)');
    assert.equal(sizeCell.style.textAlign,'end');
    assert.equal(sizeCell.style.whiteSpace,'nowrap');
    const checkbox=f.container.querySelector('[aria-label="모든 파일 선택"]') || [...f.container.querySelectorAll('input[type="checkbox"]')].find(node=>node.closest('label')?.textContent==='모든 파일 선택');
    assert.ok(checkbox);
    await click(checkbox);
    assert.equal(f.container.querySelectorAll('tr[data-selected="true"]').length,5);
    await click(button(f.container,'선택 해제'));
    assert.equal(f.container.querySelectorAll('tr[data-selected="true"]').length,0);
    const next=button(f.container.querySelector('nav[aria-label="페이지 탐색"]'),'다음');
    await click(next);
    assert.match(f.container.textContent,/5–8 \/ 16개 프로젝트/);
  }finally{await f.dispose();}
});

test('copied Chips include working sort, filter, removal and reset state',async()=>{
  const f=await mount('components/chips');try {
    // Read-only status chips are spans: no button and no tab stop.
    const statusGroup=f.container.querySelector('[aria-label="상태별 칩"]');
    assert.deepEqual([...statusGroup.querySelectorAll('.idsChip-root')].map(node=>node.tagName),['SPAN','SPAN','SPAN','SPAN','SPAN']);
    assert.equal(statusGroup.querySelectorAll('button,[tabindex]').length,0);
    assert.ok(statusGroup.querySelector('.idsChip-root.idsChip-info.idsChip-soft'));
    for(const variant of ['soft','outline','tintedOutline','fill']) {
      const variantCard=f.container.querySelector(`[aria-label="${variant} 외형 칩"]`);
      assert.equal(variantCard.querySelectorAll(`span.idsChip-${variant}:not(.idsChip-closable)`).length,3);
      const select=button(variantCard,'선택');
      await click(select);
      assert.equal(select.getAttribute('aria-pressed'),'true');
      const removeVariant=()=>variantCard.querySelector(`[aria-label="${variant} 칩 삭제"]`);
      await click(removeVariant());
      assert.equal(removeVariant(),null);
      await click(button(variantCard,'되돌리기'));
      assert.equal(removeVariant(),document.activeElement);
    }
    const sortGroup=f.container.querySelector('[aria-label="정렬 기준"]');
    const latest=button(sortGroup,'최신순');
    const byStatus=button(sortGroup,'상태순');
    assert.equal(latest.getAttribute('aria-pressed'),'true');
    await click(byStatus);
    assert.equal(latest.getAttribute('aria-pressed'),'false');
    assert.equal(byStatus.getAttribute('aria-pressed'),'true');
    await click(byStatus);
    assert.equal(byStatus.getAttribute('aria-pressed'),'true');
    await click(f.container.querySelector('[aria-label="홍길동 제거"]'));
    assert.equal(f.container.querySelector('[aria-label="홍길동 제거"]'),null);
    await click(button(f.container,'초기화'));
    assert.ok(f.container.querySelector('[aria-label="홍길동 제거"]'));
    const filterGroup=f.container.querySelector('[aria-label="분야 필터"]');
    const filter=button(filterGroup,'개발');
    await click(filter);assert.equal(filter.getAttribute('aria-pressed'),'true');
    assert.equal(button(filterGroup,'디자인').getAttribute('aria-pressed'),'true');
    await click(filter);assert.equal(filter.getAttribute('aria-pressed'),'false');
    const disabled=f.container.querySelector('[aria-label="비활성 칩 예제"]');
    assert.equal(disabled.querySelectorAll('button:disabled').length,3);
    const card=f.container.querySelector('[aria-label="primary 칩 예제"]');
    const toggle=button(card,'토글');
    await click(toggle);
    assert.equal(toggle.getAttribute('aria-pressed'),'true');
    const remove=()=>card.querySelector('[aria-label="강조 칩 제거"]');
    await click(remove());
    assert.equal(remove(),null);
    await click(button(card,'다시 표시'));
    assert.equal(remove(),document.activeElement);
  }finally{await f.dispose();}
});

test('each form example on a joined page is copied alone, without its neighbours or the page text',()=>{
  const forms=Object.keys(completeExampleEntries).filter(route=>route.startsWith('patterns/form/'));
  assert.equal(forms.length,8);
  for(const route of forms) {
    const [,target]=completeExampleEntries[route];
    const others=forms.filter(other=>other!==route).map(other=>completeExampleEntries[other][1]);
    assert.match(examples[route],new RegExp(`function ${target}\\(`),route);
    for(const other of others) assert.ok(!examples[route].includes(other),`${route}: ${other}`);
    assert.doesNotMatch(examples[route],/idenflu-ui-section-heading|ExampleCode|documentHref/,route);
  }
});

test('standalone pattern demos are copied, typecheck and keep their behavior',async()=>{
  const demos=Object.fromEntries(Object.entries(await collectDemoSources()).filter(([key])=>key.startsWith('patterns/')));
  assert.deepEqual(Object.keys(demos).sort(),['patterns/files/import','patterns/form/basic/required-mark','patterns/save-form/save-pending']);
  assert.equal(checkCompleteExamples(demos),3);
  for(const [key,code] of Object.entries(demos)) assert.doesNotMatch(code,/from\s+['"]\.|className=/,key);

  const pending='patterns/save-form/save-pending';
  const f=await mount(pending,(await compile(pending,demos[pending])).SavePendingExample);try {
    const form=f.container.querySelector('form');
    // Two submissions before the button renders its loading state send one request.
    await React.act(async()=>{for(let count=0;count<2;count+=1) form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
    assert.match(f.container.textContent,/서버가 받은 저장 요청 1건/);
    assert.equal(form.querySelector('[name="title"]').readOnly,true);
    await click(button(f.container,'실패 응답'));
    assert.match(form.querySelector('[role="alert"]').textContent,/입력한 내용은 그대로 두었습니다/);
    assert.equal(form.querySelector('[name="title"]').value,'정기 점검 안내');
    await submit(form);
    await click(button(f.container,'성공 응답'));
    assert.equal(form.querySelector('[role="alert"]'),null);
    assert.equal(form.querySelector(':scope > [role="status"]').textContent,'공지를 저장했습니다.');
  }finally{await f.dispose();}
});

test('copied project grid and toolbar extension run without the documentation styles or data',async()=>{
  const sources=await collectDemoSources(),keys=['data-grid/projects','data-grid/extensions'];
  const demos=Object.fromEntries(keys.map(key=>[key,sources[key]]));
  assert.equal(checkCompleteExamples(demos),2);
  for(const [key,code] of Object.entries(demos)) assert.doesNotMatch(code,/from\s+['"]\.|className=/,key);

  const [projects,extensions]=keys;
  const {ProjectGrid}=await compile(projects,demos[projects]);
  const sorted=[];
  const grid=await mount(projects,()=>React.createElement(ProjectGrid,{onSortChange:sort=>sorted.push(sort)}));try {
    const rows=()=>[...grid.container.querySelectorAll('tbody tr[data-grid-row-id]')];
    assert.equal(rows().length,5);
    assert.match(grid.container.textContent,/120개 항목/);
    await click([...grid.container.querySelectorAll('thead button')].find(item=>item.textContent.trim().startsWith('예산')));
    assert.deepEqual(sorted,[[{columnId:'budget',direction:'asc'}]]);
    assert.equal(rows()[0].dataset.gridRowId,'PRJ-001');
    assert.match(rows()[0].textContent,/디자인 시스템 v2.*김민수.*진행 중.*0원/);
    await click(rows()[0].querySelector('input[type="checkbox"]'));
    assert.match(grid.container.textContent,/1개 선택됨/);
  }finally{await grid.dispose();}
  // The copied component also works without the optional callback.
  const alone=await mount(projects,ProjectGrid);try {
    await click([...alone.container.querySelectorAll('thead button')].find(item=>item.textContent.trim().startsWith('예산')));
    assert.equal(alone.container.querySelector('tbody tr[data-grid-row-id]').dataset.gridRowId,'PRJ-001');
  }finally{await alone.dispose();}

  const {ToolbarExtensionGrid}=await compile(extensions,demos[extensions]);
  const tools=await mount(extensions,ToolbarExtensionGrid);try {
    const row=()=>tools.container.querySelector('tr[data-grid-row-id="extension-4"]');
    const notice=()=>tools.container.querySelector(':scope > p[role="status"]').textContent;
    await click(button(tools.container,'프로젝트 추가'));
    assert.equal(notice(),'새 프로젝트 4를 추가했습니다.');
    await click(row().querySelector('input[type="checkbox"]'));
    await click(button(tools.container,'선택 완료 처리'));
    assert.match(row().textContent,/완료/);
    assert.equal(document.activeElement,button(tools.container,'프로젝트 추가'));
    await click(tools.container.querySelector('button[aria-label="확장 예제 데이터 초기화"]'));
    assert.equal(row(),null);
    assert.equal(notice(),'샘플 데이터 3개를 복원했습니다.');
  }finally{await tools.dispose();}
});

test('copied basic form validates, previews its real values and resets them',async()=>{
  const f=await mount('patterns/form/basic');try {
    const form=f.container.querySelector('form');await submit(form);
    assert.equal(document.activeElement,form.querySelector('[name="name"]'));
    form.querySelector('[name="name"]').value='예제 사용자';form.querySelector('[name="email"]').value='sample@example.com';
    await submit(form);
    const values=JSON.parse(f.container.querySelector('[aria-label="폼 제출값"]').textContent);
    assert.equal(values.name,'예제 사용자');assert.equal(values.email,'sample@example.com');
    await React.act(async()=>form.reset());
    assert.equal(form.querySelector('[name="name"]').value,'');assert.equal(f.container.querySelector('[aria-label="폼 제출값"]'),null);
  }finally{await f.dispose();}
});

test('copied preference form preserves array values and password preview does not expose secrets',async()=>{
  const f=await mount('patterns/form/preferences');try {
    const form=f.container.querySelector('form');await click(form.querySelector('input[name="channels"][value="email"]'));await click(form.querySelector('input[name="contact"][value="email"]'));await submit(form);
    assert.deepEqual(JSON.parse(f.container.querySelector('[aria-label="폼 제출값"]').textContent).channels,['email']);
  }finally{await f.dispose();}
  const password=await mount('patterns/form/password');try {
    const form=password.container.querySelector('form');for(const name of ['current','password','confirm']) form.querySelector(`[name="${name}"]`).value='private-example-password';
    await submit(form);const preview=password.container.querySelector('[aria-label="폼 제출값"]').textContent;
    assert.doesNotMatch(preview,/private-example-password/);assert.match(preview,/표시하지 않음/);
  }finally{await password.dispose();}
});

test('copied readonly example submits readonly fields and excludes disabled fields',async()=>{
  const f=await mount('patterns/form/states');try {
    await submit(f.container.querySelector('form'));
    const values=JSON.parse(f.container.querySelector('[aria-label="폼 제출값"]').textContent);
    assert.equal(values.accountId,'idenflu-user');assert.ok(values.description);
    for(const key of ['team','project','notifications']) assert.equal(key in values,false);
  }finally{await f.dispose();}
});

for(const [route,label,expected] of [
  ['components/select','선택 제출 데이터',{team:'design',reviewer:null,teams:['design']}],
  ['components/number-fields','금액 제출 데이터',{formValue:'12,500.5',request:{amount:'12500.5'}}],
  ['components/date-picker','날짜 제출 데이터',{request:{date:'2026-11-12',startsOn:'2026-11-12',endsOn:'2026-11-19'},formValues:{date:'2026-11-12',start:'2026-11-12',end:'2026-11-19'}}],
]) test(`copied ${route} binding reads the documented form value shape`,async()=>{
  const f=await mount(route);try {await submit(f.container.querySelector('form'));assert.deepEqual(JSON.parse(f.container.querySelector(`[aria-label="${label}"]`).textContent),expected);}finally{await f.dispose();}
});

test('copied project screens carry the shared project code they use and nothing else',async()=>{
  const counts={'patterns/project-list':14,'patterns/project-detail':14,'patterns/master-detail':14,'patterns/bulk-actions':14};
  for(const [route,count] of Object.entries(counts)) {
    const code=examples[route];
    assert.equal(code.match(/\{ id: "PRJ-\d{3}", name:/g).length,count,route);
    assert.equal(code.match(/const statusColor =/g).length,1,route);
    assert.equal(code.match(/type Project = /g).length,1,route);
    assert.equal(code.includes('const statusOptions ='),['patterns/project-detail','patterns/bulk-actions'].includes(route),route);
    assert.doesNotMatch(code,/project-data/,route);
  }
  // Apart from the replaced import, the authored source is copied as it is, comments included.
  const source=await readFile(join(siteRoot,'pages/patterns/project-detail/example.tsx'),'utf8');
  const body=source.slice(source.indexOf('type ProjectRecord')).trimEnd();
  assert.ok(examples['patterns/project-detail'].endsWith(body));
});

test('inlining rejects local imports that a copied file could not keep',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'idf-ui-site-shared-modules-'));
  try {
    const file=join(folder,'example.tsx');
    await writeFile(join(folder,'data.tsx'),'// Shared.\nexport const base = 1;\n/** Doubled. */\nexport const double = base * 2;\nexport const unused = 3;\n');
    await writeFile(file,'import { double } from "./data";\nexport const value = double;\n');
    const code=await inlineSharedModules(file);
    assert.match(code,/const base = 1;\n\n\/\*\* Doubled\. \*\/\nconst double = base \* 2;/);
    assert.doesNotMatch(code,/unused|import/);
    for(const statement of ['import data from "./data";','import * as data from "./data";','import { double as two } from "./data";','import { missing } from "./data";']) {
      await writeFile(file,statement+'\n');
      await assert.rejects(inlineSharedModules(file),/지원하지 않는 가져오기/,statement);
    }
  }finally{await rm(folder,{recursive:true,force:true});}
});

test('copied detail screen picks an owner into the draft and saves only that value',async()=>{
  // jsdom has no modal dialogs.
  dom.window.HTMLDialogElement.prototype.showModal??=function showModal() { this.setAttribute('open',''); };
  dom.window.HTMLDialogElement.prototype.close??=function close() { this.removeAttribute('open'); };
  dom.window.HTMLElement.prototype.scrollIntoView??=()=>{};
  const f=await mount('patterns/project-detail');try {
    const opener=()=>f.container.querySelector('button[data-project-id="PRJ-003"]');
    await click(opener());
    const drawer=f.container.querySelector('dialog')??document.querySelector('dialog');
    const owner=()=>[...drawer.querySelectorAll('input')].find(input=>input.labels?.[0]?.textContent.startsWith('담당자'));
    const search=()=>drawer.querySelector('input[role="combobox"][aria-label="사내 담당자 검색"]');
    const choose=async name=>{
      await click(button(drawer,'사내 담당자 찾기'));
      assert.equal(search().value,'');
      assert.equal(document.activeElement,search());
      await click(search());
      await click([...document.querySelectorAll('[role="option"]')].find(option=>option.textContent.startsWith(name)));
    };
    await click(button(drawer,'수정'));
    assert.equal(search(),null);
    await click(button(drawer,'사내 담당자 찾기'));
    await click(button(drawer,'선택 없이 닫기'));
    assert.equal(search(),null);
    assert.equal(owner().value,'박지훈');
    assert.equal(document.activeElement,button(drawer,'사내 담당자 찾기'));
    await choose('한도윤');
    assert.equal(owner().value,'한도윤');
    assert.equal(search(),null);
    assert.equal(document.activeElement,owner());
    await click(button(drawer,'취소'));
    await click(button(drawer,'수정'));
    assert.equal(owner().value,'박지훈');
    await choose('한도윤');
    await submit(drawer.querySelector('form'));
    await React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,600));});
    assert.match(opener().closest('tr').textContent,/한도윤/);
  }finally{await f.dispose();}
});

test('the two project forms share the name and address rules and the save form lists them in the error summary',async()=>{
  for(const route of ['patterns/form/project','patterns/save-form']) {
    assert.equal(examples[route].match(/function projectFieldIssues\(/g).length,1,route);
    assert.equal(examples[route].match(/function ErrorSummary\(/g).length,1,route);
  }
  // Only the summary is taken from the form helpers, not their submit flow or mock server.
  assert.doesNotMatch(examples['patterns/save-form'],/useServerForm|SubmitActions|FormFailure|previewFormData|validateDraft/);

  // The save form checks the focused element against this constructor.
  globalThis.HTMLButtonElement??=dom.window.HTMLButtonElement;
  for(const route of ['patterns/form/project','patterns/save-form']) {
    const f=await mount(route);try {
      const form=f.container.querySelector('form'),slug=()=>[...form.querySelectorAll('input')].find(input=>input.labels?.[0]?.textContent.startsWith('프로젝트 주소'));
      const summary=()=>form.querySelector('[role="region"][aria-labelledby]');
      const type=value=>React.act(async()=>{
        Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(slug(),value);
        slug().dispatchEvent(new Event('input',{bubbles:true}));
      });
      await submit(form);
      assert.match(summary().textContent,/2개 항목을 확인해주세요.*프로젝트 이름을 입력해주세요\..*프로젝트 주소를 입력해주세요\./,route);
      await type('Design System');
      assert.match(summary().textContent,/영문 소문자, 숫자와 하이픈으로 입력해주세요\./,route);
      await click(summary().querySelectorAll('a')[1]);
      assert.equal(document.activeElement,slug(),route);
      await type(' design-system ');
      assert.doesNotMatch(summary().textContent,/프로젝트 주소/,route);
    }finally{await f.dispose();}
  }
});
