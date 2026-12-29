const { test, expect } = require('@playwright/test');
const axe = require('axe-core');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const states = ['접수', '진행', '완료'];
  const initial = Array.from({ length: window.rowCount ?? 7 }, (_, index) => ({
    id: String(index + 1), name: '설비 ' + (index + 1), state: states[index % 3], hours: (index * 7) % 10, owner: index % 2 ? '이서연' : '김민수', memo: '점검 내용이 길어 카드에서는 여러 줄로 표시합니다. 표에서는 한 줄로 줄입니다.',
  }));
  const columns = [
    { id: 'state', header: '상태', accessor: row => row.state, width: 120, card: 'aside', filter: 'select', filterOptions: states.map(value => ({ value, label: value })) },
    { id: 'name', header: '설비', accessor: row => row.name, width: 180, card: window.noTitle ? undefined : 'title', filter: 'text' },
    { id: 'hours', header: '시간', accessor: row => row.hours, width: 120, editable: true, editor: 'number' },
    { id: 'memo', header: '점검 내용', accessor: row => row.memo, width: 160, truncate: true, sortable: false },
    { id: 'owner', header: '담당자', accessor: row => row.owner, width: 120, card: 'hidden' },
    { id: 'action', header: '작업', accessor: () => null, sortable: false, card: 'action', cell: row => <ui.Button size="sm" aria-label={row.name + ' 열기'}>열기</ui.Button> },
  ];
  export default () => {
    const [rows, setRows] = React.useState(initial);
    const [width, setWidth] = React.useState(window.startWidth ?? 360);
    const [selected, setSelected] = React.useState([]);
    window.setWidth = setWidth;
    return <div style={{ width }}>
      <ui.DataGrid label="점검" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name} defaultPageSize={5}
        cardBreakpoint={window.breakpoint === null ? undefined : 600} selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
        onCellEdit={({ rowId, columnId, value }) => setRows(current => current.map(row => row.id === rowId ? { ...row, [columnId]: Number(value) } : row))}
        {...window.gridProps} />
      <output>{selected.join()}</output>
    </div>;
  };
`;
const grid = page => page.getByRole('group', { name: '점검', exact: true });
const cards = page => page.getByRole('list', { name: '점검' }).getByRole('listitem');
const titles = page => page.locator('.idsDataGrid-cardTitle').allTextContents();
const width = (page, value) => page.evaluate(next => window.setWidth(next), value);

test('the grid width decides between the table and the cards', async ({ page }) => {
  const errors = await mountPackage(page, source, { strict: true });
  await expect(cards(page)).toHaveCount(5);
  await expect(page.getByRole('table')).toHaveCount(0);
  await width(page, 600);
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(5);
  await width(page, 599);
  await expect(cards(page)).toHaveCount(5);
  expect(errors).toEqual([]);
});

test('without a breakpoint a narrow grid stays a table', async ({ page }) => {
  await page.addInitScript(() => { window.breakpoint = null; });
  await mountPackage(page, source);
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(grid(page)).not.toHaveAttribute('data-layout', /.*/);
});

test('columns take their places on the card and nothing overflows', async ({ page }) => {
  await mountPackage(page, source);
  const card = cards(page).first();
  await expect(card.locator('.idsDataGrid-cardTitle')).toHaveText('설비 1');
  await expect(card.locator('.idsDataGrid-cardAside')).toHaveText('상태접수');
  expect(await card.locator('dt').allTextContents()).toEqual(['시간', '점검 내용']);
  await expect(card.locator('.idsDataGrid-cardActions').getByRole('button', { name: '설비 1 열기' })).toBeVisible();
  await expect(card).not.toContainText('김민수');
  // The card wraps a value that the table cuts.
  await expect(page.locator('.idsDataGrid-truncatedValue')).toHaveCount(0);
  for (const value of [360, 280]) {
    await width(page, value);
    expect(await grid(page).evaluate(element => [...element.querySelectorAll('.idsDataGrid-scroll, .idsDataGrid-toolbar, .idsDataGrid-cardBar, .idsDataGrid-cardBody')].filter(item => item.scrollWidth > item.clientWidth).map(item => item.className))).toEqual([]);
  }
});

test('the first column without a place becomes the title', async ({ page }) => {
  await page.addInitScript(() => { window.noTitle = true; });
  await mountPackage(page, source);
  await expect(cards(page).first().locator('.idsDataGrid-cardTitle')).toHaveText('설비 1');
  expect(await cards(page).first().locator('dt').allTextContents()).toEqual(['시간', '점검 내용']);
});

test('the controls above the cards sort, reverse and select', async ({ page }) => {
  await mountPackage(page, source);
  await expect(page.getByRole('button', { name: '내림차순으로 바꾸기' })).toHaveCount(0);
  await page.getByRole('combobox', { name: '정렬 기준' }).click();
  expect(await page.getByRole('option').allTextContents()).toEqual(['정렬 안 함', '상태', '설비', '시간', '담당자']);
  await page.getByRole('option', { name: '시간' }).click();
  expect(await titles(page)).toEqual(['설비 1', '설비 4', '설비 7', '설비 3', '설비 6']);
  await page.getByRole('button', { name: '내림차순으로 바꾸기' }).press('Enter');
  await expect(page.getByRole('button', { name: '오름차순으로 바꾸기' })).toBeFocused();
  expect((await titles(page))[0]).toBe('설비 5');

  const all = page.getByRole('checkbox', { name: '현재 페이지 전체 선택' });
  await cards(page).nth(1).locator('.idsDataGrid-cardTitle').click();
  await expect(all).toHaveJSProperty('indeterminate', true);
  await cards(page).nth(3).locator('dt').first().click({ modifiers: ['Shift'] });
  await expect(page.locator('output')).toHaveText('2,6,3');
  await page.getByRole('button', { name: '설비 5 열기' }).click();
  await expect(page.locator('output')).toHaveText('2,6,3');
  await all.click();
  await expect(cards(page).locator('input:checked')).toHaveCount(5);
  await page.getByRole('button', { name: '선택 해제' }).click();
  await expect(all).toBeFocused();

  // The table continues with the same order.
  await width(page, 900);
  await expect(page.getByRole('columnheader', { name: '시간' })).toHaveAttribute('aria-sort', 'descending');
});

test('the filter button opens the inputs and closed criteria stay listed', async ({ page }) => {
  await mountPackage(page, source);
  const button = page.getByRole('button', { name: '컬럼 필터', exact: true });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('textbox', { name: '설비 필터' })).toHaveCount(0);
  await button.click();
  await page.getByRole('textbox', { name: '설비 필터' }).fill('7');
  await expect(cards(page)).toHaveCount(1);
  await expect(grid(page).getByText('적용한 필터')).toHaveCount(0);
  await button.click();
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole('group', { name: '적용한 필터' }).getByRole('button', { name: '설비 필터 해제: 7' }).click();
  await expect(cards(page)).toHaveCount(5);
  await expect(button).toBeFocused();
});

test('a cell keeps its draft when the grid widens during editing', async ({ page }) => {
  await mountPackage(page, source);
  await page.getByRole('button', { name: '설비 1 시간 편집' }).click();
  const input = page.getByRole('spinbutton', { name: '시간' });
  await input.fill('42');
  await width(page, 900);
  await page.waitForTimeout(200);
  await expect(input).toHaveValue('42');
  await expect(input).toBeFocused();
  await input.press('Enter');
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(page.locator('tbody tr').first()).toContainText('42');
  await expect(page.locator('tbody tr').first().getByRole('button', { name: '설비 1 시간 편집' })).toBeFocused();
});

/** Resolves once the other layout is in the document, so a focus check never reads the old one. */
const showTable = async page => {
  await width(page, 900);
  await expect(page.getByRole('table')).toHaveCount(1);
};
const showCards = async page => {
  await width(page, 360);
  await expect(page.getByRole('table')).toHaveCount(0);
};

test('focus stays on the same action of the same row across the table and the cards', { tag: '@mobile' }, async ({ page }) => {
  const errors = await mountPackage(page, source, { strict: true });
  const controls = [
    page.getByRole('button', { name: '설비 1 열기', exact: true }),
    page.getByRole('button', { name: '설비 3 시간 편집', exact: true }),
    page.getByRole('checkbox', { name: '설비 2 선택', exact: true }),
    page.getByRole('checkbox', { name: '현재 페이지 전체 선택', exact: true }),
  ];
  for (const control of controls) {
    await control.focus();
    await showTable(page);
    await expect(control).toBeFocused();
    await showCards(page);
    await expect(control).toBeFocused();
  }
  expect(errors).toEqual([]);
});

test('an action without a counterpart passes focus to the closest one', async ({ page }) => {
  await page.addInitScript(() => { window.startWidth = 900; });
  await mountPackage(page, source);
  const sortField = page.getByRole('combobox', { name: '정렬 기준' });
  const header = name => page.getByRole('columnheader', { name }).locator('.idsDataGrid-sort');

  // A header sorts its own column, and the cards sort with one field.
  await header('시간').press('Enter');
  await showCards(page);
  await expect(sortField).toBeFocused();
  await page.getByRole('button', { name: '내림차순으로 바꾸기' }).focus();
  await showTable(page);
  await expect(header('시간')).toBeFocused();

  // Only the table cuts the text, so only there it is a Tab stop.
  const row = page.locator('tbody tr').first(), name = await row.locator('td').nth(2).textContent();
  await row.locator('.idsDataGrid-truncatedValue').focus();
  await showCards(page);
  await expect(page.getByRole('checkbox', { name: `${name} 선택`, exact: true })).toBeFocused();
});

test('a column filter keeps focus, and its closed input passes focus to the filter button', async ({ page }) => {
  await page.addInitScript(() => { window.startWidth = 900; });
  await mountPackage(page, source);
  const input = page.getByRole('textbox', { name: '설비 필터' }), button = page.getByRole('button', { name: '컬럼 필터', exact: true });
  await input.fill('설비');
  await showCards(page);
  await expect(button).toBeFocused();
  await button.press('Enter');
  await input.focus();
  await input.evaluate(element => element.setSelectionRange(1, 1));
  await showTable(page);
  await expect(input).toBeFocused();
  await page.keyboard.type(' ');
  await expect(input).toHaveValue('설 비');

  await input.fill('설비');
  await showCards(page);
  await expect(input).toBeFocused();
  await button.click();
  await page.getByRole('button', { name: '설비 필터 해제: 설비' }).focus();
  await showTable(page);
  await expect(input).toBeFocused();
});

test('focus outside the grid stays where it is when the layout changes', async ({ page }) => {
  await mountPackage(page, source);
  const active = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  await showTable(page);
  expect(await active()).toBe('BODY');
  await page.evaluate(() => {
    const input = Object.assign(document.createElement('input'), { id: 'outside' });
    document.body.append(input);
    input.focus();
  });
  for (const show of [showCards, showTable]) {
    await show(page);
    expect(await active()).toBe('outside');
  }
});

test('a focused row far down a virtual grid keeps its action in the other layout', async ({ page }) => {
  await page.addInitScript(() => { window.rowCount = 2000; window.gridProps = { virtualized: true, maxHeight: 500 }; });
  await mountPackage(page, source);
  await page.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollTop = element.scrollHeight; });
  const action = page.getByRole('button', { name: '설비 2000 열기', exact: true });
  await action.focus();
  await showTable(page);
  await expect(action).toBeFocused();
  await showCards(page);
  await expect(action).toBeFocused();
});

test('loading, empty and error states replace the cards', async ({ page }) => {
  await page.addInitScript(() => { window.gridProps = { rows: [], emptyMessage: '등록한 점검이 없습니다.' }; });
  await mountPackage(page, source);
  await expect(page.locator('.idsDataGrid-state')).toContainText('등록한 점검이 없습니다.');
  await expect(page.getByRole('list', { name: '점검' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: '현재 페이지 전체 선택' })).toBeDisabled();
});

test('virtual cards render the rows near the viewport and report their place', async ({ page }) => {
  await page.addInitScript(() => { window.rowCount = 2000; window.gridProps = { virtualized: true, maxHeight: 500 }; });
  const errors = await mountPackage(page, source);
  expect(await cards(page).count()).toBeLessThan(40);
  await expect(cards(page).first()).toHaveAttribute('aria-setsize', '2000');
  const scroll = page.locator('.idsDataGrid-scroll');
  await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect(page.locator('[data-grid-row-id="2000"]')).toBeVisible();
  await expect(page.locator('[data-grid-row-id="2000"]')).toHaveAttribute('aria-posinset', '2000');
  // Neighbors neither overlap nor leave a gap.
  const gaps = await cards(page).evaluateAll(list => list.slice(1).map((card, index) => Math.abs(card.getBoundingClientRect().top - list[index].getBoundingClientRect().bottom)));
  expect(Math.max(...gaps)).toBeLessThan(1);
  await width(page, 900);
  await expect(page.getByRole('table')).toHaveCount(1);
  await expect(page.locator('tbody tr[data-grid-row-id]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

for (const theme of ['light', 'dark']) test(`cards pass axe (${theme})`, async ({ page }) => {
  await page.addInitScript(() => { window.gridProps = { defaultSort: { columnId: 'hours', direction: 'asc' }, defaultSelectedRowIds: ['1'] }; });
  await mountPackage(page, source);
  await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
  await page.getByRole('button', { name: '컬럼 필터', exact: true }).click();
  await cards(page).nth(1).getByRole('checkbox').check();
  await page.addScriptTag({ content: axe.source });
  expect(await page.evaluate(async () => (await window.axe.run({ include: '.idsDataGrid-root', exclude: '.idsDataGrid-footer' })).violations.map(item => item.id + ' ' + item.nodes[0].html))).toEqual([]);
});
