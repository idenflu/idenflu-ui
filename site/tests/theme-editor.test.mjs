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
const {createDensityCss,createThemeCss}=await import('../../packages/react/dist/theme.js');
const {defaultThemeSettings:defaults,parseThemeSettings:parse}=theme;
const custom={name:'spring-app',light:'#8a2be2',dark:'#c9a0ff',radius:8,density:'compact'};
const text=(brand,rest={})=>JSON.stringify({brand:{name:'app',...brand},...rest});

test('the editor starts from the package colors, which meet the recommended contrast',()=>{
  assert.deepEqual(defaults,{name:'my-brand',light:'#1062d3',dark:'#7fabee',radius:0,density:'default'});
  assert.deepEqual(theme.createThemeOutput(defaults).warnings,[]);
});

test('the CSS file is exactly what the public generators make from the settings file',()=>{
  for(const settings of [defaults,custom]) {
    const {brand,density}=JSON.parse(theme.themeJsonFile(settings));
    const generated=`${createThemeCss(brand).css}\n${createDensityCss()}`;
    assert.equal(theme.createThemeOutput(settings).css,generated);
    assert.ok(theme.themeCssFile(settings).endsWith(`*/\n${generated}\n`));
    assert.equal(density,settings.density);
    // A height in the brand would override the height of the chosen density.
    assert.ok(!('--ids-control-base-height' in brand.common));
    const attributes=`data-brand="${settings.name}" data-screen-density="${density}"`;
    assert.ok(theme.themeCssFile(settings).split('\n')[0].includes(attributes));
    assert.ok(theme.themeUsage(settings).includes(attributes));
    assert.deepEqual(parse(theme.themeJsonFile(settings)),{settings});
  }
});

test('colors are read as hex with or without #, and nothing else',()=>{
  for(const [input,color] of [['#abc','#aabbcc'],['ABC','#aabbcc'],[' #1062D3 ','#1062d3']]) assert.equal(theme.parseColor(input),color);
  for(const input of ['','#','#ab','#abcd','#12345678','red','rgb(0,0,0)','#fff;}','url(x)']) assert.equal(theme.parseColor(input),null,input);
});

test('imported settings default what is missing and refuse everything the editor cannot show',()=>{
  assert.deepEqual(parse('{"name":"app","light":{"--ids-primary":"#ABC"}}'),{settings:{...defaults,name:'app',light:'#aabbcc'}});
  assert.deepEqual(parse(text({common:{'--ids-control-radius':'16px'}},{density:'comfortable'})),{settings:{...defaults,name:'app',radius:16,density:'comfortable'}});
  const refused=[
    ['',/입력해주세요/],
    ['{',/JSON 형식이 아닙니다/],
    ['[]',/객체 하나/],
    ['null',/객체 하나/],
    [' '.repeat(10)+'"'+'a'.repeat(10_001)+'"',/너무 깁니다/],
    ['{"brand":null}',/brand\.name/],
    [text({name:'a"]{}*{color:red}'}),/brand\.name/],
    [text({name:'a'.repeat(41)}),/brand\.name/],
    [text({light:{'--ids-primary':'#fff;}*{display:none'}}),/brand\.light\.--ids-primary/],
    [text({light:{'--ids-primary':'var(--ids-danger)'}}),/brand\.light\.--ids-primary/],
    [text({dark:{'--ids-primary':12}}),/brand\.dark\.--ids-primary/],
    [text({dark:{'--ids-canvas':'#000'}}),/brand\.dark\.--ids-canvas/],
    [text({dark:'#000'}),/brand\.dark.*객체/],
    [text({common:{'--ids-control-radius':'17px'}}),/0px부터 16px/],
    [text({common:{'--ids-control-radius':'1.5px'}}),/0px부터 16px/],
    [text({common:{'--ids-control-radius':'url(https://example.com)'}}),/0px부터 16px/],
    [text({common:{'--ids-control-base-height':'40px'}}),/--ids-control-base-height/],
    [text({global:{'--ids-space-unit':'4px'}}),/brand\.global/],
    [text({},{density:'toString'}),/density/],
    [text({},{css:'*{color:red}'}),/설정\.css/],
    ['{"brand":{"name":"app"},"__proto__":{"density":"compact"}}',/__proto__/],
    // An empty name is refused too, and does not hide the unknown keys after it.
    ['{"name":"app","":{},"global":{}}',/^brand에 이름이 빈 설정/],
    ['{"name":"app","light":{"":123,"--ids-canvas":"#000"}}',/^brand\.light에 이름이 빈 설정/],
    ['{"brand":{"name":"app"},"":1}',/^설정에 이름이 빈 설정/],
  ];
  for(const [input,error] of refused) {
    const result=parse(input);
    assert.ok('error' in result,input.slice(0,80));
    assert.match(result.error,error);
  }
});

test('a weak brand color is named in the reader\'s words, and the suggested color clears every notice',()=>{
  const weak={...defaults,light:'#ffcc00',dark:'#5b2a86'};
  const {warnings}=theme.createThemeOutput(weak);
  assert.deepEqual(warnings.map(({mode})=>mode),['light','light','dark','dark']);
  assert.equal(warnings[0].text,'선택한 탭과 필수 표시 글자 대비 1.51:1 · 권장 4.5:1 이상');
  assert.equal(warnings[1].text,'포커스 테두리와 배경 대비 1.51:1 · 권장 3:1 이상');
  // 3.6:1 is enough for the focus ring and not for the text of a selected tab.
  assert.equal(theme.createThemeOutput({...defaults,light:'#3b82f6'}).warnings.length,1);
  for(const color of ['#ffcc00','#5b2a86','#3b82f6','#808080','#ffffff','#000000','#00ff00']) {
    const fixed={...defaults,light:theme.readableBrandColor('light',color),dark:theme.readableBrandColor('dark',color)};
    assert.deepEqual(theme.createThemeOutput(fixed).warnings,[],color);
  }
});

test('a notice the editor does not know stays readable',()=>{
  assert.deepEqual(theme.readWarning('app.dark. 새 안내'),{mode:'dark',text:'app.dark. 새 안내'});
});
