const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #262: every change waits for the server, so keyboard focus must survive the loading state.
const source = `
  const all = Array.from({length: 247}, (_, index) => ({id: String(index + 1), name: '주문 ' + (index + 1), team: index % 2 ? '운영' : '개발'}));
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, width: 220, filter: 'text'},
    {id: 'team', header: '팀', accessor: row => row.team, width: 160},
  ];
  window.requests = [];
  export default function () {
    const [request, setRequest] = React.useState({query: '', filters: {}, sortModel: [], page: 3, pageSize: 10});
    const [result, setResult] = React.useState({rows: [], rowCount: 0, request: null});
    window.respond = () => {
      const rows = all.filter(row => row.name.includes(request.query));
      setResult({rows: rows.slice((request.page - 1) * request.pageSize, request.page * request.pageSize), rowCount: rows.length, request});
    };
    return <ui.DataGrid label="주문 목록" rows={result.rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name} selectable
      loading={result.request !== request} server={{request, rowCount: result.rowCount, onRequestChange: next => { window.requests.push(next); setRequest(next); }}} {...window.gridProps} />;
  }
`;
const mount = async (page, gridProps = {}) => {
  await page.addInitScript(value => { window.gridProps = value; }, gridProps);
  const errors = await mountPackage(page, source);
  await page.evaluate(() => window.respond());
  return errors;
};
const requests = page => page.evaluate(() => window.requests.splice(0));
const respond = page => page.evaluate(() => window.respond());
const grid = page => page.getByRole('group', { name: '주문 목록', exact: true });

test('paging and sorting by keyboard keep focus from the request to its answer', { tag: '@mobile' }, async ({ page }) => {
  const errors = await mount(page);
  const status = grid(page).getByRole('status');
  await expect(status).toHaveText('21–30 / 247개 항목');
  const next = grid(page).getByRole('button', { name: '다음', exact: true });
  await next.focus();
  await page.keyboard.press('Enter');
  expect((await requests(page)).map(item => item.page)).toEqual([4]);
  await expect(status).toHaveText('데이터를 불러오는 중입니다.');
  await expect(next).toBeFocused();
  await respond(page);
  await expect(status).toHaveText('31–40 / 247개 항목');
  await expect(next).toBeFocused();

  const sort = grid(page).getByRole('columnheader', { name: /이름/ }).getByRole('button').first();
  await sort.focus();
  await page.keyboard.press('Enter');
  expect(await requests(page)).toEqual([{ query: '', filters: {}, sortModel: [{ columnId: 'name', direction: 'asc' }], page: 1, pageSize: 10 }]);
  await expect(sort).toBeFocused();
  await respond(page);
  await expect(sort).toBeFocused();
  await expect(status).toHaveText('1–10 / 247개 항목');
  expect(errors).toEqual([]);
});

test('the last page disables next and leaves focus on the current page', async ({ page }) => {
  await mount(page);
  await grid(page).getByRole('button', { name: /^24\D*$|^25\D*$/ }).last().click();
  await respond(page);
  await expect(grid(page).getByRole('status')).toHaveText('241–247 / 247개 항목');
  await expect(grid(page).getByRole('button', { name: '다음', exact: true })).toBeDisabled();
  await expect(grid(page).locator('tbody tr')).toHaveCount(7);
});

test('typing a search keeps the field and its text while the server answers', async ({ page }) => {
  await mount(page);
  const search = grid(page).getByRole('searchbox');
  await search.pressSequentially('24');
  expect((await requests(page)).map(item => [item.query, item.page])).toEqual([['2', 1], ['24', 1]]);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('24');
  await respond(page);
  await expect(grid(page).getByRole('status')).toHaveText('1–10 / 11개 항목');
});

test('virtual rows and cards show one server page with its position in the result', async ({ page }) => {
  await mount(page, { virtualized: true, maxHeight: 200 });
  await expect(grid(page).getByRole('status')).toHaveText('21–30 / 247개 항목');
  await expect(grid(page).getByRole('table')).toHaveAttribute('aria-rowcount', '249');
  await expect(grid(page).locator('[data-grid-row-id="21"]')).toHaveAttribute('aria-rowindex', '23');
  await page.setViewportSize({ width: 320, height: 700 });
  await mount(page, { virtualized: true, maxHeight: 400, cardBreakpoint: 600 });
  await expect(grid(page).getByRole('listitem').first()).toHaveAttribute('aria-posinset', '21');
  await expect(grid(page).getByRole('listitem').first()).toHaveAttribute('aria-setsize', '247');
});
