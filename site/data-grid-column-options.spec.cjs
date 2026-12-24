const { test, expect } = require('@playwright/test');

const open = async (page, id) => {
  await page.goto(`/index.html#/components/data-grid?section=${id}-title`);
  await expect(page.locator(`#${id}-title`)).toBeFocused();
  return page.locator(`#${id}`);
};

test('the order example switches between cards and the table', async ({ page }) => {
  const section = await open(page, 'data-grid-cards');
  await expect(section.getByRole('list', { name: '주문' }).getByRole('listitem')).toHaveCount(4);
  await section.getByRole('button', { name: '한빛상사 배송 조회' }).click();
  await expect(section.getByRole('status').filter({ hasText: 'SO-1042' })).toBeVisible();
  await section.getByRole('radio', { name: '화면에 맞춤' }).or(section.getByRole('button', { name: '화면에 맞춤' })).first().click();
  await expect(section.getByRole('table')).toHaveCount(1);
  await expect(section.getByRole('columnheader', { name: '담당자' })).toBeVisible();
});

test('the request example sorts by stage and keeps a missing priority last', async ({ page }) => {
  const section = await open(page, 'data-grid-sort-order');
  const column = index => section.locator(`tbody tr > :nth-child(${index})`).allTextContents();
  expect(await column(2)).toEqual(['접수', '접수', '검토 중', '승인', '반려']);
  const priority = section.getByRole('columnheader', { name: '우선순위' }).getByRole('button');
  await priority.click();
  expect(await column(3)).toEqual(['높음', '높음', '보통', '낮음', '—']);
  await priority.click();
  expect(await column(3)).toEqual(['낮음', '보통', '높음', '높음', '—']);
});

test('the inspection example shows a cut memo on keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const section = await open(page, 'data-grid-truncate');
  await section.getByRole('separator').last().focus();
  await page.keyboard.press('Tab');
  await expect(section.locator('.idsDataGrid-fullValue')).toHaveText(/베어링을 교체합니다\.$/);
});

test('the new examples fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const id of ['data-grid-cards', 'data-grid-truncate', 'data-grid-sort-order', 'data-grid-export-columns']) await open(page, id);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
