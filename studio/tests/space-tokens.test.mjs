import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {packageRoot,studioRoot} from '../scripts/runtime.mjs';
import {documentStyles} from '../scripts/styles.mjs';

const withoutComments=text=>text.replace(/\/\*[\s\S]*?\*\//g,'');
const references=text=>[...withoutComments(text).matchAll(/var\(\s*(--space-[\w-]+)\s*[,)]/g)].map(match=>match[1]);
const packageSpaces=new Set([...withoutComments(await readFile(join(packageRoot,'src/styles/space.css'),'utf8')).matchAll(/(--space-[\w-]+)\s*:/g)].map(match=>match[1]));

// Custom properties a stylesheet declares, with the selector of the rule that scopes them.
function declarations(text) {
  const css=withoutComments(text),found=[],selectors=[];
  let start=0;
  for(let index=0;index<css.length;index+=1) {
    const char=css[index];
    if(char==='{') { selectors.push(css.slice(start,index).trim()); start=index+1; }
    else if(char==='}') { selectors.pop(); start=index+1; }
    else if(char===';') start=index+1;
    else if(char==='-' && css.startsWith('--space-',index) && /^--space-[\w-]+\s*:/.test(css.slice(index))) {
      found.push({name:css.slice(index).match(/^--space-[\w-]+/)[0],selector:selectors.at(-1) ?? ''});
    }
  }
  return found;
}

async function* sourceFiles(directory) {
  for(const entry of await readdir(directory,{withFileTypes:true})) {
    const path=join(directory,entry.name);
    if(entry.isDirectory()) { if(!['dist','scripts','tests','node_modules'].includes(entry.name)) yield* sourceFiles(path); }
    else if(/\.tsx?$/.test(entry.name)) yield path;
  }
}

test('the package defines the current two-digit spacing names',()=>{
  for(const name of ['--space-unit','--space-01','--space-05','--space-06','--space-08','--space-10','--space-12']) assert.ok(packageSpaces.has(name),name);
  assert.equal(packageSpaces.has('--space-5'),false);
});

test('Studio stylesheets only use spacing variables the package or their own scope defines',async()=>{
  const missing=[];
  for(const file of [...documentStyles,'studio.css']) {
    const text=await readFile(join(studioRoot,'styles',file),'utf8');
    const local=declarations(text);
    // A panel may pin its own scale (the settings dialog keeps 4px steps); it must not redefine the document root.
    for(const {name,selector} of local) assert.doesNotMatch(selector,/^(?::root|html|body)\b/,`${file}: ${name} in ${selector}`);
    const scoped=new Set(local.map(item=>item.name));
    for(const name of references(text)) if(!packageSpaces.has(name) && !scoped.has(name)) missing.push(`${file}: ${name}`);
  }
  assert.deepEqual([...new Set(missing)],[]);
});

test('Studio examples and copied example styles use the current spacing names',async()=>{
  const missing=[];
  const files=[join(studioRoot,'scripts/complete-examples.mjs')];
  for await(const file of sourceFiles(studioRoot)) files.push(file);
  for(const file of files) {
    for(const name of references(await readFile(file,'utf8'))) if(!packageSpaces.has(name)) missing.push(`${relative(studioRoot,file)}: ${name}`);
  }
  assert.deepEqual([...new Set(missing)],[]);
});
