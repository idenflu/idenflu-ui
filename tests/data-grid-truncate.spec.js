const { test, expect } = require('@playwright/test');
const AxeBuilder = require('axe-core');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const long = '지하 기계실 급수 펌프의 진동이 커져 베어링과 커플링을 함께 점검한 뒤 교체 일정을 정합니다';
const source = `
  const long = ${JSON.stringify(long)};
  const rows = Array.from({ length: window.rowCount ?? 2 }, (_, index) => ({ id: String(index + 1), memo: index === 1 ? '이상 없음' : long, link: long, note: long }));
  export default () => {
    const [selected, setSelected] = React.useState([]);
    const [truncate, setTruncate] = React.useState(true);
    window.setTruncate = setTruncate;
    const columns = [
      { id: 'memo', header: '점검 내용', accessor: row => row.memo, width: 200, truncate },
      { id: 'link', header: '작업', accessor: row => row.link, width: 200, truncate, cell: row => <a href="#work">{row.link}</a> },
      { id: 'note', header: '비고', accessor: row => row.note, width: 200, truncate, editable: true },
    ];
    return <><ui.DataGrid label="점검" rows={rows} columns={columns} getRowId={row => row.id} selectable selectedRowIds={selected}
      onSelectedRowIdsChange={setSelected} onCellEdit={() => {}} searchable={false} virtualized={window.rowCount > 2} /><output>{selected.join()}</output></>;
  };
`;
const cell = (page, row, column) => page.locator('tbody tr[data-grid-row-id]').nth(row).locator('td').nth(column + 1);
const value = (page, row, column) => cell(page, row, column).locator('.idsDataGrid-truncatedValue');
const bubble = page => page.locator('.idsDataGrid-fullValue');

test('a truncated column keeps one line and the default column wraps', async ({ page }) => {
  await mountPackage(page, source, { width: '760px' });
  const height = () => cell(page, 0, 0).evaluate(element => element.getBoundingClientRect().height);
  const single = await height();
  expect(await cell(page, 0, 0).textContent()).toBe(long);
  await page.evaluate(() => window.setTruncate(false));
  await expect(value(page, 0, 0)).toHaveCount(0);
  expect(await height()).toBeGreaterThan(single + 30);
  await expect(cell(page, 0, 0).locator('[tabindex]')).toHaveCount(0);
});

test('the pointer shows the whole value of a cut cell only', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '760px' });
  await value(page, 1, 0).hover();
  await page.waitForTimeout(500);
  await expect(bubble(page)).toHaveCount(0);

  await value(page, 0, 0).hover();
  await expect(bubble(page)).toHaveText(long);
  const box = await bubble(page).boundingBox(), anchor = await value(page, 0, 0).boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(anchor.y);
  // The bubble stays while the pointer moves onto it, and pressing it does not select the row.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(bubble(page)).toBeVisible();
  await expect(page.locator('output')).toHaveText('');
  await page.keyboard.press('Escape');
  await expect(bubble(page)).toHaveCount(0);

  await value(page, 0, 0).hover();
  await page.mouse.move(0, 0);
  await value(page, 0, 0).hover();
  await expect(bubble(page)).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(bubble(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Tab reaches cut values once and shows them', async ({ page, browserName }) => {
  await mountPackage(page, source, { width: '760px' });
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await expect(value(page, 0, 0)).toHaveAttribute('tabindex', '0');
  // A value that fits needs no stop. A link or an edit button in the cell takes its place.
  for (const [row, column] of [[1, 0], [0, 1], [0, 2]]) await expect(value(page, row, column)).not.toHaveAttribute('tabindex', /.*/);

  await cell(page, 0, -1).getByRole('checkbox').focus();
  await page.keyboard.press(tab);
  await expect(value(page, 0, 0)).toBeFocused();
  await expect(bubble(page)).toHaveText(long);
  await page.keyboard.press(tab);
  await expect(cell(page, 0, 1).getByRole('link')).toBeFocused();
  await expect(bubble(page)).toHaveCount(1);
  await expect(cell(page, 0, 1).locator('.idsDataGrid-fullValue')).toBeVisible();
  await page.keyboard.press(tab);
  await expect(cell(page, 0, 2).getByRole('button')).toBeFocused();
  await expect(cell(page, 0, 2).locator('.idsDataGrid-fullValue')).toBeVisible();
  await page.keyboard.press(tab);
  await expect(cell(page, 1, -1).getByRole('checkbox')).toBeFocused();
  await expect(bubble(page)).toHaveCount(0);
  await page.keyboard.press(tab);
  await expect(cell(page, 1, 1).getByRole('link')).toBeFocused();
});

test('widening the column removes the Tab stop of a value that fits', async ({ page }) => {
  await mountPackage(page, source, { width: '760px' });
  await expect(value(page, 0, 0)).toHaveAttribute('tabindex', '0');
  const edge = page.getByRole('separator', { name: '점검 내용', exact: false });
  await edge.focus();
  await page.keyboard.press('End');
  await expect(value(page, 0, 0)).not.toHaveAttribute('tabindex', /.*/);
  await page.keyboard.press('Home');
  await expect(value(page, 0, 0)).toHaveAttribute('tabindex', '0');
});

test('rendered rows of a virtual grid behave the same and pass axe', async ({ page }) => {
  await page.addInitScript(() => { window.rowCount = 500; });
  const errors = await mountPackage(page, source, { width: '760px', strict: true });
  await page.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollTop = 6000; });
  await expect(page.locator('tbody tr[data-grid-row-id="1"]')).toHaveCount(0);
  await value(page, 10, 0).hover();
  await expect(bubble(page)).toHaveText(long);
  await page.addScriptTag({ content: AxeBuilder.source });
  const violations = await page.evaluate(async () => (await window.axe.run('.idsDataGrid-root')).violations.map(item => item.id));
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
});
