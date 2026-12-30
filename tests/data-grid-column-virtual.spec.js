const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #344: only the columns near the viewport are in the document.
const source = `
  const rows = Array.from({ length: 200 }, (_, index) => ({ id: String(index), index }));
  const long = '열마다 길이가 달라 줄바꿈이 생기는 조금 긴 내용입니다.';
  const columns = Array.from({ length: 200 }, (_, index) => ({
    id: 'c' + index, header: '열 ' + index, width: 120, pinned: index === 0 ? 'start' : index === 199 ? 'end' : undefined, filter: index % 5 ? undefined : 'text',
    accessor: row => index % 20 === 7 && row.index % 3 === 0 ? long : row.index + ':' + index, editable: index === 3 || index === 60,
  }));
  export default function Test() {
    const [props, set] = React.useState({});
    window.view = next => set(current => ({ ...current, ...next }));
    return <div dir={props.dir}><ui.DataGrid label="측정값" rows={rows} columns={columns} getRowId={row => row.id} selectable reorderable virtualized virtualizedColumns maxHeight={420} onCellEdit={() => {}} {...props} /></div>;
  }
`;
const frame = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const scrollTo = async (page, left) => { await page.locator('.idsDataGrid-scroll').evaluate((element, offset) => { element.scrollLeft = offset * (getComputedStyle(element).direction === 'rtl' ? -1 : 1); }, left); await frame(page); };
/** Every visible point of a header, filter and body row belongs to a real cell in line with its header. */
const check = page => page.evaluate(() => {
  const scroll = document.querySelector('.idsDataGrid-scroll'), view = scroll.getBoundingClientRect(), problems = [];
  const header = new Map([...document.querySelectorAll('thead tr:first-child > th')].map(cell => [cell.getAttribute('aria-colindex'), cell.getBoundingClientRect()]));
  const rows = [...document.querySelectorAll('thead tr, tbody tr[data-index]')].filter(row => { const box = row.getBoundingClientRect(); return box.bottom > view.top + 2 && box.top < view.bottom - 20; });
  for (const row of rows) {
    const cells = [...row.cells];
    if (cells.reduce((sum, cell) => sum + cell.colSpan, 0) !== 201) problems.push('cells do not cover the columns');
    for (const cell of cells) {
      const box = cell.getBoundingClientRect(), index = cell.getAttribute('aria-colindex');
      if (cell.getAttribute('aria-hidden')) { if (box.right > view.left + 1 && box.left < view.right - 1 && box.width > 0) {
        const pinned = [...row.cells].filter(item => item.dataset.pinned || item.classList.contains('idsDataGrid-selectCell')).map(item => item.getBoundingClientRect());
        const start = Math.max(view.left, ...pinned.filter(item => item.left < view.left + 200).map(item => item.right)), end = Math.min(view.right, ...pinned.filter(item => item.left > view.left + 200).map(item => item.left));
        if (box.right > start + 1 && box.left < end - 1) problems.push(`gap in view at ${Math.round(box.left)}`);
      } } else if (!header.has(index) || Math.abs(header.get(index).left - box.left) > 1 || Math.abs(header.get(index).width - box.width) > 1) problems.push(`column ${index} is out of line`);
    }
  }
  return [...new Set(problems)];
});
const columns = page => page.locator('thead tr:first-child > th').evaluateAll(cells => cells.map(cell => Number(cell.getAttribute('aria-colindex')) - 2).filter(index => index >= 0));

for (const dir of ['ltr', 'rtl']) test(`the start, the middle, the end and long jumps are complete in ${dir} @theme`, async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '900px' });
  await page.evaluate(next => window.view({ dir: next }), dir);
  await frame(page);
  for (const left of [0, 150, 700, 12000, 23000, 99999, 400, 0]) {
    await scrollTo(page, left);
    expect(await check(page), `at ${left}`).toEqual([]);
    expect((await columns(page)).length).toBeLessThan(24);
  }
  await scrollTo(page, 99999);
  expect(await columns(page)).toEqual(expect.arrayContaining([0, 197, 198, 199]));
  await expect(page.locator('table')).toHaveAttribute('aria-colcount', '201');
  expect(errors).toEqual([]);
});

test('continuous scrolling, resizing, hiding and moving keep the header and the rows together', async ({ page }) => {
  await mountPackage(page, source, { width: '900px' });
  await page.locator('.idsDataGrid-scroll').hover();
  for (let index = 0; index < 20; index += 1) {
    await page.mouse.wheel(173, 0);
    await frame(page);
    expect(await check(page)).toEqual([]);
  }
  const first = (await columns(page))[8];
  await page.locator(`[data-grid-column="c${first}"] .idsDataGrid-resize`).press('End');
  await frame(page);
  expect(await check(page)).toEqual([]);
  await page.evaluate(() => window.view({ hiddenColumnIds: [] }));
  for (const props of [{ columnOrder: ['c100', 'c50'] }, { maxHeight: 300 }]) {
    await page.evaluate(next => window.view(next), props);
    await frame(page);
    expect(await check(page)).toEqual([]);
  }
  await page.setViewportSize({ width: 600, height: 700 });
  await frame(page);
  expect(await check(page)).toEqual([]);
});

test('a draft and focus survive outside the viewport, and Tab reaches the next column', async ({ page, browserName }) => {
  await mountPackage(page, source, { width: '900px' });
  await page.getByRole('button', { name: '1 열 3 편집', exact: true }).click();
  await page.keyboard.type('초안');
  await scrollTo(page, 15000);
  const input = page.locator('.idsDataGrid-editor input');
  await expect(input).toHaveValue('초안');
  await expect(input).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '1 열 3 편집', exact: true })).toBeFocused();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(page.getByRole('button', { name: '1 열 60 편집', exact: true })).toBeFocused();
  await expect(page.getByRole('button', { name: '1 열 60 편집', exact: true })).toBeInViewport();
  await frame(page);
  expect(await check(page)).toEqual([]);
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
  await expect(page.getByRole('button', { name: '1 열 3 편집', exact: true })).toBeFocused();
});

test('the row being read stays in place while lines wrap in new columns', async ({ page }) => {
  await mountPackage(page, source, { width: '900px' });
  const scroll = page.locator('.idsDataGrid-scroll');
  await scroll.evaluate(element => { element.scrollTop = 3000; });
  await page.waitForTimeout(300);
  const anchor = await scroll.evaluate(element => {
    const edge = element.querySelector('thead').getBoundingClientRect().bottom;
    const row = [...element.querySelectorAll('tbody tr[data-index]')].find(item => item.getBoundingClientRect().bottom > edge);
    return [row.dataset.index, row.getBoundingClientRect().top];
  });
  for (const left of [600, 1700, 3000, 5400, 900, 0]) {
    await scrollTo(page, left);
    const top = await page.locator(`tr[data-index="${anchor[0]}"]`).evaluate(row => row.getBoundingClientRect().top);
    expect(Math.abs(top - anchor[1]), `row ${anchor[0]} at ${left}`).toBeLessThanOrEqual(1);
  }
});

test('the keyboard moves a column past the rendered ones', async ({ page }) => {
  await mountPackage(page, source, { width: '900px' });
  await page.getByRole('button', { name: '열 1 열 이동', exact: true }).focus();
  await page.keyboard.press('Space');
  for (let index = 0; index < 14; index += 1) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '열 1 열 이동', exact: true })).toBeFocused();
  await frame(page);
  expect(await check(page)).toEqual([]);
  await expect(page.locator('[data-grid-column="c1"]')).toHaveAttribute('aria-colindex', '17');
});

test('merged cells, group titles, row groups and totals share the rendered columns', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '900px' });
  await page.evaluate(() => window.view({
    columnGroups: Array.from({ length: 20 }, (_, index) => ({ id: 'g' + index, header: '그룹 ' + index, children: Array.from({ length: 9 }, (_, item) => 'c' + (index * 10 + item + 1)) })),
    summaryRows: [{ id: 'count', label: '건수', aggregates: { c5: 'count', c150: 'count' } }], stickySummary: true,
  }));
  for (const left of [0, 5000, 17500, 99999]) {
    await scrollTo(page, left);
    const lines = await page.evaluate(() => {
      const view = document.querySelector('.idsDataGrid-scroll').getBoundingClientRect(), of = index => document.querySelector(`thead [data-grid-column][aria-colindex="${index}"]`)?.getBoundingClientRect();
      return [...document.querySelectorAll('thead [data-grid-column-group], tfoot tr > *:not([aria-hidden])')].flatMap(cell => {
        const box = cell.getBoundingClientRect(), header = of(cell.getAttribute('aria-colindex'));
        return !header || box.right < view.left || box.left > view.right || Math.abs(header.left - box.left) <= 1 ? [] : [cell.textContent];
      });
    });
    expect(lines).toEqual([]);
  }
  await scrollTo(page, 17500);
  await expect(page.locator('tfoot')).toContainText('200건');
  expect(errors).toEqual([]);
});

test('a phone reaches the last column, and cards show every column @mobile', async ({ page }) => {
  await mountPackage(page, source, { width: '288px' });
  await scrollTo(page, 99999);
  await expect(page.locator('[data-grid-column="c199"]')).toBeInViewport();
  await page.evaluate(() => window.view({ cardBreakpoint: 600, virtualized: false, pageSize: 1, pageSizeOptions: [1] }));
  await expect(page.locator('.idsDataGrid-card dt')).toHaveCount(199);
});

test('a CSV file has the columns outside the viewport', async ({ page }) => {
  await page.addInitScript(() => { window.showSaveFilePicker = async () => ({ createWritable: async () => ({ write: async data => { window.file = await new Blob([data]).text(); }, close: async () => {} }) }); });
  await mountPackage(page, source, { width: '900px' });
  await page.evaluate(() => window.view({ exportable: true }));
  await page.locator('[data-grid-export="all:csv"]').click();
  await expect.poll(() => page.evaluate(() => window.file?.split('\n')[0].split(',').length)).toBe(200);
});
