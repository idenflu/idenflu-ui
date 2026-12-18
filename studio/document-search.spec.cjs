const {test,expect}=require('@playwright/test');

test('Korean group names and synonyms list matching links in the desktop and mobile menus',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto('/index.html#/overview');
  const openMenu=async()=>{if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();};
  await openMenu();
  const search=page.getByRole('searchbox',{name:'문서 검색',exact:true});
  const status=page.locator('#docs-search-status');
  const links=page.locator('#react-studio-nav').getByRole('link');
  for(const [query,count] of [['폼',8],['패턴',12],['토큰',3]]){
    await search.fill(query);
    await expect(status).toHaveText(`${count}개 문서`);
    await expect(links).toHaveCount(count);
  }
  await search.fill('글꼴');
  await expect(status).toHaveText('1개 문서');
  await expect(links).toHaveText(['Typography']);
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/foundations\/typography$/);
  await expect(page.getByRole('heading',{level:1})).toBeFocused();
  await openMenu();
  await search.fill('다크');
  await expect(links).toHaveText(['Colors']);
  await links.first().click();
  await expect(page).toHaveURL(/#\/foundations\/colors$/);
  await openMenu();
  await search.fill('Time picker');
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/time-picker$/);
});
