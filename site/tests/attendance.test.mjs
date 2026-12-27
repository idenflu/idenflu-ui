import assert from 'node:assert/strict';
import {join} from 'node:path';
import {test} from 'node:test';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

// The date and time rules of the attendance template. Minutes count from midnight of the work date.
const {build}=packageRequire('esbuild');
const bundled=await build({
  stdin:{contents:['dates','data','rules'].map(name=>`export * from './${name}';`).join('\n'),resolveDir:join(siteRoot,'templates/attendance'),loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node',
});
const app=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const {presets,people,createData,entryOf,checkRecord,checkShift,checkLeave,dayOf,nightMinutes,summaryOf,remaining,openDays,monthOf,weekOf,timeLabel,spanLabel,rangeLabel}=app;
const shift=(date,preset='day',person='p1')=>({person,date,...presets[preset]});
const snapshot=(values={})=>({now:'2026-12-31 12:00',people,shifts:[],attendance:[],leaves:[],...values});
const input=(start,end,person='p1')=>({person,start,end,rest:'60',reason:'확인'});
const record=(date,start,end,person='p1')=>({person,date,start,end,rest:60,edits:[]});
const leave=(from,to=from,type='annual',person='p1')=>({id:'L',person,type,from,to,reason:''});
const assign=(preset,until,custom={})=>({preset,start:null,end:null,rest:'60',until,...custom});

test('dates cross months, leap days and years',()=>{
  assert.deepEqual(monthOf('2028-03-31',-1),['2028-02-01','2028-02-29']);
  assert.deepEqual(monthOf('2026-01-15',-1),['2025-12-01','2025-12-31']);
  assert.deepEqual([weekOf('2027-01-03')[0],weekOf('2027-01-03')[6]],['2026-12-28','2027-01-03']);
  assert.equal(rangeLabel('2026-12-30','2027-01-02'),'12월 30일–2027년 1월 2일');
  assert.equal(spanLabel(1320,1860),'22:00–다음 날 07:00');
  assert.equal(timeLabel(-10),'전날 23:50');
  assert.equal(timeLabel(1440),'다음 날 00:00');
});

test('a typed time lands on the day nearest the assigned shift',()=>{
  const date='2026-12-15', at=(shifts,start,end)=>{ const {start:a,end:b}=entryOf(snapshot({shifts}),date,input(start,end)); return [a,b]; };
  assert.deepEqual(at([shift(date,'night')],'21:55','07:05'),[1315,1865]);
  assert.deepEqual(at([shift(date,'night')],'00:20','07:00'),[1460,1860],'late past midnight');
  assert.deepEqual(at([{...shift(date),start:0,end:540}],'23:50','09:00'),[-10,540],'early before midnight');
  assert.deepEqual(at([shift(date)],'09:00','00:30'),[540,1470],'overtime past midnight');
  assert.deepEqual(at([],'09:00','18:00'),[540,1080]);
});

test('a record needs possible times that do not overlap the neighbouring shifts',()=>{
  const date='2026-12-15', shifts=[shift(date)], check=(values,start,end)=>checkRecord(snapshot({shifts,...values}),date,input(start,end));
  assert.deepEqual(check({},'09:00','18:00'),{});
  assert.match(check({},'09:00','08:00').end,/23시간/);
  assert.match(check({},'19:00','20:00').start,/18:00보다 늦습니다/);
  assert.match(check({},'09:00',null).end,/이미 끝난 근무/);
  assert.match(check({now:`${date} 12:00`},'09:00','18:00').end,/아직 오지 않은/);
  assert.deepEqual(check({now:`${date} 12:00`},'09:00',null),{});
  assert.match(check({attendance:[record('2026-12-14',1320,1900)]},'07:30','18:00').start,/12월 14일 근무 기록\(22:00–다음 날 07:40\)과 겹칩니다/);
  assert.deepEqual(check({attendance:[record('2026-12-14',1320,1890)]},'07:30','18:00'),{},'touching is allowed');
  assert.match(check({leaves:[leave(date)]},'09:00','18:00').person,/휴가를 먼저 취소/);
  assert.deepEqual(Object.keys(checkRecord(snapshot({shifts}),date,{person:'p1',start:null,end:null,rest:null,reason:' '})).sort(),['reason','start']);
});

test('a missing check-out is reported after the grace period, also past midnight',()=>{
  const date='2026-12-15', at=now=>dayOf(snapshot({now,shifts:[shift(date,'night')],attendance:[record(date,1318,null)]}),'p1',date).state;
  assert.equal(at('2026-12-16 06:00'),'working');
  assert.equal(at('2026-12-16 11:00'),'working');
  assert.equal(at('2026-12-16 11:01'),'open');
  const absent=now=>dayOf(snapshot({now,shifts:[shift(date,'night')]}),'p1',date).state;
  assert.equal(absent('2026-12-15 22:00'),'planned');
  assert.equal(absent('2026-12-16 00:01'),'absent');
});

test('shifts keep the rest between days and change nothing when one day fails',()=>{
  const check=(shifts,preset,until,custom)=>checkShift(snapshot({shifts}),'p1','2026-12-15',assign(preset,until,custom));
  assert.match(check([shift('2026-12-16')],'night','2026-12-15').preset,/12월 15일 근무가 끝나고 12월 16일 근무까지 2시간만/);
  assert.match(check([shift('2026-12-14','night')],'day','2026-12-15').preset,/12월 14일 근무가 끝나고/);
  assert.match(check([shift('2026-12-16')],'custom','2026-12-15',{start:'20:00',end:'10:00'}).preset,/겹칩니다/);
  assert.match(check([shift('2026-12-19')],'night','2026-12-18').preset,/12월 18일/);
  assert.deepEqual(check([],'night','2026-12-19'),{});
  assert.deepEqual(check([],'custom','2026-12-15',{start:'22:00',end:'06:00'}),{});
  assert.match(check([],'custom','2026-12-15',{start:'09:00',end:'09:00'}).end,/24시간/);
  assert.match(check([],'day','2026-12-29').until,/14일까지/);
  assert.match(check([],'day','2026-12-14').until,/같거나 늦어야/);
  const away=snapshot({shifts:[shift('2026-12-16')],leaves:[leave('2026-12-16')]});
  assert.match(checkShift(away,'p1','2026-12-15',assign('off','2026-12-17')).preset,/12월 16일 수요일은 휴가/);
});

test('leave counts assigned days per year and ignores itself while editing',()=>{
  const dates=['2026-12-30','2026-12-31','2027-01-04'], shifts=dates.map(date=>shift(date,'day','p8'));
  const ask=(from,to,type='annual')=>({person:'p8',type,from,to,reason:''}), data=snapshot({now:'2026-12-20 12:00',shifts});
  assert.deepEqual(checkLeave(data,null,ask('2026-12-30','2027-01-04')),{},'two days in 2026 and one in 2027');
  const taken={...data,leaves:[{...leave('2026-12-30','2026-12-30','first-half','p8')}]};
  assert.equal(remaining(taken,'p8','2026'),1.5);
  assert.match(checkLeave(taken,null,ask('2026-12-30','2026-12-31')).from,/반차.*겹칩니다/);
  assert.deepEqual(checkLeave(taken,'L',ask('2026-12-30','2026-12-31')),{});
  assert.match(checkLeave(data,null,ask('2027-01-02','2027-01-03')).from,/배정된 근무가 없는/);
  assert.match(checkLeave({...data,attendance:[record('2026-12-30',540,1080,'p8')]},null,ask('2026-12-30','2026-12-30')).from,/출퇴근 기록이 있습니다/);
  const more={...data,shifts:[...shifts,shift('2026-12-29','day','p8')]};
  assert.match(checkLeave(more,null,ask('2026-12-29','2026-12-31')).from,/남은 연차는 2일인데 3일/);
  assert.deepEqual(checkLeave(more,null,ask('2026-12-29','2026-12-31','sick')),{});
});

test('a period counts a night shift on its first day, with half leave and night hours',()=>{
  assert.equal(nightMinutes(1320,1860),480);
  assert.equal(nightMinutes(-10,540),370);
  assert.equal(nightMinutes(540,1080),0);
  const data=snapshot({
    now:'2027-01-05 12:00',shifts:[shift('2026-12-31','night'),shift('2027-01-04')],
    attendance:[record('2026-12-31',1320,1890),{...record('2027-01-04',540,780),rest:0}],leaves:[leave('2027-01-04','2027-01-04','second-half')],
  });
  const december=summaryOf(data,'p1','2026-12-01','2026-12-31'), january=summaryOf(data,'p1','2027-01-01','2027-01-31');
  assert.deepEqual([december.attended,december.worked,december.extra,december.night,december.annual],[1,510,30,480,0]);
  assert.deepEqual([january.attended,january.worked,january.early,january.night,january.annual,january.remaining],[1,240,0,0,0.5,14.5]);
  assert.deepEqual([january.open,openDays(data).length],[0,0]);
});

test('the example data is consistent on any day and hour',()=>{
  for(const date of ['2026-12-13','2026-12-14','2026-12-16','2026-12-19','2027-01-01','2028-02-29']) for(const minutes of [0,125,545,720,1325,1439]) {
    const now=`${date} ${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`, data={now,people,...createData(date,minutes)};
    const open=openDays(data).map(item=>`${item.person} ${item.state}`);
    for(const expected of ['p3 absent','p5 open']) assert.ok(open.includes(expected),`${now} ${expected}`);
    for(const item of data.attendance) {
      const {start,end,rest,person}=item, clock=value=>value===null?null:timeLabel(value).slice(-5);
      const issues=checkRecord(data,item.date,{person,start:clock(start),end:clock(end),rest:String(rest),reason:'확인'});
      if(end===null) delete issues.end;
      assert.deepEqual(issues,{},`${now} ${person} ${item.date}`);
    }
    for(const item of data.leaves) assert.deepEqual(checkLeave(data,item.id,item),{},`${now} ${item.id}`);
    for(const {person,date:on,start} of data.shifts) {
      const before=data.shifts.find(other=>other.person===person&&other.date===app.addDays(on,-1));
      if(before) assert.ok(1440+start-before.end>=app.policy.minimumRest,`${person} ${on}`);
    }
  }
});
