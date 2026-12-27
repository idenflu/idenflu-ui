import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';

const {build}=packageRequire('esbuild');
const result=await build({
  stdin:{contents:'export * from "./theme-editor/states";export * from "./theme-editor/settings";export {themePresets} from "./theme-editor/presets"',resolveDir:siteRoot},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',alias:publicAliases,
});
const theme=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const {checkThemeStates:check,defaultThemeSettings:defaults}=theme;
const failed=(settings,mode)=>check(settings).filter(item=>!item.passed&&(!mode||item.mode===mode));
const find=(settings,mode,id)=>check(settings).find(item=>item.mode===mode&&item.id===id);
const near=(actual,expected,digits=0.02)=>assert.ok(Math.abs(actual-expected)<digits,`${actual} ≠ ${expected}`);

test('a color that passes at rest is caught in the states where its background changes',()=>{
  // Ratios measured in a browser with the exported CSS of this color.
  const settings={...defaults,light:'#ed0b1d'};
  for(const [id,ratio,passed] of [
    ['tab-selected',4.5,true],['tab-selected-hover',4.128,false],
    ['button-outline-rest',4.5,true],['button-outline-hover',3.883,false],['button-outline-pressed',4.485,false],
    ['button-soft-rest',5.954,true],['button-soft-hover',5.972,true],['button-soft-pressed',6.544,true],
  ]) {
    const item=find(settings,'light',id);
    near(item.ratio,ratio,0.06);
    assert.equal(item.passed,passed,id);
  }
  // The generator's own notice alone does not tell about these states.
  assert.deepEqual(theme.createThemeOutput(settings).warnings,[]);
});

test('the lower of the computed and the painted 8-bit contrast decides',()=>{
  for(const [dark,foreground,background,ratio] of [['#ffcc00','#F0DE97','#786000',4.49352],['#d6d6d6','#E2E2E2','#656565',4.4995]]) {
    const item=find({...defaults,dark},'dark','button-soft-pressed');
    assert.deepEqual([item.foreground,item.background],[foreground,background]);
    near(item.ratio,ratio,0.0001);
    assert.equal(item.passed,false,dark);
  }
  // Rounding can also raise a pair; the computed ratio decides then.
  assert.ok(theme.paintedRatio([118.6,118.6,118.6,1],[255,255,255,1])<4.5);
  assert.ok(theme.paintedRatio([118,118,118,1],[255,255,255,1])>=4.5);
});

test('the package default reports the option it leaves under 4.5:1 and exports the same values as before',()=>{
  const [option,...others]=failed(defaults);
  assert.deepEqual([option.mode,option.id,others.length],['light','option-selected-hover',0]);
  near(option.ratio,4.062,0.001);
  assert.deepEqual([defaults.light,theme.themeJsonFile(defaults).includes('#1062d3')],['#1062d3',true]);
});

test('every check names its colors, criterion and public variables in both themes',()=>{
  const checks=check({...defaults,light:'#ed0b1d'});
  assert.equal(checks.length,theme.stateRuleCount*2);
  assert.deepEqual(new Set(checks.map(({state})=>state)),new Set(Object.keys(theme.stateNames)));
  for(const item of checks) {
    for(const color of [item.foreground,item.background]) assert.match(color,/^#[\dA-F]{6}$/);
    for(const list of [item.foregroundTokens,item.backgroundTokens]) {
      assert.ok(list.length,item.id);
      for(const name of list) assert.match(name,/^--ids-/);
    }
    assert.equal(item.criterion,item.role==='text'?4.5:3);
    assert.equal(item.passed,item.ratio>=item.criterion);
  }
  // Radius, density and the name change no color.
  assert.deepEqual(check({...defaults,radius:16,density:'compact',name:'other'}),check(defaults));
});

test('the adjusted color meets every check, keeps a passing color and is stable',()=>{
  const colors=['#ed0b1d','#1062d3','#ffcc00','#d6d6d6','#ffffff','#000000','#808080','#00ff00','#ff00ff','#7a7a00','#123456','#f0f8ff'];
  for(const mode of ['light','dark']) for(const color of colors) {
    const settings={...defaults,[mode]:color};
    const adjusted=theme.adjustBrandColor(settings,mode);
    const next={...defaults,[mode]:adjusted};
    assert.match(adjusted,/^#[\da-f]{6}$/);
    assert.deepEqual(failed(next,mode).map(({id})=>id),[],`${mode} ${color} → ${adjusted}`);
    assert.ok(!theme.createThemeOutput(next).warnings.some(warning=>warning.mode===mode),`${mode} ${color} → ${adjusted}`);
    assert.equal(theme.adjustBrandColor(next,mode),adjusted);
    if(!failed(settings,mode).length&&!theme.createThemeOutput(settings).warnings.some(warning=>warning.mode===mode)) assert.equal(adjusted,color);
  }
});

test('presets are valid settings that meet every check, but for the package default',()=>{
  const {themePresets}=theme;
  assert.equal(new Set(themePresets.map(({id})=>id)).size,themePresets.length);
  assert.equal(new Set(themePresets.map(({title})=>title)).size,themePresets.length);
  assert.deepEqual(themePresets[0].settings,defaults);
  for(const {id,settings} of themePresets) {
    assert.deepEqual(theme.parseThemeSettings(theme.themeJsonFile(settings)),{settings});
    if(id==='default') continue;
    assert.deepEqual(failed(settings).map(({id:rule,mode})=>`${mode} ${rule}`),[],id);
    assert.deepEqual(theme.createThemeOutput(settings).warnings,[],id);
  }
  // Its description promises this.
  const contrast=themePresets.find(({id})=>id==='contrast').settings;
  for(const mode of ['light','dark']) assert.ok(find(contrast,mode,'link-rest').ratio>7);
});

test('a comparison lists only the color variables that differ, in the direction it was asked',()=>{
  assert.deepEqual(theme.compareThemeColors(defaults,{...defaults,name:'other',radius:8,density:'compact'}),[]);
  const next={...defaults,light:'#176545'};
  const differences=theme.compareThemeColors(defaults,next);
  assert.ok(differences.length>1&&differences.every(({mode,from,to})=>mode==='light'&&from!==to));
  assert.deepEqual(differences.find(({name})=>name==='--ids-primary'),{name:'--ids-primary',mode:'light',from:'#1062D3',to:'#176545'});
  assert.deepEqual(theme.compareThemeColors(next,defaults).map(({name,from,to})=>[name,to,from]).sort(),differences.map(({name,from,to})=>[name,from,to]).sort());
});
