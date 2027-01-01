import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {checkCompleteExamples} from '../scripts/check-complete-examples.mjs';
import {collectInlineExamples,isCopiedModule} from '../scripts/inline-examples.mjs';

const ts=packageRequire('typescript');
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const folder=join(siteRoot,'pages/components/buttons');

/** Every example and CodeBlock code on the Buttons page, keyed by file:line. Identifiers name a const in the same file. */
async function buttonSnippets() {
  const snippets={};
  for(const name of (await readdir(folder)).filter(file=>file.endsWith('.tsx'))) {
    const file=join(folder,name);
    const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const constants=new Map();
    const text=node=>{
      if(ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
      if(ts.isIdentifier(node) && constants.has(node.text)) return text(constants.get(node.text));
      throw new Error(`${name}: CodeBlock code를 해석할 수 없습니다: ${node.getText(source)}`);
    };
    for(const statement of source.statements) if(ts.isVariableStatement(statement)) for(const declaration of statement.declarationList.declarations) if(ts.isIdentifier(declaration.name) && declaration.initializer) constants.set(declaration.name.text,declaration.initializer);
    const visit=node=>{
      const element=ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
      if(['CodeBlock','ExampleFrame'].includes(element?.tagName.getText(source))) {
        const code=element.attributes.properties.find(property=>ts.isJsxAttribute(property) && property.name.getText(source)==='code');
        const language=element.attributes.properties.find(property=>ts.isJsxAttribute(property) && property.name.getText(source)==='language');
        // Only React snippets are typechecked; the style section also shows CSS.
        if(language?.initializer?.text==='css') return;
        const value=code.initializer;
        const {line}=source.getLineAndCharacterOfPosition(node.getStart(source));
        snippets[`${name}:${line+1}`]=text(ts.isJsxExpression(value) ? value.expression : value);
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
  }
  return snippets;
}

const snippets=await buttonSnippets();
const fragments=Object.entries(snippets).filter(([,code])=>!isCopiedModule(code));
// A JSX fragment is checked as the body of a component with the public Button imports in scope.
const checkedModule=code=>`import { Box, Button, ButtonLink, IconButton } from '@idenflu/idf-ui-react';
import { CopyIcon, DownloadIcon, ExternalLinkIcon, PlusIcon, SaveIcon, SettingsIcon, TrashIcon } from '@idenflu/idf-ui-react/icons';

// Stands in for the router link that an app imports.
const Link = (props: { to?: string; href?: string }) => <a href={props.to ?? props.href} />;

declare const projectUrl: string | undefined;
declare const openProject: () => void;
declare const reload: () => void;
declare const remove: () => void;

export function Snippet() {
  return <>
${code.replace(/^import .+;\n+/gm,'')}
  </>;
}`;

test('Buttons copy snippets parse and typecheck against the public declarations',()=>{
  assert.equal(fragments.length,11,Object.keys(snippets).join(', '));
  for(const [source,code] of fragments) for(const [,from] of code.matchAll(/^import .+ from ["']([^"']+)["'];$/gm)) assert.equal(from,'@idenflu/idf-ui-react',source);
  assert.equal(checkCompleteExamples(Object.fromEntries(fragments.map(([source,code])=>[source.replace(/\W+/g,'-'),checkedModule(code)]))),fragments.length);
  // A broken opening tag, like the former `<Button loading={loading}` copy, fails the check.
  assert.throws(()=>checkCompleteExamples({broken:checkedModule('<Button loading={false}\n  저장하기\n</Button>')}));
});

test('Buttons snippets show the documented defaults, twelve combinations and accessible icon names',()=>{
  const code=Object.values(snippets).join('\n');
  assert.match(snippets[Object.keys(snippets).find(key=>key.startsWith('basic-demo.tsx'))],/<Button>저장<\/Button>/);
  const appearance=snippets[Object.keys(snippets).find(key=>key.startsWith('color-demo.tsx'))];
  for(const variant of ['default','soft','outline','ghost']) for(const [color,label] of [['primary','저장'],['secondary','취소'],['danger','삭제']]) {
    const props=[variant==='default' ? '' : ` variant="${variant}"`,color==='primary' ? '' : ` color="${color}"`].join('');
    assert.match(appearance,new RegExp(`<Button${props}>${label}</Button>`),`${variant} ${color}`);
  }
  // IconButton defaults to ghost and secondary, so the examples name the props that keep the Button look.
  for(const [props,label] of [[' variant="default" color="primary"','추가'],[' variant="outline" color="primary"','다운로드'],[' variant="default"','복사'],[' color="primary"','설정 열기'],[' variant="default" color="danger"','삭제']])
    assert.match(code,new RegExp(`<IconButton${props} label="${label}">`));
  assert.doesNotMatch(code,/iconOnly/);
  for(const size of ['sm','md','lg']) assert.match(code,new RegExp(`<Button size="${size}">\\n  <PlusIcon />\\n  추가\\n</Button>`));
  for(const state of ['disabled','loading']) assert.match(code,new RegExp(`<Button variant=\\{variant\\} ${state}>저장</Button>`));
});

const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','Node','Event','MouseEvent']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=packageRequire('react');
const {createRoot}=packageRequire('react-dom/client');
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-button-examples-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});

async function compile(code) {
  const result=await build({
    stdin:{contents:code.replace(/^import '@idenflu\/idf-ui-react\/[^']+\.css';$/gm,''),loader:'tsx',resolveDir:temporary},
    bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
    alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
    plugins:[{name:'shared-react-runtime',setup(build){
      build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
    }}],
  });
  const filename=join(temporary,'save-button.mjs');
  await writeFile(filename,result.outputFiles[0].text);
  return import(pathToFileURL(filename).href);
}

test('copied save example blocks repeated clicks while loading like the docs site demo',async()=>{
  const examples=await collectInlineExamples();
  const [source,code]=Object.entries(examples).find(([key])=>key.startsWith('pages/components/buttons/loading-demo.tsx'));
  assert.equal(checkCompleteExamples({[source]:code}),1);
  const {SaveButtonExample}=await compile(code);
  const timers=[];
  const setTimeout=window.setTimeout;
  window.setTimeout=(callback,delay)=>timers.push({callback,delay});
  const container=document.createElement('div');document.body.append(container);
  const root=createRoot(container);
  try {
    await React.act(async()=>root.render(React.createElement(SaveButtonExample)));
    const button=container.querySelector('button');
    const status=container.querySelector('[role="status"][aria-label="저장 상태"]');
    assert.equal(button.textContent,'저장하기');
    await React.act(async()=>button.click());
    assert.equal(button.disabled,true);
    assert.equal(button.getAttribute('aria-busy'),'true');
    assert.equal(status.textContent,'저장하는 중입니다.');
    await React.act(async()=>button.dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.deepEqual(timers.map(({delay})=>delay),[1000],'a second click during loading does not save again');
    await React.act(async()=>timers[0].callback());
    assert.equal(button.disabled,false);
    assert.equal(button.hasAttribute('aria-busy'),false);
    assert.equal(status.textContent,'1번 저장했습니다.');
  } finally {
    window.setTimeout=setTimeout;
    await React.act(async()=>root.unmount());
    container.remove();
  }
});
