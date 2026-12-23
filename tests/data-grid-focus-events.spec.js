const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #178: the grid reports one onFocus and one onBlur per visit, although editing, deleting a row
// and resetting criteria replace the focused element. id and data-* reach the outer element.
const source = `
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, width: 240, filter: 'select', filterOptions: [{value: '항목 1', label: '항목 1'}], editable: true,
      cell: row => <>{row.name} <button type="button" onClick={() => window.remove(row.id)}>{row.name} 삭제</button></>},
    {id: 'team', header: '팀', accessor: () => '개발', width: 160},
  ];
  window.events = [];
  export default function () {
    const [rows, setRows] = React.useState(Array.from({length: 12}, (_, index) => ({id: String(index + 1), name: '항목 ' + (index + 1)})));
    window.remove = id => setRows(current => current.filter(row => row.id !== id));
    return <>
      <button type="button">앞 버튼</button>
      <ui.DataGrid id="requests" data-testid="request-grid" data-density="custom" label="요청 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
        defaultPageSize={5} onCellEdit={({rowId, value}) => setRows(current => current.map(row => row.id === rowId ? {...row, name: value} : row))}
        onFocus={() => window.events.push('focus')} onBlur={() => window.events.push('blur')} />
      <button type="button">뒤 버튼</button>
    </>;
  }
`;
const events = page => page.evaluate(() => window.events.splice(0));
const inGrid = page => page.evaluate(() => !!document.activeElement.closest('#requests'));

test('a visit reports one focus and one blur across editing, popups and removed controls', async ({ page }) => {
  const errors = await mountPackage(page, source, {strict: true});
  const grid = page.locator('#requests');
  await expect(grid).toHaveAttribute('data-testid', 'request-grid');
  await expect(grid, 'attributes the grid manages win').toHaveAttribute('data-density', 'default');
  await expect(grid).toHaveClass(/idsDataGrid-root/);

  await page.getByRole('button', {name: '앞 버튼'}).focus();
  await page.keyboard.press('Tab');
  expect(await events(page)).toEqual(['focus']);

  // Opening and saving an editor each replace the focused element.
  await page.getByRole('button', {name: '항목 2 이름 편집'}).press('Enter');
  await expect(page.getByRole('textbox', {name: '이름', exact: true})).toBeFocused();
  await page.keyboard.type('수정한 항목');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', {name: '수정한 항목 이름 편집'})).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', {name: '수정한 항목 이름 편집'})).toBeFocused();

  // The column popover and select lists belong to the grid.
  await page.getByRole('button', {name: '표시 열'}).press('Enter');
  await page.getByRole('checkbox', {name: '팀'}).press('Space');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', {name: '이름 필터'}).click();
  await page.getByRole('option', {name: '항목 1', exact: true}).click();
  await page.getByRole('button', {name: '필터 초기화'}).press('Enter');
  await expect.poll(() => inGrid(page)).toBe(true);

  // Deleting a row removes the pressed button; the grid keeps the focus.
  await page.getByRole('button', {name: '항목 3 삭제'}).press('Enter');
  await expect.poll(() => inGrid(page)).toBe(true);
  expect(await events(page), 'moving inside does not leave').toEqual([]);

  await page.getByRole('button', {name: '뒤 버튼'}).focus();
  expect(await events(page)).toEqual(['blur']);
  await page.getByRole('searchbox').focus();
  await page.getByRole('button', {name: '앞 버튼'}).focus();
  expect(await events(page), 'the next visit is reported again').toEqual(['focus', 'blur']);
  expect(errors).toEqual([]);
});
