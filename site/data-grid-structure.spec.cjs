const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

// #339-#344: the copied examples for merged cells, groups, totals, the column menu and many columns.
const open = async (page, section, name) => {
  await page.goto(`/index.html#/components/data-grid?section=${section}`);
  const example = page.locator(`#${section}`);
  return { example, grid: example.getByRole('group', { name, exact: true }) };
};
const row = (grid, id) => grid.locator(`[data-grid-row-id="${id}"]`);

test('a department spans its sales, and a subtotal leaves the amount in its column', async ({ page }) => {
  const { grid } = await open(page, 'data-grid-cell-spans', '부서별 매출 정산');
  const department = row(grid, 'S-01').locator('td[rowspan="2"]');
  await expect(department).toHaveText('영업부');
  await expect(row(grid, 'B-01').locator('td[rowspan="2"]')).toHaveText('영업부');
  await expect(row(grid, 'seoul-sales-total').locator('td[colspan="2"]')).toHaveText('영업부 소계');
  const right = async locator => { const box = await locator.boundingBox(); return Math.round(box.x + box.width); };
  expect(await right(row(grid, 'seoul-sales-total').locator('td').last())).toBe(await right(row(grid, 'S-01').locator('td').last()));
  await grid.getByRole('button', { name: '표시 열' }).click();
  await page.getByRole('checkbox', { name: '거래처', exact: true }).click();
  await expect(row(grid, 'seoul-sales-total').locator('td[colspan]:not([colspan="1"])')).toHaveCount(0);
  await expect(row(grid, 'seoul-sales-total')).toContainText('300원');
});

test('the plan and the actual results have two columns each, also in the file', async ({ page }) => {
  const { grid } = await open(page, 'data-grid-column-groups', '부서별 계획과 실적');
  await expect(grid.locator('thead th[colspan="2"]')).toHaveText(['계획', '실적']);
  await expect(grid.locator('thead th[rowspan="2"]').last()).toContainText('부서');
  await page.evaluate(() => { window.showSaveFilePicker = undefined; });
  page.once('dialog', dialog => dialog.accept());
  const download = page.waitForEvent('download');
  await grid.getByRole('button', { name: 'CSV 내보내기' }).click();
  expect(readFileSync(await (await download).path(), 'utf8').split(/\r?\n/)[0].replace(/["\uFEFF]/g, '')).toBe('부서,계획 수량,계획 금액,실적 수량,실적 금액');
});

test('the totals follow the scope, the filter and the selection', async ({ page }) => {
  const { example, grid } = await open(page, 'data-grid-summary', '입금 대사');
  const total = grid.locator('tfoot tr').first();
  await expect(total).toContainText('조회 결과 전체 8건');
  await expect(total).toContainText('3,600원');
  await expect(total).toContainText('2,050원');
  await example.getByRole('button', { name: '현재 페이지', exact: true }).click();
  await expect(total).toContainText('현재 페이지 5건');
  await expect(total).toContainText('1,500원');
  await example.getByRole('button', { name: '선택한 행', exact: true }).click();
  await expect(total).toContainText('선택한 행 0건');
  await grid.getByRole('checkbox', { name: 'T-01 한빛상사 선택' }).click();
  await grid.getByRole('checkbox', { name: 'T-03 대성정밀 선택' }).click();
  await expect(total).toContainText('선택한 행 2건');
  await expect(total).toContainText('400원');
  await expect(grid.locator('tfoot tr').nth(2)).toContainText('1건 입금');
});

test('departments keep their subtotals while closed, and a server page shows the whole group', async ({ page }) => {
  const { example, grid } = await open(page, 'data-grid-row-groups', '부서별 매출');
  const titles = grid.locator('[data-grid-group-id]');
  await expect(titles).toHaveCount(3);
  await expect(titles.first()).toContainText('3건');
  await expect(titles.first()).toContainText('450원');
  await grid.getByRole('button', { name: '영업부', exact: true }).press('Enter');
  await expect(titles.first()).toContainText('450원');
  await expect(row(grid, 'S-01')).toHaveCount(0);
  await grid.getByRole('textbox', { name: '거래처 필터' }).fill('한빛');
  await expect(titles.first()).toContainText('250원');
  const server = example.getByRole('group', { name: '서버에서 조회한 매출', exact: true });
  await expect(server.locator('[data-grid-group-id]').last()).toContainText('8건 · 이 페이지 2건');
  await server.getByRole('button', { name: /다음/ }).click();
  await expect(server.locator('[data-grid-group-id]').first()).toContainText('8건 · 이 페이지 6건');
});

test('the column menu pins, hides and keeps its limits', async ({ page }) => {
  const { grid } = await open(page, 'data-grid-column-menu', '열 메뉴가 있는 발주 목록');
  await expect(grid.getByRole('button', { name: '관리 열 설정' })).toHaveCount(0);
  await grid.getByRole('button', { name: '발주 번호 열 설정' }).click();
  await expect(page.getByRole('menuitem', { name: '고정 해제' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await grid.getByRole('button', { name: '금액 열 설정' }).click();
  await page.getByRole('menuitem', { name: '끝쪽에 고정' }).click();
  await expect(grid.locator('thead [data-grid-column="amount"]')).toHaveAttribute('data-pinned', 'end');
  await grid.getByRole('button', { name: '거래처 열 설정' }).click();
  await page.getByRole('menuitem', { name: '필터 입력으로 이동' }).click();
  await expect(grid.getByRole('combobox', { name: '거래처 필터' })).toBeFocused();
});

test('the comparison of many columns counts the rendered cells', async ({ page }) => {
  const { example, grid } = await open(page, 'data-grid-column-virtual', '설비별 측정값');
  const count = async () => {
    await example.getByRole('button', { name: '렌더링한 셀 세기' }).click();
    const status = example.getByRole('status').filter({ hasText: '전체 200,000개 중' });
    const text = await status.textContent();
    return Number(/중 ([\d,]+)개/.exec(text)[1].replace(/,/g, ''));
  };
  await expect(grid.locator('tbody tr[data-index="0"]')).toBeVisible();
  const both = await count();
  await example.getByRole('button', { name: '행만', exact: true }).click();
  await expect(grid.locator('thead tr').first().locator('th')).toHaveCount(200);
  const rows = await count();
  expect(both).toBeGreaterThan(0);
  expect(both * 5).toBeLessThan(rows);
});

test('the new examples fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [section, name] of [['data-grid-cell-spans', '부서별 매출 정산'], ['data-grid-column-groups', '부서별 계획과 실적'], ['data-grid-summary', '입금 대사'], ['data-grid-row-groups', '부서별 매출'], ['data-grid-column-menu', '열 메뉴가 있는 발주 목록'], ['data-grid-column-virtual', '설비별 측정값']]) {
    const { grid } = await open(page, section, name);
    await expect(grid).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), section).toBeLessThanOrEqual(0);
  }
});
