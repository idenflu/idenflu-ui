const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const rows = [-1, 0, 1200, 1200.0000001, 1500].map(amount => ({ amount }));
  const columns = [{
    id: 'amount', header: '금액', filter: 'number', filterGrouping: true,
    accessor: row => row.amount, width: 220, card: 'title',
  }];
  export default function Example() {
    const [filters, setFilters] = React.useState({});
    return <>
      <ui.DataGrid label="거래" rows={rows} columns={columns} cardBreakpoint={600}
        getRowId={row => String(row.amount)} filters={filters} onFiltersChange={setFilters} />
      <output>{JSON.stringify(filters)}</output>
      <button onClick={() => setFilters({})}>조건 비우기</button>
    </>;
  }
`;

test('numeric ranges filter immediately and keep draft punctuation out of filter values', { tag: ['@theme', '@mobile'] }, async ({page}) => {
  await mountPackage(page, source);
  const min = page.getByRole('spinbutton', {name: '금액 최솟값'});
  const max = page.getByRole('spinbutton', {name: '금액 최댓값'});
  if (!await min.isVisible()) await page.getByRole('button', {name:'컬럼 필터', exact:true}).click();
  await expect(min).toHaveAttribute('inputmode', 'decimal');
  await expect(page.locator('.idsDataGrid-numberFilter .idsNumberField-step')).toHaveCount(0);
  const state = page.locator('output');
  await min.pressSequentially('1200.00');
  await expect(min).toHaveValue('1,200.00');
  await expect(state).toContainText('"min":"1200"');
  await min.pressSequentially('00001');
  await expect(state).toContainText('"min":"1200.0000001"');
  await expect(min).toBeFocused();
  await max.fill('1400');
  await expect(state).toContainText('"max":"1400"');
  await expect(page.getByText('1200.0000001', {exact:true}).first()).toBeVisible();
  await expect(page.getByText('1500', {exact:true})).toHaveCount(0);
  await min.fill('-1');
  await min.press('ArrowUp');
  await expect(state).toContainText('"min":"0"');
  await max.fill('');
  await expect(page.getByText('1500', {exact:true}).first()).toBeVisible();
  await page.getByRole('button', {name:'조건 비우기'}).click();
  await expect(min).toHaveValue('');
  await expect(max).toHaveValue('');
});
