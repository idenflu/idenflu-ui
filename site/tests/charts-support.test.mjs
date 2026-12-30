import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';

// #297: the support table on the Charts page against the declarations, the API tables and what the built charts draw.
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','Node','Event','MouseEvent','KeyboardEvent'])
  Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
// jsdom has no layout: every plot is 640px wide and one em is 12px.
Object.defineProperty(dom.window.HTMLElement.prototype,'clientWidth',{configurable:true,get() {
  const widths={'idsChart-ruler':12,'idsLineChart-ends':80,'idsPieChart-widest':70,'idsPieChart-gap':2,'idsPieChart-forced':0};
  return widths[Object.keys(widths).find(name=>this.classList.contains(name))] ?? 640;
}});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
after(()=>dom.window.close());

const {build}=packageRequire('esbuild');
const {outputFiles}=await build({
  entryPoints:[join(siteRoot,'pages/components/charts/support.ts')],
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',
});
const {chartNames,chartExamples,features,unlisted}=
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const React=packageRequire('react'), {createRoot}=packageRequire('react-dom/client');
const charts=await import(publicAliases['@idenflu/idf-ui-react']);
const {act,createElement:h}=React;

const rows=[{id:'a',x:4,y:9},{id:'b',x:7,y:3},{id:'c',x:2,y:6}];
const items=[{id:'a',label:'가',value:5},{id:'b',label:'나',value:3},{id:'c',label:'다',value:2}];
const series=[{key:'x',label:'엑스'},{key:'y',label:'와이'}];
const axes={label:'차트',data:rows,categoryKey:'id',motion:false};
const base={
  WaterfallChart:{label:"재고",items,motion:false},
  GaugeChart:{label:"부하",value:54,motion:false},
  BarChart:{...axes,series},
  LineChart:{...axes,series},
  ComboChart:{...axes,series:[{...series[0],type:'bar'},{...series[1],type:'line'}]},
  PieChart:{label:'차트',items,motion:false},
  ProportionBar:{label:'차트',items,motion:false},
  Sparkline:{label:'차트',data:[4,7,2],motion:false},
};

async function mount(name,props={}) {
  const container=document.createElement('div');document.body.append(container);
  const root=createRoot(container);
  const render=next=>act(async()=>root.render(h(charts[name],{...base[name],...next})));
  await render(props);
  return {
    container,render,
    slider:()=>container.querySelector('[role="slider"]'),
    async dispose() {await act(async()=>root.unmount());container.remove();},
  };
}
/** What a chart draws, without the ids that differ per mount. */
async function drawn(name,props) {
  const view=await mount(name,props);
  const html=view.container.innerHTML.replace(/_r_[0-9a-z]+_|[:«]r[0-9a-z]+[:»]|(?<=["#(])r[0-9a-z]+(?=-pattern)/g,'id');
  await view.dispose();
  return html;
}

// Properties the package declares for each chart, without the ones React and HTML add.
const ts=packageRequire('typescript');
const entry=join(packageRoot,'src/components/chart/index.ts');
const program=ts.createProgram([entry],{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,strict:true,skipLibCheck:true,noEmit:true});
const checker=program.getTypeChecker();
const exported=new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry))).map(symbol=>[symbol.name,symbol]));
const declared=Object.fromEntries(chartNames.map(name=>{
  const symbol=exported.get(`${name}Props`);
  assert.ok(symbol,`${name}Props is exported`);
  const type=checker.getDeclaredTypeOfSymbol(symbol.flags&ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);
  return [name,new Set(checker.getPropertiesOfType(type).filter(property=>
    property.declarations?.some(node=>!node.getSourceFile().fileName.includes('node_modules'))).map(property=>property.name))];
}));
const listed=name=>features.flatMap(feature=>Object.keys(feature.charts[name].defaults));

test('the table names every chart, and every property it lists is declared by that chart',()=>{
  const components=[...exported.keys()].filter(name=>/^[A-Z]\w+Props$/.test(name) && name!=='ChartMarkerProps').map(name=>name.slice(0,-5));
  // Shared shapes such as ChartViewProps are not charts.
  assert.deepEqual(components.filter(name=>charts[name]).sort(),[...chartNames].sort());
  for(const name of chartNames) {
    const names=listed(name);
    assert.equal(new Set(names).size,names.length,`${name} lists a property once`);
    for(const property of names) assert.ok(declared[name].has(property),`${name} has no ${property}`);
  }
});

test('a chart that has the property of a feature is not marked as unsupported',()=>{
  for(const feature of features) {
    const properties=new Set(chartNames.flatMap(name=>Object.keys(feature.charts[name].defaults)));
    for(const name of chartNames) {
      const {state,defaults}=feature.charts[name];
      for(const property of properties) {
        // A meter's numeric reading is not the id of an interactive selection.
        const reading=name==='GaugeChart' && property==='value' && feature.name==='항목 선택';
        assert.equal(property in defaults,!reading && declared[name].has(property),`${feature.name}: ${name} ${property}`);
      }
      if(name==='ComboChart' && feature.name==='목표선과 구간') {
        assert.equal(state,'partial');
        assert.deepEqual(Object.keys(defaults),[]);
        continue; // These settings belong to each value axis. See the rendering check below.
      }
      if(properties.size) assert.equal(state==='no',!Object.keys(defaults).length,`${feature.name}: ${name} state`);
    }
  }
});

test('a property shared by two charts is in the table or left out on purpose',()=>{
  const every=[...new Set(chartNames.flatMap(name=>[...declared[name]]))];
  const shared=every.filter(property=>chartNames.filter(name=>declared[name].has(property)).length>1);
  const known=new Set([...unlisted,...chartNames.flatMap(listed)]);
  assert.deepEqual(shared.filter(property=>!known.has(property)),[]);
  assert.deepEqual(unlisted.filter(property=>!shared.includes(property)),[],'unlisted keeps only shared properties');
});

test('the API tables write the same defaults',()=>{
  const source=readFileSync(join(siteRoot,'pages/components/charts/api-reference.tsx'),'utf8');
  const file=ts.createSourceFile('api-reference.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const constants=new Map(), tables=new Map();
  const rowsOf=node=>node.elements.flatMap(element=>{
    if(ts.isSpreadElement(element)) return rowsOf(constants.get(element.expression.text));
    const row=ts.isIdentifier(element) ? constants.get(element.text) : element;
    return [row.elements.map(cell=>cell.text)];
  });
  const visit=node=>{
    if(ts.isVariableDeclaration(node) && node.initializer && ts.isArrayLiteralExpression(node.initializer)) constants.set(node.name.text,node.initializer);
    if(ts.isJsxSelfClosingElement(node)) {
      const attribute=name=>node.attributes.properties.find(item=>item.name?.text===name)?.initializer;
      const contract=attribute('contracts')?.text?.replace('<T>','');
      if(chartNames.includes(contract)) tables.set(contract,new Map(rowsOf(attribute('rows').expression)));
    }
    ts.forEachChild(node,visit);
  };
  visit(file);
  for(const name of chartNames) for(const {charts:{[name]:{defaults}}} of features) for(const [property,value] of Object.entries(defaults)) {
    const written=tables.get(name)?.get(property);
    // A BarChart lying down has another height, which its cell explains.
    assert.equal(name==='BarChart' && property==='height' ? written?.split(',')[0] : written,value,`${name} ${property}`);
  }
});

// Another value for every property with a default, so a default that does nothing is not taken for a match.
const others={
  min:-10,max:120,legend:'bottom',legendAlign:'end',legendToggle:true,defaultHiddenSeries:['x'],rangeSelection:true,defaultRange:{start:'a',end:'b'},
  domain:[-20,20],leftAxis:{label:'건'},rightAxis:{label:'%'},grid:false,valueLabels:'none',color:'series-3',markers:'none',endMarker:false,
  bordered:true,exportable:true,curve:'step',area:true,defaultValue:'b',height:90,size:90,maxBarSize:9,
};
/** What a value needs to show, such as a legend to align or a second axis. */
const needs=(name,property)=>({
  legendAlign:{LineChart:{legend:'top'},ProportionBar:{legend:'bottom'}}[name],
  valueLabels:name==='PieChart' ? {legendValues:'none'} : undefined,
  area:name==='LineChart' ? {series:[series[0]]} : undefined,
  rightAxis:{series:[{...series[0],type:'bar'},{...series[1],type:'line',axis:'right'}]},
})[property] ?? {};
const other=(name,property)=>({PieChart:{markers:'auto'}})[name]?.[property] ?? others[property];
const parse=text=>/^[a-z][\w-]*$/.test(text) && !['true','false','null'].includes(text) ? text : JSON.parse(text);

test('leaving a property out draws the default in the table, and another value does not',async()=>{
  for(const name of chartNames) for(const {charts:{[name]:{defaults}}} of features) for(const [property,text] of Object.entries(defaults)) {
    // tooltip and motion only show while someone uses the chart. Below.
    if(text==='undefined' || text==='자동' || property==='motion' || property==='tooltip') continue;
    const context=needs(name,property), plain=await drawn(name,context), what=`${name} ${property}`;
    assert.ok(await drawn(name,{...context,[property]:parse(text)})===plain,`${what} defaults to ${text}`);
    assert.ok(other(name,property)!==undefined,`${what} needs another value in this test`);
    assert.ok(await drawn(name,{...context,[property]:other(name,property)})!==plain,`${what} changes the chart`);
  }
});

test('the keyboard, tooltip and controls exist exactly where the table says',async()=>{
  const support=(feature,name)=>features.find(item=>item.name===feature).charts[name].state;
  const open=()=>document.querySelector('.idsChart-tooltip');
  for(const name of chartNames) {
    const view=await mount(name);
    const slider=view.slider();
    assert.equal(support('키보드로 읽기',name)==='yes',slider!==null,`${name} keyboard`);
    if(slider) {
      const key=async value=>act(async()=>slider.dispatchEvent(new KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true})));
      await key('Home');
      assert.ok(open(),`${name} opens its tooltip by default`);
      await key('Escape');
      assert.equal(open(),null);
      await view.render({tooltip:'none'});
      await key('Home');
      assert.equal(open(),null,`${name} tooltip none`);
    }
    await view.dispose();
    // Only the charts with the option turn names into buttons and offer a range.
    if(support('범례에서 계열 숨기기',name)==='no') continue;
    const controls=await mount(name,{legendToggle:true,rangeSelection:true});
    assert.equal(controls.container.querySelectorAll('button[aria-pressed]').length,2,`${name} toggles`);
    assert.equal(controls.container.querySelectorAll('select').length,2,`${name} range`);
    await controls.dispose();
  }
  const lying=await mount('BarChart',{orientation:'horizontal',rangeSelection:true});
  assert.equal(lying.container.querySelectorAll('select').length,0,'horizontal bars have no range');
  await lying.dispose();
});

test('a choice leaves with its item, stays through empty data and never calls back by itself',async()=>{
  for(const name of chartNames.filter(name=>features.find(item=>item.name==='항목 선택').charts[name].state==='yes')) {
    const from='items' in base[name] ? 'items' : 'data', all=base[name][from], calls=[];
    const props={defaultValue:'b',onValueChange:value=>calls.push(value)};
    const view=await mount(name,props);
    const chosen=()=>view.slider()?.getAttribute('aria-valuetext');
    const picked=chosen();
    await view.render({...props,[from]:[]});
    await view.render(props);
    assert.equal(chosen(),picked,`${name} keeps the choice through empty data`);
    await view.render({...props,[from]:all.filter(item=>item.id!=='b')});
    await view.render(props);
    assert.notEqual(chosen(),picked,`${name} does not choose it again`);
    assert.deepEqual(calls,[],`${name} calls back for users only`);
    await view.dispose();
  }
});

test('every feature and chart links to a section of the page',()=>{
  const folder=join(siteRoot,'pages/components/charts');
  const ids=new Set(readdirSync(folder).filter(name=>name.endsWith('.tsx')).flatMap(name=>
    [...readFileSync(join(folder,name),'utf8').matchAll(/<Section\s+id="([^"]+)"/g)].map(match=>match[1])));
  for(const id of [...Object.values(chartExamples),...features.map(feature=>feature.example)]) assert.ok(ids.has(id),id);
});

test('a composite axis owns its references and a gauge reads its value as a measurement',async()=>{
  const combo=await mount('ComboChart',{leftAxis:{referenceLines:[{value:2,label:'기준'}],referenceBands:[{from:1,to:5,label:'정상'}]}});
  assert.match(combo.container.querySelector('.idsChart-limits').textContent,/정상 1 – 5.*기준 2/);
  await combo.dispose();
  const gauge=await mount('GaugeChart');
  assert.equal(gauge.container.querySelector('[role=meter]').getAttribute('aria-valuenow'),'54');
  await gauge.dispose();
});
