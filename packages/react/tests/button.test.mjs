import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { Button, ButtonLink, IconButton } from '../dist/index.js';

test('Button exposes the chosen CVA classes and preserves its label while loading', () => {
  const doc = new JSDOM(renderToStaticMarkup(React.createElement(Button, {variant:'outline', color:'danger', loading:true}, '저장'))).window.document;
  const button=doc.querySelector('button');
  assert.ok(button.classList.contains('idsButton-root'));
  assert.ok(button.classList.contains('idsButton-outline'));
  assert.ok(button.classList.contains('idsButton-danger'));
  assert.equal(button.disabled,true);
  assert.equal(button.getAttribute('aria-busy'),'true');
  assert.equal(button.querySelector('.idsButton-loadingLabel').textContent,'저장');
  assert.equal(button.querySelector('.idsButton-spinner').getAttribute('aria-hidden'),'true');
  assert.equal(button.hasAttribute('color'),false);
});

test('IconButton forwards the tooltip placement and keeps its accessible name while loading', () => {
  const doc = new JSDOM(renderToStaticMarkup(React.createElement(IconButton, {label:'설정', tooltip:'설정 열기', tooltipPlacement:'left', loading:true}, 'icon'))).window.document;
  assert.equal(doc.querySelector('.idsTooltip-root').dataset.placement,'left');
  assert.equal(doc.querySelector('button').getAttribute('aria-label'),'설정');
  assert.equal(doc.querySelector('button').disabled,true);
});

test('soft is shared by Button, ButtonLink and IconButton while their default variants stay the same', () => {
  const h = React.createElement;
  const classes = element => [...new JSDOM(renderToStaticMarkup(element)).window.document.querySelector('.idsButton-root').classList];
  for (const color of ['primary', 'secondary', 'danger']) for (const element of [
    h(Button, {variant:'soft', color}, '저장'),
    h(ButtonLink, {variant:'soft', color, href:'#a'}, '저장'),
    h(IconButton, {variant:'soft', color, label:'저장'}, 'icon'),
  ]) {
    const list = classes(element);
    assert.ok(list.includes('idsButton-soft') && list.includes(`idsButton-${color}`), list.join(' '));
    for (const other of ['default', 'outline', 'ghost']) assert.equal(list.includes(`idsButton-${other}`), false);
  }
  const plain = classes(h(Button, null, '저장')), icon = classes(h(IconButton, {label:'저장'}, 'icon'));
  assert.ok(plain.includes('idsButton-default') && plain.includes('idsButton-primary'));
  assert.ok(icon.includes('idsButton-ghost') && icon.includes('idsButton-secondary'));
});

test('a loading Button keeps its icon and text together in one label', () => {
  const h = React.createElement;
  const doc = new JSDOM(renderToStaticMarkup(h(Button, {loading:true}, h('svg'), '검색'))).window.document;
  const [label, spinner, ...rest] = doc.querySelector('button').children;
  assert.equal(label.className, 'idsButton-loadingLabel');
  assert.deepEqual([...label.childNodes].map(node => node.nodeName), ['svg', '#text']);
  assert.ok(spinner.classList.contains('idsButton-spinner'));
  assert.equal(rest.length, 0);
});
