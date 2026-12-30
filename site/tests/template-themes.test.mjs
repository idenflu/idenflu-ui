import assert from 'node:assert/strict';
import {join} from 'node:path';
import {test} from 'node:test';
import {packageRequire,publicAliases,siteRoot} from '../scripts/runtime.mjs';
import {createTemplateProjects,readTemplates} from '../scripts/template-projects.mjs';

const {build}=packageRequire('esbuild');
const load=async entry=>{
  const {outputFiles}=await build({
    stdin:{contents:entry,resolveDir:siteRoot,loader:'ts'},
    bundle:true,write:false,format:'esm',platform:'node',target:'es2022',alias:publicAliases,external:['react','react-dom','react/jsx-runtime'],
    // The labels module is read for its names only; nothing here renders.
    banner:{js:`import {createRequire} from 'node:module'; const require=createRequire(${JSON.stringify(join(siteRoot,'../packages/react/package.json'))});`},
  });
  return outputFiles[0].text;
};
const source=await load(`export * from './templates/theme'; export * from './theme-editor/settings';`);
// React is resolved from the package, as the site build does.
const text=source.replace(/from\s*"(react(?:-dom)?(?:\/[\w-]+)?)"/g,(_,name)=>`from ${JSON.stringify(new URL(`file://${packageRequire.resolve(name)}`).href)}`);
const theme=await import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`);
const templates=await readTemplates();
const projects=await createTemplateProjects();

const plain={name:'spring-app',light:'#176545',dark:'#88e6bd',radius:6,density:'comfortable'};
const charted={...plain,name:'Chart-App',density:'compact',radius:0,chart:{light:{'--ids-chart-series-1':'#205ba8'},dark:{'--ids-chart-series-2':'#ffb000'}}};
const added=['src/theme/theme.css','src/theme/theme.json'], changed=['README.md','index.html','src/main.tsx'];

test('a themed project adds the theme and leaves every screen source and setting alone',()=>{
  assert.deepEqual(Object.keys(projects).sort(),templates.map(({id})=>id).sort());
  for(const {id} of templates) for(const settings of [plain,charted]) {
    const files=projects[id], before=structuredClone(files), themed=theme.themedProject(files,settings);
    assert.deepEqual(files,before,'the default project is not touched');
    assert.deepEqual(Object.keys(themed).filter(path=>!(path in files)).sort(),added,id);
    assert.deepEqual(Object.keys(files).filter(path=>files[path]!==themed[path]).sort(),changed,id);
  }
});

test('the generated CSS, the settings and the entry files carry the same theme',()=>{
  for(const {id} of templates) for(const settings of [plain,charted]) {
    const files=theme.themedProject(projects[id],settings);
    assert.equal(files['src/theme/theme.css'],theme.themeCssFile(settings));
    // The JSON opens in the theme editor again and makes the same CSS.
    const read=theme.parseThemeSettings(files['src/theme/theme.json']);
    assert.deepEqual(read,{settings});
    assert.equal(theme.themeCssFile(read.settings),files['src/theme/theme.css']);
    assert.ok(files['index.html'].includes(`<html lang="ko" data-brand="${settings.name}" data-screen-density="${settings.density}">`));
    const order=[...files['src/main.tsx'].matchAll(/import '([^']+\.css)'/g)].map(([,path])=>path);
    assert.deepEqual(order,['@idenflu/idf-ui-react/normalize.css','@idenflu/idf-ui-react/styles.css','./theme/theme.css','./shared/shared.css',...('src/shared/enhanced.css' in files ? ['./shared/enhanced.css'] : []),`./${id}/app.css`]);
  }
  const css=theme.themeCssFile(charted);
  assert.match(css,/--ids-chart-series-1: #205ba8;/);
  assert.match(css,/--ids-chart-series-2: #ffb000;/);
  // Ready-made: it loads nothing else and needs no generator from the installed package.
  assert.doesNotMatch(css,/@import|url\(/);
  for(const {id} of templates) for(const [path,code] of Object.entries(theme.themedProject(projects[id],charted)))
    if(/\.(?:tsx?|html)$/.test(path)) assert.doesNotMatch(code,/idf-ui-react\/theme|theme-editor|createThemeCss|createDensityCss/,`${id} ${path}`);
});

test('the README states the applied values and stays valid Markdown',()=>{
  const readme=theme.themedProject(projects.orders,charted)['README.md'];
  for(const value of ['`Chart-App`','`#176545`','`#88e6bd`','0px','조밀','| 라이트 차트 1번째 계열 | `#205ba8` |','| 다크 차트 2번째 계열 | `#ffb000` |','src/theme/theme.css','src/theme/theme.json'])
    assert.ok(readme.includes(value),value);
  assert.ok(readme.indexOf('## 실행')<readme.indexOf('## 적용한 테마')&&readme.indexOf('## 적용한 테마')<readme.indexOf('## 앱에 맞게 바꾸기'));
  assert.doesNotMatch(theme.themedProject(projects.orders,plain)['README.md'],/차트 \d번째/);
  for(const settings of [plain,charted]) {
    // Every table starts after an empty line and has its rule on the second line.
    const lines=theme.themedProject(projects.orders,settings)['README.md'].split('\n');
    lines.forEach((line,index)=>{
      if(!line.startsWith('|')||lines[index-1].startsWith('|')) return;
      assert.equal(lines[index-1],'');
      assert.match(lines[index+1],/^\| --- \| --- \|$/);
    });
  }
});

test('a generated file that changed shape stops the download instead of dropping the theme',()=>{
  for(const path of changed) {
    assert.throws(()=>theme.themedProject({...projects.orders,[path]:'다른 내용'},plain),new RegExp(path));
    assert.throws(()=>theme.themedProject({...projects.orders,[path]:projects.orders[path].repeat(2)},plain),new RegExp(path));
  }
});

test('the default address and file name stay as they were and a themed address reads back',()=>{
  assert.equal(theme.templateAddress('orders',null),'?template=orders');
  assert.equal(theme.templateAddress('orders',null,'tab'),'?template=orders');
  assert.equal(theme.projectName('orders',null),'idenflu-template-orders');
  assert.equal(theme.projectName('orders',plain),'idenflu-template-orders-spring-app');
  assert.deepEqual(theme.requestedTheme(new URLSearchParams('?template=orders')),{settings:null,follow:null});
  for(const settings of [plain,charted,theme.defaultThemeSettings]) {
    const params=new URLSearchParams(theme.templateAddress('orders',settings,'tab'));
    assert.equal(params.get('template'),'orders');
    assert.deepEqual(theme.requestedTheme(params),{settings,follow:'tab'});
    assert.equal(new URLSearchParams(theme.templateAddress('orders',settings)).has('follow'),false);
  }
  for(const value of ['','{','{"brand":{"name":"a","light":{"--ids-primary":"red;}*{"}}}','{"brand":{"name":"\\"><script>"}}','{"brand":{"name":"a","light":{"--ids-text":"#000"}}}'])
    assert.ok(theme.requestedTheme(new URLSearchParams({theme:value})).error,value);
});

test('surface settings survive template addresses, JSON and downloaded CSS without changing older themes', () => {
  for (const surfaceStyle of ['flat', 'shadow', 'outline']) {
    const settings = {...plain, surfaceStyle, shadowStrength: 'strong'};
    const files = theme.themedProject(projects.dashboard, settings);
    assert.deepEqual(theme.parseThemeSettings(files['src/theme/theme.json']), {settings});
    const url = new URL(theme.templateAddress('dashboard', settings), 'https://example.org');
    assert.deepEqual(theme.requestedTheme(url.searchParams).settings, settings);
    assert.ok(files['index.html'].includes(`data-surface-style="${surfaceStyle}" data-shadow-strength="strong"`));
    assert.equal(files['src/theme/theme.css'], theme.templateThemeCss(settings));
    if (surfaceStyle === 'shadow') assert.match(files['src/theme/theme.css'], /box-shadow: .*8px 20px/);
    if (surfaceStyle === 'flat') assert.match(files['src/theme/theme.css'], /background: var\(--ids-surface\);/);
  }
  for (const key of ['surfaceStyle', 'shadowStrength', 'motion']) {
    for (const value of ['constructor', '', null, '"><script>', {}]) {
      const result = theme.parseThemeSettings(JSON.stringify({brand: {name: 'app'}, [key]: value}));
      assert.match(result.error, new RegExp(key));
    }
  }
});

test('a surface style picked for a template travels with its address, name and download', () => {
  assert.deepEqual(templates.filter(({surfaces}) => surfaces).map(({id}) => id), ['dashboard', 'settlement']);
  assert.equal(theme.templateAddress('dashboard', null, 'tab', 'flat'), '?template=dashboard&surface=flat');
  assert.equal(theme.projectName('dashboard', null, 'flat'), 'idenflu-template-dashboard-flat');
  assert.equal(theme.projectName('dashboard', plain, 'shadow'), 'idenflu-template-dashboard-spring-app-shadow');
  for (const surface of ['flat', 'outline', 'shadow']) {
    const params = new URLSearchParams(theme.templateAddress('dashboard', plain, 'tab', surface));
    assert.equal(theme.requestedSurface(params), surface);
    assert.deepEqual(theme.requestedTheme(params), {settings: plain, follow: 'tab'});
    // Without a theme only the attribute is added; the CSS of every download already has the styles.
    const files = theme.surfaceProject(projects.dashboard, surface);
    assert.deepEqual(Object.keys(files), Object.keys(projects.dashboard));
    assert.deepEqual(Object.keys(files).filter(path => files[path] !== projects.dashboard[path]), ['index.html']);
    assert.ok(files['index.html'].includes(`<html lang="ko" data-surface-style="${surface}">`));
  }
  for (const value of ['', 'constructor', 'FLAT', '"><script>']) assert.equal(theme.requestedSurface(new URLSearchParams({surface: value})), null, value);
  assert.equal(theme.requestedSurface(new URLSearchParams('?template=dashboard')), null);

  // It replaces the style of the theme and keeps everything else, the shadow strength included.
  const strong = {...plain, surfaceStyle: 'shadow', shadowStrength: 'strong'};
  assert.equal(theme.themeSurface(null), 'outline');
  assert.equal(theme.themeSurface(plain), 'outline');
  assert.equal(theme.themeSurface(strong), 'shadow');
  assert.deepEqual(theme.withSurface(strong, 'flat'), {...strong, surfaceStyle: 'flat'});
  assert.equal(theme.withSurface(strong, null), strong);
  assert.equal(theme.withSurface(null, 'flat'), null);
});

test('the frame, the styles and the README agree on which templates have surface styles', () => {
  for (const {id, surfaces} of templates) {
    const files = projects[id];
    assert.equal(/<AppFrame[^>]* surfaces\b/.test(files[`src/${id}/App.tsx`]), Boolean(surfaces), id);
    assert.equal(files['README.md'].includes('\n## 표면 스타일\n'), Boolean(surfaces), id);
  }
});

test('motion travels with theme settings, including the styles of a downloaded app', () => {
  for (const motion of ['none', 'quick', 'smooth']) {
    const settings = {...plain, motion};
    const files = theme.themedProject(projects.dashboard, settings);
    const url = new URL(theme.templateAddress('dashboard', settings), 'https://example.org');
    assert.deepEqual(theme.requestedTheme(url.searchParams).settings, settings);
    assert.deepEqual(theme.parseThemeSettings(files['src/theme/theme.json']), {settings});
    assert.ok(files['index.html'].includes(`data-motion="${motion}"`));
    // The package's data-motion styles also honor the operating system's motion preference.
    assert.equal(files['src/theme/theme.css'], theme.themeCssFile(settings));
    assert.doesNotMatch(files['src/theme/theme.css'], /--ids-motion-normal:|animation: none;/);
  }
  assert.doesNotMatch(theme.themeJsonFile(plain), /"motion"/);
});

test('only the templates with an enhanced layout ship its styles, and the edited theme owns its radius', () => {
  for (const {id, layouts} of templates) {
    const files = projects[id];
    assert.equal('src/shared/enhanced.css' in files, Boolean(layouts), id);
    assert.equal(files['src/main.tsx'].includes("import './shared/enhanced.css'"), Boolean(layouts), id);
    assert.equal(files['README.md'].includes('## 화면 구성'), Boolean(layouts), id);
    if (!layouts) continue;
    const themed = theme.enhancedProject(theme.themedProject(files, plain), null);
    assert.match(themed['index.html'], /data-layout="enhanced" data-brand="spring-app"/);
    assert.ok(!themed['index.html'].includes('--ids-control-radius'));
    assert.match(theme.enhancedProject(files, 0)['index.html'], /data-layout="enhanced" style="--ids-control-radius: 0px"/);
    assert.ok(!files['index.html'].includes('data-layout'));
  }
});
