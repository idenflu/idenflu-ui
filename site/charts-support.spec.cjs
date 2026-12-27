const { test, expect } = require('@playwright/test');

// #286, #297: the support table and the ComboChart example. Values are compared in site/tests/charts-support.test.mjs.
test('the support table scrolls with its feature names in view and its links open the examples @theme @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html#/components/charts?section=charts-support-title');
  const area = page.getByRole('region', { name: '차트 유형별 지원 기능' });
  await expect(area).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await area.evaluate(node => { node.scrollLeft = node.scrollWidth; });
  const feature = area.getByRole('rowheader', { name: '구간 확대' }), box = await feature.boundingBox(), frame = await area.boundingBox();
  expect(Math.abs(box.x - frame.x)).toBeLessThanOrEqual(1);
  const last = await area.getByRole('row', { name: /^구간 확대/ }).getByRole('cell').last().boundingBox();
  expect(last.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
  expect(last.x + last.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
  await feature.getByRole('link').click();
  await expect(page).toHaveURL(/section=charts-combo-view-title/);
  await expect(page.locator('#charts-combo-view-title')).toBeInViewport();
});

test('hiding the rate and zooming a ComboChart are undone apart @theme @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html#/components/charts?section=charts-combo-view');
  const area = page.locator('#charts-combo-view'), plot = area.getByRole('slider');
  await expect(plot).toHaveAttribute('aria-valuemax', '12');
  await area.getByRole('button', { name: /^처리율/ }).click();
  await area.getByRole('combobox', { name: '시작', exact: true }).selectOption({ label: '6월' });
  await area.getByRole('combobox', { name: '끝', exact: true }).selectOption({ label: '9월' });
  await expect(area.getByText('접수, 처리 · 6월~9월')).toBeVisible();
  await expect(plot).toHaveAttribute('aria-valuemax', '4');
  await area.getByRole('button', { name: '전체 보기' }).click();
  await expect(area.getByText('접수, 처리 · 전체 기간')).toBeVisible();
  await area.getByRole('button', { name: '처음 상태로' }).click();
  await expect(area.getByText('접수, 처리, 처리율 · 전체 기간')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
