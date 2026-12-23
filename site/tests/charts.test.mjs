import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

// #146, #147: numbers and geometry behind the preview charts. Layout is checked in charts.spec.cjs.
const {build}=packageRequire('esbuild');
const {outputFiles}=await build({
  stdin:{contents:'export * from "./chart-math"; export * from "./chart-data";',loader:'ts',resolveDir:join(siteRoot,'pages/components/charts')},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',
});
const {scaleTicks,spreadLabels,runs,markedWeeks,shares,monthReport,monthOptions,compare}=
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

test('axis ticks start at zero, stay round and cover the highest value',()=>{
  assert.deepEqual(scaleTicks(58),{max:60,ticks:[0,20,40,60]});
  assert.deepEqual(scaleTicks(28),{max:30,ticks:[0,10,20,30]});
  assert.deepEqual(scaleTicks(1),{max:1,ticks:[0,1]});
  assert.deepEqual(scaleTicks(0),{max:1,ticks:[0]});
  for(const value of [2,3,7,99,101,1234,98765]) {
    const {max,ticks}=scaleTicks(value);
    assert.ok(max>=value && ticks.length<=4 && ticks.every(Number.isInteger),String(value));
  }
});

test('line-end labels keep their distance and order, also for equal and lowest values',()=>{
  for(const targets of [[80,80,80,80],[10,81,102,122],[150,150,149,20],[146,146,146,146]]) {
    const places=spreadLabels(targets,20,146);
    const sorted=[...places].sort((a,b)=>a-b);
    assert.ok(sorted.every((place,index)=>index===0 || place-sorted[index-1]>=20),String(places));
    assert.ok(sorted.at(-1)<=146,String(places));
    targets.forEach((a,i)=>targets.forEach((b,j)=>{if(a<b) assert.ok(places[i]<places[j]);}));
  }
  assert.deepEqual(spreadLabels([10,60,110],20,146),[10,60,110]);
});

test('a missing week breaks the line and zero does not',()=>{
  assert.deepEqual(runs([null,0,0,3,null,5]),[[1,2,3],[5]]);
  assert.deepEqual(runs([null,null]),[]);
});

test('markers stay on both sides of a crossing',()=>{
  const [a,b]=markedWeeks([[1,2,3,6,7,8],[4,4,4,4,4,4]]);
  assert.deepEqual([...a].sort(),[0,2,3,5]);
  assert.deepEqual([...b].sort(),[0,2,3,5]);
  // Meeting at one value before crossing marks the meeting week too.
  assert.deepEqual([...markedWeeks([[1,1,4,7,7,7],[4,4,4,4,4,4]])[0]].sort(),[0,1,2,3,5]);
  // Touching without crossing adds nothing.
  assert.deepEqual([...markedWeeks([[1,1,4,1,1],[4,4,4,4,4]])[0]].sort(),[0,4]);
});

test('November matches the dashboard pattern and the shares of 198 requests',()=>{
  const report=monthReport('2026-11');
  assert.deepEqual(report.totals,{received:198,completed:180,overdue:14,rate:90.9});
  assert.deepEqual(report.previousTotals,{received:169,completed:144,overdue:22,rate:85.2});
  assert.deepEqual(report.rows.map(row=>[row.received,row.completed]),[[42,38],[51,44],[47,46],[58,52]]);
  assert.deepEqual(report.channels.map(channel=>channel.total),[91,52,37,18]);
  assert.equal((report.channels[3].share*100).toFixed(2),'9.09');
  assert.deepEqual(compare(90.9,85.2,'%p','higher'),{text:'5.7%p 증가',judged:'개선'});
  assert.equal(compare(198,169,'건').judged,undefined);
});

test('a month of zeros and a month without records are different',()=>{
  const september=monthReport('2026-09');
  assert.deepEqual(september.totals,{received:0,completed:0,overdue:0,rate:null});
  assert.equal(september.previousTotals,null);
  assert.deepEqual(september.trends.received,[null,null,null,null,0,0,0,0]);
  assert.ok(september.channels.every(channel=>channel.share===null));
  assert.deepEqual(shares([0,0]),[null,null]);
  assert.equal(monthReport('2026-08'),null);
  assert.deepEqual(monthOptions.map(option=>option.value),['2026-11','2026-10','2026-09','2026-08']);
});
