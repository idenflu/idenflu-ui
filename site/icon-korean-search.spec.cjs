const {test,expect}=require('@playwright/test');
const { expectIcon, shape, shapes } = require('./tests/icon-shapes.cjs');

// #108: the icon list finds icons by Korean names, synonyms and purposes.
const url='/index.html#/foundations/icons';
const catalogNames=page=>page.locator('.site-icons button > span:nth-child(2)');

test('Korean names, synonyms and purposes find icons and keep English searches',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  const status=page.locator('.site-icon-browser > [role="status"]');
  await expect(catalogNames(page)).toHaveCount(259);
  for(const [query,names] of [
    ['열 고정',['pin-column-end','pin-column-start']],
    ['너비 줄이기',['column-narrow']],
    ['역할 비교',['compare']],
    ['내어쓰기',['outdent']],
    ['구매 품의',['shopping-cart']],
    ['환불',['refund']],
    ['담당자 변경',['user-assign']],
    ['상담 이관',['user-assign']],
    ['소계',['sum']],
    ['CsvIcon',['csv']],
    ['ChartGanttIcon',['chart-gantt']],
    ['북마크',['bookmark']],
    ['즐겨찾기',['star']],
    ['경고',['warning']],
    ['검색',['search']],
    ['좋아요',['heart']],
    ['bookmark',['bookmark']],
    ['지게차',['forklift']],
    // Several keywords of each icon match, and each icon is listed once.
    ['정렬',['sort','sort-ascending','sort-descending']],
  ]) {
    await search.fill(query);
    await expect(catalogNames(page),query).toHaveText(names);
  }
  await search.fill('좋아요');
  await expect(page.locator('.site-icons li')).toContainText('좋아요');
  await expect(status).toContainText('전체 259개 중 1개');
  await search.fill('없는아이콘이름');
  await expect(page.locator('.site-icons')).toHaveCount(0);
  await expect(page.locator('.site-icon-empty')).toContainText('검색 결과가 없습니다.');
  await search.fill('');
  await expect(catalogNames(page)).toHaveCount(259);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('Korean search narrows the Fill list within a category and clearing it restores that filter',{tag:'@mobile'},async({page})=>{
  await page.goto(url);
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  const status=page.locator('.site-icon-browser > [role="status"]');
  const form=page.getByRole('group',{name:'아이콘 형태',exact:true});
  const filters=page.getByRole('group',{name:'아이콘 분류',exact:true});
  await form.getByRole('button',{name:'Fill',exact:true}).click();
  await filters.getByRole('button',{name:'소통·미디어',exact:true}).click();
  const filtered=['bell','bookmark','heart','pause-circle','star'];
  await expect(catalogNames(page)).toHaveText(filtered);

  await search.fill('알림');
  await expect(catalogNames(page)).toHaveText(['bell']);
  await expectIcon(page.locator('.site-icons'), 'bell', true);
  await expect(status).toContainText('Fill 지원 22개 중 1개');
  // warning has a Fill drawing but belongs to another category.
  await search.fill('경고');
  await expect(page.locator('.site-icons')).toHaveCount(0);
  await expect(page.locator('.site-icon-empty')).toContainText('검색 결과가 없습니다.');
  // search has no Fill drawing, so the Fill list has no result for it.
  await filters.getByRole('button',{name:'전체',exact:true}).click();
  await search.fill('검색');
  await expect(page.locator('.site-icons')).toHaveCount(0);
  await search.fill('경고');
  await expect(catalogNames(page)).toHaveText(['warning']);

  await filters.getByRole('button',{name:'소통·미디어',exact:true}).click();
  await search.fill('');
  await expect(catalogNames(page)).toHaveText(filtered);
  expect(await shapes(page.locator('.site-icons'))).toEqual(filtered.map(name=>shape(name,true)));
  await expect(form.getByRole('button',{name:'Fill',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(filters.getByRole('button',{name:'소통·미디어',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(status).toContainText(`Fill 지원 22개 중 ${filtered.length}개`);
});

test('business icon examples show their labels and copy the chosen public component', {tag:'@theme'}, async ({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(url);
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  for(const [query,name,component] of [['간트','chart-gantt','ChartGanttIcon'],['환불','refund','RefundIcon']]){
    await search.fill(query);
    await page.getByRole('button',{name:name+' 사용 코드',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'아이콘 사용 코드'});
    const code=dialog.getByRole('region',{name:'React 사용 예시 코드'});
    await expect(code).toContainText("import { "+component+" } from '@idenflu/idf-ui-react/icons';");
    await dialog.getByRole('button',{name:'코드 복사',exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(await code.locator('code').textContent());
    await dialog.getByRole('button',{name:'선택 닫기',exact:true}).click();
    await expect(dialog).toBeHidden();
  }
  const board=page.getByRole('button',{name:'보드',exact:true});
  await board.click();
  await expect(board).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('진행 중 · 3건',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'역할 비교',exact:true}).click();
  await expect(page.getByText(/조회자는 문서를 읽을 수 있고/)).toBeVisible();
});
