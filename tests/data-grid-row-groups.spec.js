const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #342: groups of rows with a title and subtotals.
const source = `
  const rows = Array.from({ length: 90 }, (_, index) => ({ id: String(index), team: ['영업부', '개발부', '품질부'][index % 3], client: '거래처 ' + index % 4, amount: 90 - index }));
  const columns = [
    { id: 'client', header: '거래처', accessor: row => row.client, width: 180 }, { id: 'date', header: '번호', accessor: row => Number(row.id), width: 140 },
    { id: 'team', header: '부서', accessor: row => row.team, width: 120 }, { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 140, editable: true, editor: 'number', filter: 'number' },
  ];
  const rowGrouping = { columnIds: ['team'], aggregates: { amount: 'sum' } };
  export default function Test() {
    const [props, set] = React.useState({});
    window.view = set;
    return <ui.DataGrid label="정산" rows={rows} columns={columns} getRowId={row => row.id} selectable rowGrouping={rowGrouping} pagination={false} maxHeight={400} onCellEdit={() => {}} onSelectedRowIdsChange={ids => { window.ids = ids; }} {...props} />;
  }
`;
const toggle = (page, name) => page.getByRole('button', { name, exact: true });
const numbers = page => page.locator('tbody [data-grid-row-id]').evaluateAll(rows => rows.map(row => Number(row.dataset.gridRowId)));

test('a keyboard closes a group, keeps its subtotal and passes over its rows @theme', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '760px' });
  const title = page.locator('[data-grid-group-id]').first();
  await expect(title).toContainText('30건');
  const subtotal = title.locator('td').last();
  await expect(subtotal).toHaveText('1395');
  const box = await subtotal.boundingBox(), header = await page.getByRole('columnheader', { name: /금액/ }).boundingBox();
  expect([Math.round(box.x), Math.round(box.width)]).toEqual([Math.round(header.x), Math.round(header.width)]);

  await toggle(page, '영업부').focus();
  await page.keyboard.press('Enter');
  await expect(toggle(page, '영업부')).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle(page, '영업부')).toBeFocused();
  await expect(subtotal).toHaveText('1395');
  expect((await numbers(page)).every(id => id % 3)).toBe(true);
  await page.keyboard.press('Tab');
  await expect(toggle(page, '개발부')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(toggle(page, '영업부')).toHaveAttribute('aria-expanded', 'true');
  expect(errors).toEqual([]);
});

test('sorting stays inside the groups, and a range skips closed rows', async ({ page }) => {
  await mountPackage(page, source, { width: '760px' });
  await page.getByRole('button', { name: '금액', exact: true }).click();
  expect((await numbers(page)).slice(0, 3)).toEqual([89, 86, 83]);
  await expect(page.locator('[data-grid-group-id]').first()).toContainText('품질부');
  await toggle(page, '개발부').click();
  await page.getByRole('checkbox', { name: '2 선택', exact: true }).click();
  await page.getByRole('checkbox', { name: '87 선택', exact: true }).click({ modifiers: ['Shift'] });
  expect((await page.evaluate(() => window.ids)).map(Number).sort((a, b) => a - b)).toEqual([2, 87]);
  await toggle(page, '개발부').click();
  await expect(page.getByRole('checkbox', { name: '88 선택', exact: true })).not.toBeChecked();
});

test('focus leaves a group that the app closes, and a draft keeps it open', async ({ page }) => {
  await mountPackage(page, source, { width: '760px' });
  await page.getByRole('button', { name: '0 금액 편집', exact: true }).focus();
  await page.evaluate(() => window.view({ collapsedGroupIds: ['["영업부"]'] }));
  await expect(toggle(page, '영업부')).toBeFocused();
  await page.evaluate(() => window.view({}));
  await toggle(page, '영업부').focus();
  await page.getByRole('button', { name: '0 금액 편집', exact: true }).click();
  await page.keyboard.type('77');
  await toggle(page, '영업부').click();
  await expect(page.locator('.idsDataGrid-editor input')).toHaveValue('77');
  await expect(toggle(page, '영업부')).toHaveAttribute('aria-expanded', 'true');
  await toggle(page, '개발부').click();
  await expect(toggle(page, '개발부'), 'another group may still close').toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.idsDataGrid-editor input')).toHaveValue('77');
});

test('virtual rows count the titles and keep the view while a group closes', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '760px' });
  await page.evaluate(() => window.view({ virtualized: true, rowGrouping: { columnIds: ['team', 'client'], aggregates: { amount: 'average' } } }));
  await expect(page.locator('table')).toHaveAttribute('aria-rowcount', String(2 + 90 + 3 + 12));
  await expect(page.locator('tbody tr[data-index="1"]')).toHaveAttribute('aria-rowindex', '4');
  const scroll = page.locator('.idsDataGrid-scroll');
  await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect(page.locator('tr[data-index="104"]')).toBeInViewport();
  const last = page.locator('[data-grid-group-toggle]').last();
  await last.click();
  await expect(last).toHaveAttribute('aria-expanded', 'false');
  await expect(last).toBeInViewport();
  expect(errors).toEqual([]);
});

test('cards keep the titles, the subtotals and the buttons @mobile', async ({ page }) => {
  await mountPackage(page, source, { width: '288px' });
  await page.evaluate(() => window.view({ cardBreakpoint: 600, maxHeight: undefined }));
  const title = page.locator('.idsDataGrid-cardGroup').first();
  await expect(title).toContainText('30건');
  await expect(title.locator('dd')).toHaveText('1395');
  await toggle(page, '영업부').click();
  await expect(page.locator('.idsDataGrid-card')).toHaveCount(60);
});
