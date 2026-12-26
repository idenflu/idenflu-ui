const { test, expect } = require('@playwright/test');

// #287, #288, #289: the examples on the TreeGrid page. The component is checked in tests/tree-grid.spec.js.
const open = async (page, section) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/index.html#/components/tree-grid?section=${section}`);
  const area = page.locator(`#${section}`);
  await expect(area.getByRole('treegrid')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  return area;
};
const row = (area, name) => area.getByRole('row', { name: new RegExp(name) });

test('two teams of different units stay chosen while a unit is closed @theme @mobile', async ({ page }) => {
  const area = await open(page, 'tree-grid-selection');
  await row(area, '영업팀').getByRole('rowheader').press('Space');
  await expect(area.getByText('2개 선택: 본사 운영팀, 부산지사 영업팀')).toBeVisible();
  await row(area, '본사').first().getByRole('button').click();
  await expect(area.getByText('2개 선택: 본사 운영팀, 부산지사 영업팀')).toBeVisible();
  await area.getByRole('radio', { name: '한 행' }).or(area.getByRole('button', { name: '한 행' })).first().click();
  await expect(area.getByText('1개 선택: 본사 운영팀')).toBeVisible();
  await area.getByRole('button', { name: '선택 해제' }).click();
  await expect(area.getByText('0개 선택')).toBeVisible();
});

test('a closed unit opens in the current order and returns to the given one', async ({ page }) => {
  const area = await open(page, 'tree-grid-sort');
  const names = () => area.locator('tbody tr').evaluateAll(rows => rows.map(item => item.cells[0].textContent.trim()));
  expect(await names()).toEqual(['본사', '개발팀', '운영팀', '법무팀', '인사팀', '부산지사']);
  await area.getByRole('button', { name: /^예산/ }).click();
  await expect(area.getByText('전달한 순서', { exact: true })).toBeVisible();
  expect(await names()).toEqual(['본사', '운영팀', '개발팀', '인사팀', '법무팀', '부산지사']);
  await area.getByRole('button', { name: /^인원/ }).click();
  await row(area, '부산지사').getByRole('button').click();
  expect(await names()).toEqual(['부산지사', '운영팀', '영업팀', '본사', '인사팀', '법무팀', '운영팀', '개발팀']);
});

test('units load on their own, late answers find their place and a removed unit stays away @mobile', async ({ page }) => {
  const area = await open(page, 'tree-grid-lazy');
  const toggle = name => row(area, name).first().getByRole('button').first();
  await toggle('본사').click();
  await toggle('부산지사').click();
  // Closing the unit that waits does not ask again, and the later request answers first.
  await toggle('본사').click();
  await expect(row(area, '영업팀')).toBeVisible();
  await expect(area.getByText('보낸 요청 2건')).toBeVisible();
  await toggle('본사').click();
  await expect(row(area, '개발본부')).toBeVisible();
  await expect(area.getByText('보낸 요청 2건')).toBeVisible();
  await toggle('대전지사').click();
  await area.getByRole('button', { name: '대전지사 다시 시도' }).click();
  await expect(row(area, '연구소')).toBeVisible();
  await toggle('제주지사').click();
  await expect(area.getByRole('gridcell', { name: /하위 항목이 없습니다/ })).toBeVisible();
  await area.getByRole('button', { name: '부산지사 삭제' }).click();
  await area.getByRole('button', { name: '부산지사 복원' }).click();
  // It is still open, so it asks again. Removing it now drops the answer.
  await expect(row(area, '부산지사').first()).toHaveAttribute('aria-expanded', 'true');
  await expect(area.getByText('보낸 요청 6건')).toBeVisible();
  await area.getByRole('button', { name: '부산지사 삭제' }).click();
  await page.waitForTimeout(1200);
  await expect(row(area, '영업팀')).toHaveCount(0);
});
