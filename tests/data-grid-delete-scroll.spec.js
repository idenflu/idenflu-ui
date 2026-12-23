const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #153: deleting rows of a virtualized grid keeps the rows being read in place. Only the
// criteria, the page and scrollResetKey return to the top.
const source = `
  const all = Array.from({length: 1000}, (_, index) => ({id: String(index + 1), name: '항목 ' + (index + 1),
    note: index % 7 === 0 ? '여러 줄로 표시하는 설명입니다. 행 높이가 서로 다른 목록에서도 보던 위치를 유지합니다.' : '메모'}));
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, width: 160, pinned: 'start'},
    {id: 'note', header: '설명', accessor: row => row.note, width: 200},
    {id: 'action', header: '작업', accessor: () => '', width: 120, sortable: false, cell: row => <ui.Button onClick={() => window.remove([row.id])}>삭제</ui.Button>},
  ];
  export default function () {
    const [rows, setRows] = React.useState(all);
    const [resetKey, setResetKey] = React.useState(0);
    window.remove = ids => setRows(current => current.filter(row => !ids.includes(row.id)));
    window.keep = count => setRows(current => current.slice(0, count));
    window.append = () => setRows(current => [...current, {id: 'new', name: '새 항목', note: '메모'}]);
    window.resetScroll = () => setResetKey(key => key + 1);
    return <ui.DataGrid label="승인 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
      virtualized maxHeight={420} scrollResetKey={resetKey} {...window.gridProps} />;
  }
`;
const scrollerOf = page => page.locator('.idsDataGrid-scroll');
const scrollTop = page => scrollerOf(page).evaluate(element => element.scrollTop);

/** Rows inside the viewport below the sticky header, with their distance from it. */
const visible = page => scrollerOf(page).evaluate(element => {
  const top = element.querySelector('thead th').getBoundingClientRect().bottom;
  const bottom = element.getBoundingClientRect().top + element.clientTop + element.clientHeight;
  return [...element.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => ({id: row.dataset.gridRowId, box: row.getBoundingClientRect()}))
    .filter(({box}) => box.bottom > top + 1 && box.top < bottom - 1).map(({id, box}) => ({id, y: Math.round(box.top - top), end: Math.round(bottom - box.bottom)}));
});
async function scrollTo(page, offset) {
  await scrollerOf(page).evaluate((element, value) => { element.scrollTop = value; }, offset);
  await expect.poll(async () => (await visible(page)).length).toBeGreaterThan(3);
  await page.waitForTimeout(250);
}
const range = (from, to) => Array.from({length: to - from + 1}, (_, index) => String(from + index));

/** Records the largest area below the header that no row covers while frames are painted. */
const watchGaps = page => page.evaluate(() => {
  const element = document.querySelector('.idsDataGrid-scroll');
  window.gap = 0;
  const sample = () => {
    const top = element.querySelector('thead th').getBoundingClientRect().bottom;
    const bottom = element.getBoundingClientRect().top + element.clientTop + element.clientHeight;
    let covered = top;
    for (const row of element.querySelectorAll('tbody tr[data-grid-row-id]')) {
      const box = row.getBoundingClientRect();
      if (box.bottom <= top || box.top >= bottom) continue;
      window.gap = Math.max(window.gap, box.top - covered);
      covered = Math.max(covered, box.bottom);
    }
    window.gap = Math.max(window.gap, bottom - covered);
    window.sampling = requestAnimationFrame(sample);
  };
  sample();
});

for (const paged of [false, true]) {
  test(`deleting visible or offscreen rows keeps the rows being read${paged ? ' on a page' : ''}`, {tag: '@mobile'}, async ({ page }) => {
    await page.addInitScript(value => { window.gridProps = value; }, paged ? {pagination: true, defaultPageSize: 500, pageSizeOptions: [500]} : {});
    const errors = await mountPackage(page, source, {strict: true});
    await scrollTo(page, 14000);
    await watchGaps(page);
    const before = await visible(page);
    const anchor = before[1];
    const place = async id => (await visible(page)).find(row => row.id === id)?.y;

    // Offscreen rows after, right before and far above the ones being read.
    for (const ids of [['1000'], [String(Number(before[0].id) - 1)], range(1, 120)]) {
      await page.evaluate(value => window.remove(value), ids);
      await expect.poll(() => place(anchor.id)).toBeDefined();
      await page.waitForTimeout(250);
      expect(Math.abs(await place(anchor.id) - anchor.y), `row ${anchor.id} after deleting ${ids.length} rows`).toBeLessThanOrEqual(1);
    }
    // A visible row leaves its place to the ones below it; the ones above stay.
    await page.evaluate(id => window.remove([id]), before[2].id);
    await page.waitForTimeout(250);
    expect(Math.abs(await place(anchor.id) - anchor.y)).toBeLessThanOrEqual(1);
    expect(await place(before[3].id)).toBeLessThan(before[3].y);
    // The partly hidden first row and several rows above it at once.
    const next = await visible(page);
    await page.evaluate(ids => window.remove(ids), [next[0].id, '200', '201']);
    await page.waitForTimeout(250);
    expect((await visible(page))[0].id).toBe(next[1].id);
    expect(await page.evaluate(() => window.gap)).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
}

test('deleting rows at the end shows the last remaining row without a blank area', {tag: '@mobile'}, async ({ page }) => {
  await mountPackage(page, source);
  await scrollerOf(page).evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect(page.locator('tr[data-grid-row-id="1000"]')).toBeVisible();
  await page.waitForTimeout(250);
  await scrollerOf(page).evaluate(element => { element.scrollTop = element.scrollHeight; });
  await page.waitForTimeout(250);
  await watchGaps(page);
  await page.evaluate(ids => window.remove(ids), range(961, 1000));
  await expect.poll(async () => (await visible(page)).at(-1)?.id).toBe('960');
  await expect.poll(async () => Math.abs((await visible(page)).at(-1).end)).toBeLessThanOrEqual(1);
  // A much shorter result also ends at its last row instead of the first one.
  await page.evaluate(() => window.keep(100));
  await expect.poll(async () => (await visible(page)).at(-1)?.id).toBe('100');
  await expect.poll(async () => Math.abs((await visible(page)).at(-1).end)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => window.gap)).toBeLessThanOrEqual(2);
  await page.evaluate(() => window.keep(2));
  await expect.poll(async () => (await visible(page)).map(row => row.id)).toEqual(['1', '2']);
});

test('the search, sort and scrollResetKey still return to the first row, and added rows do not', async ({ page }) => {
  await mountPackage(page, source);
  const grid = page.getByRole('group', {name: '승인 목록', exact: true});
  await scrollTo(page, 9000);
  const reading = await visible(page);
  await page.evaluate(() => window.append());
  await page.waitForTimeout(150);
  expect(await visible(page)).toEqual(reading);
  await page.evaluate(() => window.resetScroll());
  await expect.poll(() => scrollTop(page)).toBe(0);
  await scrollTo(page, 9000);
  await grid.getByRole('button', {name: '이름', exact: true}).click();
  await expect.poll(() => scrollTop(page)).toBe(0);
  await scrollTo(page, 9000);
  await grid.getByRole('searchbox').fill('항목 1');
  await expect.poll(() => scrollTop(page)).toBe(0);
});

test('deleting the focused row returns focus to the table and keeps the position', async ({ page }) => {
  await mountPackage(page, source);
  await scrollTo(page, 14000);
  const before = await visible(page);
  const target = before[2];
  const button = page.locator(`tr[data-grid-row-id="${target.id}"]`).getByRole('button', {name: '삭제'});
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(`tr[data-grid-row-id="${target.id}"]`)).toHaveCount(0);
  await expect(scrollerOf(page)).toBeFocused();
  await page.waitForTimeout(200);
  expect(Math.abs((await visible(page)).find(row => row.id === before[1].id).y - before[1].y)).toBeLessThanOrEqual(1);
});
