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
  entryPoints:[join(siteRoot,'pages/getting-started/playground/editors.ts')],
  bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
  alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
  plugins:[{name:'shared-react-runtime',setup(build){
    build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
  }}],
});
const filename=join(temporary,'editors.mjs');
await writeFile(filename,result.outputFiles[0].text);
const {playgroundEditors,findEditor,searchEditors}=await import(pathToFileURL(filename).href);
const names=query=>searchEditors(query).map(({name})=>name);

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

test('each entry renders one section with the id shared links use and the editor of that component',()=>{
  for(const {id,name,Demo} of playgroundEditors) {
    const markup=renderToStaticMarkup(React.createElement(Demo));
    assert.deepEqual([...markup.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map(([,value])=>value).filter(value=>value.endsWith('-playground')),[id],name);
    assert.ok(markup.includes(`aria-label="${name} 조합 편집기"`),name);
  }
});

test('an address or a query finds an editor by name, an exact name first, or by its document words',()=>{
  assert.equal(findEditor('text-field-playground-title')?.name,'TextField');
  assert.equal(findEditor('text-field-playground')?.route,'components/text-fields');
  for(const section of [undefined,'','button','toString','__proto__']) assert.equal(findEditor(section),undefined);
  assert.equal(names('').length,playgroundEditors.length);
  assert.deepEqual(names('select'),['Select','MultiSelect']);
  assert.deepEqual(names(' DATAGRID '),['DataGrid']);
  assert.ok(names('버튼').includes('Button'));
  assert.deepEqual(names('없는컴포넌트'),[]);
});
