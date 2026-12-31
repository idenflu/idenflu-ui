import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {checkCompleteExamples,checkExampleClasses} from '../scripts/check-complete-examples.mjs';
import {collectInlineExamples,isCopiedModule} from '../scripts/inline-examples.mjs';

// Render each editor's preview alongside the standalone module it offers to copy.
const {build}=packageRequire('esbuild');
const {JSDOM}=packageRequire('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','HTMLButtonElement','Node','Event','MouseEvent','KeyboardEvent','FocusEvent']) Object.defineProperty(globalThis,name,{configurable:true,value:dom.window[name]});
globalThis.requestAnimationFrame=dom.window.requestAnimationFrame.bind(dom.window);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=packageRequire('react');
const {createRoot}=packageRequire('react-dom/client');
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-props-playground-'));
after(async()=>{await rm(temporary,{recursive:true,force:true});dom.window.close();});

let modules=0;
async function load(options) {
  const result=await build({
    ...options,bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
    alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
    plugins:[{name:'shared-react-runtime',setup(build){
      // One React instance renders both the documentation preview and the copied code.
      build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
    }}],
  });
  const filename=join(temporary,`module-${modules++}.mjs`);
  await writeFile(filename,result.outputFiles[0].text);
  return import(pathToFileURL(filename).href);
}
// The copied code runs as an app would, without the stylesheet the shell already loads.
const copied=code=>load({stdin:{contents:code.replace(/^import '@idenflu\/idf-ui-react\/[^']+\.css';$/gm,''),loader:'tsx',resolveDir:temporary}});
const {writePlaygroundSettings,readPlaygroundSettings,changePlaygroundValue}=await load({entryPoints:[join(siteRoot,'components/PropsPlayground.tsx')]});
const pages={
  buttons:['Button'], chips:['Chip'], 'text-fields':['TextField','TextArea'],
  select:['Select','SearchSelect','MultiSelect'], 'file-upload':['FileUpload'], badge:['Badge'], alert:['Alert'], 'icon-button':['IconButton'],
  selection:['Checkbox','Radio','Switch'], 'date-picker':['DatePicker','DateRangePicker'],
  'number-fields':['NumberField'], 'filter-bar':['FilterBar'], tabs:['Tabs'], 'tree-grid':['TreeGrid'],
  dialog:['Dialog','ConfirmDialog'], drawer:['Drawer'], table:['Table'], 'data-grid':['DataGrid'],
  'gantt-chart':['GanttChart'], 'kanban-board':['KanbanBoard'],
  typography:['Heading','Text','Caption'], 'description-list':['DescriptionList'], spinner:['Spinner'], link:['Link'],
  charts:['BarChart','LineChart','ComboChart','Sparkline','ProportionBar','PieChart'],
};
const combinations={
  Spinner:[
    {variant:'dual',size:'xl',color:'inherit',track:'on',speed:'1500',delay:'200',thickness:'4'},
    {color:'inverse',track:'off'},
    {variant:'ring',thickness:'2',track:'off',arcLength:'50'},
    {variant:'dual',size:'sm',thickness:'3',gap:'8'},
    {variant:'dots',size:'xl',count:'8',dotSize:'8',gap:'8',animation:'bounce'},
    {variant:'bars',size:'xl',count:'8',barWidth:'8',gap:'8',radius:'0'},
  ],
  Link:[{target:'_blank'},{target:'_blank',showExternalIcon:'off',color:'inherit',underline:'hover'}],
  Button:[
    {variant:'outline',color:'danger',size:'sm',disabled:true},
    {variant:'ghost',color:'secondary',size:'lg',loading:true},
    {variant:'outline',size:'sm',disabled:true,loading:true},
  ],
  Chip:[
    {variant:'tintedOutline',color:'primary',shape:'pill'},
    {variant:'fill',color:'success',size:'sm',shape:'pill'},
    {mode:'display',disabled:true,color:'warning'},
    {mode:'toggle'},
    {mode:'toggle',variant:'outline',color:'info',size:'lg'},
    {mode:'remove'},
    {mode:'remove',variant:'soft',color:'danger',shape:'pill',disabled:true},
  ],
  Badge:[{count:'124',max:'99'},{count:'0',dot:true},{count:'3',dot:true}],
  Alert:[{icon:'custom'},{icon:'none'}],
  IconButton:[{icon:'bell'},{icon:'trash',color:'danger'},{icon:'download',disabled:true}],
  Checkbox:[{selection:'indeterminate'}],
  GanttChart:[
    {onTaskListChange:true,editable:false},{onDependenciesChange:true,showCriticalPath:true},{exportable:true},
    {exportable:true,exportFormats:'pdf',editable:false},{amount:'1000',onTaskListChange:true,onDependenciesChange:true,exportable:true},
    {taskColumns:true},{taskColumns:true,startColumn:false,durationColumn:false,editable:false},
    {reorderable:true,editable:false},{reorderable:true,onTaskListChange:true,taskColumns:true,idColumn:true},
    {taskColumns:true,idColumn:true},{taskColumns:true,idColumn:true,taskIdMode:'sequence',onDependenciesChange:true},{taskColumns:true,idColumn:true,taskIdMode:'id',amount:'1000'},
  ],
  DateRangePicker:[{rangeLayout:'stacked',variant:'fill'}],
  DataGrid:[{sortable:false},{pagination:false}],
  NumberField:[{decimals:'2',grouping:true,unit:true,range:true},{variant:'fill',size:'sm',error:true},{readOnly:true,alignment:'start'}],
  FilterBar:[{apply:'live'},{apply:'live',clear:true,fixed:true},{result:'error',clear:true},{filters:false},
    {layout:'grid',actionLayout:'bottom',group:true},{layout:'grid',details:true,actionLayout:'stretch'},{details:true,group:true}],
  Tabs:[{count:'8',closable:true,disabledTab:true},{orientation:'vertical',size:'lg',closable:true},{menuItems:true,showScrollButtons:false}],
  TreeGrid:[{data:'lazy',selectionMode:'single'},{data:'empty',sortable:true},{selectionMode:'multiple',size:'sm',showColumnDividers:true}],
  BarChart:[
    {orientation:'horizontal',bordered:true,referenceLine:true,height:'240',colors:'list',legend:'right',legendAlign:'center'},
    {stacked:true,color:'custom',radius:'4px',incomplete:true,legendToggle:true},
    {dates:true,grid:false,legend:'none',tooltip:'none',valueLabels:'none',maxBarSize:'56',exportable:true},
  ],
  LineChart:[
    {count:'1',area:true,domain:'pair',referenceLine:true,curve:'step'},
    {emphasizedKey:'mail',markers:'all',legend:'top',legendToggle:true,lineWidth:'3px',colors:'theme',curve:'smooth'},
    {exportable:true,legendToggle:true},
    {count:'2',color:'custom',marker:'triangle',dash:'dotted',markers:'none',tooltip:'none',legend:'bottom',legendAlign:'end'},
  ],
  ComboChart:[
    {axis:'right',domain:'pair',curve:'smooth',color:'custom',exportable:true},
    {axis:'right',domain:'auto',bars:'2',tone:'muted',legendToggle:true,rangeSelection:true},
    {bars:'2',colors:'theme',legend:'bottom',legendAlign:'center',maxBarSize:'56',height:'240',grid:false},
  ],
  ConfirmDialog:[{destructive:true,result:'error',size:'md',closeOnBackdrop:true},{motion:false}],
  SearchSelect:[{variant:'fill',clearable:true,emptyOption:true,allowCustomValue:true},{checkbox:true,readOnly:true}],
  FileUpload:[
    {accept:'pdf',maxSize:'5',required:true},
    {multiple:true,append:true,maxFiles:'3',maxTotalSize:'10',invalidFileBehavior:'keep',attachments:true},
    {attachments:true,disabled:true,labelPosition:'left'},
  ],
  Sparkline:[{area:true,height:'40',curve:'step'},{color:'neutral',endMarker:false,curve:'smooth'}],
  ProportionBar:[{color:'custom',radius:'4px',tooltip:'none'},{colors:'list'},{legend:'bottom',colors:'list'}],
  PieChart:[{bordered:true},{variant:'donut',exportable:true},{variant:'donut',bordered:true},{variant:'donut'},{variant:'donut',valueLabels:'value',legendValues:'both',sliceGap:'6',formatShare:true},{variant:'donut',center:false,thickness:'16',legend:'bottom'},{size:'160',colors:'theme',markers:'auto'},{variant:'donut',legend:'none',formatSliceLabel:true,valueLabelPlacement:'outside'}],
};
// Options of one shape are offered only together with it.
const offered=({belongsTo},values)=>!belongsTo || belongsTo.values.includes(String(values[belongsTo.name]));
const playgrounds={};
for(const [page,names] of Object.entries(pages)) {
  const demo=await load({entryPoints:[join(siteRoot,'pages/components',page,'playground-demo.tsx')]});
  for(const name of names) {
    const prefix=name[0].toLowerCase()+name.slice(1)+'Playground';
    const defaults=demo[prefix+'Defaults'], controls=demo[prefix+'Controls'];
    // Exercise a non-default value of every control together, including opt-out flags.
    const changed={};
    for(const control of controls) if(offered(control,{...defaults,...changed})) {
      const {name:key,options}=control;
      changed[key]=options ? options.find(option=>option.value!==defaults[key]).value : !defaults[key];
    }
    playgrounds[name]={
      defaults,controls,code:demo[prefix+'Code'],Preview:demo[name+'PlaygroundExample'],entry:name+'Example',
      combinations:[{},...(combinations[name]??[]),changed],
    };
  }
}
const cases=Object.entries(playgrounds).flatMap(([name,playground])=>playground.combinations.map((change,index)=>{
  const values={...playground.defaults,...change};
  return {name,playground,values,key:`${name.toLowerCase()}-playground-${index}`,code:playground.code(values)};
}));

async function mount(element) {
  const container=document.createElement('div');document.body.append(container);
  const root=createRoot(container);
  await React.act(async()=>root.render(element));
  return {container,async dispose(){await React.act(async()=>root.unmount());container.remove();}};
}
const click=async node=>{assert.ok(node);await React.act(async()=>node.click());};
// React allocates different useId values for each root. Preserve each ID's references.
function markup(container) {
  const ids=new Map();
  return container.innerHTML.replace(/«r\w+»|:r\w+:|_r_[\da-z]+_/g,id=>{
    if(!ids.has(id)) ids.set(id,`id-${ids.size}`);
    return ids.get(id);
  });
}

test('each control has a valid default and the original Button and Chip options stay available',()=>{
  assert.deepEqual(playgrounds.Button.controls.map(control=>control.name),['variant','color','size','disabled','loading']);
  assert.deepEqual(playgrounds.Button.defaults,{variant:'default',color:'primary',size:'md',disabled:false,loading:false});
  assert.deepEqual(playgrounds.Chip.controls.map(control=>control.name),['mode','variant','color','size','shape','disabled']);
  assert.deepEqual(playgrounds.Chip.defaults,{mode:'display',variant:'auto',color:'neutral',size:'md',shape:'rounded',disabled:false});
  for(const {controls,defaults} of Object.values(playgrounds)) for(const control of controls) {
    if(control.options) assert.ok(control.options.some(option=>option.value===defaults[control.name]),control.name);
    else assert.equal(typeof defaults[control.name],'boolean',control.name);
  }
  assert.deepEqual(playgrounds.Chip.controls.find(control=>control.name==='color').options.map(option=>option.value),['neutral','info','primary','secondary','success','warning','danger']);
});

test('every playground restores only the choices it offers, including explicit false',()=>{
  for(const {key,values,playground:{defaults,controls}} of cases) {
    const settings=writePlaygroundSettings({...values,typedText:'private'},controls);
    assert.deepEqual([...new URLSearchParams(settings).keys()],controls.filter(control=>offered(control,values)).map(control=>control.name),key);
    assert.deepEqual(readPlaygroundSettings(settings,controls,defaults),values,key);
    const invalid=new URLSearchParams(controls.map(({name})=>[name,'unsupported']));
    assert.deepEqual(readPlaygroundSettings(invalid.toString(),controls,defaults),defaults,key);
  }
});

test('copied playground code is a standalone module that typechecks against the public declarations',async()=>{
  for(const {key,code} of cases) {
    assert.ok(isCopiedModule(code),key);
    const sources=[...code.matchAll(/^import .+ from '([^']+)';$/gm)].map(match=>match[1]);
    assert.deepEqual(sources.filter(source=>!['react','@idenflu/idf-ui-react','@idenflu/idf-ui-react/icons'].includes(source)),[],key);
    assert.match(code,/^import '@idenflu\/idf-ui-react\/styles\.css';$/m,key);
    assert.doesNotMatch(code,/PropsPlayground|site-|\.\.\//,`${key} has no documentation module or class`);
  }
  const examples=Object.fromEntries(cases.map(({key,code})=>[key,code]));
  // Also typecheck every option individually, including branches with conditional imports.
  for(const [name,{defaults,controls,code}] of Object.entries(playgrounds)) {
    for(const {name:key,options,belongsTo} of controls) {
      const values=options ? options.map(option=>option.value) : [!defaults[key]];
      for(const owner of belongsTo?.values ?? ['']) for(const value of values) if(value!==defaults[key]) {
        examples[`${name}-${owner}${key}-${value}`]=code({...defaults,...(owner && {[belongsTo.name]:typeof defaults[belongsTo.name]==='boolean' ? owner==='true' : owner}),[key]:value});
      }
    }
  }
  assert.equal(checkCompleteExamples(examples),Object.keys(examples).length);
  assert.equal(checkExampleClasses(examples),Object.keys(examples).length);
  // The generator is not read as an inline copied module of the page.
  const inline=await collectInlineExamples();
  assert.deepEqual(Object.keys(inline).filter(file=>/playground-demo\.tsx/.test(file)),[]);
});

test('defaults are left out of the code and every changed prop is written once in order',()=>{
  assert.match(playgrounds.Button.code(playgrounds.Button.defaults),/^ {6}<Button onClick=/m);
  assert.match(cases.find(item=>item.key==='button-playground-1').code,/<Button variant="outline" color="danger" size="sm" disabled onClick=/);
  assert.match(cases.find(item=>item.key==='button-playground-2').code,/<Button variant="ghost" color="secondary" size="lg" loading onClick=/);
  // Changing a prop and choosing its default again writes the same code as before.
  const button=playgrounds.Button;
  assert.equal(button.code({...button.defaults,variant:'outline',color:'danger'}),button.code({...button.defaults,color:'danger',variant:'outline'}));
  assert.equal(button.code({...button.defaults,size:'lg'}).replace('size="lg" ',''),button.code(button.defaults));
  const chip=playgrounds.Chip;
  assert.match(chip.code(chip.defaults),/return <Chip>디자인<\/Chip>;/);
  assert.doesNotMatch(chip.code(chip.defaults),/from 'react'/,'a read-only Chip needs no state');
  assert.match(chip.code({...chip.defaults,variant:'fill',color:'success',size:'sm',shape:'pill'}),/<Chip variant="fill" color="success" size="sm" shape="pill">디자인<\/Chip>/);
  assert.match(chip.code({...chip.defaults,mode:'toggle'}),/import \{ useState \} from 'react';[\s\S]+aria-pressed=\{pressed\} onClick=/);
  const remove=chip.code({...chip.defaults,mode:'remove',disabled:true});
  assert.match(remove,/import \{ useRef, useState \} from 'react';\nimport \{ Button, Chip \} from '@idenflu\/idf-ui-react';/);
  assert.match(remove,/<Chip disabled closeLabel="디자인 칩 삭제" onClose=\{toggle\} ref=\{focusAfterToggle\}>/);
});

test('chart code writes only changed options and the data they read',()=>{
  const {BarChart,LineChart,ProportionBar,Sparkline}=playgrounds;
  const pie=change=>playgrounds.PieChart.code({...playgrounds.PieChart.defaults,...change});
  assert.doesNotMatch(pie({}),/bordered|sliceGap|legendValues|thickness/);
  for(const name of ['BarChart','LineChart','ComboChart','Sparkline','ProportionBar','PieChart']) {
    const {code,controls,defaults}=playgrounds[name];
    assert.equal(defaults.motion,true,name);
    assert.ok(controls.some(control=>control.name==='motion'),name);
    assert.doesNotMatch(code(defaults),/motion/,`${name} leaves the default out`);
    assert.match(code({...defaults,motion:false}),/^ {8}motion=\{false\}$/m,name);
  }
  // Saving is off until the switch is on, and the file name and formats keep their defaults.
  for(const name of ['BarChart','LineChart','ComboChart','PieChart']) {
    const {code,controls,defaults}=playgrounds[name];
    assert.equal(defaults.exportable,false,name);
    assert.ok(controls.some(control=>control.name==='exportable'),name);
    assert.doesNotMatch(code(defaults),/export(?:able|Formats|FileName)/,`${name} leaves the default out`);
    assert.match(code({...defaults,exportable:true}),/^ {8}exportable$/m,name);
  }
  for(const name of ['Sparkline','ProportionBar']) assert.ok(!playgrounds[name].controls.some(control=>control.name==='exportable'),name);
  assert.match(pie({bordered:true}),/^ {8}bordered$/m);
  assert.match(pie({sliceGap:'0'}),/sliceGap=\{0\}/);
  assert.match(pie({legendValues:'share'}),/legendValues="share"/);
  assert.match(Sparkline.code({...Sparkline.defaults,color:'series-3'}),/color="series-3"/);
  const bar=change=>BarChart.code({...BarChart.defaults,...change}), line=change=>LineChart.code({...LineChart.defaults,...change});
  assert.doesNotMatch(bar({}),/bordered|stacked|orientation|maxBarSize|tooltip|colors|legend|style=|open:|dates:|CSSProperties/);
  assert.match(bar({bordered:true}),/^ {8}bordered$/m);
  assert.match(bar({stacked:true}),/received: 42, completed: 38, open: 4 \}/);
  assert.match(bar({stacked:true}),/key: "completed", label: "처리 완료" \},\n {10}\{ key: "open", label: "미처리", tone: "muted" \}/);
  assert.match(bar({referenceLine:true}),/referenceLine=\{\{ value: 50, label: "목표 50건" \}\}/);
  assert.match(bar({incomplete:true}),/incompleteKeys=\{\["11-4"\]\}/);
  assert.match(bar({radius:'4px'}),/style=\{\{ "--ids-chart-bar-radius": "4px" \} as CSSProperties\}/);
  for(const {code,defaults} of [LineChart,Sparkline]) {
    assert.doesNotMatch(code(defaults),/curve/);
    for(const curve of ['smooth','step']) assert.match(code({...defaults,curve}),new RegExp(`^ {8}curve="${curve}"$`,'m'));
  }
  assert.match(line({domain:'pair'}),/domain=\{\[0, 50\]\}/);
  assert.doesNotMatch(line({count:'1'}),/phone|mail|visit/,'only the shown series are copied');
  assert.match(line({dash:'dotted',marker:'square'}),/key: "web", label: "홈페이지", marker: "square", dash: "dotted"/);
  assert.match(ProportionBar.code({...ProportionBar.defaults,color:'custom'}),/value: 91, marker: "circle", color: "#607890"/);
  assert.match(line({colors:'list'}),/^ {8}colors=\{\["#1e9479", "#f2579c"\]\}$/m);
  assert.match(bar({colors:'theme'}),/colors=\{\{ light: \["#03998c", .+\], dark: \["#3cc4c9", .+\] \}\}/);
  assert.match(ProportionBar.code({...ProportionBar.defaults,colors:'list'}),/color=\{item\.color \?\? colors\[index\]\}/,'a marker outside the chart gets the same colors');
  assert.match(bar({legend:'bottom',legendAlign:'center'}),/^ {8}legend="bottom"\n {8}legendAlign="center"$/m);
  const named=ProportionBar.code({...ProportionBar.defaults,legend:'right'});
  assert.match(named,/legend="right"/);
  assert.doesNotMatch(named,/ChartMarker|<li/,'names are not written twice');
  // Options for one count of series, or for a visible legend, are offered only with it.
  const visible=['auto','top','bottom','right'];
  assert.deepEqual(LineChart.controls.filter(control=>control.belongsTo).map(({name,belongsTo})=>[name,belongsTo.values]),[['area',['1']],['emphasizedKey',['4']],['legendAlign',visible],['legendToggle',visible]]);
  for(const code of [bar,line]) assert.match(code({legendToggle:true}),/^ {8}legendToggle$/m);
});

test('each tool of the Gantt chart is written on its own and many tasks bring virtual scrolling',()=>{
  const {code,defaults}=playgrounds.GanttChart, chart=change=>code({...defaults,...change});
  assert.doesNotMatch(chart({}),/onTaskListChange|onDependenciesChange|export(?:able|Formats)|virtualized|maxHeight|showBaseline|defaultColumns|reorderable/);
  assert.match(chart({showBaseline:true}),/^ {8}showBaseline$/m);
  assert.match(chart({taskColumns:true}),/^ {8}defaultColumns=\{\["assignee","start","end","duration","progress"\]\}$/m);
  assert.doesNotMatch(chart({taskColumns:true}),/"id"|taskIdMode/);
  assert.match(chart({taskColumns:true,idColumn:true}),/^ {8}defaultColumns=\{\["id","assignee","start","end","duration","progress"\]\}$/m);
  assert.doesNotMatch(chart({taskColumns:true,idColumn:true}),/taskIdMode/);
  for(const mode of ['wbs','sequence','id']) assert.match(chart({taskColumns:true,idColumn:true,taskIdMode:mode}),new RegExp(`^ {8}taskIdMode="${mode}"$`,'m'));
  // The format belongs to its column, and both go away with the columns.
  const {controls}=playgrounds.GanttChart, chosen={...defaults,taskColumns:true,idColumn:true,taskIdMode:'id'};
  assert.equal(changePlaygroundValue(chosen,'idColumn',false,controls,defaults).taskIdMode,'auto');
  assert.deepEqual(changePlaygroundValue(chosen,'taskColumns',false,controls,defaults),defaults);
  assert.match(chart({taskColumns:true,startColumn:false,progressColumn:false}),/defaultColumns=\{\["assignee","end","duration"\]\}/);
  assert.match(chart({taskColumns:true,assigneeColumn:false,startColumn:false,endColumn:false,durationColumn:false,progressColumn:false}),/defaultColumns=\{\[\]\}/);
  assert.doesNotMatch(chart({editable:false}),/useState|setTasks/);
  assert.match(chart({editable:false,onTaskListChange:true}),/useState\(initialTasks\);[\s\S]+^ {8}onTaskListChange=\{setTasks\}$/m);
  // Moving tasks needs the callback of the task list, once also when both settings ask for it.
  for(const change of [{reorderable:true,editable:false},{reorderable:true,onTaskListChange:true}]) {
    assert.match(chart(change),/^ {8}reorderable$/m);
    assert.equal(chart(change).match(/onTaskListChange=\{setTasks\}/g).length,1);
  }
  assert.match(chart({onDependenciesChange:true}),/^ {8}onDependenciesChange=\{setTasks\}$/m);
  assert.match(chart({exportable:true}),/^ {8}exportable$/m);
  assert.doesNotMatch(chart({exportable:true}),/exportFormats/);
  assert.match(chart({exportable:true,exportFormats:'png'}),/^ {8}exportFormats=\{\["png"\]\}$/m);
  assert.match(chart({amount:'10000'}),/length: 2000 \}[\s\S]+^ {8}virtualized\n {8}maxHeight=\{420\}$/m);
});

test('the code of the combined, confirming, searching and uploading editors has only what the values need',()=>{
  const code=(name,change={})=>playgrounds[name].code({...playgrounds[name].defaults,...change});
  // A rate brings its own axis and data; a target shares the axis of the bars.
  assert.doesNotMatch(code('ComboChart'),/rightAxis|rate|received|curve|maxBarSize|motion/);
  assert.match(code('ComboChart'),/type: "line", key: "goal", label: "목표" \}/);
  const rate=code('ComboChart',{axis:'right',domain:'pair'});
  assert.match(rate,/rightAxis=\{\{ label: "%", domain: \[0, 100\], formatValue:/);
  assert.match(rate,/key: "rate", label: "처리율", axis: "right"/);
  assert.doesNotMatch(rate,/goal/);
  // A request that never fails has no failure to simulate, and still handles one.
  assert.doesNotMatch(code('ConfirmDialog'),/destructive|reject|fail: boolean/);
  assert.match(code('ConfirmDialog'),/catch \{\n {6}setError\(/);
  assert.match(code('ConfirmDialog',{destructive:true,result:'error'}),/await request\(!error\);[\s\S]+<ConfirmDialog destructive\n/);
  assert.match(code('SearchSelect',{emptyOption:true,allowCustomValue:true}),/emptyOptionLabel="지정 안 함" allowCustomValue options=/);
  assert.doesNotMatch(code('FileUpload'),/accept|maxSizeBytes|multiple|saved|helperText/);
  const upload=code('FileUpload',{accept:'pdf',maxSize:'5',multiple:true,maxTotalSize:'10',attachments:true});
  assert.match(upload,/helperText="PDF 파일만 선택할 수 있습니다\. 파일 하나는 5MB까지 첨부할 수 있습니다\."/);
  assert.match(upload,/maxSizeBytes=\{5 \* 1024 \* 1024\}\n {8}maxTotalSizeBytes=\{10 \* 1024 \* 1024\}/);
  assert.match(upload,/attachments=\{saved\}/);
});

test('changing the Spinner shape leaves no option of the previous shape in the values, code or link',()=>{
  const {controls,defaults,code}=playgrounds.Spinner;
  const change=(values,name,value)=>changePlaygroundValue(values,name,value,controls,defaults);
  const own={
    ring:{thickness:'4',track:'off',arcLength:'50'},
    dual:{thickness:'4',track:'on',gap:'8'},
    dots:{count:'8',dotSize:'8',gap:'8',animation:'bounce'},
    bars:{count:'8',barWidth:'8',gap:'8',radius:'0'},
  };
  const component={ring:'RingSpinner',dual:'DualRingSpinner',dots:'DotsSpinner',bars:'BarsSpinner'};
  const common=['variant','size','color','speed','delay'];
  for(const [from,options] of Object.entries(own)) {
    assert.deepEqual(controls.filter(control=>offered(control,{variant:from})).map(control=>control.name).sort(),[...common,...Object.keys(options)].sort(),`${from} offers only its own options`);
    let values=change(change(defaults,'size','xl'),'variant',from);
    for(const [name,value] of Object.entries(options)) values=change(values,name,value);
    for(const [name] of Object.entries(options)) assert.match(code(values),new RegExp(`<${component[from]} size="xl"[^>]* ${name}\\b`),`${from} ${name}`);
    assert.equal(change(values,'variant',from),values,'choosing the same shape again keeps its options');
    for(const to of Object.keys(own)) if(to!==from) {
      const next=change(values,'variant',to);
      assert.deepEqual(next,{...defaults,size:'xl',variant:to},`${from} to ${to}`);
      assert.match(code(next),new RegExp(`<${component[to]} size="xl" label="주문 조회 중" />`));
      assert.match(code(next),new RegExp(`import \\{ (?:Box, )?${component[to]}(?:, Box)? \\}`),'only the chosen shape is imported');
      const settings=new URLSearchParams(writePlaygroundSettings(next,controls));
      for(const name of Object.keys(options)) if(!(name in own[to])) assert.equal(settings.has(name),false,`${from} to ${to}: ${name}`);
      assert.deepEqual(readPlaygroundSettings(settings.toString(),controls,defaults),next);
      // Returning to the shape starts from its defaults again.
      assert.deepEqual(change(next,'variant',from),{...defaults,size:'xl',variant:from});
    }
  }
  // Links shared before the split wrote every option, whatever the shape.
  const legacy='variant=dots&size=lg&color=neutral&speed=700&delay=200&thickness=4&track=on';
  assert.deepEqual(readPlaygroundSettings(legacy,controls,defaults),{...defaults,variant:'dots',size:'lg',color:'neutral',speed:'700',delay:'200'});
  assert.deepEqual(readPlaygroundSettings(legacy.replace('dots','dual'),controls,defaults),{...defaults,variant:'dual',size:'lg',color:'neutral',speed:'700',delay:'200',thickness:'4',track:'on'});
});

test('the copied code renders the same markup as the preview for representative combinations',async()=>{
  for(const {key,code,values,playground} of cases) {
    const Example=(await copied(code))[playground.entry];
    const preview=await mount(React.createElement(playground.Preview,{values}));
    const app=await mount(React.createElement(Example));
    try {
      assert.equal(markup(app.container),markup(preview.container),key);
    } finally {
      await preview.dispose();
      await app.dispose();
    }
  }
});

test('the copied code keeps the preview behavior: clicks, toggling and focus after removal',async()=>{
  for(const [name,values,check] of [
    ['Button',{...playgrounds.Button.defaults,variant:'outline'},async container=>{
      const status=container.querySelector('[role="status"]');
      assert.equal(status.textContent,'아직 누르지 않았습니다.');
      await click(container.querySelector('button'));
      await click(container.querySelector('button'));
      assert.equal(status.textContent,'2번 눌렀습니다.');
    }],
    ['Button',{...playgrounds.Button.defaults,disabled:true},async container=>{
      const button=container.querySelector('button');
      assert.equal(button.disabled,true);
      await click(button);
      assert.equal(container.querySelector('[role="status"]').textContent,'아직 누르지 않았습니다.');
    }],
    ['Chip',{...playgrounds.Chip.defaults,mode:'toggle',color:'success'},async container=>{
      const chip=container.querySelector('button');
      assert.equal(chip.getAttribute('aria-pressed'),'false');
      await click(chip);
      assert.equal(chip.getAttribute('aria-pressed'),'true');
      await click(chip);
      assert.equal(chip.getAttribute('aria-pressed'),'false');
    }],
    ['Chip',{...playgrounds.Chip.defaults,mode:'remove',shape:'pill'},async container=>{
      await click(container.querySelector('button[aria-label="디자인 칩 삭제"]'));
      const restore=[...container.querySelectorAll('button')].find(button=>button.textContent==='다시 표시');
      assert.equal(document.activeElement,restore,'focus moves to the restore button');
      await click(restore);
      assert.equal(document.activeElement,container.querySelector('button[aria-label="디자인 칩 삭제"]'),'and back to the remove button');
    }],
    ['FileUpload',{...playgrounds.FileUpload.defaults,multiple:true,maxFiles:'3',attachments:true},async container=>{
      const rows=()=>[...container.querySelectorAll('li')].map(row=>row.querySelector('strong').textContent);
      assert.deepEqual(rows(),['계약서.pdf','현장 사진.jpg']);
      await click(container.querySelector('li button'));
      assert.deepEqual(rows(),['현장 사진.jpg'],'the app removes a saved file');
      assert.ok(container.textContent.includes('1/3개'));
    }],
  ]) {
    const playground=playgrounds[name];
    const Example=(await copied(playground.code(values)))[playground.entry];
    for(const element of [React.createElement(playground.Preview,{values}),React.createElement(Example)]) {
      const view=await mount(element);
      try { await check(view.container); } finally { await view.dispose(); }
    }
  }
});
