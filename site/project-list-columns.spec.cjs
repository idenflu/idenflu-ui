const { test, expect } = require('@playwright/test');

// #264: in a narrow list the project name and status share the first screen. The columns follow
// the width of the grid, so a narrow panel on a wide screen behaves like a phone.
const sample = '/index.html?layout=sidebar#/projects';
const grid = page => page.locator('.layout-workspace-panel:not([hidden]) .layout-project-grid');
const scroll = page => grid(page).locator('.layout-project-scroll');
const header = (page, name) => grid(page).locator('thead th').filter({ hasText: name }).first();
const width = locator => locator.evaluate(element => element.getBoundingClientRect().width);

/** The first rows whose checkbox, name and status are wholly inside the scroll area, without overlap. */
const readableRows = page => scroll(page).evaluate(area => {
  const bounds = area.getBoundingClientRect();
  const right = bounds.left + area.clientWidth, bottom = bounds.top + area.clientHeight;
  let count = 0;
  for (const row of area.querySelectorAll('tbody tr')) {
    const cells = [...row.children].slice(0, 3).map(cell => cell.getBoundingClientRect());
    const contents = [...row.children].slice(1, 3);
    const inside = cells.length === 3 && cells.every(cell => cell.left >= bounds.left - 1 && cell.right <= right + 1 && cell.bottom <= bottom + 1);
    const apart = cells.every((cell, index) => !index || cell.left >= cells[index - 1].right - 1);
    const uncut = contents.every(cell => cell.scrollWidth <= cell.clientWidth + 1);
    if (!inside || !apart || !uncut) break;
    count++;
  }
  return count;
});

test('a phone shows four project names with their status without scrolling sideways', { tag: '@mobile' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sample);
  await expect.poll(() => readableRows(page)).toBeGreaterThanOrEqual(4);
  expect(await scroll(page).evaluate(element => element.scrollLeft)).toBe(0);
});

test('at 320px the checkbox, name and status stay apart and later columns are reachable', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(sample);
  await expect.poll(() => readableRows(page)).toBeGreaterThanOrEqual(1);
  await scroll(page).evaluate(element => { element.scrollLeft = element.scrollWidth; element.scrollTop = element.scrollHeight; });
  const last = grid(page).locator('tbody tr').last().locator('td').last();
  await expect(last).toBeInViewport();
});

test('large text keeps the status beside the name and the keyboard reaches the row actions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(sample);
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--ids-font-size-base', '18px');
    document.documentElement.style.setProperty('--ids-font-size-body', '18px');
  });
  await expect.poll(() => readableRows(page)).toBeGreaterThanOrEqual(1);
  const link = grid(page).locator('.layout-project-link').first();
  await link.focus();
  await expect(link).toBeFocused();
  await grid(page).locator('tbody input[type="checkbox"]').first().check();
  await expect(grid(page).getByRole('button', { name: '선택 삭제', exact: true })).toBeEnabled();
});

test('narrowing and widening the panel keeps sorting, selection and the width the user set', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(sample);
  const name = header(page, '프로젝트'), status = header(page, '상태');
  await expect.poll(() => width(name)).toBeGreaterThanOrEqual(289);
  await name.getByRole('button', { name: '프로젝트', exact: true }).click();
  const sorted = await name.getAttribute('aria-sort');
  expect(sorted).not.toBeNull();
  await grid(page).locator('tbody input[type="checkbox"]').first().check();
  await grid(page).evaluate(element => { element.style.width = '360px'; });
  await expect.poll(() => width(name)).toBeLessThan(250);
  await expect.poll(() => readableRows(page)).toBeGreaterThanOrEqual(1);
  await expect(name).toHaveAttribute('aria-sort', sorted);
  await expect(grid(page).locator('tbody input[type="checkbox"]').first()).toBeChecked();
  const resize = status.getByRole('separator');
  await resize.focus();
  const before = await width(status);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => width(status)).toBeGreaterThan(before);
  const chosen = await width(status);
  await grid(page).evaluate(element => { element.style.width = ''; });
  await expect.poll(() => width(name)).toBeGreaterThanOrEqual(289);
  expect(Math.abs(await width(status) - chosen)).toBeLessThan(1);
  await expect(name).toHaveAttribute('aria-sort', sorted);
});
