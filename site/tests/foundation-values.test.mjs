import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { requirePackage } from '../scripts/runtime.mjs';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const ts = requirePackage('typescript');
async function moduleFrom(path) {
  const {outputText} = ts.transpileModule(await read(path), {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}});
  return import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
}
const scales = await moduleFrom('../pages/foundations/foundation-scales.ts');
const model = await moduleFrom('../design-tokens/model.ts');
const {describeToken} = await moduleFrom('../design-tokens/metadata.ts');
const {webReactImplementation: implementation} = await moduleFrom('../design-tokens/implementations.ts');
const document = JSON.parse(await read('../../packages/react/src/tokens.json'));
const catalog = model.buildTokenCatalog({implementation,document,describe:describeToken});

test('each published token appears once, with a documented topic and valid destinations',async()=>{
  const routes = new Set(JSON.parse(await read('../routes.json')).map(item=>item.route));
  const keys=Object.values(document).flatMap(group=>Object.keys(group).filter(name=>name.startsWith('--')));
  assert.equal(catalog.length,keys.length);
  assert.deepEqual(catalog.map(entry=>entry.name).sort(),keys.sort());
  assert.equal(new Set(catalog.map(entry=>entry.id)).size,keys.length);
  for(const entry of catalog){
    assert.ok(entry.description.label && entry.description.topic,entry.name);
    for(const example of entry.description.examples)assert.ok(routes.has(example.route),example.route);
  }
});

test('other implementations share descriptions, not defaults, units or access examples',()=>{
  const source=catalog.find(item=>item.name==='--space-06');
  const other={...implementation,id:'other',label:'Other',platform:'Other',framework:'Other',publicPath:null};
  const description=source.description;
  const describe=()=>description;
  const data={...document,units:{dimension:'pt'},space:{'--space-06':{type:'dimension',light:{value:12,css:'12pt',references:[]},dark:{value:12,css:'12pt',references:[]}}}};
  for(const key of Object.keys(data))if(!['units','themes','source','space','schemaVersion'].includes(key))delete data[key];
  const [native]=model.buildTokenCatalog({document:data,implementation:other,describe});
  assert.equal(native.description,description);
  assert.equal(model.formatTokenValue(native.root.light.value,native.type,data.units),'12pt');
  assert.equal(model.formatTokenValue(source.root.light.value,source.type,document.units),'24px');
  const [missing]=model.buildTokenCatalog({document:null,implementation:{...other,support:'unsupported'},describe,keys:['space-06']});
  assert.equal(missing.description,description);
  assert.equal(missing.support,'unsupported');
  assert.equal(missing.root,null);
  assert.equal(missing.scoped,null);
  assert.equal(model.tokenAccessExample(missing,document.units),null);
});

test('size comparisons agree with generated styles, switch and icon CSS',async()=>{
  const selection=await read('../../packages/react/src/components/selection/selection.css');
  const icon=await read('../../packages/react/src/components/icon/icon.css');
  const scoped=(name,size)=>document.scoped[name].variants.find(v=>v.state.size===size).light;
  for(const {size,heightOffset,paddingToken} of scales.controlSizes){
    assert.equal(scoped('--control-height',size).value,document.control['--control-base-height'].light.value+heightOffset,size);
    assert.equal(scoped('--control-padding-inline',size).value,document.space[paddingToken].light.value,size);
    const rule=selection.split('.idsSelection[data-size="'+size+'"] {')[1].split('}')[0];
    for(const [name,value] of Object.entries(scales.switchSizes[size]))assert.ok(rule.includes('--switch-'+name+': '+value+'px;'),size+' '+name);
  }
  for(const axis of ['width','height']) assert.ok(icon.includes(axis+': '+scales.iconSize+'px;'),axis);
});
