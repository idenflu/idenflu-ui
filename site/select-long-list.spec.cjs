const { test, expect } = require('@playwright/test');

// The documented examples of further search results and of a list of 3,000 options.
const open = async (page, section) => {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`/#/components/select?section=${section}`);
  const area = page.locator(`#${section}`);
  await area.scrollIntoViewIfNeeded();
  return { area, errors };
};
const activeText = field => field.evaluate(node => document.getElementById(node.getAttribute('aria-activedescendant'))?.textContent ?? null);
const count = list => list.getByRole('option').count();
const toEnd = list => list.evaluate(node => { node.scrollTop = node.scrollHeight; });

test('scrolling loads further results, a failure keeps them and the last page ends it @theme @mobile', async ({ page }) => {
  const { area, errors } = await open(page, 'select-load-more');
  const field = area.getByRole('combobox', { name: '거래처', exact: true });
  await area.getByRole('checkbox', { name: /다음 페이지 실패/ }).check();
  await field.click();
  const list = page.getByRole('listbox', { name: '거래처', exact: true });
  await expect.poll(() => count(list)).toBe(20);
  await toEnd(list);
  const retry = page.getByRole('button', { name: '다시 시도' });
  await expect(retry).toBeVisible();
  await expect(page.getByText('다음 결과를 불러오지 못했습니다.')).toBeVisible();
  expect(await count(list)).toBe(20);
  await retry.click();
  await expect(field).toBeFocused();
  await expect.poll(() => count(list)).toBe(40);

  // 32 of the 128 partners match, so the second page is the last one.
  await field.fill('한빛');
  await expect.poll(() => count(list)).toBe(20);
  await toEnd(list);
  await expect.poll(() => count(list)).toBe(32);
  await expect(list.locator('.idsSelect-more')).toHaveCount(0);
  for (const option of await list.getByRole('option').allTextContents()) expect(option).toContain('한빛');
  expect(errors).toEqual([]);
});

test('results of an earlier search text never join those of the next one', async ({ page }) => {
  const { area } = await open(page, 'select-load-more');
  const field = area.getByRole('combobox', { name: '거래처', exact: true });
  await field.click();
  const list = page.getByRole('listbox', { name: '거래처', exact: true });
  await expect.poll(() => count(list)).toBe(20);
  // The second page of every partner is on its way while the search text changes twice.
  await toEnd(list);
  await expect(list.locator('.idsSelect-more')).toBeVisible();
  await field.fill('새봄');
  await field.fill('누리');
  await expect.poll(() => count(list)).toBe(20);
  await page.waitForTimeout(700);
  const labels = await list.getByRole('option').allTextContents();
  expect(labels).toHaveLength(20);
  for (const label of labels) expect(label).toContain('누리');
});

test('the bulk action names the loaded results until the last page is there', async ({ page }) => {
  const { area } = await open(page, 'select-load-more');
  await area.getByRole('combobox', { name: /참조 거래처/ }).click();
  const list = page.getByRole('listbox', { name: '참조 거래처' });
  await expect.poll(() => count(list)).toBe(20);
  await page.getByRole('button', { name: '불러온 결과 20개 선택' }).click();
  await page.locator('.idsSelect-popupInput:visible').fill('한빛');
  await expect.poll(() => count(list)).toBe(20);
  await toEnd(list);
  await expect.poll(() => count(list)).toBe(32);
  await expect(page.getByRole('button', { name: /^검색 결과 \d+개 선택$/ })).toBeVisible();
});

test('the list of 3,000 options opens on its selection and moves by keyboard @theme @mobile', async ({ page }) => {
  const { area, errors } = await open(page, 'select-long-list');
  const field = area.getByRole('combobox', { name: '품목', exact: true });
  await field.click();
  const list = page.getByRole('listbox', { name: '품목', exact: true });
  await expect(list.getByRole('option', { selected: true })).toBeVisible();
  expect(await count(list)).toBeLessThan(60);
  const first = await activeText(field);
  for (let step = 0; step < 30; step++) await page.keyboard.press('ArrowDown');
  expect(await activeText(field)).not.toBe(first);
  await expect(list.locator('[data-active]')).toBeInViewport();
  await field.fill('운송장 용지 2999');
  await expect(list.getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('운송장 용지 2999');
  expect(errors).toEqual([]);
});
