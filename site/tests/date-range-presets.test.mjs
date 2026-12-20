import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {requirePackage} from '../scripts/runtime.mjs';
const ts=requirePackage('typescript');

const source=await readFile(new URL('../pages/components/date-picker/range-presets.ts',import.meta.url),'utf8');
const demo=await readFile(new URL('../pages/components/date-picker/range-presets-demo.tsx',import.meta.url),'utf8');
const javascript=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;
const {presetRange,matchingPreset,withinLimits,presets}=await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);
const on=(year,month,day,hour=12)=>new Date(year,month-1,day,hour);
const ranges=today=>Object.fromEntries(presets.map(({value})=>[value,presetRange(value,today)]));

test('presets count today in the last 7 days and run whole months, across leap years and the year boundary',()=>{
  assert.deepEqual(ranges(on(2026,3,1)),{last7:['2026-02-23','2026-03-01'],thisMonth:['2026-03-01','2026-03-31'],lastMonth:['2026-02-01','2026-02-28']});
  assert.deepEqual(ranges(on(2024,3,1)),{last7:['2024-02-24','2024-03-01'],thisMonth:['2024-03-01','2024-03-31'],lastMonth:['2024-02-01','2024-02-29']});
  assert.deepEqual(ranges(on(2025,1,5)),{last7:['2024-12-30','2025-01-05'],thisMonth:['2025-01-01','2025-01-31'],lastMonth:['2024-12-01','2024-12-31']});
  assert.deepEqual(ranges(on(2026,12,31)).thisMonth,['2026-12-01','2026-12-31']);
  // The local date decides the range, not the time of day.
  for(const hour of [0,23]) assert.deepEqual(ranges(on(2026,3,1,hour)),ranges(on(2026,3,1)));
});

test('a midnight daylight saving change does not move a local day',()=>{
  const zone=process.env.TZ;
  process.env.TZ='America/Sao_Paulo';
  try {
    // 2018-11-04 started at 01:00 in Sao Paulo.
    assert.deepEqual(presetRange('last7',new Date(2018,10,4,12)),['2018-10-29','2018-11-04']);
    assert.deepEqual(presetRange('lastMonth',new Date(2018,10,4,12)),['2018-10-01','2018-10-31']);
  } finally {
    if(zone===undefined) delete process.env.TZ; else process.env.TZ=zone;
  }
});

test('the pressed preset follows the value after editing, clearing and an incomplete range',()=>{
  const today=on(2026,3,1);
  for(const {value} of presets) assert.equal(matchingPreset(presetRange(value,today),today),value);
  assert.equal(matchingPreset(['2026-02-23','2026-02-28'],today),undefined);
  assert.equal(matchingPreset(['2026-02-01',null],today),undefined);
  assert.equal(matchingPreset([null,null],today),undefined);
});

test('presets outside the limits are reported instead of being shortened',()=>{
  const today=on(2024,1,10);
  assert.equal(withinLimits(presetRange('lastMonth',today),'2024-01-01','2026-12-31'),false);
  assert.equal(withinLimits(presetRange('last7',today),'2024-01-01','2026-12-31'),true);
  assert.equal(withinLimits(['2024-01-01','2026-12-31'],'2024-01-01','2026-12-31'),true);
  assert.equal(withinLimits(['2024-01-01',null],'2024-01-01','2026-12-31'),false);
});

test('the copyable code repeats the calculation verbatim',()=>{
  const shared=source.slice(source.indexOf('export type RangePreset')).trimEnd();
  // The copy is a template literal, so the shared text must not need escaping.
  assert.doesNotMatch(shared,/[\\`]|\$\{/);
  assert.ok(demo.includes(shared),'range-presets-demo.tsx code differs from range-presets.ts');
});
