import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { Button, ButtonGroup, ButtonLink, IconButton } from '../dist/index.js';

const h = React.createElement;
const classes = element => [...new JSDOM(renderToStaticMarkup(element)).window.document.querySelector('.idsButton-root').classList];
const css = readFileSync(new URL('../src/components/button/button.css', import.meta.url), 'utf8');
const block = selector => {
  const start = css.indexOf(`\n${selector} {`);
  assert.notEqual(start, -1, selector);
  return css.slice(start, css.indexOf('\n}\n', start));
};

test('text is a variant of Button and ButtonLink for every color', () => {
  for (const color of ['primary', 'secondary', 'danger']) for (const element of [
    h(Button, {variant:'text', color}, '다시 시도'),
    h(ButtonLink, {variant:'text', color, href:'#a'}, '다시 시도'),
  ]) {
    const list = classes(element);
    assert.ok(list.includes('idsButton-text') && list.includes(`idsButton-${color}`), list.join(' '));
    for (const other of ['default', 'soft', 'outline', 'ghost']) assert.equal(list.includes(`idsButton-${other}`), false);
  }
});

test('icon buttons and grouped buttons show text as ghost', () => {
  for (const element of [
    h(IconButton, {variant:'text', label:'삭제'}, 'icon'),
    h(Button, {variant:'text', iconOnly:true, 'aria-label':'삭제'}, 'icon'),
    h(ButtonLink, {variant:'text', iconOnly:true, 'aria-label':'이동', href:'#a'}, 'icon'),
    h(ButtonGroup, {'aria-label':'작업'}, h(Button, {variant:'text'}, '저장')),
  ]) {
    const list = classes(element);
    assert.ok(list.includes('idsButton-ghost'), list.join(' '));
    assert.equal(list.includes('idsButton-text'), false);
  }
});

test('the text variant drops the box, underlines on hover and keeps its states visible', () => {
  const rest = block('.idsButton-text');
  for (const declaration of ['background: transparent;', 'padding: 0;', 'min-height: 0;', 'font-size: inherit;'])
    assert.ok(rest.includes(declaration), declaration);
  assert.match(block('.idsButton-text:where(:hover:not(:disabled))'), /text-decoration-line: underline;/);
  assert.match(block('.idsButton-text:focus-visible'), /outline: var\(--_ids-focus-width\) solid var\(--ids-focus\);/);
  assert.match(block('.idsButton-text[aria-pressed="true"]'), /text-decoration-thickness: 2px;/);
  // Host action contexts set padding with the same strength, so the reset has to follow them.
  assert.ok(css.indexOf('\n.idsButton-text {') > css.indexOf(':where([data-ids-action]) .idsButton-root {'));
});
