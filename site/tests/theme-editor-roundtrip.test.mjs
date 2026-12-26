import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';

const {build}=packageRequire('esbuild');
const result=await build({
  entryPoints:[join(siteRoot,'theme-editor/settings.ts')],
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',alias:publicAliases,
});
const theme=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const {defaultThemeSettings:defaults,parseThemeSettings:parse}=theme;

test('every radius and density comes back from the exported JSON with the darkest and lightest colors',()=>{
  for(let radius=theme.radiusRange.min;radius<=theme.radiusRange.max;radius++) for(const density of theme.densities) {
    const settings={name:'a'.repeat(40),light:'#000000',dark:'#ffffff',radius,density};
    assert.deepEqual(parse(theme.themeJsonFile(settings)),{settings});
  }
});

test('null is refused like any other wrong value instead of resetting the setting',()=>{
  for(const [input,error] of [
    ['{"brand":{"name":"app"},"density":null}',/density/],
    ['{"brand":{"name":"app","common":{"--ids-control-radius":null}}}',/brand\.common\.--ids-control-radius/],
    ['{"brand":{"name":"app","common":null}}',/brand\.common/],
    ['{"brand":{"name":"app","dark":{"--ids-primary":null}}}',/brand\.dark\.--ids-primary/],
  ]) assert.match(parse(input).error??'accepted',error,input);
});

test('a notice never shows a ratio that meets its own recommendation',()=>{
  // Real ratios just under 3:1, which two rounded digits would show as met.
  for(const [mode,color,canvas] of [['light','#64a36d','#ffffff'],['dark','#3c50fb','#1d1d1d']]) {
    const ratio=theme.contrastRatio(color,canvas);
    assert.ok(ratio>2.995&&ratio<3,`${color} ${ratio}`);
    const {warnings}=theme.createThemeOutput({...defaults,[mode]:color});
    assert.equal(warnings.length,2);
    for(const {text} of warnings) {
      const [,shown,limit]=/대비 ([\d.]+):1 · 권장 ([\d.]+):1/.exec(text);
      assert.ok(Number(shown)<Number(limit),text);
    }
    assert.match(warnings[1].text,/포커스 테두리와 배경 대비 2\.99:1/);
  }
});
