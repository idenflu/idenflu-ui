const {test,expect}=require('@playwright/test');
const list='/index.html#/foundations/tokens';
const detail=list+'?section=token-web-react-space-06';
const large=async page=>page.evaluate(()=>window.IdenfluPreferences.set({spacing:125}));

test('spacing and token details share the same current value and restore filtered history',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(list);
  const search=page.getByRole('searchbox',{name:'토큰 검색'});
  await search.fill('간격');
  const topic=page.locator('.design-tokens-filters').getByRole('combobox').first();
  await topic.click();
  await page.getByRole('option',{name:'간격',exact:true}).click();
  const row=page.locator('[data-token="--space-06"]');
  const link=row.getByRole('link',{name:'--space-06',exact:true});
  await link.focus();
  await expect(row).toContainText('24px');
  await large(page);
  await expect(row).toContainText('30px');
  await link.evaluate(a=>a.scrollIntoView({block:'center'}));
  const scroll=await page.evaluate(()=>scrollY);
  await link.press('Enter');
  await expect(page.locator('#token-web-react-space-06-title')).toBeFocused();
  await expect(page.locator('.design-tokens-detail')).toContainText('30px');
  await expect(page.locator('.design-tokens-detail')).toContainText('24px');
  await expect(page.locator('main')).toContainText('calc(var(--space-unit) * 6)');
  await page.locator('.design-tokens-links').getByText('Spacing').click();
  const scale=page.locator('[data-space-token="--space-06"]');
  await expect(scale.locator('[data-cell="default"]')).toHaveText('24px');
  await expect(scale).toContainText('30px');
  await expect(page.locator('[data-spacing-example="scale"] .idsGrid-root').first()).toHaveCSS('gap','30px');
  await expect(page.locator('[data-spacing-example="fixed"] .idsGrid-root').first()).toHaveCSS('gap','24px');
  await page.goBack();
  await expect(page.locator('#token-web-react-space-06-title')).toBeFocused();
  await page.goBack();
  await expect(search).toHaveValue('간격');
  await expect(topic).toContainText('간격');
  await expect(link).toBeFocused();
  await expect.poll(()=>page.evaluate(y=>Math.abs(scrollY-y),scroll)).toBeLessThanOrEqual(2);
  await page.goForward();
  await expect(page.locator('#token-web-react-space-06-title')).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('direct token links, overrides, copy success and permission denial, invalid links and reset',{tag:['@mobile','@theme']},async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
    if(window.refuse)throw new DOMException('Denied','NotAllowedError');
    window.copied=text;
  }}}));
  await page.goto(detail);
  await page.reload();
  const values=page.locator('.design-tokens-detail');
  await expect(values).toContainText('24px');
  await page.evaluate(()=>document.documentElement.style.fontSize='20px');
  await expect(values).toContainText('30px');
  await expect(values).toContainText('24px');
  const status=page.locator('.design-tokens-copy-status');
  for(const [name,value] of [['변수 이름 복사','--space-06'],['var() 복사','var(--space-06)'],['현재값 복사','30px']]){
    await page.getByRole('button',{name,exact:true}).press('Enter');
    await expect(status).toContainText(value);
    expect(await page.evaluate(()=>window.copied)).toBe(value);
  }
  await page.evaluate(()=>window.refuse=true);
  await page.getByRole('button',{name:'현재값 복사',exact:true}).press('Space');
  await expect(status).toContainText('복사하지 못했습니다');
  await page.goto(list+'?section=token-web-react-nonexistent');
  await expect(page.getByText('토큰을 찾을 수 없습니다',{exact:true}).first()).toBeVisible();
  await page.getByText('전체 토큰 목록 보기').click();
  const search=page.locator('#design-tokens-query');
  await search.fill('missing-token-xyz');
  await expect(page.locator('#design-tokens-status')).toContainText('검색 결과가 없습니다');
  await page.getByRole('button',{name:'검색 조건 초기화'}).press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(page.locator('[data-token="--primary"]')).toHaveCount(1);
});
