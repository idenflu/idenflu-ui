const { test, expect } = require('@playwright/test');
const url = '/index.html#/foundations/sizes?section=sizes-density-compare';
const expected = { compact: { control: 32, head: 44 }, default: { control: 36, head: 48 }, comfortable: { control: 40, head: 52 } };

test('the sizes document compares the three densities side by side with the measured values', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto(url);
  const section = page.locator('#sizes-density-compare');
  const table = section.getByRole('table', { name: /밀도별 측정값/ });
  const rows = {};
  for (const [density, value] of Object.entries(expected)) {
    const panel = section.locator(`[data-density-compare="${density}"]`);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('button', { name: '저장' })).toHaveCSS('min-height', `${value.control}px`);
    const grid = panel.locator('.idsDataGrid-root');
    expect((await grid.locator('thead tr').boundingBox()).height).toBeCloseTo(value.head, 0);
    rows[density] = (await grid.locator('tbody tr').first().boundingBox()).height;

    // A long label and error wrap without covering the field or the buttons.
    const input = await panel.locator('form input').boundingBox();
    const error = await panel.locator('form .idsField-error').boundingBox();
    const save = await panel.getByRole('button', { name: '저장' }).boundingBox();
    expect(error.y).toBeGreaterThanOrEqual(input.y + input.height - 0.5);
    expect(save.y).toBeGreaterThanOrEqual(error.y + error.height - 0.5);
  }
  expect([rows.compact, rows.default, rows.comfortable]).toEqual([35, 39, 43]);
  // Wide screens show the three side by side; narrow ones stack them.
  const tops = await section.locator('[data-density-compare]').evaluateAll(panels => panels.map(panel => Math.round(panel.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(page.viewportSize().width > 600 ? 1 : 3);
  await expect(table.getByRole('row', { name: /^DataGrid 머리글 \/ 행/ })).toContainText('48 → 44 / 35px');

  // Keyboard reaches the form of one density and submits it there only.
  const compact = section.getByRole('form', { name: '조밀 등록' });
  await compact.getByRole('textbox').fill('가 프로젝트');
  await compact.getByRole('textbox').press('Enter');
  await expect(compact.getByRole('status')).toHaveText('가 프로젝트 저장');
  await expect(section.getByRole('form', { name: '여유 등록' }).getByRole('status')).toHaveText('');

  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.addStyleTag({ content: 'html { font-size:200%; }' });
  for (const density of Object.keys(expected)) {
    const panel = section.locator(`[data-density-compare="${density}"]`);
    const error = await panel.locator('form .idsField-error').count() ? await panel.locator('form .idsField-error').boundingBox() : null;
    if (error) expect((await panel.getByRole('button', { name: '저장' }).boundingBox()).y).toBeGreaterThanOrEqual(error.y + error.height - 0.5);
  }
});
