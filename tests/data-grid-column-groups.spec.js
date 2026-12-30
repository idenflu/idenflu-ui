const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #340: titles above related columns.
const source = `
  const rows = Array.from({ length: 30 }, (_, index) => ({ id: String(index), team: '부서 ' + index, planCount: index, planAmount: index * 100, doneCount: index, doneAmount: index * 90 }));
  const number = (id, header) => ({ id, header, accessor: row => row[id], align: 'end', width: 140, filter: 'number' });
  const columns = [{ id: 'team', header: '부서', accessor: row => row.team, width: 160, filter: 'text' }, number('planCount', '수량'), number('planAmount', '금액'), number('doneCount', '수량'), number('doneAmount', '금액')];
  const columnGroups = [{ id: 'plan', header: '계획', children: ['planCount', 'planAmount'] }, { id: 'done', header: '실적', children: ['doneCount', 'doneAmount'] }];
  export default function Test() {
    const [props, set] = React.useState({});
    window.view = set;
    return <ui.DataGrid label="월별 정산" rows={rows} getRowId={row => row.id} columnGroups={columnGroups} selectable reorderable pageSize={30} pageSizeOptions={[30]} maxHeight={360} {...props} columns={columns.map(column => ({ ...column, pinned: props.pins?.[column.id] }))} />;
  }
`;
const headers = page => page.evaluate(() => {
  const box = element => element.getBoundingClientRect(), near = (a, b) => Math.abs(a - b) <= 1;
  const leaves = [...document.querySelectorAll('thead [data-grid-column]')], groups = [...document.querySelectorAll('thead [data-grid-column-group]')];
  const inside = groups.map(group => leaves.filter(leaf => box(leaf).left >= box(group).left - 1 && box(leaf).right <= box(group).right + 1 && box(leaf).top >= box(group).bottom - 1).map(leaf => leaf.dataset.gridColumn));
  const wrong = groups.filter((group, index) => !near(inside[index].reduce((sum, id) => sum + box(leaves.find(leaf => leaf.dataset.gridColumn === id)).width, 0), box(group).width)).length;
  const row = document.querySelector('tbody tr'), body = leaves.filter(leaf => !near(box(row.querySelector(`[data-grid-column-id="${leaf.dataset.gridColumn}"]`).closest('td')).left, box(leaf).left)).length;
  return { groups: groups.map((group, index) => `${group.innerText.trim()}: ${inside[index].join(' ')}`), wrong, body };
});

test('titles cover their own columns after hiding, moving and pinning @theme', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '960px' });
  expect(await headers(page)).toEqual({ groups: ['계획: planCount planAmount', '실적: doneCount doneAmount'], wrong: 0, body: 0 });
  for (const [view, groups] of [
    [{ hiddenColumnIds: ['planCount'] }, ['계획: planAmount', '실적: doneCount doneAmount']],
    [{ hiddenColumnIds: ['planCount', 'planAmount'] }, ['실적: doneCount doneAmount']],
    [{ columnOrder: ['team', 'planCount', 'doneCount', 'planAmount', 'doneAmount'] }, ['계획: planCount', '실적: doneCount', '계획: planAmount', '실적: doneAmount']],
    [{ pins: { planCount: 'start', doneAmount: 'end' } }, ['계획: planCount', '계획: planAmount', '실적: doneCount', '실적: doneAmount']],
  ]) {
    await page.evaluate(next => window.view(next), view);
    expect(await headers(page)).toEqual({ groups, wrong: 0, body: 0 });
  }
  await page.evaluate(() => window.view({ hiddenColumnIds: ['planCount', 'planAmount', 'doneCount', 'doneAmount'] }));
  await expect(page.locator('thead tr')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('every header row and the filters stay above the rows without overlapping', async ({ page }) => {
  await mountPackage(page, source, { width: '700px' });
  const scroll = page.locator('.idsDataGrid-scroll');
  await scroll.evaluate(element => { element.scrollTop = 300; element.scrollLeft = 60; });
  const rows = await page.evaluate(() => {
    const top = document.querySelector('.idsDataGrid-scroll').getBoundingClientRect().top + 1;
    const cells = ['[data-grid-column-group="plan"]', '[data-grid-column="planCount"]', '.idsDataGrid-filterRow [data-grid-column-id="planCount"]', '[data-grid-column="team"]'].map(selector => document.querySelector(`thead ${selector}`).getBoundingClientRect());
    return cells.map(cell => [Math.round(cell.top - top), Math.round(cell.bottom - top)]);
  });
  expect(rows[0][0]).toBe(0);
  expect(rows[1][0]).toBe(rows[0][1]);
  expect(rows[2][0]).toBe(rows[1][1]);
  expect(rows[3]).toEqual([0, rows[1][1]]);
  // The point just below the header shows a row, and every point above it the header.
  const covered = await page.evaluate(bottom => {
    const box = document.querySelector('.idsDataGrid-scroll').getBoundingClientRect();
    return [4, bottom / 2, bottom - 4, bottom + 6].map(offset => document.elementFromPoint(box.left + 300, box.top + 1 + offset).closest('thead, tbody').tagName);
  }, rows[2][1]);
  expect(covered).toEqual(['THEAD', 'THEAD', 'THEAD', 'TBODY']);
});

test('columns of the same name are sorted and resized by their full name', async ({ page }) => {
  await mountPackage(page, source, { width: '960px' });
  await page.getByRole('button', { name: '실적 수량', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-grid-column="doneCount"]')).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.locator('[data-grid-column="planCount"]')).toHaveAttribute('aria-sort', 'none');
  await page.getByRole('separator', { name: '실적 수량 열 너비' }).press('ArrowRight');
  expect(Math.round((await page.locator('[data-grid-column="doneCount"]').boundingBox()).width)).toBe(150);
  expect(await headers(page)).toMatchObject({ wrong: 0, body: 0 });
  await page.getByRole('button', { name: '실적 수량 열 이동' }).press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  expect((await headers(page)).groups).toEqual(['계획: planCount planAmount', '실적: doneAmount doneCount']);
});

test('cards and narrow tables tell the columns apart @mobile', async ({ page }) => {
  await mountPackage(page, source, { width: '288px' });
  await expect(page.locator('thead [data-grid-column-group]')).toHaveCount(2);
  expect(await headers(page)).toMatchObject({ wrong: 0, body: 0 });
  await page.evaluate(() => window.view({ cardBreakpoint: 600 }));
  await expect(page.locator('.idsDataGrid-card').first().locator('dt')).toHaveText(['계획 수량', '계획 금액', '실적 수량', '실적 금액']);
});
