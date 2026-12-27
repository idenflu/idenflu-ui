// Timeline keeps the app's order, omits empty parts and leaves only the app's actions focusable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { Timeline } from '../dist/index.js';

const h = React.createElement;
const items = [
  { id:'b', title:'재요청', time:'11월 10일 09:30', dateTime:'2026-11-10T09:30:00+09:00', actor:'김서연', status:'요청', color:'info' },
  { id:'a', title:'반려', time:'11월 10일 09:30', status:'반려', color:'danger', description:'증빙이 빠졌습니다.', icon:h('svg'), action:h('button', { type:'button' }, '상세') },
  { id:'c', title:'기록', time:'11월 9일', description:'', actor:false },
];
const render = props => new JSDOM(renderToStaticMarkup(h(Timeline, { 'aria-label':'승인 내역', ...props }))).window.document;

test('Timeline renders the records as an ordered list in the order given', () => {
  const document = render({ items });
  const list = document.querySelector('ol');
  assert.equal(list.getAttribute('role'), 'list');
  assert.equal(list.getAttribute('aria-label'), '승인 내역');
  assert.deepEqual([...list.querySelectorAll('.idsTimeline-title')].map(node => node.textContent), ['재요청', '반려', '기록']);
});

test('Timeline writes the time, actor and status as text and hides the marker', () => {
  const [first, second, third] = render({ items }).querySelectorAll('li');
  assert.equal(first.querySelector('time').getAttribute('datetime'), '2026-11-10T09:30:00+09:00');
  assert.match(first.textContent, /재요청.*요청.*11월 10일 09:30.*김서연/);
  assert.equal(second.querySelector('time'), null, 'no dateTime, no time element');
  assert.equal(second.querySelector('.idsTimeline-marker').getAttribute('aria-hidden'), 'true');
  assert.match(second.className, /idsTimeline-danger/);
  assert.match(third.className, /idsTimeline-neutral/);
  assert.equal(third.querySelector('.idsTimeline-description'), null);
  assert.equal(third.querySelector('.idsTimeline-action'), null);
  assert.equal(third.querySelector('.idsChip-root'), null);
});

test('only the actions the app passes can take focus', () => {
  const document = render({ items });
  const focusable = [...document.querySelectorAll('a[href], button, input, [tabindex]')];
  assert.deepEqual(focusable.map(node => node.textContent), ['상세']);
});

test('class names are added after the base classes and native attributes reach the list', () => {
  const document = render({ items, className:'own', id:'history', classNames:{ item:'row', title:'name', time:'when', actor:'who', description:'body', action:'do' } });
  assert.equal(document.querySelector('ol').className, 'idsTimeline-root own');
  assert.equal(document.querySelector('ol').id, 'history');
  for (const name of ['row', 'name', 'when', 'who', 'body', 'do']) assert.ok(document.querySelector(`.${name}`), name);
});
