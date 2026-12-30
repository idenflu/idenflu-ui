const { test, expect } = require('@playwright/test');

// #352: the last settings of a grid come back for the same key, using the example of the document.
const route = '/index.html#/components/data-grid?section=data-grid-storage';
const prefix = 'ids:data-grid:';
const initialHeaders = ['id', 'item', 'department', 'partner', 'amount'];

async function view(page) {
  const example = page.locator('#data-grid-storage');
  const grid = example.getByRole('group', { name: '설정을 저장하는 발주 목록', exact: true });
  await expect(grid).toBeVisible();
  return {
    example, grid,
    headers: () => grid.locator('thead th[data-grid-column]').evaluateAll(cells => cells.map(cell => cell.dataset.gridColumn)),
    density: grid.getByRole('button', { name: '촘촘한 행 간격', exact: true }),
    pageSize: grid.getByRole('combobox', { name: /^페이지당 행 수:/ }),
    sort: name => grid.getByRole('button', { name, exact: true }),
    groups: grid.locator('button[data-grid-group-toggle]'),
    reopen: () => example.getByRole('button', { name: '표 다시 열기', exact: true }).click(),
    clear: () => example.getByRole('button', { name: '저장한 설정 지우기', exact: true }).click(),
    user: async name => {
      await example.getByRole('combobox', { name: /로그인한 사용자/ }).click();
      await page.getByRole('option', { name, exact: true }).click();
    },
    hide: async name => {
      await grid.getByRole('button', { name: '표시 열', exact: true }).click();
      await grid.getByRole('checkbox', { name, exact: true }).uncheck();
      await page.keyboard.press('Escape');
    },
    group: async name => {
      await grid.getByRole('button', { name: '묶는 기준', exact: true }).click();
      await page.getByRole('menuitem', { name, exact: true }).click();
    },
  };
}
const open = async page => {
  await page.goto(route);
  return view(page);
};
const stored = (page, key) => page.evaluate(key => localStorage.getItem(key), prefix + key);

async function change(page, grid) {
  await grid.hide('거래처');
  await grid.grid.getByRole('button', { name: '금액 열 이동', exact: true }).focus();
  for (const key of ['Enter', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
  await grid.grid.getByRole('button', { name: '품목 열 설정', exact: true }).click();
  await page.getByRole('menuitem', { name: '끝쪽에 고정', exact: true }).click();
  await grid.grid.getByRole('separator', { name: '부서 열 너비', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await grid.density.click();
  await grid.pageSize.click();
  await page.getByRole('option', { name: '10개', exact: true }).click();
  await grid.sort('부서').click();
  await grid.sort('금액').click({ modifiers: ['Shift'] });
  await grid.group('부서 → 거래처');
}

async function expectChanged(grid) {
  await expect.poll(grid.headers).toEqual(['id', 'amount', 'department', 'item']);
  await expect(grid.grid.getByRole('separator', { name: '부서 열 너비', exact: true })).toHaveAttribute('aria-valuenow', '150');
  await expect(grid.density).toHaveAttribute('aria-pressed', 'true');
  await expect(grid.pageSize).toContainText('10개');
  await expect(grid.sort('부서')).toHaveAccessibleDescription(/1순위 오름차순/);
  await expect(grid.sort('금액')).toHaveAccessibleDescription(/2순위 오름차순/);
  await expect(grid.groups.first()).toBeVisible();
}

async function expectInitial(grid) {
  await expect.poll(grid.headers).toEqual(initialHeaders);
  await expect(grid.density).toHaveAttribute('aria-pressed', 'false');
  await expect(grid.pageSize).toContainText('5개');
  await expect(grid.sort('부서').locator('..')).toHaveAttribute('aria-sort', 'none');
  await expect(grid.groups).toHaveCount(0);
}

test('eight settings come back after reopening and a reload, without searches or rows', async ({ page }) => {
  let grid = await open(page);
  await expectInitial(grid);
  expect(await stored(page, 'orders:u-1024:list')).toBeNull();
  await change(page, grid);
  await expectChanged(grid);
  await grid.grid.getByRole('searchbox').fill('센서');
  await grid.groups.first().click();
  await expect(grid.groups.first()).toHaveAttribute('aria-expanded', 'false');

  await grid.reopen();
  await expectChanged(grid);
  await expect(grid.grid.getByRole('searchbox')).toHaveValue('');
  await expect(grid.groups.first()).toHaveAttribute('aria-expanded', 'true');
  const saved = await stored(page, 'orders:u-1024:list');
  expect(saved).not.toBeNull();
  expect(saved).not.toMatch(/센서|PO-0|알루미늄|한빛상사/);

  await page.reload();
  grid = await view(page);
  await expectChanged(grid);
});

test('users keep their own settings and clearing removes only the current key', async ({ page }) => {
  let grid = await open(page);
  await change(page, grid);
  await expectChanged(grid);

  await grid.user('출고 담당 이준호');
  await expectInitial(grid);
  expect(await stored(page, 'orders:u-2048:list')).toBeNull();
  await grid.hide('금액');
  await expect.poll(() => stored(page, 'orders:u-2048:list')).not.toBeNull();
  const other = await stored(page, 'orders:u-2048:list');

  await grid.user('정산 담당 김서연');
  await expectChanged(grid);
  await grid.clear();
  await expect(grid.example.getByRole('status').filter({ hasText: '저장한 설정을 지우고' })).toBeVisible();
  await expectInitial(grid);
  expect(await stored(page, 'orders:u-1024:list')).toBeNull();
  expect(await stored(page, 'orders:u-2048:list')).toBe(other);

  await page.reload();
  grid = await view(page);
  await expectInitial(grid);
  expect(await stored(page, 'orders:u-1024:list')).toBeNull();
});

test('a limited scope restores only the listed settings', async ({ page }) => {
  const grid = await open(page);
  await grid.example.getByRole('group', { name: '저장 범위' }).getByText('열 배치만', { exact: true }).click();
  await expectInitial(grid);
  await grid.hide('거래처');
  await grid.density.click();
  await grid.group('부서');
  await grid.reopen();
  await expect.poll(grid.headers).toEqual(['id', 'item', 'department', 'amount']);
  await expect(grid.density).toHaveAttribute('aria-pressed', 'false');
  await expect(grid.groups).toHaveCount(0);
  expect(await stored(page, 'orders:u-1024:list')).toBeNull();
});

test('the example and its long key names fit a narrow screen', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  const grid = await open(page);
  for (const name of ['표 다시 열기', '저장한 설정 지우기']) {
    const box = await grid.example.getByRole('button', { name, exact: true }).boundingBox();
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, name).toBeLessThanOrEqual(320);
  }
  await expect(grid.example.getByLabel('설정 자동 저장 코드')).toContainText('clearDataGridStorage(storageKey)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
