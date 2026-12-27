import assert from 'node:assert/strict';
import {join} from 'node:path';
import {test} from 'node:test';
import {packageRequire, siteRoot} from '../scripts/runtime.mjs';

const {build}=packageRequire('esbuild');
const bundle=await build({entryPoints:[join(siteRoot,'templates/reservations/rules.ts')],bundle:true,write:false,format:'esm',platform:'node'});
const rules=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

const date='2026-12-16', now={date,minutes:9*60+10};
const book=(id,start,end,facility='hangang',owner='김서연')=>({id,facility,date,start,end,purpose:id,people:2,owner});
const list=[book('b','13:00','14:00'),book('a','10:00','11:00')];
const labels=(reservations,on=date)=>rules.segmentsOf(reservations,'hangang',on,now).map(item=>`${item.type} ${rules.rangeLabel(item.start,item.end)}`);

test('a day is split into past, free and booked time without gaps or overlaps',()=>{
  assert.deepEqual(labels(list),['past 08:00–09:30','free 09:30–10:00','booked 10:00–11:00','free 11:00–13:00','booked 13:00–14:00','free 14:00–20:00']);
  assert.deepEqual(labels(list,'2026-12-15'),['past 08:00–20:00']);
  assert.deepEqual(labels([book('all','08:00','20:00')]),['booked 08:00–20:00']);
});

test('reservations may touch but not overlap, and one being edited ignores itself',()=>{
  const problem=(start,end,id)=>rules.timeProblem(list,{facility:'hangang',date,start,end},id,now);
  assert.equal(problem('11:00','13:00'),'');
  assert.match(problem('12:30','13:30'),/13:00–14:00 ‘b’ 예약과 겹칩니다/);
  assert.match(problem('09:30','20:00'),/겹칩니다/);
  assert.equal(problem('13:00','14:30','b'),'');
  assert.match(problem('09:00','09:30'),/지난 시간/);
  assert.match(problem('19:00','20:30'),/운영 시간/);
  assert.match(problem('15:00','15:00'),/운영 시간/);
});

test('alternatives keep the length, start near the wanted time and fit the people',()=>{
  const input={facility:'hangang',date,start:'13:00',end:'14:00',purpose:'',people:'10'};
  const {times,places}=rules.alternatives([...list,book('c','13:30','14:30','bukhansan')],input,undefined,now);
  assert.deepEqual(times.map(time=>rules.timeLabel(time)),['12:00–13:00','14:00–15:00']);
  assert.deepEqual(places.map(place=>place.id),['seminar','main','training']);
});

test('only own reservations that have not started can change, and the next open day is found',()=>{
  assert.equal(rules.editable(list[0],now),true);
  assert.equal(rules.editable(book('x','09:00','10:00'),now),false);
  assert.equal(rules.editable(book('y','15:00','16:00','hangang','박지훈'),now),false);
  const full=[book('all','08:00','20:00')], shown=[{id:'hangang'}];
  assert.equal(rules.nextOpenDay(full,shown,date,60,now),'2026-12-17');
  assert.equal(rules.nextOpenDay([],shown,'2026-12-01',60,now),date);
  assert.equal(rules.addDays('2026-12-31',1),'2027-01-01');
});
