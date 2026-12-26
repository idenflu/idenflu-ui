import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {packageRequire,packageRoot,publicAliases,siteRoot} from '../scripts/runtime.mjs';

// 상태 비교 and 코드 직접 수정 of the playground, as far as they work without a browser.
// site/playground-states.spec.cjs compares the samples with the real states.
const {build}=packageRequire('esbuild');
const React=packageRequire('react');
const {renderToStaticMarkup}=packageRequire('react-dom/server');
const temporary=await mkdtemp(join(tmpdir(),'idf-ui-site-playground-states-'));
after(()=>rm(temporary,{recursive:true,force:true}));
const playground=join(siteRoot,'pages/getting-started/playground');
const {outputFiles:[output]}=await build({
  stdin:{resolveDir:playground,loader:'ts',contents:`
    export * from './states/samples';
    export * from './states/forced-states';
    export {playgroundEditors} from './editors';
    export * from '../../../components/PropsPlayground';
    export {compilePlaygroundCode,guardLoops} from '../../../components/playground-code';
  `},
  bundle:true,write:false,jsx:'automatic',format:'esm',platform:'node',target:'es2020',
  alias:publicAliases,nodePaths:[join(packageRoot,'node_modules')],
  plugins:[{name:'shared-react-runtime',setup(build){
    build.onResolve({filter:/^(?:react|react-dom)(?:\/|$)/},({path})=>({path:pathToFileURL(packageRequire.resolve(path)).href,external:true}));
  }}],
});
const filename=join(temporary,'states.mjs');
await writeFile(filename,output.text);
const {
  playgroundEditors,componentStates,separateComponents,commonStates,stateNames,valuesInState,targetOf,acceptForcedStates,
  PlaygroundHostContext,editView,isControlShown,changePlaygroundValue,readPlaygroundSettings,writePlaygroundSettings,readPlaygroundView,writePlaygroundView,
  compilePlaygroundCode,guardLoops,
}=await import(pathToFileURL(filename).href);

/** What each editor passes to the comparison. Rendering it in the states view hands it over. */
const editors=new Map();
for(const {name,Demo} of playgroundEditors) {
  const host={route:'playground',values:new Map(),drafts:new Map(),view:{current:{...editView,tab:'states'}},Comparison:props=>{editors.set(name,props);return null;}};
  renderToStaticMarkup(React.createElement(PlaygroundHostContext.Provider,{value:host},React.createElement(Demo)));
}
const attributes=html=>html.replace(/_r_\w+_|«r\w+»|:r\w+:/g,'id');

test('a rule for a pointer or keyboard state also accepts the preview state, and nothing else changes',()=>{
  const state=name=>`[data-preview-state~="${name}"]`;
  assert.equal(acceptForcedStates('.a:hover'),`.a:is(:hover, ${state('hover')})`);
  assert.equal(acceptForcedStates('.a:where(:active:not(:disabled))'),`.a:where(:is(:active, ${state('active')}):not(:disabled))`);
  assert.equal(acceptForcedStates('.a:focus-visible, .b:focus-within .c:focus'),
    `.a:is(:focus-visible, ${state('focus-visible')}), .b:is(:focus-within, ${state('focus-within')}) .c:is(:focus, ${state('focus')})`);
  // A class or an attribute that only contains the word stays, and a second pass changes nothing.
  for(const selector of ['.hover','.a[data-x=":hovered"]','.a:not(:disabled)','.a:focus-visible-x']) assert.equal(acceptForcedStates(selector),selector);
  assert.equal(acceptForcedStates(acceptForcedStates('.a:hover')),acceptForcedStates('.a:hover'));
});

test('every comparison names controls of its editor, and every state of it is drawn or named as absent',()=>{
  assert.equal(editors.size,playgroundEditors.length);
  for(const name of [...Object.keys(componentStates),...Object.keys(separateComponents)]) assert.ok(editors.has(name),name);
  // The components asked for first, and every field.
  for(const name of ['Button','TextField','TextArea','NumberField','Select','MultiSelect','DatePicker','DateRangePicker','Checkbox','Radio','Switch','Chip','Tabs','DataGrid','TreeGrid','FilterBar'])
    assert.ok(componentStates[name],name);
  for(const [name,spec] of Object.entries(componentStates)) {
    const {controls,defaults}=editors.get(name);
    const names=controls.map(control=>control.name);
    for(const key of [...spec.axes,...Object.keys(spec.own)]) assert.ok(names.includes(key),`${name}.${key}`);
    for(const [key,value] of Object.entries(spec.own)) {
      const {options}=controls.find(control=>control.name===key);
      assert.ok(options ? options.some(option=>option.value===value) : typeof value==='boolean',`${name}.${key}`);
    }
    assert.ok(spec.axes.some(axis=>isControlShown(controls.find(control=>control.name===axis),{...defaults,...spec.own})),name);
    assert.equal(spec.states[0],'rest',name);
    for(const state of [...Object.keys(spec.notes ?? {}),...spec.states]) assert.ok(state in stateNames,`${name}.${state}`);
    for(const state of spec.states) assert.ok(targetOf(spec,state),`${name}.${state}`);
  }
  for(const state of ['hover','pressed','focus','selected','error','readonly','disabled','loading']) assert.ok(commonStates.includes(state));
});

test('states set with props really reach the component, for every choice of every column',()=>{
  // hover, pressed and focus come from CSS, and mixed is only a DOM property, so the browser checks them.
  const byProps=['selected','error','readonly','disabled','loading'];
  for(const [name,spec] of Object.entries(componentStates)) {
    const {controls,defaults}=editors.get(name);
    const base={...defaults,...spec.own};
    for(const axis of spec.axes) {
      const control=controls.find(control=>control.name===axis);
      for(const value of control.options?.map(option=>option.value) ?? [false,true]) {
        const values=changePlaygroundValue(base,axis,value,controls,base);
        const markup=state=>attributes(renderToStaticMarkup(spec.render(valuesInState(spec,values,state),state)));
        const rest=markup('rest');
        for(const state of spec.states) {
          const key=`${name} ${axis}=${value} ${state}`, own=markup(state);
          if(!byProps.includes(state)) { if(!['selectedHover','mixed'].includes(state)) assert.equal(own,rest,key); continue; }
          // Applying as one types has no button that could be busy.
          if(name==='FilterBar' && state==='loading' && values.apply==='live') { assert.equal(own,rest,key); continue; }
          assert.notEqual(own,rest,key);
          if(state==='disabled') assert.match(own,/ disabled=""| aria-disabled="true"/,key);
          if(state==='readonly') assert.match(own,/ readOnly=""| aria-readonly="true"/i,key);
          if(state==='loading') assert.match(own,/ aria-busy="true"|불러오는 중/,key);
          if(state==='error' && !/Grid$/.test(name)) assert.match(own,/ aria-invalid="true"/,key);
        }
      }
    }
  }
});

test('the view travels in a link and a history entry beside the props, and a document ignores it',()=>{
  const {controls,defaults}=editors.get('Button');
  const values={...defaults,variant:'outline',size:'lg'};
  const settings=writePlaygroundSettings(values,controls);
  const view={tab:'states',by:'size',both:true};
  const link=writePlaygroundView(settings,view);
  assert.deepEqual(readPlaygroundView(link),view);
  assert.deepEqual(readPlaygroundSettings(link,controls,defaults),values);
  // The editor's own link stays as it was, and opens the editor.
  assert.equal(writePlaygroundView(settings,{...view,tab:'edit'}),settings);
  assert.deepEqual(readPlaygroundView(settings,view),{...view,tab:'edit'});
  assert.deepEqual(readPlaygroundView(undefined),editView);
  assert.deepEqual(readPlaygroundView('_view=code&_by=size'),editView);
  assert.equal(readPlaygroundView(writePlaygroundView('',{tab:'states',by:'',both:false})).tab,'states');
  // No control may use a name kept for the view.
  for(const [name,{controls}] of editors) for(const control of controls) assert.ok(!control.name.startsWith('_'),`${name}.${control.name}`);
});

test('the check for endless loops keeps every line and the meaning of the code',()=>{
  const code=`export const run = (items: string[]) => {
  const seen: string[] = [];
  for (const item of items) if (item) seen.push(item); else continue;
  for (let index = 0; index < 2; index++)
    for (let other = 0; other < 2; other++) seen.push(index + ':' + other);
  let count = 0;
  while (count < 3) { count++; if (count === 2) continue; seen.push(\`\${count}\`); }
  do count--; while (count > 0);
  outer: for (const key in { a: 1, b: 2 }) { for (;;) { seen.push(key); continue outer; } }
  // for (;;) in a comment and 'while (true)' in a string stay.
  seen.push('while (true) {}', String(count));
  return seen;
};
export function Example() { return null; }`;
  const guarded=guardLoops(code);
  assert.equal(guarded.split('\n').length,code.split('\n').length);
  assert.equal(guarded.match(/__checkLoop\(\)/g).length,7);
  assert.equal(guardLoops('const a = <p>for (;;) {}</p>;'),'const a = <p>for (;;) {}</p>;');
  // The compiled module runs the same loops with and without the check.
  const results=[];
  globalThis.report=value=>results.push(value);
  compilePlaygroundCode(`${code}\n(globalThis as any).report(run(['x', '', 'y']));`);
  delete globalThis.report;
  assert.deepEqual(results,[['x','y','0:0','0:1','1:0','1:1','1','3','a','b','while (true) {}','0']]);
});

test('a loop that never ends stops with its reason instead of freezing the page',{timeout:20_000},()=>{
  for(const loop of ['while (true) {}','for (;;);','do ; while (true)','for (let i = 0; i < 1; ) { try { [1].map((n) => n); } catch {} }']) {
    const started=performance.now();
    assert.throws(()=>compilePlaygroundCode(`${loop}\nexport function Example() { return null; }`),/반복이 1초 넘게 끝나지 않아/,loop);
    assert.ok(performance.now()-started<5000,loop);
  }
  // The next code starts with its own time.
  assert.equal(typeof compilePlaygroundCode('for (let i = 0; i < 5; i++);\nexport function Example() { return null; }'),'function');
});
