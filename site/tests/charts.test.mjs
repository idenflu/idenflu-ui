import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

// #146, #147: figures behind the Charts page. Geometry belongs to packages/react/tests/chart.test.mjs
// and layout to charts.spec.cjs.
const {build}=packageRequire('esbuild');
const {outputFiles}=await build({
  entryPoints:[join(siteRoot,'pages/components/charts/chart-data.ts')],
  bundle:true,write:false,format:'esm',platform:'node',target:'es2020',
});
const {channels,monthReport,monthOptions,compare}=
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

test('November matches the dashboard pattern and the shares of 198 requests',()=>{
  const report=monthReport('2026-11');
  assert.deepEqual(report.totals,{received:198,completed:180,overdue:14,rate:90.9});
  assert.deepEqual(report.previousTotals,{received:169,completed:144,overdue:22,rate:85.2});
  assert.deepEqual(report.rows.map(row=>[row.received,row.completed,row.open]),[[42,38,4],[51,44,7],[47,46,1],[58,52,6]]);
  for(const row of report.recent) assert.equal(channels.reduce((sum,{key})=>sum+row[key],0),row.received,row.id);
  assert.deepEqual(report.channels.map(channel=>channel.total),[91,52,37,18]);
  assert.equal((report.channels[3].share*100).toFixed(2),'9.09');
  assert.deepEqual(compare(90.9,85.2,'%p','higher'),{text:'5.7%p 증가',judged:'개선'});
  assert.equal(compare(198,169,'건').judged,undefined);
});

test('weeks have unique ids and the first week names its month',()=>{
  const {recent}=monthReport('2026-11');
  assert.equal(new Set(recent.map(row=>row.id)).size,8);
  assert.deepEqual(recent.map(row=>row.tick),['10월 1주','2주','3주','4주','11월 1주','2주','3주','4주']);
  assert.deepEqual([recent[0].range,recent[7].range],['10/1–10/7','11/22–11/28']);
});

test('a month of zeros and a month without records are different',()=>{
  const september=monthReport('2026-09');
  assert.deepEqual(september.totals,{received:0,completed:0,overdue:0,rate:null});
  assert.equal(september.previousTotals,null);
  assert.deepEqual(september.recent.map(row=>row.received),[null,null,null,null,0,0,0,0]);
  assert.ok(september.channels.every(channel=>channel.share===null));
  assert.equal(monthReport('2026-08'),null);
  assert.deepEqual(monthOptions.map(option=>option.value),['2026-11','2026-10','2026-09','2026-08']);
});
