import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {generateTokenUsages} from '../scripts/token-usages.mjs';

const {build}=packageRequire('esbuild');
const bundle=await build({
  stdin:{contents:'export * from "./design-tokens/relations";export * from "./design-tokens/usage";export {designTokenCatalog} from "./design-tokens/catalog"',resolveDir:siteRoot},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',alias:publicAliases,
});
const tokens=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const define=(name,light,dark=light)=>({name,light:[light],dark:[dark]});
const read=(component,kind='direct',rest={})=>({component,property:'color',kind,via:[],overrides:[],from:[],through:[],at:[],...rest});
const sample=reads=>({schemaVersion:1,source:'',sourceRoot:'',files:[],sites:[],hooks:{},tokens:Object.fromEntries(Object.entries(reads).map(([name,list])=>[name,{reads:list}]))});
const index=await generateTokenUsages();
const css=token=>theme=>token.root?[token.root[theme].css]:(token.sized?.variants??[]).map(variant=>variant[theme].css);
const graph=tokens.buildTokenGraph(tokens.designTokenCatalog.map(token=>({name:token.name,light:css(token)('light'),dark:css(token)('dark')})));

test('references tell an alias, an expression and a fallback apart',()=>{
  assert.deepEqual(tokens.cssReferences('var(--a)'),[{name:'--a',kind:'alias'}]);
  assert.deepEqual(tokens.cssReferences('var(--a, color-mix(in srgb, var(--b) 50%, white))'),[{name:'--a',kind:'alias'},{name:'--b',kind:'fallback'}]);
  assert.deepEqual(tokens.cssReferences('color-mix(in srgb, var(--a) 50%, var(--b))'),[{name:'--a',kind:'expression'},{name:'--b',kind:'expression'}]);
  // The strongest way wins when one value reads a token twice.
  assert.deepEqual(tokens.cssReferences('calc(var(--x, var(--a)) + var(--a))'),[{name:'--x',kind:'expression'},{name:'--a',kind:'expression'}]);
  assert.deepEqual(tokens.cssReferences('#fff'),[]);
});

test('paths are the shortest per theme, and a token used twice is listed once',()=>{
  const g=tokens.buildTokenGraph([define('--blue','#00f'),define('--sky','#0ff'),define('--brand','var(--blue)'),
    define('--primary','var(--brand)','var(--sky)'),define('--mix','color-mix(in srgb, var(--primary) 50%, var(--blue))')]);
  const names=list=>list.map(({name})=>name);
  assert.deepEqual(names(tokens.relatedTokens(g,'--mix','references')),['--primary','--blue','--brand','--sky']);
  const [,brand,mix]=['--blue','--brand','--mix'].map(name=>tokens.relatedTokens(g,'--blue','dependents').find(item=>item.name===name));
  assert.deepEqual(brand.paths,[{names:['--blue','--brand'],themes:['light','dark']}]);
  assert.deepEqual(mix.paths,[{names:['--blue','--mix'],themes:['light','dark']}]);
  // --primary comes from --brand only in the light theme.
  assert.deepEqual(tokens.relatedTokens(g,'--blue','dependents').find(({name})=>name==='--primary').paths,[{names:['--blue','--brand','--primary'],themes:['light']}]);
});

test('cycles end their paths and are reported once, and unknown names are kept apart',()=>{
  const g=tokens.buildTokenGraph([define('--a','var(--b)'),define('--b','var(--c)'),define('--c','var(--a)'),define('--d','var(--missing)')]);
  assert.deepEqual(g.cycles,[['--a','--b','--c']]);
  assert.deepEqual(tokens.relatedTokens(g,'--a','references').map(({name})=>name),['--b','--c']);
  assert.deepEqual([...g.unknown],[['--d',['--missing']]]);
  const self=tokens.buildTokenGraph([define('--a','var(--a)')]);
  assert.deepEqual(self.cycles,[['--a']]);
  assert.deepEqual(tokens.relatedTokens(self,'--a','references'),[]);
  // The published tokens have neither.
  assert.deepEqual(graph.cycles,[]);
  assert.deepEqual([...graph.unknown],[]);
});

test('a component lists each token once with the closest way it reads it',()=>{
  const usage=sample({
    '--ink':[read('Button','fallback',{overrides:['--ids-button-text']}),read('Button','direct',{property:'background'}),read('Tabs')],
    '--line':[read('Button','fallback',{via:['--_ids-a']}),read('Button','fallback',{via:['--_ids-b']})],
  });
  assert.deepEqual(tokens.componentTokens(usage,'Button'),[
    {name:'--ink',kind:'direct',properties:['color','background'],reads:2},
    // Paths that differ only in private variables are one path to a reader.
    {name:'--line',kind:'fallback',properties:['color'],reads:1},
  ]);
  assert.deepEqual(tokens.componentTokens(usage,'Missing'),[]);
  const g=tokens.buildTokenGraph([define('--blue','#00f'),define('--ink','var(--blue)'),define('--line','var(--ink)')]);
  // --ink decides --line, but the component reads it itself.
  assert.deepEqual(tokens.componentSources(g,tokens.componentTokens(usage,'Button')).map(({name,paths})=>[name,paths.map(path=>path.names.join(' '))]),
    [['--blue',['--blue --ink','--blue --ink --line']]]);
  const impact=tokens.tokenImpact(usage,g,'--blue');
  assert.deepEqual(impact.map(({component,own,path,others})=>[component,own,path.names.join(' '),others]),
    [['Button',false,'--blue --ink',1],['Tabs',false,'--blue --ink',0]]);
  assert.equal(tokens.tokenImpact(usage,g,'--ink')[0].own,true);
});

test('the real index gives the counts of the package CSS, in both directions',()=>{
  const summaries=tokens.componentSummaries(index);
  const raw=component=>Object.values(index.tokens).filter(({reads})=>reads.some(item=>item.component===component)).length;
  for(const {component,tokens:count,direct} of summaries) {
    assert.equal(count,raw(component),component);
    assert.ok(direct<=count,component);
  }
  assert.equal(new Set(summaries.map(({component})=>component)).size,summaries.length);
  const button=summaries.find(({component})=>component==='Button');
  assert.ok(button.tokens>button.direct&&button.direct>0);
  // Every token a component lists names that component among those it changes.
  for(const component of ['Button','DataGrid','Tabs','TreeGrid']) {
    const own=tokens.componentTokens(index,component);
    for(const {name} of own) assert.ok(tokens.tokenImpact(index,graph,name).some(item=>item.component===component&&item.own),`${component} ${name}`);
    for(const {name,paths} of tokens.componentSources(graph,own)) {
      assert.ok(tokens.tokenImpact(index,graph,name).some(item=>item.component===component&&!item.own),`${component} ${name}`);
      for(const path of paths) assert.ok(path.names[0]===name&&own.some(item=>item.name===path.names.at(-1)),path.names.join());
    }
  }
  // A palette step changes components through the roles that name it.
  const blue=tokens.tokenImpact(index,graph,'--ids-color-blue-500').find(({component})=>component==='Tabs');
  assert.ok(!blue.own&&blue.path.names.includes('--ids-color-brand-500'));
});

test('every component of the index has a document and an address of its own, and no private name is shown',async()=>{
  const routes=new Set(JSON.parse(await readFile(join(siteRoot,'routes.json'),'utf8')).map(({route})=>route));
  const summaries=tokens.componentSummaries(index);
  for(const {component,label} of summaries) {
    const route=tokens.componentDocuments[component];
    if(component!==tokens.sharedComponent) assert.ok(routes.has(route),`${component}: ${route}`);
    assert.ok(label&&!/^ids|--_/.test(label));
    for(const token of tokens.componentTokens(index,component)) assert.ok(token.properties.every(property=>!property.startsWith('--_')));
  }
  for(const route of Object.values(tokens.componentDocuments)) assert.ok(routes.has(route),route);
  const known=[...Object.keys(tokens.componentDocuments),tokens.sharedComponent];
  const ids=known.map(tokens.componentSectionId);
  assert.equal(new Set(ids).size,ids.length);
  for(const [i,id] of ids.entries()) {
    assert.equal(tokens.componentOfSection(id,known),known[i]);
    assert.ok(tokens.isComponentSectionId(id)&&!id.startsWith('token-'));
  }
  assert.equal(tokens.componentOfSection('component-tokens-nothing',known),null);
});

test('labels of shared styles are not public component names',async()=>{
  const source=await readFile(join(siteRoot,'../packages/react/src/index.ts'),'utf8');
  for(const component of Object.keys(tokens.sharedParts)) {
    assert.doesNotMatch(source,new RegExp(`components/[\\w-]+/${component}"`),component);
    assert.notEqual(tokens.componentLabel(component),component);
  }
});
