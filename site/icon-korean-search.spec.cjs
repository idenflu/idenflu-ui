const {test,expect}=require('@playwright/test');
const { expectIcon, shape, shapes } = require('./tests/icon-shapes.cjs');

// #108: the icon list finds icons by Korean names, synonyms and purposes.
const url='/index.html#/foundations/icons';
const catalogNames=page=>page.locator('.site-icons button > span:nth-child(2)');

test('Korean names, synonyms and purposes find icons and keep English searches',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const search=page.getByRole('searchbox',{name:'아이콘 검색',exact:true});
  const status=page.locator('.site-icon-browser > [role="status"]');
  await expect(catalogNames(page)).toHaveCount(205);
  for(const [query,names] of [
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
  await expect(status).toContainText('전체 205개 중 1개');
  await search.fill('없는아이콘이름');
  await expect(page.locator('.site-icons')).toHaveCount(0);
  await expect(page.locator('.site-icon-empty')).toContainText('검색 결과가 없습니다.');
  await search.fill('');
  await expect(catalogNames(page)).toHaveCount(205);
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
