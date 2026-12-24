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
  const roots=Object.values(document).flatMap(group=>Object.keys(group).filter(name=>name.startsWith('--')));
  // Control sizes have a JSON path instead of a CSS variable, one entry for each field.
  const keys=[...roots,'control.sizes.*.height','control.sizes.*.paddingInline'];
  assert.equal(catalog.length,keys.length);
  assert.deepEqual(catalog.map(entry=>entry.name).sort(),keys.sort());
  assert.equal(new Set(catalog.map(entry=>entry.id)).size,keys.length);
  for(const entry of catalog){
    assert.ok(entry.description.label && entry.description.topic,entry.name);
    // Addresses keep the key every implementation shares, so links outlive the CSS prefix.
    assert.doesNotMatch(entry.id,/ids-/,entry.name);
    if(entry.root) assert.equal(entry.name,'--ids-'+entry.key);
    for(const example of entry.description.examples)assert.ok(routes.has(example.route),example.route);
  }
});

test('other implementations share descriptions, not defaults, units or access examples',()=>{
  const source=catalog.find(item=>item.name==='--ids-space-06');
  const other={...implementation,id:'other',label:'Other',platform:'Other',framework:'Other',publicPath:null};
  const description=source.description;
  const describe=()=>description;
  const data={...document,units:{dimension:'pt'},space:{'--ids-space-06':{type:'dimension',light:{value:12,css:'12pt',references:[]},dark:{value:12,css:'12pt',references:[]}}}};
  for(const key of Object.keys(data))if(!['units','themes','source','space','schemaVersion'].includes(key))delete data[key];
  const [native]=model.buildTokenCatalog({document:data,implementation:other,describe});
  assert.equal(native.description,description);
  assert.equal(model.formatTokenValue(native.root.light.value,native.type,data.units),'12pt');
  assert.equal(model.formatTokenValue(source.root.light.value,source.type,document.units),'24px');
  const [missing]=model.buildTokenCatalog({document:null,implementation:{...other,support:'unsupported'},describe,keys:['space-06']});
  assert.equal(missing.description,description);
  assert.equal(missing.support,'unsupported');
  assert.equal(missing.root,null);
  assert.equal(missing.sized,null);
  assert.equal(missing.name,'--ids-space-06');
  assert.equal(model.tokenAccessExample(missing,document.units),null);
});

test('control sizes are read by size name and describe no internal variable or selector',()=>{
  const height=catalog.find(item=>item.key==='control-height');
  assert.equal(height.id,'token-web-react-control-height');
  assert.equal(height.category,'control');
  assert.deepEqual(height.sized.variants.map(({size,path,light})=>[size,path,light.value]),
    ['sm','md','lg'].map((size,index)=>[size,`control.sizes.${size}.height`,32+4*index]));
  const example=model.tokenAccessExample(height,document.units);
  assert.match(example,/tokens\.control\.sizes\.sm\.height\[theme\]\.value; \/\/ sm 라이트 기본값 32px$/);
  assert.doesNotMatch(JSON.stringify(catalog.map(({root,sized,description,name})=>[name,root,sized,description])),/--_|\.ids[A-Z]/);
  assert.throws(()=>model.buildTokenCatalog({implementation,document:{...document,schemaVersion:1},describe:describeToken}),/지원하지 않는 tokens\.json 형식/);
});

test('access examples follow the nearest theme area',()=>{
  const example=model.tokenAccessExample(catalog.find(item=>item.name==='--ids-canvas'),document.units);
  const theme=new Function('element',example.split('\n').find(line=>line.startsWith('const theme')).replace('const theme =','return')+'');
  const element=value=>({closest:selector=>(assert.equal(selector,'[data-theme]'),value && {getAttribute:()=>value})});
  assert.deepEqual([null,'light','dark'].map(value=>theme(element(value))),['light','light','dark']);
});

test('each token states its tier and where an override takes effect',()=>{
  const of=name=>{const {tier,override}=catalog.find(item=>item.name===name).description;return [tier,override];};
  for(const [name,tier,override] of [
    ['--ids-color-blue-500','primitive','root'], ['--ids-primary','semantic','area'], ['--ids-focus','semantic','area'],
    ['--ids-space-unit','primitive','root'], ['--ids-font-size-base','primitive','root'], ['--ids-font-size-body','semantic','root'],
    ['--ids-control-radius','semantic','area'], ['--ids-control-base-height','semantic','area'], ['--ids-motion-fast','primitive','area'],
  ]) assert.deepEqual(of(name),[tier,override],name);
});

test('a search finds a token with or without the --ids- prefix',()=>{
  const first=query=>model.searchTokenCatalog(catalog,{query,topic:model.allFilter,role:model.allFilter})[0]?.name;
  for(const query of ['--ids-primary','--primary','primary']) assert.equal(first(query),'--ids-primary',query);
});

test('data palettes are searchable by hue and share nine primitive steps across themes',()=>{
  for(const [family,query,midpoint] of [
    ['orange','주황','#CA6515'], ['violet','보라','#A36EC3'], ['slate','청회색','#667791'],
  ]){
    const steps=model.searchTokenCatalog(catalog,{query,topic:'color',role:'palette'});
    assert.deepEqual(steps.map(item=>item.name),Array.from({length:9},(_,i)=>`--ids-color-${family}-${(i+1)*100}`));
    assert.equal(steps[4].root.light.value,midpoint);
    for(const {name,description,root} of steps){
      assert.equal(description.tier,'primitive',name);
      assert.equal(description.override,'root',name);
      assert.deepEqual(root.light,root.dark,name);
    }
  }
});

test('size comparisons agree with generated styles, switch CSS and the icon default',async()=>{
  const selection=await read('../../packages/react/src/components/selection/selection.css');
  const icon=await read('../../packages/react/src/icons/svg-icon.tsx');
  const sizes=document.control.sizes;
  for(const {size,heightOffset,paddingToken} of scales.controlSizes){
    assert.equal(sizes[size].height.light.value,document.control['--ids-control-base-height'].light.value+heightOffset,size);
    assert.equal(sizes[size].paddingInline.light.value,document.space[paddingToken].light.value,size);
    const rule=selection.split('.idsSelection-root:where([data-size="'+size+'"]) {')[1].split('}')[0];
    for(const [name,value] of Object.entries(scales.switchSizes[size]))assert.ok(rule.includes('--_ids-switch-'+name+': '+value+'px;'),size+' '+name);
  }
  for(const axis of ['width','height']) assert.ok(icon.includes(axis+': size ?? '+scales.iconSize+','),axis);
});
