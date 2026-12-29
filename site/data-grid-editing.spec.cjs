const { test, expect } = require('@playwright/test');

// #267, #279, #280: the copied editing examples.
const open = async (page, section) => {
  const label = {'data-grid-async-edit': '서버 저장 발주 목록', 'data-grid-number-format': '프로젝트 예산', 'data-grid-value-setter': '계약 예산'}[section] ?? '셀 편집 발주 목록';
  await page.goto(`/index.html#/components/data-grid?section=${section}`);
  const grid = page.locator(`#${section}`).getByRole('group', { name: label, exact: true });
  return { grid, button: name => grid.getByRole('button', { name, exact: true }), editor: column => grid.getByRole('group', { name: `${column} 편집`, exact: true }) };
};

test('text, number, list, date and searched values edit in one table', { tag: '@mobile' }, async ({ page }) => {
  const { grid, button, editor } = await open(page, 'data-grid-cell-editors');
  const row = grid.locator('tbody tr').first();
  await button('알루미늄 프레임 수량 편집').click();
  await editor('수량').getByRole('spinbutton').fill('0');
  await page.keyboard.press('Enter');
  await expect(editor('수량').getByRole('alert')).toHaveText('1개 이상 입력해주세요.');
  await editor('수량').getByRole('spinbutton').fill('70');
  await page.keyboard.press('Enter');
  await button('알루미늄 프레임 상태 편집').click();
  for (const key of ['ArrowDown', 'ArrowDown', 'Enter', 'Enter']) await page.keyboard.press(key);
  await expect(row).toContainText('생산 중');
  await button('알루미늄 프레임 납기일 편집').click();
  await editor('납기일').getByRole('textbox').fill('20261224');
  const pageOverflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await pageOverflow()).toBe(0);
  await page.keyboard.press('Enter');
  await button('알루미늄 프레임 거래처 편집').click();
  await editor('거래처').getByRole('combobox').fill('가온');
  // A visually hidden label in a scrolled column must stay inside the table.
  expect(await pageOverflow()).toBe(0);
  await page.getByRole('option', { name: '가온테크' }).click();
  await button('거래처 저장').click();
  for (const value of ['70', '생산 중', '2026-12-24', '가온테크']) await expect(row).toContainText(value);
  await expect(button('알루미늄 프레임 거래처 편집')).toBeFocused();
  await expect(grid.locator('tbody tr').nth(2).getByRole('button')).toHaveCount(0);
});

test('a refused date is fixed and saved, and a lost connection is retried', { tag: '@mobile' }, async ({ page }) => {
  const { grid, button, editor } = await open(page, 'data-grid-async-edit');
  const row = grid.locator('tbody tr').first();
  await button('알루미늄 프레임 납기일 편집').click();
  const input = editor('납기일').getByRole('textbox');
  await input.fill('2026-12-25');
  await page.keyboard.press('Enter');
  await expect(editor('납기일').getByRole('status').filter({ hasText: '저장하고 있습니다.' })).toBeVisible();
  await expect(editor('납기일').getByRole('alert')).toHaveText('저장하지 못했습니다. 25일은 휴무일이라 납기일로 정할 수 없습니다.');
  await expect(input).toHaveValue('2026-12-25');
  await expect(row).not.toContainText('2026-12-05');
  await input.fill('2026-12-24');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('2026-12-24');
  await expect(button('알루미늄 프레임 납기일 편집')).toBeFocused();
  await grid.getByRole('checkbox', { name: '서버 연결 끊기' }).check();
  await button('알루미늄 프레임 품목 편집').click();
  await editor('품목').getByRole('textbox').fill('강화 프레임');
  await page.keyboard.press('Enter');
  await expect(editor('품목').getByRole('alert')).toHaveText('저장하지 못했습니다. 잠시 후 다시 저장해주세요.');
  await grid.getByRole('checkbox', { name: '서버 연결 끊기' }).uncheck();
  await button('품목 저장').click();
  await expect(row).toContainText('강화 프레임');
});

test('the order example saves and continues editing with Tab in either direction', {tag:'@mobile'}, async ({page}) => {
  const {button,editor} = await open(page,'data-grid-cell-editors');
  await button('알루미늄 프레임 수량 편집').press('F2');
  const qty = editor('수량').getByRole('spinbutton');
  await qty.fill('42');
  await qty.press('Tab');
  const state = editor('상태').getByRole('combobox');
  await expect(state).toBeFocused();
  await state.press('Shift+Tab');
  await expect(qty).toBeFocused();
  await expect(qty).toHaveValue('42');
  await expect(editor('수량').getByRole('button',{name:'수량 취소'})).toBeInViewport();
});

test('the number example formats an amount and saves a percentage as a fraction', { tag: '@mobile' }, async ({ page }) => {
  const { grid, button, editor } = await open(page, 'data-grid-number-format');
  const row = grid.locator('tbody tr').first();
  await expect(row).toContainText('1,250,000원');
  await button('물류 시스템 개편 예산 편집').click();
  await expect(editor('예산').getByRole('spinbutton')).toHaveValue('1,250,000');
  await editor('예산').getByRole('spinbutton').fill('1,300,000원');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('1,300,000원');
  await expect(grid).toContainText('budget = "1300000"');
  await button('물류 시스템 개편 진행률 편집').click();
  await expect(editor('진행률').getByRole('spinbutton')).toHaveValue('56');
  await editor('진행률').getByRole('spinbutton').fill('75');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('75%');
  await expect(grid).toContainText('progress = "0.75"');
});

test('the nested budget is applied after a retry and without a server', { tag: '@mobile' }, async ({ page }) => {
  const { grid, button, editor } = await open(page, 'data-grid-value-setter');
  const row = grid.locator('tbody tr').first();
  await grid.getByRole('checkbox', { name: '서버 연결 끊기' }).check();
  await button('물류 시스템 개편 예산 편집').click();
  await editor('예산').getByRole('spinbutton').fill('2000000');
  await page.keyboard.press('Enter');
  await expect(editor('예산').getByRole('alert')).toBeVisible();
  await expect(editor('예산').getByRole('spinbutton')).toHaveValue('2,000,000');
  await grid.getByRole('checkbox', { name: '서버 연결 끊기' }).uncheck();
  // The toolbar can be in view while the edited cell and its floating actions are offscreen.
  await editor('예산').scrollIntoViewIfNeeded();
  await button('예산 저장').click();
  await expect(row).toContainText('2,000,000원');
  await grid.getByRole('checkbox', { name: '서버에 저장' }).uncheck();
  await button('물류 시스템 개편 담당자 편집').click();
  await editor('담당자').getByRole('textbox').fill('최다인');
  await page.keyboard.press('Enter');
  await button('물류 시스템 개편 예산 편집').click();
  await editor('예산').getByRole('spinbutton').fill('2500000');
  await page.keyboard.press('Enter');
  for (const value of ['물류 시스템 개편', '최다인', '2,500,000원']) await expect(row).toContainText(value);
});
