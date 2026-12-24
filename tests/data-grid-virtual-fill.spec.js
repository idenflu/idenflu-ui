const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const mount = (page, count, parent) => mountPackage(page, `
  const rows = Array.from({ length: ${count} }, (_, id) => ({ id: String(id), name: '프로젝트 ' + (id + 1) }));
  const columns = [{ id: 'name', header: '이름', accessor: row => row.name }];
  const getRowId = row => row.id;
  export default () => <div id="parent"><ui.DataGrid label="목록" rows={rows} columns={columns} getRowId={getRowId} virtualized fillHeight /></div>;
`, { css: `#parent { ${parent} }`, width: '640px' });
const measure = page => page.locator('.idsDataGrid-root').evaluate(grid => ({
  height: Math.round(grid.getBoundingClientRect().height),
  viewport: Math.round(grid.querySelector('.idsDataGrid-viewport').getBoundingClientRect().height),
  rows: grid.querySelectorAll('tbody tr[data-index]').length,
}));

test('a virtual grid that fills its parent never renders every row', async ({ page }) => {
  // A block parent gives no height to grow into, so its height is only a limit.
  for (const [parent, height, viewport] of [
    ['height: 500px', 500], ['height: 900px', null, 480], ['', null, 480], ['display: grid', null, 480],
    ['display: flex; flex-direction: column; height: 500px', 500], ['display: flex; flex-direction: column; height: 900px', 900],
    ['display: flex; height: 500px', 500],
  ]) {
    expect(await mount(page, 10000, parent)).toEqual([]);
    await expect.poll(async () => (await measure(page)).rows, parent).toBeGreaterThan(5);
    const grid = await measure(page);
    expect(grid.rows, parent).toBeLessThan(60);
    if (height) expect(grid.height, parent).toBe(height);
    if (viewport) expect(grid.viewport, parent).toBe(viewport);
    const scroll = page.locator('.idsDataGrid-scroll');
    await expect.poll(async () => {
      await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
      return page.locator('tbody tr[data-index="9999"]').count();
    }, parent).toBe(1);
  }
});

test('a few virtual rows keep the height of their content in a block parent', async ({ page }) => {
  for (const parent of ['height: 900px', '']) {
    await mount(page, 3, parent);
    await expect(page.locator('tbody tr[data-index]')).toHaveCount(3);
    const { viewport } = await measure(page);
    expect(viewport, parent).toBeLessThan(260);
    expect(await page.locator('.idsDataGrid-scroll').evaluate(element => element.scrollHeight - element.clientHeight)).toBe(0);
  }
});
