const {test,expect}=require('@playwright/test');

test('Charts is marked as in development in the menu and filtered results', {tag:['@mobile','@theme']}, async ({page,isMobile}) => {
  await page.goto('/index.html#/components/card');
  const openMenu = async () => {
    if (isMobile) await page.getByRole('button',{name:'메뉴',exact:true}).click();
  };
  await openMenu();
  const entry = page.getByRole('treeitem',{name:'Charts 개발 중',exact:true});
  await expect(entry).toHaveAttribute('href','#/components/charts');
  await expect(entry.getByText('개발 중')).toBeVisible();
  const search = page.getByRole('searchbox',{name:'문서 검색'});
  await search.fill('차트');
  await expect(entry).toBeVisible();
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/charts$/);
  await expect(page.getByRole('heading',{name:'Charts',level:1})).toBeFocused();
  await openMenu();
  await expect(entry).toHaveAttribute('aria-current','page');
});

test('numbered DataGrid examples open at the heading and retain a shareable address', {tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto('/index.html#/overview');
  const open = async (query, section, title, click = false) => {
    if (isMobile) await page.getByRole('button',{name:'메뉴',exact:true}).click();
    const search = page.getByRole('searchbox',{name:'문서 검색',exact:true});
    await search.fill(query);
    const address = '#/components/data-grid?section=doc-components-data-grid-section-' + section;
    const result = page.locator(`#site-nav a.docs-search-section[href="${address}"]`);
    await expect(result).toContainText(title);
    if (click) await result.click();
    else await search.press('Enter');
    await expect(page).toHaveURL(url => url.hash === address);
    const heading = page.locator('#doc-components-data-grid-section-' + section);
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    if (isMobile) await expect(page.locator('#sidebar')).toHaveAttribute('aria-hidden','true');
    return heading;
  };
  await open('셀 편집', 6, '셀 편집과 값 바인딩', true);
  const virtual = await open('가상 스크롤', 7, '가상 스크롤');
  await open('반응형 열 너비', 9, '반응형 열 너비', true);
  await page.goBack();
  await expect(virtual).toBeFocused();
  await expect(virtual).toBeInViewport();
  await page.reload();
  await expect(virtual).toBeFocused();
  await expect(virtual).toBeInViewport();
  await open('셀 편집과 값 바인딩', 6, '셀 편집과 값 바인딩');
});

test('a first Enter waits for section results and does not navigate during IME composition',async({page})=>{
  await page.goto('/index.html#/overview');
  const search=page.getByRole('searchbox',{name:'문서 검색',exact:true});
  await expect(search).toBeVisible();
  let release;
  const ready=new Promise(resolve=>{release=resolve;});
  // Vite imports the index as JSON, while a production build loads a JS chunk.
  await page.route(/\/(?:[^/]+\.js|search-index\.json)(?:\?.*)?$/,async route=>{await ready;await route.continue();});
  try {
    await search.fill('selectedOptions');
    await search.press('Enter');
    await expect(page.locator('#docs-search-status')).toHaveText('섹션을 찾는 중입니다.');
  } finally { release(); }
  await expect(page.locator('#select-props-title')).toBeFocused();
  await search.fill('북마크');
  await search.dispatchEvent('keydown',{key:'Enter',isComposing:true});
  await expect(search).toBeFocused();
  await expect(page).toHaveURL(/select\?section=select-props$/);
});

test('Korean group names and synonyms list matching links in the desktop and mobile menus',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto('/index.html#/overview');
  const openMenu=async()=>{if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();};
  await openMenu();
  const search=page.getByRole('searchbox',{name:'문서 검색',exact:true});
  const status=page.locator('#docs-search-status');
  const links=page.locator('#site-nav a.idsTree-item');
  for(const [query,count] of [['폼',8],['패턴',21],['토큰',5]]){
    await search.fill(query);
    // Two-syllable words such as 토큰 can also list sections after the documents.
    await expect(status).toHaveText(new RegExp(`^(${count}개 문서|문서 ${count}개 · 섹션 \\d+개)$`));
    await expect(links).toHaveCount(count);
  }
  await search.fill('타이포그래피');
  await expect(links).toHaveText(['Typography', 'Typography components']);
  await expect(links.last()).toHaveAttribute('href', '#/components/typography');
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

// #109: props, example headings and labels open the section that shows them.
test('props, section titles and example labels open the matching section from the desktop and mobile menus',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto('/index.html#/overview');
  const openMenu=async()=>{if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();};
  const search=page.getByRole('searchbox',{name:'문서 검색',exact:true});
  const status=page.locator('#docs-search-status');
  const sections=page.locator('#site-nav a.docs-search-section');
  const sectionHeading=name=>page.locator('.route-view h2').filter({hasText:name});
  const expectOpened=async(url,name)=>{
    await expect(page).toHaveURL(url);
    await expect(sectionHeading(name)).toBeFocused();
    await expect(sectionHeading(name)).toBeInViewport();
    if(isMobile)await expect(page.locator('#sidebar')).toHaveAttribute('aria-hidden','true');
  };

  // No document mentions the prop, so Enter opens the closest section.
  await openMenu();
  await search.fill('selectedOptions');
  await expect(status).toHaveText('섹션 1개');
  await expect(sections).toHaveCount(1);
  await expect(sections.first()).toHaveAccessibleName('Select · 속성 · Select / SearchSelect / MultiSelect · selectedOptions');
  await search.press('Enter');
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  // The same prop in several components: the document name tells the results apart.
  await openMenu();
  await search.fill('variant');
  const variantResults=sections.filter({has:page.locator('code',{hasText:/^variant$/})});
  await expect(variantResults.filter({hasText:'Buttons'})).toHaveCount(1);
  await expect(variantResults.filter({hasText:'Text fields'})).toHaveCount(1);
  const textFields=variantResults.filter({hasText:'Text fields'});
  await expect(textFields.locator('.docs-search-section-title')).toHaveText('TextField / TextArea API');
  await textFields.focus();
  await page.keyboard.press('Enter');
  await expectOpened(/#\/components\/text-fields\?section=text-fields-api$/,'TextField / TextArea API');

  // A section title leads props that only contain the word, such as fillHeight.
  await openMenu();
  await search.fill('Fill');
  await expect(sections.first()).toHaveAccessibleName('Icons · Outline과 Fill');
  await sections.first().click();
  await expectOpened(/#\/foundations\/icons\?section=icon-fill-variants$/,'Outline과 Fill');

  // An example label reaches the bookmark examples, not icon lists.
  await openMenu();
  await search.fill('북마크');
  await expect(sections).toHaveCount(4);
  await expect(sections.nth(1)).toHaveAttribute('href', '#/components/buttons?section=button-toggle');
  await expect(sections.nth(3)).toHaveAttribute('href', '#/components/icon-button?section=icon-button-bookmark-example');
  await expect(sections.nth(2)).toHaveAccessibleName('IconButton · 툴팁과 선택 상태 · 북마크');
  await sections.nth(2).click();
  await expectOpened(/#\/components\/icon-button\?section=icon-button-states$/,'툴팁과 선택 상태');

  // Back returns to the previous section, and a shared address opens the same section again.
  await page.goBack();
  await expectOpened(/#\/foundations\/icons\?section=icon-fill-variants$/,'Outline과 Fill');
  await page.goto('/index.html#/components/select?section=select-props');
  await page.reload();
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  // Selecting the open section again keeps the address and focuses it.
  await openMenu();
  await search.fill('selectedOptions');
  await expect(sections.first()).toHaveAttribute('aria-current','location');
  await sections.first().click();
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  // Results without a section keep the existing empty state.
  await openMenu();
  await search.fill('없는문서xyz');
  await expect(status).toHaveText('검색 결과가 없습니다.');
  await expect(sections).toHaveCount(0);
  await expect(page.getByRole('button',{name:'전체 문서 보기'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});
