const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #341: totals stay under their columns, whatever happens to the columns and the rows.
const source = `
  const rows = Array.from({ length: 120 }, (_, index) => ({ id: String(index), name: '거래 ' + index, ledger: 100, paid: index % 2 ? 100 : 90 }));
  const money = (id, header) => ({ id, header, accessor: row => row[id], align: 'end', width: 160, numberOptions: { grouping: true }, editable: true, editor: 'number' });
  const columns = [{ id: 'name', header: '거래', accessor: row => row.name, width: 200, filter: 'text' }, { id: 'memo', header: '메모', accessor: () => '', width: 200 }, money('ledger', '원장'), money('paid', '입금')];
  const summaryRows = [{ id: 'sum', label: '합계', aggregates: { ledger: 'sum', paid: 'sum' } }];
  export default function Test() {
    const [props, set] = React.useState({});
    window.view = set;
    return <ui.DataGrid label="대사" rows={rows} getRowId={row => row.id} getRowLabel={row => row.name} selectable pagination={false} maxHeight={360} summaryRows={summaryRows} stickySummary onCellEdit={() => {}} {...props} columns={columns.map(column => ({ ...column, pinned: props.pins?.[column.id] }))} />;
  }
`;
const aligned = page => page.evaluate(() => {
  const box = element => element.getBoundingClientRect();
  const headers = [...document.querySelectorAll('thead tr:first-child > th')], cells = [...document.querySelectorAll('tfoot tr:first-child > *')];
  let column = 0;
  return cells.flatMap(cell => {
    const first = headers[column], last = headers[column += cell.colSpan, column - 1];
    return Math.abs(box(first).left - box(cell).left) <= 1 && Math.abs(box(last).right - box(cell).right) <= 1 ? [] : [cell.textContent];
  });
});
const total = page => page.locator('tfoot tr').first().locator('td').evaluateAll(cells => cells.map(cell => cell.innerText.trim()).filter(Boolean));

test('totals follow resizing, order, hiding, both pinned edges and scrolling @theme', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '560px' });
  expect(await total(page)).toEqual(['12,000', '11,400']);
  for (const view of [{}, { columnWidths: { ledger: 240 } }, { columnOrder: ['name', 'paid', 'memo', 'ledger'] }, { hiddenColumnIds: ['memo'] }, { pins: { name: 'start', paid: 'end' } }]) {
    await page.evaluate(next => window.view(next), view);
    for (const left of [0, 90, 9999]) {
      await page.locator('.idsDataGrid-scroll').evaluate((element, offset) => { element.scrollLeft = offset; }, left);
      expect(await aligned(page), `${JSON.stringify(view)} at ${left}`).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

test('a pinned summary covers neither the last row nor the edited cell', async ({ page }) => {
  await mountPackage(page, source, { width: '960px' });
  const summary = page.locator('tfoot'), scroll = page.locator('.idsDataGrid-scroll');
  const bottom = async () => (await summary.boundingBox()).y;
  const box = await scroll.boundingBox();
  expect(Math.abs((await summary.boundingBox()).y + (await summary.boundingBox()).height - box.y - box.height)).toBeLessThanOrEqual(2);
  await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  const last = await page.locator('tbody tr').last().boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(await bottom() + 1);

  await scroll.evaluate(element => { element.scrollTop = 0; });
  await page.getByRole('button', { name: '거래 0 입금 편집' }).focus();
  for (let index = 0; index < 24; index += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => { const { top, bottom } = document.activeElement.getBoundingClientRect(); return [top, bottom]; });
    expect(focused[1], `after ${index + 1} Tab`).toBeLessThanOrEqual(await bottom() + 1);
  }
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await page.locator('[data-grid-edit]:focus').press('F2');
  const actions = await page.locator('.idsDataGrid-editorControls').boundingBox();
  expect(actions.y + actions.height).toBeLessThanOrEqual(await bottom() + 1);
});

test('scope and values change together with the rows', async ({ page }) => {
  await mountPackage(page, source, { width: '960px' });
  await page.evaluate(() => window.view({ summaryRows: ['page', 'filtered', 'selected'].map(scope => ({ id: scope, label: '합계', scope, aggregates: { ledger: 'sum' } })), pagination: true, pageSize: 20, pageSizeOptions: [20] }));
  const rows = () => page.locator('tfoot tr').evaluateAll(list => list.map(row => row.innerText.replace(/\s+/g, ' ').trim()));
  expect(await rows()).toEqual(['합계 현재 페이지 20건 2,000', '합계 조회 결과 전체 120건 12,000', '합계 선택한 행 0건 — 집계 없음']);
  await page.getByRole('checkbox', { name: '거래 3 선택' }).check();
  await page.getByRole('textbox', { name: '거래 필터' }).fill('거래 11');
  await expect.poll(rows).toEqual(['합계 현재 페이지 11건 1,100', '합계 조회 결과 전체 11건 1,100', '합계 선택한 행 1건 100']);
  await page.getByRole('textbox', { name: '거래 필터' }).fill('없는 거래');
  await expect(page.locator('tfoot')).toHaveCount(0);
});

test('virtual rows and an unpinned summary end with the last row', async ({ page }) => {
  await mountPackage(page, source, { width: '960px' });
  for (const stickySummary of [true, false]) {
    await page.evaluate(sticky => window.view({ virtualized: true, stickySummary: sticky }), stickySummary);
    const scroll = page.locator('.idsDataGrid-scroll');
    await scroll.evaluate(element => { element.scrollTop = 0; });
    if (stickySummary) await expect(page.locator('tfoot')).toBeInViewport(); else await expect(page.locator('tfoot')).not.toBeInViewport();
    await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
    await expect(page.locator('tr[data-index="119"]')).toBeInViewport();
    await expect.poll(() => page.evaluate(() => {
      const scroll = document.querySelector('.idsDataGrid-scroll'), last = document.querySelector('tr[data-index="119"]').getBoundingClientRect(), foot = document.querySelector('tfoot').getBoundingClientRect();
      return Math.abs(foot.top - last.bottom) <= 1 && Math.abs(scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop) <= 1;
    })).toBe(true);
    await expect(page.locator('table')).toHaveAttribute('aria-rowcount', '123');
    await expect(page.locator('tfoot tr')).toHaveAttribute('aria-rowindex', '123');
  }
});

test('narrow cards list the totals by name @mobile', async ({ page }) => {
  await mountPackage(page, source, { width: '288px' });
  await page.evaluate(() => window.view({ cardBreakpoint: 600 }));
  const summary = page.getByRole('group', { name: '합계 조회 결과 전체 120건' });
  await expect(summary.locator('dt')).toHaveText(['원장', '입금']);
  await expect(summary.locator('dd')).toHaveText(['12,000', '11,400']);
});
