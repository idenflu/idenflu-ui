import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createThemeCss } from '@idenflu/idf-ui-react/theme';

const require = createRequire(import.meta.url);

test('status overrides supply graphic colors and explicit graphic overrides win', () => {
  const {css} = createThemeCss({name:'status', light:{
    '--ids-success':'#005733', '--ids-warning':'#754800', '--ids-warning-graphic':'#aa6521',
  }});
  assert.match(css, /--ids-success-graphic: #005733;/);
  assert.match(css, /--ids-warning-graphic: #aa6521;/);
  assert.match(css, /--ids-success-dark: #005733;/);
});


test('the default dark accent retains the package selection palette unless overridden', () => {
  const dark = {'--ids-primary':'#76afff'};
  const {css} = createThemeCss({name:'base', dark});
  assert.match(css, /--ids-surface-selected: #203857;/i);
  assert.match(css, /--ids-surface-selected-hover: #264268;/i);
  assert.match(css, /--ids-primary-control: #1f6feb;/i);
  assert.match(css, /--ids-text-on-primary: #ffffff;/i);
  const custom = createThemeCss({name:'custom', dark:{...dark, '--ids-surface-selected':'#152947'}});
  assert.match(custom.css, /--ids-surface-selected: #152947;/);
  assert.doesNotMatch(createThemeCss({name:'other', dark:{'--ids-primary':'#ffbbaa'}}).css, /#203857/i);
});

const brands = [
  {name:'store', common:{'--ids-control-base-height':'2.5rem'}, light:{'--ids-primary':'#003366'}},
  {name:'tools', dark:{'--ids-primary':'#ace'}},
];

test('공개 ESM과 CommonJS 진입점이 두 브랜드에 같은 CSS를 출력한다', () => {
  const cjs = require('@idenflu/idf-ui-react/theme');
  for (const brand of brands) {
    const result = createThemeCss(brand);
    assert.deepEqual(result, cjs.createThemeCss(brand));
    assert.deepEqual(result.warnings, []);
    assert.doesNotMatch(result.css, /--_|\.ids[A-Z]/);
    assert.ok(result.css.includes('[data-brand="' + brand.name + '"]'));
  }
  assert.deepEqual(createThemeCss({name:'base'}), {css:'', warnings:[]});
});

test('공통값과 각 모드의 재정의를 구분하고 명시한 색과 참조를 보존한다', () => {
  const {css} = createThemeCss({
    name:'a', global:{'--ids-space-unit':'0.25rem'}, common:{'--ids-control-radius':'0'},
    light:{'--ids-primary':'var(--ids-color-blue-700)', '--ids-primary-hover':'#130555',
      '--ids-primary-control-hover':'#001122', '--ids-focus':'#133', '--ids-control-base-height':'42px'},
  });
  assert.match(css, /^:root \{\n  --ids-space-unit: 0.25rem;/);
  assert.match(css, /--ids-primary: var\(--ids-color-blue-700\);/);
  assert.match(css, /--ids-primary-hover: #130555;/);
  assert.match(css, /--ids-primary-control-hover: #001122;/);
  assert.match(css, /--ids-focus: #133;/);
  assert.match(css, /--ids-control-base-height: 36px;/);
  assert.match(css, /--ids-primary-control-hover: initial;/);
});

test('차트에 지정한 계열 색만 출력하고 생략한 테마에서는 기본 팔레트로 돌아간다', () => {
  const {css, warnings} = createThemeCss({
    name:'charts', common:{'--ids-chart-series-2':'var(--ids-success)'},
    light:{'--ids-chart-series-1':'#fff', '--ids-chart-series-3':'#3067ad'},
    dark:{'--ids-chart-series-4':'#ac9'},
  });
  const [light, dark] = css.split('}');
  for (const rule of [light, dark]) assert.match(rule, /--ids-chart-series-2: var\(--ids-success\);/);
  assert.match(light, /--ids-chart-series-1: #fff;/);
  assert.match(light, /--ids-chart-series-3: #3067ad;/);
  assert.match(light, /--ids-chart-series-4: initial;/);
  assert.match(dark, /--ids-chart-series-1: initial;/);
  assert.match(dark, /--ids-chart-series-3: initial;/);
  assert.match(dark, /--ids-chart-series-4: #ac9;/);
  assert.deepEqual(warnings, []);
  assert.doesNotMatch(createThemeCss(brands[0]).css, /--ids-chart-/);
});

test('빌드 오류에 잘못된 브랜드, 범위, 변수와 원인이 포함된다', () => {
  assert.throws(() => createThemeCss({name:'"] { }'}), /data-brand/);
  for (const [section, key, value, reason] of [
    ['common','--_ids-control-step','42px','공개 변수'],
    ['dark','--ids-primry','#123','공개 변수'],
    ['dark','--ids-chart-series-5','#123','공개 변수'],
    ['light','--ids-chart-series-1','not-a-color','색'],
    ['light','--ids-font-size-base','14px','범위'],
    ['global','--ids-control-radius','2px','범위'],
    ['dark','--ids-control-base-height','-1em','px'],
    ['light','--ids-control-radius','12%','px'],
    ['global','--ids-space-unit','0px','px'],
    ['dark','--ids-primary','#abc; color: red','색'],
    ['light','--ids-primary','var(--ids-missing)','참조'],
    ['light','--ids-primary','var(--ids-control-radius)','색상'],
    ['dark','--ids-primary','var(--ids-primary-hover)','순환'],
  ]) {
    assert.throws(() => createThemeCss({name:'foo', [section]:{[key]:value}}),
      error => error.message.includes(['foo', section, key].join('.')) && error.message.includes(reason));
  }
  assert.throws(() => createThemeCss({name:'a', common:{'--ids-text':'var(--ids-focus)'},
    dark:{'--ids-focus':'var(--ids-text)'}}), /a\.dark\..*--ids-text.*--ids-focus.*순환/);
  assert.deepEqual(createThemeCss(brands[0]).warnings, []);
});

test('대비 경고는 키 조합과 기준을 알리고 명시한 값은 유지한다', () => {
  const result = createThemeCss({name:'demo', light:{'--ids-focus':'#fff', '--ids-text':'#ffffff'}});
  assert.match(result.css, /--ids-focus: #fff;/);
  assert.ok(result.warnings.some(text => /demo\.light\.--ids-focus \/ --ids-canvas .*3 이상/.test(text)));
  assert.ok(result.warnings.some(text => /demo\.light\.--ids-text \/ --ids-canvas .*4.5 이상/.test(text)));
});

test('상태별 공개 색을 고정해도 나머지 상태 색은 자동으로 계산한다', () => {
  const {css} = createThemeCss({name:'alert', light:{
    '--ids-danger':'#c12121', '--ids-danger-control-hover':'#803010',
    '--ids-danger-tint':'#ffeeee', '--ids-toast-on-danger':'#fff',
  }});
  assert.match(css, /--ids-danger-control-hover: #803010;/);
  assert.match(css, /--ids-danger-control-pressed: #[\da-f]{6};/);
  assert.match(css, /--ids-danger-tint: #ffeeee;/);
  assert.match(css, /--ids-toast-on-danger: #fff;/);
  assert.throws(() => createThemeCss({name:'alert', light:{'--ids-focus':'var(--ids-primary-control)'}}),
    /alert.light.*--ids-focus.*--ids-primary-control.*참조/);
});
