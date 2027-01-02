import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {dirname, join, posix} from 'node:path';
import {test} from 'node:test';
import {promisify} from 'node:util';
import {crc32} from 'node:zlib';
import {packageRequire, siteRoot} from '../scripts/runtime.mjs';
import {generateDocumentContents} from '../scripts/search-index.mjs';
import {checkTemplateIds, createTemplateMetadata, createTemplateModules, createTemplateProjects, minimumPackageVersion, readTemplates, templatePage} from '../scripts/template-projects.mjs';

const ts=packageRequire('typescript');
const {build}=packageRequire('esbuild');
const run=promisify(execFile);
const systemRoot=join(siteRoot,'..');
const templates=await readTemplates();
const projects=await createTemplateProjects();
const zipModule=await build({entryPoints:[join(siteRoot,'templates/zip.ts')],bundle:true,write:false,format:'esm',platform:'node'});
const {createZip}=await import(`data:text/javascript;base64,${Buffer.from(zipModule.outputFiles[0].text).toString('base64')}`);

test('every template has a folder, a standalone screen, a download and a document of its own',async()=>{
  const ids=templates.map(item=>item.id);
  assert.equal(new Set(ids).size,ids.length);
  const folders=(await readdir(join(siteRoot,'templates'),{withFileTypes:true})).filter(item=>item.isDirectory()&&item.name!=='shared').map(item=>item.name);
  assert.deepEqual(folders.sort(),[...ids].sort());
  const routes=JSON.parse(await readFile(join(siteRoot,'routes.json'),'utf8')), documents=routes.filter(item=>item.group==='Templates');
  // The overview first, then one document per template in the order of the catalog. No name is listed a second time as an example.
  assert.deepEqual(documents.map(({route,title})=>({route,title})),[{route:'templates',title:'템플릿 개요'},...templates.map(({id,title})=>({route:`templates/${id}`,title}))]);
  assert.deepEqual(documents.filter(item=>item.examples).map(item=>item.route),[]);
  // The two templates whose pattern explains something else keep leading to it.
  assert.deepEqual(templates.filter(({id})=>['dashboard','permissions'].includes(id)).map(({pattern})=>pattern),['patterns/dashboard','patterns/permissions']);
  for(const {id,pattern} of templates) if(pattern) assert.ok(routes.some(item=>item.route===pattern),`${id} → ${pattern}`);
  assert.deepEqual(Object.keys(await createTemplateMetadata()).sort(),ids.flatMap(id=>[`template-${id}.json`,`template-styles-${id}.json`]).sort());
});

/** Bundles a generated module as the site does, with an empty stand-in for everything it imports. */
async function bundleModule(name,source) {
  const {metafile}=await build({
    entryPoints:[name],outdir:'/out',bundle:true,splitting:true,write:false,format:'esm',metafile:true,logLevel:'silent',
    plugins:[{name:'stand-ins',setup({onResolve,onLoad}) {
      onResolve({filter:/.*/},({path,kind})=>({path,namespace:kind==='entry-point'?'generated':'stand-in'}));
      onLoad({filter:/.*/,namespace:'generated'},()=>({contents:source,loader:'ts'}));
      onLoad({filter:/.*/,namespace:'stand-in'},({path})=>({contents:`export const App=${JSON.stringify(path)}; export default App; export {App as ${/\/([\w-]+)\/page$/.test(path)?templatePage({id:path.match(/\/([\w-]+)\/page$/)[1]}).component:'Other'}};`,loader:'js'}));
    }}],
  });
  return Object.entries(metafile.inputs).find(([path])=>path.startsWith('generated:'))[1].imports.map(({path,kind})=>({path:path.replace(/^stand-in:/,''),kind}));
}

test('the catalog alone makes the loaders of every screen, style, download and document',async()=>{
  const added=[...templates,{id:'new-screen'}], ids=added.map(({id})=>id), modules=createTemplateModules(added);
  const imports=Object.fromEntries(await Promise.all(Object.entries(modules).map(async([name,source])=>[name,await bundleModule(name,source)])));
  const expected=(kind,...paths)=>paths.flatMap(path=>ids.map(id=>({path:path(id),kind})));
  // One dynamic import per template: opening a screen or a download never loads the other ones.
  assert.deepEqual(imports,{
    'template-screens.ts':expected('dynamic-import',id=>`../templates/${id}/App`,id=>`./template-styles-${id}.json`),
    'template-files.ts':expected('dynamic-import',id=>`./template-${id}.json`),
    'template-pages.ts':expected('import-statement',id=>`../pages/templates/${id}/page`),
  });
  for(const id of ids) {
    assert.ok(modules['template-screens.ts'].includes(`  "${id}": () => import("../templates/${id}/App")`),id);
    assert.ok(modules['template-screens.ts'].includes(`  "${id}": () => import("./template-styles-${id}.json")`),id);
    assert.ok(modules['template-files.ts'].includes(`  "${id}": () => import("./template-${id}.json")`),id);
    assert.ok(modules['template-pages.ts'].includes(`  "templates/${id}": { Page: ${templatePage({id}).component} }`),id);
  }
  assert.equal(templatePage({id:'new-screen'}).component,'NewScreenTemplate');
  for(const template of templates) {
    const {folder,component}=templatePage(template);
    assert.match(await readFile(join(siteRoot,'pages',folder,'page.tsx'),'utf8'),new RegExp(`export function ${component}\\b`),template.id);
    assert.match(await readFile(join(siteRoot,'templates',template.id,'App.tsx'),'utf8'),/export function App\b/,template.id);
  }
});

test('the site keeps no second list of templates and the build rejects an ID it cannot use',async()=>{
  const [catalog,runtime,project,pages]=await Promise.all(['templates/catalog.ts','templates/runtime.tsx','templates/project.ts','pages/index.ts'].map(file=>readFile(join(siteRoot,file),'utf8')));
  assert.match(runtime,/from "\.\.\/dist\/template-screens"/);
  assert.match(project,/from "\.\.\/dist\/template-files"/);
  assert.match(pages,/^ {2}\.\.\.templatePages,$/m);
  for(const {id} of templates) {
    assert.equal(catalog.split(`"${id}"`).length-1,1,`${id} is written once in the catalog`);
    for(const [name,source] of Object.entries({runtime,project})) assert.doesNotMatch(source,new RegExp(`import\\("[^"]*\\b${id}(?:/App|\\.json)"\\)`),`${name}: ${id}`);
    assert.ok(!pages.includes(`templates/${id}`),`pages/index.ts: ${id}`);
  }
  assert.throws(()=>checkTemplateIds([{id:'orders'},{id:'orders'}]),/중복/);
  for(const id of [undefined,null,'Orders','order_list','../orders','shared','overview','styles-orders']) assert.throws(()=>checkTemplateIds([{id}]),/쓸 수 없습니다/,id);
});

test('search finds the document of every template',async()=>{
  const documents=(await generateDocumentContents()).filter(({route})=>route.startsWith('templates/'));
  assert.deepEqual(documents.map(({route})=>route),templates.map(({id})=>`templates/${id}`));
  for(const [index,{id}] of templates.entries()) assert.ok(documents[index].contents.some(({section})=>section===`${id}-example`),id);
});

test('each task links to its downloaded files and the documents of the components it uses',async()=>{
  const source=await readFile(join(siteRoot,'templates/guide.ts'),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
  const {templateGuides,templateCategories,componentDocuments}=await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
  const routes=JSON.parse(await readFile(join(siteRoot,'routes.json'),'utf8'));
  const components=new Set(routes.filter(item=>item.route.startsWith('components/')).map(item=>item.route));
  assert.deepEqual(Object.keys(templateGuides).sort(),templates.map(item=>item.id).sort());
  for(const {id} of templates) {
    const {works,category}=templateGuides[id];
    assert.ok(templateCategories[category],id);
    assert.ok(works.length>0,id);
    for(const work of works) {
      const label=`${id} / ${work.name}`;
      assert.ok(work.files[0]?.endsWith('.tsx'),label);
      const used=new Set();
      for(const name of work.files) {
        const file=projects[id][`src/${id}/${name}`];
        assert.ok(file,`${label} → ${name}`);
        const module=ts.createSourceFile(name,file,ts.ScriptTarget.Latest);
        for(const node of module.statements) {
          if(!ts.isImportDeclaration(node)||node.moduleSpecifier.text!=='@idenflu/idf-ui-react') continue;
          const bindings=node.importClause?.namedBindings;
          if(bindings&&ts.isNamedImports(bindings)) for(const item of bindings.elements) used.add((item.propertyName??item.name).text);
        }
      }
      for(const component of work.components) {
        assert.ok(components.has(componentDocuments[component]),`${label} → ${component} document`);
        assert.ok(used.has(component),`${label} → ${component} import`);
      }
    }
  }
});

test('a download contains the source the preview runs and nothing from the documentation',async()=>{
  for(const {id,title,tasks,kept} of templates) {
    const files=projects[id];
    for(const [path,text] of Object.entries(files)) {
      const [, folder, name]=path.match(/^src\/([^/]+)\/(.+)$/)??[];
      if(folder) assert.equal(text,await readFile(join(siteRoot,'templates',folder,name),'utf8'),path);
      if(folder) assert.ok(folder===id||folder==='shared',path);
      if(!/\.tsx?$/.test(path)||path==='vite.config.ts') continue;
      for(const {fileName} of ts.preProcessFile(text).importedFiles) {
        if(fileName.startsWith('.')) {
          const target=posix.join(dirname(path),fileName);
          assert.ok([target,`${target}.ts`,`${target}.tsx`].some(candidate=>candidate in files),`${path} → ${fileName}`);
        } else assert.match(fileName,/^(?:react|react-dom\/client|@idenflu\/idf-ui-react(?:\/icons|\/styles\.css|\/normalize\.css)?)$/,path);
      }
    }
    assert.ok(files['README.md'].startsWith(`# ${title}\n`));
    for(const task of tasks) assert.ok(files['README.md'].includes(task));
    // A screen that keeps values in the browser says so, as the README otherwise promises a fresh start.
    const source=Object.entries(files).filter(([path])=>path.startsWith(`src/${id}/`)).map(([,text])=>text).join('\n');
    assert.equal(/localStorage|sessionStorage|indexedDB/.test(source),Boolean(kept),id);
    if(kept) assert.ok(files['README.md'].includes(kept),id);
    // The registry address only; a token never goes into a download.
    assert.equal(files['.npmrc'],'@idenflu:registry=https://npm.pkg.github.com\n');
    const {dependencies}=JSON.parse(files['package.json']);
    assert.deepEqual(Object.keys(dependencies).sort(),['@idenflu/idf-ui-react','react','react-dom']);
    assert.equal(dependencies['@idenflu/idf-ui-react'],`^${minimumPackageVersion}`,id);
  }
});

test('template styles read declared public tokens and leave package classes alone',async()=>{
  const {default:tokens}=await import('../../packages/react/dist/tokens.json',{with:{type:'json'}});
  const known=JSON.stringify(tokens);
  for(const [id,files] of Object.entries(projects)) for(const [path,text] of Object.entries(files)) {
    if(!path.startsWith('src/')) continue;
    assert.doesNotMatch(text,/--_ids|\.ids[A-Z]|["' ]ids[A-Z]\w+-/,`${id} ${path}`);
    for(const [,name] of text.matchAll(/var\((--ids-[\w-]+)/g)) assert.ok(known.includes(`"${name}"`),`${id} ${path} ${name}`);
  }
});

test('each project type-checks with its own settings against the public package',async t=>{
  // Inside the repository so the package and React resolve as they do after npm install.
  const parent=join(systemRoot,'node_modules/.cache');
  await mkdir(parent,{recursive:true});
  const directory=await mkdtemp(join(parent,'idenflu-templates-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  await mkdir(join(directory,'node_modules/@idenflu'),{recursive:true});
  await mkdir(join(directory,'node_modules/@types'));
  await symlink(join(systemRoot,'packages/react'),join(directory,'node_modules/@idenflu/idf-ui-react'),'dir');
  for(const name of ['react','react-dom']) await symlink(join(systemRoot,'packages/react/node_modules/@types',name),join(directory,'node_modules/@types',name),'dir');
  // Two compilers at a time: each needs several hundred megabytes. Every project is still checked and reported.
  const waiting=Object.entries(projects).values(), failures=[];
  const check=async()=>{ for(const [id,files] of waiting) {
    for(const [path,text] of Object.entries(files)) {
      await mkdir(dirname(join(directory,id,path)),{recursive:true});
      await writeFile(join(directory,id,path),text);
    }
    await run(process.execPath,[packageRequire.resolve('typescript/bin/tsc'),'--noEmit','-p',join(directory,id)]).catch(error=>failures.push(`${id}\n${error.stdout||error}`));
  } };
  await Promise.all([check(),check()]);
  assert.deepEqual(failures,[]);
});

/** Reads an archive from its central directory, as unzip tools do. */
function readZip(bytes) {
  const buffer=Buffer.from(bytes), end=buffer.length-22;
  assert.equal(buffer.readUInt32LE(end),0x06054b50);
  const count=buffer.readUInt16LE(end+10), files={};
  let entry=buffer.readUInt32LE(end+16);
  assert.equal(entry+buffer.readUInt32LE(end+12),end);
  for(let index=0;index<count;index+=1) {
    assert.equal(buffer.readUInt32LE(entry),0x02014b50);
    assert.equal(buffer.readUInt16LE(entry+8)&0x0800,0x0800,'UTF-8 names');
    assert.equal(buffer.readUInt16LE(entry+10),0,'stored without compression');
    const size=buffer.readUInt32LE(entry+24), length=buffer.readUInt16LE(entry+28), local=buffer.readUInt32LE(entry+42);
    const name=buffer.toString('utf8',entry+46,entry+46+length);
    assert.equal(buffer.readUInt32LE(local),0x04034b50);
    // The local header repeats the fields of the directory entry.
    assert.deepEqual(buffer.subarray(local+4,local+30),buffer.subarray(entry+6,entry+32));
    assert.equal(buffer.toString('utf8',local+30,local+30+length),name);
    const data=buffer.subarray(local+30+length,local+30+length+size);
    assert.equal(buffer.readUInt32LE(entry+16),crc32(data),name);
    files[name]=data.toString('utf8');
    entry+=46+length;
  }
  return files;
}

test('the ZIP holds the same files in one folder, with valid checksums and Korean names',()=>{
  const files={...projects.contracts,'빈 파일.txt':''};
  assert.deepEqual(readZip(createZip('project',files)),Object.fromEntries(Object.entries(files).map(([path,text])=>[`project/${path}`,text])));
});
