const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// Exercise the shared row and column coordinates together. An item outside the
// window still belongs to its group and contributes to the selected total.
const example = `
  const rows = Array.from({ length: 120 }, (_, i) => ({
    id: String(i), team: i % 2 ? '개발' : '영업', city: i < 4 ? '서울' : '인천', amount: i + 1,
  }));
  const weeks = Array.from({ length: 50 }, (_, i) => ({
    id: 'w' + i, header: (i + 1) + '주', accessor: row => row.amount + i, width: 128,
  }));
  const columns = [
    { id:'team', header:'부서', accessor: row => row.team, pinned:'start', width:176 },
    { id:'city', header:'지역', accessor: row => row.city, width:124, rowSpan:true },
    ...weeks,
    { id:'amount', header:'금액', accessor: row => row.amount, pinned:'end', width:144 },
  ];
  const aggregates = { amount:'sum' };
  export default () => <ui.DataGrid label="정산" rows={rows} columns={columns} getRowId={row => row.id}
    columnGroups={[{ id:'actual', header:'실적', children:weeks.map(w => w.id) }]}
    rowGrouping={{ columnIds:['team'], aggregates }} columnMenu
    summaryRows={[{ id:'selection', label:'선택 합계', scope:'selected', aggregates }]}
    classNames={{scroll:"invoice-scroll"}} selectable defaultSelectedRowIds={['0', '2']} stickySummary
    maxHeight={480} virtualized virtualizedColumns pagination={false} />;
`;

test('a collapsed group keeps its selection and sticky total across a virtual column window @theme', async ({page}, info) => {
  const errors = await mountPackage(page, example, {width:'1000px', strict:true});
  await page.locator('html').evaluate((node, theme) => { node.dataset.theme = theme; }, info.project.use.colorScheme);
  const table = page.getByRole('table', {name:'정산'});
  const toggle = table.getByRole('button', {name:'영업', exact:true});
  const total = table.locator('tfoot td').last();
  await expect(table).toHaveAttribute('aria-colcount', '54');
  await expect(table.locator('tbody td[rowspan="2"]').first()).toHaveText('서울');
  await expect(total).toHaveText('4');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toBeFocused();
  await expect(total).toHaveText('4');
  const viewport = page.locator('.invoice-scroll');
  // Focus can keep the first and last tabbable columns alive. Check a middle
  // column entering and leaving the window instead.
  const middle = table.locator('thead th[aria-colindex="28"]');
  await expect(middle).toHaveCount(0);
  await viewport.evaluate(node => { node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2; });
  await expect(middle).toContainText('25주');
  await viewport.evaluate(node => { node.scrollLeft = node.scrollWidth; });
  await expect.poll(() => viewport.evaluate(node => node.scrollWidth - node.clientWidth - node.scrollLeft)).toBeLessThan(2);
  await expect(table.locator('thead th[aria-colindex="53"]')).toContainText('50주');
  await expect(middle).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(table.locator('tbody tr[data-selected="true"]')).toHaveCount(2);
  await expect(total).toHaveText('4');
  const x = async locator => (await locator.boundingBox()).x;
  expect(Math.abs(await x(total) - await x(table.locator('thead th[aria-colindex="54"]')))).toBeLessThan(1);
  expect(errors).toEqual([]);
});
