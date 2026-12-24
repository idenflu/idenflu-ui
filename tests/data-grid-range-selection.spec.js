const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Shift+click must select rows, not the text between two presses, and Shift+Space must do the same.
test('DataGrid selects a range with Shift and leaves the text unselected', async ({ page }) => {
  await mountPackage(page, `
    const rows = Array.from({ length:400 }, (_, index) => ({ id:'r' + index, name:'행 ' + index }));
    const columns = [{ id:'name', header:'이름', accessor:row => row.name }];
    export default () => <ui.DataGrid label="목록" rows={rows} columns={columns} getRowId={row => row.id}
      getRowLabel={row => row.name} selectable virtualized pagination={false} maxHeight={320} />;
  `);
  const row = index => page.locator(`tr[data-grid-row-id="r${index}"]`);
  const selectedText = () => page.evaluate(() => getSelection().toString());
  await row(1).getByText('행 1', { exact:true }).click();
  await row(4).getByText('행 4', { exact:true }).click({ modifiers:['Shift'] });
  await expect(page.locator('tr[data-selected]')).toHaveCount(4);
  expect(await selectedText()).toBe('');
  await expect(row(4).getByRole('checkbox')).toBeFocused();

  // The range starts from row 4 and passes rows the virtual window never rendered.
  await page.locator('.idsDataGrid-scroll').evaluate(node => { node.scrollTop = 8000; });
  await expect(row(100)).toHaveCount(0);
  const middle = () => page.locator('.idsDataGrid-scroll').evaluate(node => {
    const { top, bottom } = node.getBoundingClientRect();
    const found = [...node.querySelectorAll('tr[data-grid-row-id]')].find(item => item.getBoundingClientRect().top > (top + bottom) / 2);
    return found ? Number(found.dataset.gridRowId.slice(1)) : 0;
  });
  await expect.poll(middle).toBeGreaterThan(150);
  const last = await middle();
  const target = row(last);
  await target.getByRole('checkbox').click({ modifiers:['Shift'] });
  await expect(page.getByText(`${last}개 선택`).first()).toBeVisible();
  expect(await selectedText()).toBe('');

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Space');
  await expect(page.getByText(`${last + 2}개 선택`).first()).toBeVisible();
});
