const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const rows = [{ id: '1', name: '펌프', amount: '1,250,000', rate: '12.5', memo: '정상' }, { id: '2', name: '밸브', amount: '98,000', rate: '3.0', memo: '점검' }];
  const columns = [
    { id: 'name', header: '설비', accessor: row => row.name },
    { id: 'amount', header: '금액', align: 'end', accessor: row => row.amount },
    { id: 'rate', header: '비율', align: 'end', accessor: row => row.rate, editable: row => row.id === '1' },
    { id: 'memo', header: '상태', align: 'center', accessor: row => row.memo },
  ];
  export default () => <div dir={window.dir ?? 'ltr'} style={{ width: 760 }}>
    <ui.DataGrid label="설비" rows={rows} columns={columns} getRowId={row => row.id} onCellEdit={() => {}} />
  </div>;
`;

/** Where the text of each column begins and ends, in the header and in every row. */
const edges = page => page.locator('.idsDataGrid-table').evaluate(table => {
  const text = element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { left, right } = range.getBoundingClientRect();
    return { start: Math.round(left), end: Math.round(right), center: Math.round((left + right) / 2) };
  };
  return [...table.querySelectorAll('thead .idsDataGrid-sort > span:first-child')].map((label, index) => ({
    header: text(label),
    values: [...table.querySelectorAll(`tbody tr > :nth-child(${index + 1}) .idsDataGrid-cellContent > span`)].map(text),
  }));
});

for (const direction of ['ltr', 'rtl']) {
  test(`sortable headers line up with their values before and after sorting (${direction})`, async ({ page }) => {
    await page.addInitScript(value => { window.dir = value; }, direction);
    const errors = await mountPackage(page, source);
    // Text ends at the right edge of a cell in left-to-right pages and at the left edge otherwise.
    const [start, end] = direction === 'ltr' ? ['start', 'end'] : ['end', 'start'];
    const before = await edges(page);
    const check = columns => {
      const edge = [start, end, end, 'center'];
      columns.forEach(({ header, values }, index) => {
        for (const value of values) expect(Math.abs(value[edge[index]] - header[edge[index]]), `${index} ${edge[index]}`).toBeLessThanOrEqual(1);
      });
    };
    check(before);
    for (const name of ['설비', '금액', '비율', '상태']) {
      await page.getByRole('button', { name }).first().click();
      const sorted = await edges(page);
      check(sorted);
      expect(sorted.map(column => column.header)).toEqual(before.map(column => column.header));
    }
    expect(errors).toEqual([]);
  });
}
