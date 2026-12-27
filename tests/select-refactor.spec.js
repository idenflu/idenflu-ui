// Select, SearchSelect and MultiSelect on their documentation page: keyboard movement and focus
// after Escape, popups on narrow screens, custom option content and server search labels.
const { test, expect } = require('@playwright/test');

async function open(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/dist/index.html#/components/select');
  await expect(page.locator('[data-route="components/select"]')).toBeVisible();
  return errors;
}
const section = (page, title) => page.locator('.idenflu-ui-section')
  .filter({ has:page.getByRole('heading', { level:2, name:title, exact:true }) });
const activeOption = async combobox => {
  const id = await combobox.getAttribute('aria-activedescendant');
  return combobox.page().locator(`[id="${id}"]`);
};

test('keyboard movement skips disabled options and Escape keeps focus and value', async ({ page }) => {
  const errors = await open(page);
  const basic = section(page, '기본 선택');
  const select = basic.getByRole('combobox', { name:'담당 팀: 디자인', exact:true });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await expect(await activeOption(select)).toHaveText('디자인');
  await page.keyboard.press('ArrowUp');
  await expect(await activeOption(select)).toHaveText('마케팅');
  await page.keyboard.press('ArrowDown');
  await expect(await activeOption(select)).toHaveText('디자인');
  await page.keyboard.press('End');
  await expect(await activeOption(select)).toHaveText('마케팅');
  await page.keyboard.press('Escape');
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(select).toBeFocused();

  const search = section(page, '검색 선택').getByRole('combobox', { name:'선택된 팀 검색', exact:true });
  await search.click();
  await search.pressSequentially('마케');
  await expect(await activeOption(search)).toHaveText('마케팅');
  await page.keyboard.press('Escape');
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('디자인');

  const multiple = section(page, '검색 결과 일괄 선택')
    .getByRole('combobox', { name:/^일괄 선택 · 여러 팀:/ });
  await multiple.click();
  const popupSearch = page.getByRole('combobox', { name:'일괄 선택 · 여러 팀 검색' });
  await expect(popupSearch).toBeFocused();
  await popupSearch.fill('영');
  await page.keyboard.press('Escape');
  await expect(multiple).toHaveAttribute('aria-expanded', 'false');
  await expect(multiple).toBeFocused();
  expect(errors).toEqual([]);
});

test('popups of the three variants stay inside a narrow screen', { tag:'@mobile' }, async ({ page }) => {
  const errors = await open(page);
  const fields = [
    section(page, '기본 선택').getByRole('combobox', { name:'담당 팀: 디자인', exact:true }),
    section(page, '검색 선택').getByRole('combobox', { name:'선택된 팀 검색', exact:true }),
    section(page, '검색 결과 일괄 선택').getByRole('combobox', { name:/^일괄 선택 · 여러 팀:/ }),
  ];
  for (const field of fields) {
    await field.scrollIntoViewIfNeeded();
    await field.click();
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    const popup = page.locator(`[id="${await field.getAttribute('aria-controls')}"]`);
    await expect(popup).toBeVisible();
    const box = await popup.boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
    await page.keyboard.press('Escape');
    await expect(field).toHaveAttribute('aria-expanded', 'false');
  }
  expect(errors).toEqual([]);
});

test('custom options and values keep their content', async ({ page }) => {
  const errors = await open(page);
  const custom = section(page, '커스텀 아이템과 선택값');
  const owner = custom.getByRole('combobox', { name:'담당자 검색', exact:true });
  await expect(custom.getByText('김서연 · 기획')).toBeVisible();
  await owner.click();
  await expect(page.getByRole('option', { name:/이도윤.*doyun@example\.com/ })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(owner).toHaveAttribute('aria-expanded', 'false');
  await expect(custom.getByText('이도윤 · 개발')).toBeVisible();
  expect(errors).toEqual([]);
});

test('server search keeps the chosen label through later searches and a retry', async ({ page }) => {
  const errors = await open(page);
  const server = section(page, '서버 검색과 다시 시도');
  const owner = server.getByRole('combobox', { name:'담당자 · 서버 검색', exact:true });
  await owner.click();
  await owner.fill('E1022');
  await page.getByRole('option', { name:/이도윤/ }).click();
  await expect(owner).toHaveValue('이도윤');

  await server.getByRole('checkbox', { name:'다음 응답 실패' }).check();
  await owner.click();
  await owner.fill('박서');
  await expect(page.getByRole('button', { name:'다시 시도' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name:/박서연/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(owner).toBeFocused();
  await expect(owner).toHaveValue('이도윤');
  expect(errors).toEqual([]);
});
