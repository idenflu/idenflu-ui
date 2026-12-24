import { Icon } from '../dist/icons/dynamic.js';
// #182: EmptyState shows why a view is empty and what to do next. It only renders markup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, EmptyState } from '../dist/index.js';

const render = props => JSDOM.fragment(renderToStaticMarkup(h(EmptyState, props))).firstElementChild;
const parts = root => [...root.children].map(child => child.className);

test('only the title is required', () => {
  const root = render({ title:'등록된 프로젝트가 없습니다' });
  assert.equal(root.className, 'idsEmptyState-root idsEmptyState-md');
  assert.deepEqual(parts(root), ['idsEmptyState-title']);
  assert.equal(root.querySelector('h3').textContent, '등록된 프로젝트가 없습니다');
  // The app announces results, so the component adds no role or live region of its own.
  assert.deepEqual(root.getAttributeNames(), ['class']);
});

test('icon, description and actions follow the reading order', () => {
  const root = render({
    icon:h(Icon, { name:'search' }), title:'조건에 맞는 프로젝트가 없습니다', description:'필터를 초기화해 보세요.',
    actions:h(Button, null, '필터 초기화'), size:'lg', titleAs:'h2', id:'empty', className:'panel', 'data-testid':'empty',
  });
  assert.deepEqual(parts(root), ['idsEmptyState-icon', 'idsEmptyState-title', 'idsEmptyState-description', 'idsEmptyState-actions']);
  assert.equal(root.className, 'idsEmptyState-root idsEmptyState-lg panel');
  assert.equal(root.id, 'empty');
  assert.equal(root.dataset.testid, 'empty');
  assert.equal(root.firstElementChild.getAttribute('aria-hidden'), 'true');
  assert.equal(root.querySelector('h2').textContent, '조건에 맞는 프로젝트가 없습니다');
  assert.equal(root.querySelector('button').textContent, '필터 초기화');
});

test('the title tag follows the page outline', () => {
  for (const titleAs of ['h1', 'h2', 'h4', 'h5', 'h6', 'p']) {
    assert.equal(render({ title:'비어 있음', titleAs }).querySelector('.idsEmptyState-title').localName, titleAs);
  }
});
