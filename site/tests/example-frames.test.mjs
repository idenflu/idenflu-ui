import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {dirname,join,relative} from 'node:path';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

const ts=packageRequire('typescript');
const pages=join(siteRoot,'pages/components');
const frames=new Set(['ExampleFrame','ExampleSource','ExampleCode']);

// Copy code outside an example frame, with the reason. Everything else shows its preview and code together.
const noPreview='미리보기 없이 방법만 설명하는 코드';
const style='스타일 표 아래에서 변수나 클래스 지정 방법을 보여 주는 코드';
const exceptions={
  'buttons/link-demo.tsx':[2,noPreview],
  'buttons/api-reference.tsx':[1,style],
  'chips/api-reference.tsx':[1,style],
  'dialog/api-reference.tsx':[1,style],
  'date-picker/api-reference.tsx':[1,style],
  'time-picker/page.tsx':[1,style],
  'data-grid/api-reference.tsx':[1,'API 표의 타입과 형식 예시'],
  'data-grid/column-virtual-demo.tsx':[1,noPreview],
  'data-grid/page.tsx':[1,noPreview],
  'link/page.tsx':[1,noPreview],
  'code-block/highlight-demo.tsx':[1,'CodeBlock 자체가 미리보기'],
  'code-block/page.tsx':[1,'CodeBlock 자체가 미리보기'],
};

async function* sources(directory) {
  for(const entry of await readdir(directory,{withFileTypes:true})) {
    const path=join(directory,entry.name);
    if(entry.isDirectory()) yield* sources(path);
    else if(entry.name.endsWith('.tsx') && !entry.name.endsWith('.example.tsx')) yield path;
  }
}
const openingOf=node=>ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;

test('component documents keep a preview and its copy code in one frame',async()=>{
  const outside={};
  for await(const path of sources(pages)) {
    const source=ts.createSourceFile(path,await readFile(path,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const visit=node=>{
      const opening=openingOf(node);
      if(opening?.tagName.getText(source)==='CodeBlock' && opening.attributes.properties.some(item=>item.name?.getText(source)==='copy')) {
        const name=relative(pages,path).replaceAll('\\','/');
        outside[name]=(outside[name] ?? 0)+1;
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
  }
  assert.deepEqual(outside,Object.fromEntries(Object.entries(exceptions).map(([name,[count]])=>[name,count])));
});

// The copy code of a *.example.tsx is its source, so the page must render that same file.
test('a page that shows the source of an example file also renders it',async()=>{
  const shown=new Set();
  for await(const path of sources(pages)) {
    const text=await readFile(path,'utf8');
    const rendered=new Set([...text.matchAll(/from\s+['"](\.[^'"]+)\.example['"]/g)]
      .map(([,from])=>relative(pages,join(dirname(path),from)).replaceAll('\\','/')));
    for(const [,key] of text.matchAll(/\bsources\[['"]([^'"]+)['"]\]/g)) {
      assert.ok(rendered.has(key),`${relative(pages,path)}: ${key}`);
      shown.add(key);
    }
  }
  for(const key of ['data-grid/projects','data-grid/extensions']) assert.ok(shown.has(key),key);
});

test('examples of one file name their code regions separately',async()=>{
  for await(const path of sources(pages)) {
    const source=ts.createSourceFile(path,await readFile(path,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const labels=[];
    const visit=node=>{
      const opening=openingOf(node);
      if(frames.has(opening?.tagName.getText(source))) {
        const label=opening.attributes.properties.find(item=>item.name?.getText(source)==='label')?.initializer?.getText(source);
        // The three DateTimePicker usages share a name, but tabs show one at a time.
        if(label && !path.endsWith('usage-examples.tsx')) labels.push(label);
      }
      ts.forEachChild(node,visit);
    };
    visit(source);
    assert.deepEqual(labels,[...new Set(labels)],relative(pages,path));
  }
});
