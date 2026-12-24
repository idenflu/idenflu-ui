import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { Tree } from '../dist/index.js';

const items = [
  { value: 'work', label: '업무 공간', children: [
    { value: 'design', label: '디자인', children: [{ value: 'system', label: '디자인 시스템' }, { value: 'brand', label: '브랜드 가이드' }] },
    { value: 'guide', label: '사용 안내', href: '#guide' },
  ] },
];
const render = props => new JSDOM(renderToStaticMarkup(React.createElement(Tree, {
  label: '탐색', items, defaultExpanded: ['work', 'design'], ...props,
}))).window.document;

test('Tree shows the selected background by default in both variants and only removes the fill when disabled', () => {
  for (const variant of ['tree', 'category']) {
    for (const [defaultValue, selector, current] of [['system', 'div', 'true'], ['guide', 'a', 'page']]) {
      const filled = render({ variant, defaultValue, className: 'app-tree' });
      const root = filled.querySelector('.idsTree-root');
      assert.ok(root.classList.contains('idsTree-selectedBackground'), `${variant}: fill is the default`);
      assert.ok(root.classList.contains('app-tree'));
      assert.equal(filled.querySelector(`${selector}.idsTree-item[aria-current]`).getAttribute('aria-current'), current);
      assert.equal(filled.querySelectorAll('[aria-current]').length, 1);
      assert.equal(filled.querySelectorAll('.idsTree-summary[aria-current], .idsTree-categoryGroup[aria-current]').length, 0, 'groups never become current');

      const plain = render({ variant, defaultValue, showSelectedBackground: false });
      assert.equal(plain.querySelector('.idsTree-root').classList.contains('idsTree-selectedBackground'), false, `${variant}: the option removes only the fill class`);
      assert.equal(plain.querySelector(`${selector}.idsTree-item[aria-current]`).getAttribute('aria-current'), current, 'the current location stays announced');
    }
  }
  assert.ok(render({ showSelectedBackground: true }).querySelector('.idsTree-selectedBackground'));
});

test('the public stylesheet fills current leaves with the selected surfaces', async () => {
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  const start = css.indexOf(':where(.idsTree-selectedBackground) .idsTree-item[aria-current]');
  assert.ok(start > 0, 'the fill rule is published in styles.css');
  const rule = css.slice(start, css.indexOf('\n}', start));
  assert.match(rule, /background: var\(--ids-surface-selected\);/);
  assert.match(rule, /&:where\(:not\(\[aria-disabled="true"\]\):hover\) \{\s*background: var\(--ids-surface-selected-hover\);/);
  assert.doesNotMatch(rule, /idsTree-summary/, 'branch summaries keep their own hover');
});
