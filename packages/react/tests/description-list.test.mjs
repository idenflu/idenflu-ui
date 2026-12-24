// DescriptionList pairs names with values. It only renders markup, so a server render covers it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DescriptionList, DescriptionListItem, LocaleProvider } from '../dist/index.js';

const render = element => JSDOM.fragment(renderToStaticMarkup(element)).firstElementChild;
const item = (label, value, props) => h(DescriptionListItem, { key:label, label, ...props }, value);
const valueOf = (value, itemProps, listProps) => render(h(DescriptionList, listProps, item('이름', value, itemProps))).querySelector('dd');

test('each item is a name and a value of one list', () => {
  const root = render(h(DescriptionList, { 'aria-label':'장비 정보', className:'facts', style:{ maxWidth:480 } },
    item('장비명', '컨베이어'), false, null,
    item('메모', h('a', { href:'#memo' }, '보기'), { fullWidth:true, id:'memo', className:'wide', classNames:{ label:'name', value:'text' } })));
  assert.equal(root.localName, 'dl');
  assert.equal(root.className, 'idsDescriptionList-root idsDescriptionList-labelTop facts');
  assert.equal(root.getAttribute('aria-label'), '장비 정보');
  assert.equal(root.style.maxWidth, '480px');
  assert.deepEqual([...root.children].map(child => [child.localName, ...[...child.children].map(part => part.localName)]), [['div', 'dt', 'dd'], ['div', 'dt', 'dd']]);
  const memo = root.lastElementChild;
  assert.equal(memo.id, 'memo');
  assert.equal(memo.className, 'idsDescriptionList-item idsDescriptionList-fullWidth wide');
  assert.equal(memo.querySelector('dt').className, 'idsDescriptionList-label name');
  assert.equal(memo.querySelector('dd').className, 'idsDescriptionList-value text');
  assert.ok(memo.querySelector('dd > a'));
});

test('a value that shows nothing becomes the empty value, and 0 stays', () => {
  for (const value of [undefined, null, false, true, '', '  ', [], [null, ' ', false]]) {
    const dd = valueOf(value);
    assert.equal(dd.querySelector('[aria-hidden="true"]')?.textContent, '—', JSON.stringify(value));
    assert.equal(dd.querySelector('.idsDescriptionList-emptyName').textContent, '값 없음');
  }
  assert.equal(valueOf(0).innerHTML, '0');
  assert.equal(valueOf(['0', '원']).textContent, '0원');
  // Only rendering tells what an element shows, so it always counts as a value.
  assert.equal(valueOf(h(Fragment)).innerHTML, '');
});

test('the empty value can be set for the list and for one item', () => {
  assert.equal(valueOf(null, {}, { emptyValue:'미등록' }).textContent, '미등록');
  assert.equal(valueOf(null, { emptyValue:'담당자 없음' }, { emptyValue:'미등록' }).textContent, '담당자 없음');
  assert.equal(valueOf(null, { emptyValue:0 }, { emptyValue:'미등록' }).textContent, '0');
  assert.equal(valueOf('이서준', { emptyValue:'담당자 없음' }).textContent, '이서준');
});

test('the text read for an empty value follows the locale', () => {
  const text = props => render(h(LocaleProvider, props, h(DescriptionList, null, item('이름')))).querySelector('.idsDescriptionList-emptyName').textContent;
  assert.equal(text({ locale:'en' }), 'No value');
  assert.equal(text({ locale:'ko', messages:{ descriptionList:{ noValue:'미입력' } } }), '미입력');
});

test('columns below one or not a number fall back to one column', () => {
  const columns = value => render(h(DescriptionList, { columns:value })).style.getPropertyValue('--_ids-description-list-columns');
  assert.deepEqual([undefined, 3, 2.9, 0, -1, NaN].map(columns), ['1', '3', '2', '1', '1', '1']);
});
