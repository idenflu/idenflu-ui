const { test, expect } = require('@playwright/test');

const openSearch = async (page, mobile) => {
  if (mobile) await page.getByRole('button',{name:'메뉴',exact:true}).click();
  return page.getByRole('searchbox',{name:'문서 검색'});
};

test('exact token lookup preserves document results, section links and browser history @mobile', async ({page,isMobile}) => {
  await page.goto('/index.html#/overview');
  for(const variable of ['--control-height','--space-06','--border','--primary-pressed']){
    const search = await openSearch(page,isMobile);
    await search.fill(variable);
    const result = page.locator('.docs-search-token');
    await expect(result).toContainText(variable);
    if(variable==='--border') await expect(page.locator('.docs-search-documents-title')).toHaveText('문서');
    if(variable==='--space-06') await result.click();
    else await search.press('Enter');
    const section='token-web-react-'+variable.slice(2);
    await expect(page.locator('#'+section+'-title')).toBeFocused();
    await expect(page).toHaveURL(new RegExp('section='+section+'$'));
    if(variable==='--primary-pressed'){
      const usage = page.locator('[data-usage="ButtonGroup"]');
      await expect(usage).toHaveCount(1);
      await usage.locator('summary').press('Enter');
      await expect(usage).toContainText('--_button-text-pressed');
      await expect(usage).toContainText(':active');
      await expect(usage.locator('a[href*="buttonGroup.css"]').first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
      await usage.getByRole('link',{name:'ButtonGroup',exact:true}).press('Enter');
      await expect(page).toHaveURL(/components\/button-group$/);
      await page.getByRole('link',{name:'상태 비교',exact:true}).first().press('Enter');
      await expect(page.locator('#states-compare')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/components\/button-group$/);
      await page.goBack();
      await expect(page.locator('#'+section+'-title')).toBeVisible();
    }
    await page.goBack();
    await expect(page).toHaveURL(/#\/overview$/);
  }
  const search = await openSearch(page,isMobile);
  await search.fill('--missing-token-x');
  await expect(page.locator('.docs-search-token')).toHaveCount(0);
  await expect(page.getByText('검색 결과가 없습니다.',{exact:true}).first()).toBeVisible();
  await search.fill('버튼');
  await expect(page.locator('.docs-search-token')).toHaveCount(0);
  await expect(page.locator('a[href="#/components/buttons"]:visible').first()).toBeVisible();
});

test('state comparisons keep real and fixed states separate, including theme frames @mobile @theme', async ({page})=>{
  await page.goto('/index.html#/foundations/states?section=states-compare');
  const section=page.locator('#states-compare');
  const controls=section.locator('.site-compare-controls');
  const axis=name=>controls.getByRole('button',{name,exact:true});
  await expect(section.locator('.site-compare-column')).toHaveCount(3);
  await axis('색상').press('Enter');
  await expect(section.locator('[data-compare-value="danger"]')).toBeVisible();
  const select=controls.getByRole('combobox').first();
  await select.press('Enter');
  await page.getByRole('option',{name:'ButtonGroup',exact:true}).press('Enter');
  await axis('테마').press('Enter');
  for(const theme of ['light','dark']){
    const frame=section.frameLocator('[data-compare-theme="'+theme+'"]');
    const fixed=frame.locator('[data-compare-state="pressed"] .idsButton-root').first();
    const live=frame.locator('[data-compare-live] .idsButton-root').first();
    await expect(fixed).toBeVisible();
    await expect(fixed.locator('xpath=ancestor::*[@inert]')).toHaveCount(1);
    await expect(frame.locator('html')).toHaveAttribute('data-theme',theme);
    await live.press('Enter');
    await expect(frame.locator('.site-compare-feedback')).not.toBeEmpty();
    if(page.viewportSize().width < 600) continue;
    await live.blur();
    const paint=el=>el.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor,getComputedStyle(e).boxShadow]);
    for(const state of ['hover','pressed','focus']){
      const preview=frame.locator('[data-compare-state="'+state+'"] .idsButton-root').first();
      if(state==='hover') await live.hover();
      if(state==='pressed') await page.mouse.down();
      if(state==='focus'){
        await page.mouse.up(); await page.mouse.move(1,1);
        await live.press('Tab'); await page.keyboard.press('Shift+Tab');
      }
      await expect.poll(()=>paint(live),{message:theme+' '+state}).toEqual(await paint(preview));
    }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await axis('비교 초기화').press('Enter');
  await expect(section.locator('iframe')).toHaveCount(0);
  await expect(section.locator('[data-compare-value="sm"]')).toBeVisible();
});
