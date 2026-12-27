import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';

const {build}=packageRequire('esbuild');
const result=await build({
  stdin:{contents:['settings','states','chart-palette','chart-checks','library','presets'].map(name=>`export * from "./theme-editor/${name}";`).join(''),resolveDir:siteRoot},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',alias:publicAliases,
});
const theme=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const {defaultThemeSettings:defaults,parseThemeSettings:parse,chartVariables:[first,second,third,fourth],changeChart,checkChartColors:check}=theme;
const file=settings=>JSON.parse(theme.themeJsonFile(settings));
const edit=(mode,changes,settings=defaults)=>({...settings,chart:changeChart(settings,mode,changes)});

test('the default colors are those chart.css falls back to',async()=>{
  const css=await readFile(join(siteRoot,'../packages/react/src/components/chart/chart.css'),'utf8');
  const names=theme.chartVariables.map((variable,index)=>{
    const name=new RegExp(`var\\(${variable}, var\\((--_ids-chart-(?!own)[a-z]+)\\)\\)\\);\\s+--_ids-chart-dash`).exec(css)?.[1];
    assert.ok(name,`${index+1}`);
    return name;
  });
  for(const [index,mode] of ['light','dark'].entries()) {
    assert.deepEqual(names.map(name=>[...css.matchAll(new RegExp(`${name}: (#[\\da-f]{6});`,'g'))][index][1]),Object.values(theme.chartDefaults[mode]),mode);
    // The first screen starts without a warning.
    assert.ok(check(defaults,mode).every(item=>item.passed&&!item.same.length&&!item.edited),mode);
  }
});

test('an unedited theme and a color set back to the default export nothing for charts',()=>{
  assert.ok(!theme.themeCssFile(defaults).includes('chart')&&!theme.themeJsonFile(defaults).includes('chart'));
  const edited=edit('light',{[first]:'#0d8a80',[third]:theme.chartDefaults.light[third]});
  assert.deepEqual(edited.chart,{light:{[first]:'#0d8a80'}});
  assert.deepEqual(file(edited).brand,{...file(defaults).brand,light:{'--ids-primary':'#1062d3',[first]:'#0d8a80'}});
  for(const color of [undefined,theme.chartDefaults.light[first]]) {
    const back=edit('light',{[first]:color},edited);
    assert.equal(back.chart,undefined);
    assert.ok(theme.sameSettings(back,defaults));
    assert.equal(theme.themeCssFile(back),theme.themeCssFile(defaults));
  }
});

test('the exported CSS sets the changed colors, and the other theme keeps its own default',()=>{
  const {css}=theme.createThemeOutput(edit('light',{[first]:'#0d8a80'}));
  const block=selector=>{const start=css.indexOf(`${selector} {`);return css.slice(start,css.indexOf('}',start));};
  assert.match(block(':where([data-brand="my-brand"])'),/--ids-chart-series-1: #0d8a80;/);
  assert.match(block(':where([data-brand="my-brand"][data-theme="dark"])'),/--ids-chart-series-1: initial;/);
  assert.ok(!css.includes(second));
  const values=mode=>theme.themeValues(edit('light',{[first]:'#0d8a80'}),mode).get(first);
  assert.deepEqual([values('light'),values('dark')],['#0d8a80',theme.chartDefaults.dark[first]]);
});

test('chart colors come back from JSON and a saved theme, and earlier files still open',()=>{
  const settings=edit('dark',{[fourth]:'#ffffff',[second]:'#aabbcc'},edit('light',{[second]:'#0d8a80'}));
  assert.deepEqual(parse(theme.themeJsonFile(settings)),{settings});
  assert.deepEqual(parse('{"brand":{"name":"app","light":{"--ids-chart-series-2":"#ABC"}}}').settings.chart,{light:{[second]:'#aabbcc'}});
  // A file written before chart colors has no chart settings at all.
  assert.deepEqual(parse(theme.themeJsonFile(defaults)),{settings:defaults});
  const values=new Map(),store={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value);},removeItem:key=>{values.delete(key);}};
  assert.ok(theme.saveTheme('차트',settings,{access:()=>store}).ok);
  assert.deepEqual(theme.readLibrary(()=>store).themes[0].settings,settings);
  for(const {settings:preset} of theme.themePresets) assert.equal(preset.chart,undefined);
});

test('a chart color that is not hex, or a variable the editor does not show, is refused by its path',()=>{
  for(const [brand,path] of [
    [{light:{[first]:'red'}},/brand\.light\.--ids-chart-series-1/],[{dark:{[fourth]:'var(--ids-primary)'}},/brand\.dark\.--ids-chart-series-4/],
    [{light:{[first]:null}},/brand\.light\.--ids-chart-series-1/],[{light:{[first]:'#fff;}*{display:none'}},/brand\.light\.--ids-chart-series-1/],
    [{light:{'--ids-chart-series-5':'#fff'}},/brand\.light\.--ids-chart-series-5/],[{common:{[first]:'#fff'}},/brand\.common\.--ids-chart-series-1/],
  ]) assert.match(parse(JSON.stringify({brand:{name:'app',...brand}})).error??'accepted',path);
});

test('contrast is measured on the card and the page of each theme, and equal colors are named',()=>{
  // The dark card is lighter than the page, so a color can pass on the page alone.
  const [low]=check(edit('dark',{[first]:'#6d6d6d'}),'dark');
  assert.ok(low.canvas>=3&&low.card<3&&!low.passed,`${low.canvas} ${low.card}`);
  const same=check(edit('light',{[first]:'#0d8a80',[third]:'#0d8a80'}),'light');
  assert.deepEqual(same.map(item=>item.same),[[3],[],[1],[]]);
  assert.equal(theme.chartWarningCount(same),2);
  assert.equal(theme.chartWarningCount(check(edit('light',{[first]:'#ffff00',[third]:'#ffff00'}),'light')),2);
});

test('a suggested color is the nearest passing shade, and a passing color is kept',()=>{
  for(const mode of ['light','dark']) for(const color of ['#ffff00','#ffffff','#000000','#1d1d1d','#0d8a80','#444444']) {
    const suggested=theme.suggestChartColor(defaults,mode,color);
    assert.ok(check(edit(mode,{[first]:suggested}),mode)[0].passed,`${mode} ${color} → ${suggested}`);
    if(check(edit(mode,{[first]:color}),mode)[0].passed) assert.equal(suggested,color);
  }
});

test('chart colors change neither the 29 brand checks nor the generator notices',()=>{
  const edited=edit('light',{[first]:'#ffff00',[second]:'#ffff00'});
  assert.equal(theme.checkThemeStates(edited).length,58);
  assert.deepEqual(theme.checkThemeStates(edited),theme.checkThemeStates(defaults));
  assert.deepEqual(theme.createThemeOutput(edited).warnings,[]);
  assert.deepEqual(theme.compareThemeColors(defaults,edited),[
    {name:first,mode:'light',from:'#438AF5',to:'#FFFF00'},{name:second,mode:'light',from:'#008466',to:'#FFFF00'},
  ]);
});
