const { test, expect } = require('@playwright/test');

// #262: the copied server example with slow, failed and shrinking answers.
const open = async page => {
  await page.goto('/index.html#/components/data-grid?section=data-grid-server');
  const example = page.locator('#data-grid-server');
  const grid = example.getByRole('group', { name: '주문 목록', exact: true });
  const status = grid.locator('[role="status"]');
  await expect(status).toHaveText('21–30 / 247개 항목');
  return { example, grid, status, button: name => grid.getByRole('button', { name, exact: true }) };
};

test('a slow answer to an earlier search never replaces the latest one', async ({ page }) => {
  const { grid, status } = await open(page);
  await grid.getByRole('searchbox').pressSequentially('한빛', { delay: 100 });
  await expect(status).toHaveText('1–10 / 62개 항목');
  // The answer to the one-letter search arrives after 1.5 seconds and matches 123 orders.
  await page.waitForTimeout(1700);
  await expect(status).toHaveText('1–10 / 62개 항목');
  await expect(grid.locator('tbody tr').first()).toContainText('한빛상사');
});

test('a failed page keeps its request and recovers by retrying', { tag: '@mobile' }, async ({ page }, testInfo) => {
  const { example, grid, status, button } = await open(page);
  await example.getByRole('checkbox', { name: '다음 조회 실패' }).check();
  await button('다음').click();
  await expect(grid.getByText('주문을 조회하지 못했습니다.')).toBeVisible();
  // On a phone the jump button shows both the current page and the total.
  const current = grid.locator('[aria-current="page"]');
  const fourth = testInfo.project.use.isMobile ? '4 / 25' : '4';
  await expect(current).toHaveText(fourth);
  await button('다시 시도').click();
  await expect(status).toHaveText('31–40 / 247개 항목');
  await expect(current).toHaveText(fourth);
});

test('deleting the last page moves to the new last page', async ({ page }) => {
  const { example, grid, status, button } = await open(page);
  await grid.getByRole('combobox', { name: '상태 필터' }).click();
  await page.getByRole('option', { name: '접수', exact: true }).click();
  await expect(status).toHaveText('1–10 / 83개 항목');
  await grid.locator('nav').getByRole('button', { name: /^9/ }).click();
  await expect(status).toHaveText('81–83 / 83개 항목');
  await grid.locator('thead input[type="checkbox"]').check();
  await button('선택 삭제').click();
  await expect(example.getByText('3건을 삭제했습니다.')).toBeVisible();
  await expect(status).toHaveText('71–80 / 80개 항목');
  await expect(button('다음')).toBeDisabled();
});

test('the selection on other pages is counted apart and the server decides what it can delete', async ({ page }) => {
  const { example, grid, status, button } = await open(page);
  await grid.locator('thead input[type="checkbox"]').check();
  await expect(grid.getByRole('group', { name: '선택 범위' })).toHaveText('현재 페이지 10건 선택됨');
  await button('다음').click();
  await expect(status).toContainText('31–40 / 247개 항목');
  await expect(grid.getByRole('group', { name: '선택 범위' })).toHaveText('현재 페이지 0건, 현재 페이지 밖 10건 선택됨');
  await expect(button('현재 페이지에서 선택한 행 CSV 내보내기')).toBeDisabled();
  await button('선택 삭제').click();
  await expect(example.getByText(/건을 삭제했습니다\. 출고한 주문 \d건은 삭제할 수 없습니다\./)).toBeVisible();
});
