import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packageRequire, siteRoot} from '../scripts/runtime.mjs';

const {build} = packageRequire('esbuild');
const {outputFiles} = await build({
  entryPoints:[join(siteRoot, 'menu-filter.ts')], bundle:true, write:false, format:'esm', platform:'node',
});
const {filterMenu, hasMenuFilter} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

const menu = [
  {title:'DatePicker', group:'Components / 입력', searchTerms:'달력 날짜', aliases:['날짜 선택기']},
  {title:'Table · Pagination', group:'Components / 데이터', searchTerms:'표 페이지'},
  {title:'일정 관리', group:'Templates', searchTerms:'달력 표시', description:'회의실 예약'},
];

test('menu filtering ignores separators but highlights the displayed name', () => {
  assert.equal(hasMenuFilter(' · _- '), false);
  const [hit] = filterMenu(menu, 'TABLE-paGi');
  assert.equal(hit.item.title.slice(...hit.title), 'Table · Pagi');
  assert.deepEqual(filterMenu(menu, '표').map(hit => hit.item.title), ['Table · Pagination']);
});

test('Korean menu labels, categories and aliases narrow the list without searching page descriptions', () => {
  assert.deepEqual(filterMenu(menu, '달력 템플릿').map(hit => hit.item.title), ['일정 관리']);
  assert.deepEqual(filterMenu(menu, '입력')[0].reason, {kind:'분류', text:'입력'});
  assert.equal(filterMenu(menu, '날짜선택기')[0].reason.text, '날짜 선택기');
  assert.deepEqual(filterMenu(menu, '회의실'), []);
});

test('an unfinished Hangul syllable keeps related menu names visible', () => {
  for (const query of ['달려', '달력', '달력'.normalize('NFD')]) {
    assert.deepEqual(filterMenu(menu, query).map(hit => hit.item.title), ['DatePicker', '일정 관리']);
  }
});
