const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #339: merged cells keep every value in its own column and every row its own controls.
const source = (props = '', extra = '') => `
  const rows = [
    { id: '1', teamId: 'a', team: '영업부', client: '가나상사', amount: 100 }, { id: '2', teamId: 'a', team: '영업부', client: '다라물산', amount: 200 },
    { id: '3', teamId: 'a', team: '영업부 소계', client: '', amount: 300, subtotal: true },
    { id: '4', teamId: 'b', team: '영업부', client: '마바유통', amount: 50 }, { id: '5', teamId: 'b', team: '영업부 소계', client: '', amount: 50, subtotal: true },
  ];
  const columns = [
    { id: 'team', header: '부서', accessor: row => row.team, width: 160, rowSpan: (previous, row) => !previous.subtotal && !row.subtotal && previous.teamId === row.teamId, colSpan: (row, ids) => row.subtotal && ids[1] === 'client' ? 2 : 1 },
    { id: 'client', header: '거래처', accessor: row => row.client, width: 160 },
    { id: 'amount', header: '금액', accessor: row => row.amount, width: 120, align: 'end', editable: true, editor: 'number' },
  ];
  ${extra}
  export default () => <ui.DataGrid label="정산" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.id} selectable reorderable searchable={false} showColumnDividers ${props} />;
`;
/** Left and right edges of the cells below a header must match it. */
const edges = page => page.evaluate(() => {
  const box = element => { const { left, right } = element.getBoundingClientRect(); return [Math.round(left), Math.round(right)]; };
  const header = [...document.querySelectorAll('thead [data-grid-column]')].map(element => [element.dataset.gridColumn, ...box(element)]);
  return [...document.querySelectorAll('tbody td [data-grid-column-id]')].flatMap(content => {
    const cell = content.closest('td'), [left, right] = box(cell), start = header.findIndex(([id]) => id === content.dataset.gridColumnId);
    const end = header[start + cell.colSpan - 1];
    return Math.abs(header[start][1] - left) <= 1 && Math.abs(end[2] - right) <= 1 ? [] : [`${content.textContent}: ${left}-${right}`];
  });
});
const texts = page => page.locator('tbody tr').evaluateAll(rows => rows.map(row => [...row.cells].slice(1).map(cell => `${cell.innerText.trim()}${cell.rowSpan > 1 ? `v${cell.rowSpan}` : ''}${cell.colSpan > 1 ? `>${cell.colSpan}` : ''}`).join('|')));

test('a department spans its rows and a subtotal two columns, above aligned amounts @theme', async ({ page }) => {
  const errors = await mountPackage(page, source('onCellEdit={() => {}}'), { width: '800px' });
  expect(await texts(page)).toEqual(['영업부v2|가나상사|100', '다라물산|200', '영업부 소계>2|300', '영업부|마바유통|50', '영업부 소계>2|50']);
  expect(await edges(page)).toEqual([]);
  const box = await page.locator('td[rowspan="2"]').boundingBox();
  const rows = await page.locator('tbody tr').evaluateAll(list => list.slice(0, 2).map(row => row.getBoundingClientRect().height));
  expect(Math.abs(box.height - rows[0] - rows[1])).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('each row is selected and edited by itself', async ({ page }) => {
  await mountPackage(page, source('onCellEdit={change => { window.edit = [change.rowId, change.value]; }}'), { width: '800px' });
  const merged = page.locator('td[rowspan="2"]');
  await merged.click();
  await expect(page.locator('tbody input:checked')).toHaveCount(0);
  await page.getByRole('checkbox', { name: '2 선택' }).check();
  await expect(page.locator('tbody tr[data-selected="true"]')).toHaveCount(1);
  const colors = () => page.evaluate(() => ['td[rowspan="2"]', 'tbody tr:nth-child(2) td:nth-child(2)'].map(selector => getComputedStyle(document.querySelector(selector)).backgroundColor));
  let [value, row] = await colors();
  expect(value, 'a value of two rows is not marked for one').not.toBe(row);
  await page.getByRole('checkbox', { name: '1 선택' }).check();
  await page.mouse.move(0, 0);
  await page.getByRole('checkbox', { name: '1 선택' }).blur();
  [value, row] = await colors();
  expect(value).toBe(row);
  await page.getByRole('button', { name: '2 금액 편집' }).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('250');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.edit)).toEqual(['2', '250']);
});

test('tab visits the controls of the rows and never a covered cell', async ({ page, browserName }) => {
  await mountPackage(page, source('onCellEdit={() => {}}'), { width: '800px' });
  await page.getByRole('checkbox', { name: '1 선택' }).focus();
  const names = [];
  for (let index = 0; index < 6; index += 1) {
    names.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.closest('label')?.textContent));
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  }
  expect(names).toEqual(['1 선택', '1 금액 편집', '2 선택', '2 금액 편집', '3 선택', '3 금액 편집']);
});

test('moved, hidden and pinned columns keep the amount in view', async ({ page }) => {
  await mountPackage(page, `${source('columnOrder={order} hiddenColumnIds={hidden} columns={columns.map(column => ({ ...column, pinned: pins[column.id] }))}', '')
    .replace('export default () => <', `export default function Test() {
      const [{ order, hidden, pins }, set] = React.useState({ order: [], hidden: [], pins: {} });
      window.view = next => set({ order: [], hidden: [], pins: {}, ...next });
      return <`).replace('/>;', '/>; }')}`, { width: '800px' });
  const rows = async view => { await page.evaluate(next => window.view(next), view); expect(await edges(page)).toEqual([]); return texts(page); };
  expect((await rows({ order: ['team', 'amount', 'client'] }))[2]).toBe('영업부 소계|300|');
  expect((await rows({ hidden: ['client'] }))[2]).toBe('영업부 소계|300');
  expect((await rows({ pins: { team: 'start' } }))[2]).toBe('영업부 소계||300');
  expect((await rows({ pins: { team: 'start', client: 'start', amount: 'end' } }))[2]).toBe('영업부 소계>2|300');
  expect((await rows({ pins: { team: 'end', client: 'end' } }))[2]).toBe('300|영업부 소계>2');
});

const virtual = `
  const rows = Array.from({ length: 1000 }, (_, index) => ({ id: String(index), team: '부서 ' + Math.floor(index / 100), note: index % 7 ? '짧은 값' : '두 줄 이상으로 이어지는 조금 더 긴 비고입니다. 행 높이가 서로 달라집니다.' }));
  const columns = [{ id: 'team', header: '부서', accessor: row => row.team, rowSpan: true, width: 160 }, { id: 'id', header: '번호', accessor: row => row.id, width: 120 }, { id: 'note', header: '비고', accessor: row => row.note, width: 200 }];
  export default () => <ui.DataGrid label="거래" rows={rows} columns={columns} getRowId={row => row.id} virtualized maxHeight={400} />;
`;
test('a virtual grid shows the merged value wherever it is entered', async ({ page }) => {
  const errors = await mountPackage(page, virtual, { width: '700px' });
  const scroll = page.locator('.idsDataGrid-scroll');
  for (const top of [4000, 21000, 9000, 60000, 0]) {
    await scroll.evaluate((element, offset) => { element.scrollTop = offset; }, top);
    await page.waitForTimeout(250);
    const state = await scroll.evaluate(element => {
      const header = element.querySelector('thead').getBoundingClientRect().bottom, view = element.getBoundingClientRect();
      const visible = [...element.querySelectorAll('tbody tr[data-index]')].filter(row => { const box = row.getBoundingClientRect(); return box.bottom > header + 1 && box.top < view.bottom - 1; });
      const teams = new Set(visible.map(row => `부서 ${Math.floor(Number(row.dataset.index) / 100)}`));
      const shown = [...element.querySelectorAll('td[data-merged] .idsDataGrid-cellContent')].filter(content => { const box = content.getBoundingClientRect(); return box.top >= header - 1 && box.top < view.bottom; }).map(content => content.textContent);
      const columns = visible.map(row => row.querySelector('[data-grid-column-id="id"]').closest('td').getBoundingClientRect().left);
      return { missing: [...teams].slice(0, 1).filter(team => !shown.includes(team)), aligned: new Set(columns.map(Math.round)).size, rows: visible.length };
    });
    expect(state.missing, `at ${top}`).toEqual([]);
    expect(state.aligned).toBe(1);
    expect(state.rows).toBeGreaterThan(3);
  }
  expect(errors).toEqual([]);
});

test('cards show the value of every row @mobile', async ({ page }) => {
  await mountPackage(page, source('cardBreakpoint={600}'), { width: '320px' });
  const cards = page.locator('.idsDataGrid-card');
  await expect(cards).toHaveCount(5);
  await expect(cards.nth(1)).toContainText('영업부');
  await expect(cards.nth(1)).toContainText('다라물산');
  await expect(page.locator('[rowspan], [colspan]')).toHaveCount(0);
});

test('a CSV file keeps the values of every row', async ({ page }) => {
  await page.addInitScript(() => { window.showSaveFilePicker = async () => ({ createWritable: async () => ({ write: async data => { window.file = await new Blob([data]).text(); }, close: async () => {} }) }); });
  await mountPackage(page, source('exportable'), { width: '800px' });
  await page.locator('[data-grid-export="all:csv"]').click();
  await expect.poll(() => page.evaluate(() => window.file)).toContain('영업부,다라물산,200');
});
