const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

// #274, #275: the copied examples for moving columns and fixing them to both edges.
const open = async (page, section) => {
  await page.goto(`/index.html#/components/data-grid?section=${section}`);
  const example = page.locator(`#${section}`);
  const name = section === 'data-grid-pinned-end' ? '양쪽 열을 고정한 발주 목록' : '발주 목록';
  return { example, grid: example.getByRole('group', { name, exact: true }) };
};
const headers = grid => grid.locator('thead tr').first().locator('.idsDataGrid-sort > span:first-child');

test('a moved column survives a reload, is exported in place and returns to the default order', async ({ page }) => {
  let { grid } = await open(page, 'data-grid-column-order');
  await grid.getByRole('button', { name: '금액 열 이동' }).focus();
  for (const key of ['Enter', 'ArrowLeft', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
  await expect(headers(grid)).toHaveText(['품목', '금액', '거래처', '상태', '납기일']);
  await page.reload();
  ({ grid } = await open(page, 'data-grid-column-order'));
  await expect(headers(grid)).toHaveText(['품목', '금액', '거래처', '상태', '납기일']);
  await page.evaluate(() => { window.showSaveFilePicker = undefined; });
  page.once('dialog', dialog => dialog.accept());
  const download = page.waitForEvent('download');
  await grid.getByRole('button', { name: 'CSV 내보내기' }).click();
  expect(readFileSync(await (await download).path(), 'utf8').split(/\r?\n/)[0].replace(/["\uFEFF]/g, '')).toBe('품목,금액,거래처,상태,납기일');
  await grid.getByRole('button', { name: '기본 순서로' }).click();
  await expect(headers(grid)).toHaveText(['품목', '거래처', '상태', '금액', '납기일']);
});

test('the default columns restore the order of an uncontrolled grid', async ({ page }) => {
  const { example } = await open(page, 'data-grid-column-order');
  const grid = example.getByRole('group', { name: '이번 화면의 발주 목록', exact: true });
  await expect(headers(grid)).toHaveText(['품목', '납기일', '거래처', '상태', '금액']);
  await grid.getByRole('button', { name: '납기일 열 이동' }).focus();
  for (const key of ['Space', 'ArrowRight', 'Space']) await page.keyboard.press(key);
  await expect(headers(grid)).toHaveText(['품목', '거래처', '납기일', '상태', '금액']);
  await grid.getByRole('button', { name: '표시 열' }).click();
  await page.getByRole('button', { name: '기본 열 복원' }).click();
  await expect(headers(grid)).toHaveText(['품목', '납기일', '거래처', '상태', '금액']);
});

test('the amount and the action stay in view at both scroll ends', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  const { example, grid } = await open(page, 'data-grid-pinned-end');
  const area = grid.locator('.idsDataGrid-scroll'), action = grid.getByRole('button', { name: '알루미늄 프레임 상세' });
  await area.scrollIntoViewIfNeeded();
  const phone = page.viewportSize().width <= 600;
  if (!phone) for (const end of [false, true]) {
    await area.evaluate((element, end) => { element.scrollLeft = end ? element.scrollWidth : 0; }, end);
    const [box, own, amount] = [await area.boundingBox(), await grid.getByRole('columnheader', { name: '관리' }).boundingBox(), await grid.getByRole('columnheader', { name: /금액/ }).boundingBox()];
    expect(Math.abs(own.x + own.width - box.x - box.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(amount.x + amount.width - own.x)).toBeLessThanOrEqual(1);
  }
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(example.getByText('알루미늄 프레임의 상세를 열었습니다.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
