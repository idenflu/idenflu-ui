const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #164: another page or criteria start at the first row. Only the vertical position of the
// table moves, so the pinned columns, the pressed button and the document stay where they are.
const source = `
  const all = Array.from({length: 160}, (_, index) => ({id: String(index + 1), name: '항목 ' + (index + 1), team: index % 2 ? '디자인' : '개발', amount: index}));
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, width: 200, pinned: 'start', filter: 'text'},
    {id: 'team', header: '팀', accessor: row => row.team, width: 400, filter: 'select', filterOptions: ['디자인', '개발'].map(value => ({value, label: value}))},
    {id: 'amount', header: '금액', accessor: row => row.amount, width: 400},
    {id: 'note', header: '메모', accessor: () => '메모', width: 400},
  ];
  export default function () {
    const [rows, setRows] = React.useState(all);
    window.update = () => setRows(current => current.map(row => ({...row, amount: row.amount + 1})));
    window.append = () => setRows(current => [...current, {id: 'new', name: '새 항목', team: '개발', amount: 0}]);
    return <div style={{paddingBlock: 600}}>
      <ui.DataGrid label="요청 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
        defaultPageSize={50} pageSizeOptions={[50, 80]} {...window.gridProps} />
    </div>;
  }
`;
const scroller = page => page.locator('.idsDataGrid-scroll');
const position = page => scroller(page).evaluate(element => ({top: Math.round(element.scrollTop), left: Math.round(element.scrollLeft)}));
/** First row below the sticky header rows. */
const firstRow = page => scroller(page).evaluate(element => {
  const top = Math.max(...[...element.querySelectorAll('thead :is(th, td)')].map(cell => cell.getBoundingClientRect().bottom));
  return [...element.querySelectorAll('tbody tr[data-grid-row-id]')].find(row => row.getBoundingClientRect().bottom > top + 1)?.dataset.gridRowId;
});
async function scrollDown(page) {
  await scroller(page).evaluate(element => { element.scrollTop = element.scrollHeight; element.scrollLeft = 150; });
  await page.waitForTimeout(200);
  expect((await position(page)).top).toBeGreaterThan(500);
}
/** Controls outside the table must also leave its horizontal position alone. */
async function expectTop(page, row, {left = true} = {}) {
  await expect.poll(async () => (await position(page)).top).toBe(0);
  if (left) expect((await position(page)).left).toBe(150);
  expect(await firstRow(page)).toBe(row);
}
async function choose(page, field, option) {
  await page.getByRole('combobox', {name: field}).click();
  await page.getByRole('option', {name: option, exact: true}).click();
}

for (const virtualized of [false, true]) {
  test(`${virtualized ? 'virtual' : 'ordinary'} pages and criteria start at the first row`, {tag: '@mobile'}, async ({ page }) => {
    await page.addInitScript(value => { window.gridProps = value; }, {maxHeight: 420, ...(virtualized && {virtualized: true, pagination: true})});
    const errors = await mountPackage(page, source, {css: '#root { max-width: 720px; }'});
    const next = page.getByRole('button', {name: '다음', exact: true});
    const documentTop = () => page.evaluate(() => document.scrollingElement.scrollTop);

    await scrollDown(page);
    await next.scrollIntoViewIfNeeded();
    await next.focus();
    const before = await documentTop();
    await page.keyboard.press('Enter');
    await expectTop(page, '51');
    await expect(next).toBeFocused();
    expect(await documentTop()).toBe(before);

    await scrollDown(page);
    await choose(page, /^페이지당 행 수/, '80개');
    await expectTop(page, '1');
    await scrollDown(page);
    await page.getByRole('button', {name: '금액', exact: true}).click();
    await expectTop(page, '1', {left: false});
    await scrollDown(page);
    await page.getByRole('textbox', {name: '이름 필터'}).fill('항목');
    await expectTop(page, '1', {left: false});
    await scrollDown(page);
    await choose(page, /^팀 필터/, '디자인');
    await expectTop(page, '2', {left: false});
    await scrollDown(page);
    await page.getByRole('searchbox').fill('항목');
    await expectTop(page, '2');
    expect(errors).toEqual([]);
  });
}

test('updated and added rows keep the position of the current page', async ({ page }) => {
  await page.addInitScript(() => { window.gridProps = {maxHeight: 420, pagination: false}; });
  await mountPackage(page, source, {css: '#root { max-width: 720px; }'});
  await scroller(page).evaluate(element => { element.scrollTop = 3000; element.scrollLeft = 150; });
  await page.waitForTimeout(100);
  const row = await firstRow(page);
  for (const change of ['update', 'append']) {
    await page.evaluate(name => window[name](), change);
    await page.waitForTimeout(100);
    expect(await position(page)).toEqual({top: 3000, left: 150});
    expect(await firstRow(page)).toBe(row);
  }
});

test('a table without maxHeight leaves the document scroll alone', async ({ page }) => {
  await mountPackage(page, source, {css: '#root { max-width: 720px; }'});
  const next = page.getByRole('button', {name: '다음', exact: true});
  await next.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => document.scrollingElement.scrollTop);
  expect(before).toBeGreaterThan(600);
  await next.click();
  await expect(page.locator('tr[data-grid-row-id="51"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.scrollingElement.scrollTop)).toBe(before);
  await expect(next).toBeFocused();
});
