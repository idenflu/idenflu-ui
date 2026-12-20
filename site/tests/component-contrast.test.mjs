import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {requirePackage} from '../scripts/runtime.mjs';
const ts=requirePackage('typescript');

// #86: verdicts of the component state contrast report in the docs settings.
const source = await readFile(new URL('../pages/foundations/states/contrast.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.ESNext}});
const {
  parseColor, shadowColor, composite, contrastRatio, formatRatio, toHex,
  evaluateContrast, summarizeContrast, reviewComponentContrast, contrastCriteria,
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

const white=[255,255,255,1];
const check=(overrides={})=>({
  id:'sample', component:'Button', state:'호버', role:'text',
  foregroundName:'글자', backgroundName:'배경',
  foreground:parseColor('#1062d3'), background:white,
  ...overrides,
});
// A gray whose contrast on white is the given ratio, written as color(srgb …) as color-mix() computes.
const grayOnWhite=ratio=>{
  const linear=1.05/ratio-0.05;
  const channel=linear<=0.0031308 ? linear*12.92 : 1.055*linear**(1/2.4)-0.055;
  return `color(srgb ${channel} ${channel} ${channel})`;
};

test('computed colors are read with their alpha and unknown formats stay unreadable', () => {
  assert.deepEqual(parseColor('#fff'), [255,255,255,1]);
  assert.deepEqual(parseColor('#1062D3'), [16,98,211,1]);
  assert.deepEqual(parseColor('rgb(16, 98, 211)'), [16,98,211,1]);
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0.5)'), [0,0,0,0.5]);
  assert.deepEqual(parseColor('rgb(0 0 0 / 50%)'), [0,0,0,0.5]);
  assert.deepEqual(parseColor('color(srgb 1 0.5 0)'), [255,127.5,0,1]);
  assert.deepEqual(parseColor('color(srgb 0 0 0 / 0.25)'), [0,0,0,0.25]);
  // getComputedStyle reports a transparent background as rgba(0, 0, 0, 0).
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0)'), [0,0,0,0]);
  for (const value of ['oklch(0.6 0.1 250)', 'Canvas', 'transparent', '', null, undefined])
    assert.equal(parseColor(value), null, String(value));
});

test('the focus ring color is the first box-shadow color', () => {
  assert.deepEqual(shadowColor('rgb(16, 98, 211) 0px 0px 0px 2px inset, rgb(255, 255, 255) 0px 0px 0px 3px inset'), [16,98,211,1]);
  assert.deepEqual(shadowColor('color(srgb 0 0 0 / 0.5) 0px 0px 0px 2px inset'), [0,0,0,0.5]);
  assert.equal(shadowColor('none'), null);
  assert.equal(shadowColor(''), null);
});

test('layers are painted front to back and need an opaque base', () => {
  assert.deepEqual(composite([[0,0,0,0.5], white]), [127.5,127.5,127.5,1]);
  assert.deepEqual(composite([[0,0,0,0], white]), white);
  // The first opaque layer hides everything behind it.
  assert.deepEqual(composite([[255,0,0,1], [0,0,0,0.5]]), [255,0,0,1]);
  assert.equal(composite([[0,0,0,0.5]]), null);
  assert.equal(composite([[0,0,0,0.5], [0,0,0,0.5]]), null);
  assert.equal(composite([null, white]), null);
  assert.equal(composite([]), null);
});

test('measured samples from docs/qa/accessibility.md keep their ratios and verdicts', () => {
  const ratio=(foreground, background)=>contrastRatio(parseColor(foreground), parseColor(background));
  // Primary text on white.
  assert.equal(formatRatio(ratio('#1062d3', '#ffffff')), '5.66:1');
  // Light Canvas #F5F5F5: Neutral 450 misses 3:1 and the engine moves fields to Neutral 500.
  const neutral450=ratio('#939393', '#f5f5f5');
  assert.ok(neutral450 > 2.81 && neutral450 < 2.82, String(neutral450));
  assert.equal(formatRatio(ratio('#888888', '#f5f5f5')), '3.25:1');
  // Dark Canvas #3A3A3A: Neutral 550 misses 3:1.
  assert.equal(formatRatio(ratio('#797979', '#3a3a3a')), '2.61:1');
  assert.equal(formatRatio(ratio('#000000', '#ffffff')), '21.00:1');
  assert.equal(toHex([16,98,211,1]), '#1062D3');
  assert.equal(toHex([127.5,127.5,127.5,1]), '#808080');
});

test('text needs 4.5:1, a meaningful boundary 3:1, and the raw ratio decides', () => {
  assert.deepEqual(contrastCriteria, {text:4.5, boundary:3});
  const boundary=evaluateContrast(check({role:'boundary', foreground:parseColor('#939393'), background:parseColor('#f5f5f5')}));
  assert.equal(boundary.status, 'fail');
  assert.equal(boundary.criterion, 3);
  // Half-up rounding would print 2.82; the report prints the truncated value it judged.
  assert.equal(formatRatio(boundary.ratio), '2.81:1');
  assert.equal(evaluateContrast(check({role:'boundary', foreground:parseColor('#888888'), background:parseColor('#f5f5f5')})).status, 'pass');
  // Neutral 500 reaches the boundary criterion but not the text criterion.
  assert.equal(evaluateContrast(check({role:'text', foreground:parseColor('#888888'), background:parseColor('#f5f5f5')})).status, 'fail');

  // A pair just under 4.5:1 would read 4.50 when rounded, but it fails and reads 4.49.
  const nearly=evaluateContrast(check({foreground:parseColor(grayOnWhite(4.4975))}));
  assert.ok(nearly.ratio < 4.5 && nearly.ratio > 4.49, String(nearly.ratio));
  assert.equal(nearly.ratio.toFixed(2), '4.50');
  assert.equal(nearly.status, 'fail');
  assert.equal(formatRatio(nearly.ratio), '4.49:1');
  const reached=evaluateContrast(check({foreground:parseColor(grayOnWhite(4.5001))}));
  assert.equal(reached.status, 'pass');
  assert.equal(formatRatio(reached.ratio), '4.50:1');
});

test('results carry the painted pair as HEX and paint translucent foregrounds first', () => {
  const result=evaluateContrast(check());
  assert.deepEqual(
    {status:result.status, foreground:result.foreground, background:result.background, criterion:result.criterion},
    {status:'pass', foreground:'#1062D3', background:'#FFFFFF', criterion:4.5},
  );
  const translucent=evaluateContrast(check({foreground:[0,0,0,0.5]}));
  assert.equal(translucent.foreground, '#808080');
  assert.equal(translucent.ratio, contrastRatio([127.5,127.5,127.5,1], white));
});

test('unmeasurable, exempt and forced-colors pairs are never counted as passing', () => {
  const unreadable=evaluateContrast(check({foreground:null}));
  assert.deepEqual([unreadable.status, unreadable.ratio, unreadable.foreground], ['unmeasured', null, null]);
  // A translucent background has no single painted color to judge against.
  const translucentBackground=evaluateContrast(check({background:[255,255,255,0.5]}));
  assert.deepEqual([translucentBackground.status, translucentBackground.background], ['unmeasured', null]);

  const disabled=evaluateContrast(check({foreground:parseColor('#cfcfcf'), exempt:'비활성 컨트롤'}));
  assert.equal(disabled.status, 'exempt');
  assert.ok(disabled.ratio < 4.5);

  for (const overrides of [{}, {exempt:'비활성 컨트롤'}, {foreground:null}]) {
    const forced=evaluateContrast(check(overrides), {forcedColors:true});
    assert.equal(forced.status, 'forced');
  }

  const summary=summarizeContrast([
    evaluateContrast(check()),
    unreadable,
    disabled,
    evaluateContrast(check({foreground:parseColor('#cfcfcf')})),
    evaluateContrast(check(), {forcedColors:true}),
  ]);
  assert.deepEqual(summary, {pass:1, fail:1, unmeasured:1, exempt:1, forced:1});
});

test('failures an existing warning already reports are marked instead of announced again', () => {
  const failing=(id, component, state, foreground, background, role='text')=>evaluateContrast(check({
    id, component, state, role, foreground:parseColor(foreground), background:parseColor(background),
  }));
  const results=[
    failing('group-hover', 'ButtonGroup', 'primary 호버', '#ffeb3b', '#f5f5f5'),
    failing('group-pressed', 'ButtonGroup', 'primary 눌림', '#ffeb3b', '#f5f5f5'),
    failing('progress-canvas', 'Progress', 'primary 채움 / 배경', '#ffeb3b', '#ffffff', 'boundary'),
    failing('grid-selected', 'DataGrid', '선택 행', '#ffffff', '#e8f0fb'),
    evaluateContrast(check({id:'passing'})),
    evaluateContrast(check({id:'unreadable', foreground:null})),
  ];
  const existing=[
    // The settings keep painted colors in lowercase.
    {label:'링크 / 배경', foreground:'#ffeb3b', background:'#ffffff', criterion:4.5},
    // A 3:1 warning cannot cover a 4.5:1 failure with the same colors.
    {label:'입력 경계', foreground:'#ffffff', background:'#e8f0fb', criterion:3},
  ];
  const review=reviewComponentContrast(results, existing);
  const byId=Object.fromEntries(review.results.map(result=>[result.id, result]));
  assert.equal(byId['progress-canvas'].coveredBy, '링크 / 배경');
  assert.equal(byId['progress-canvas'].status, 'fail');
  assert.equal(byId['grid-selected'].coveredBy, undefined);
  assert.equal(byId.passing.coveredBy, undefined);
  assert.equal(byId.unreadable.status, 'unmeasured');

  // Failures with the same colors and criterion are one announcement.
  assert.deepEqual(review.warnings.map(warning=>warning.labels), [
    ['ButtonGroup primary 호버', 'ButtonGroup primary 눌림'],
    ['DataGrid 선택 행'],
  ]);
  assert.deepEqual(review.warnings.map(warning=>[warning.foreground, warning.background, warning.criterion]), [
    ['#FFEB3B', '#F5F5F5', 4.5],
    ['#FFFFFF', '#E8F0FB', 4.5],
  ]);

  // When both criteria report a pair, the stricter one covers the text failure.
  const both=reviewComponentContrast([results[3]], [
    existing[1],
    {label:'본문 / 선택', foreground:'#FFFFFF', background:'#E8F0FB', criterion:4.5},
  ]);
  assert.equal(both.results[0].coveredBy, '본문 / 선택');
  assert.deepEqual(both.warnings, []);
  assert.deepEqual(reviewComponentContrast([], existing), {results:[], warnings:[]});
});
