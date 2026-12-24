const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #166: a changed draft is never discarded by moving on inside the grid. The editor keeps it,
// takes focus back and asks to save or cancel. An unchanged editor does not hold anyone up.
const source = `
  const all = Array.from({length: 24}, (_, index) => ({id: String(index + 1), name: '작업 ' + (index + 1), team: index % 2 ? '디자인' : '개발', hours: index + 1}));
  const teams = ['디자인', '개발'].map(value => ({value, label: value}));
  const columns = [
    {id: 'name', header: '이름', accessor: row => row.name, width: 220, editable: true, filter: 'text', validate: value => value.trim().length > 1 ? undefined : '2자 이상 입력해주세요.'},
    {id: 'team', header: '팀', accessor: row => row.team, width: 160, filter: 'select', filterOptions: teams},
    {id: 'owner', header: '조직', accessor: row => row.team, width: 180, filter: 'multi-select', filterOptions: teams},
    {id: 'hours', header: '시간', accessor: row => row.hours, width: 220, editable: true, editor: 'number', filter: 'number'},
  ];
  window.calls = {edit: [], query: [], filters: [], sort: [], page: [], pageSize: []};
  export default function () {
    const [rows, setRows] = React.useState(all);
    window.removeRow = id => setRows(current => current.filter(row => row.id !== id));
    window.refresh = () => setRows(current => current.map(row => ({...row, hours: row.hours + 1})));
    const log = name => value => window.calls[name].push(value);
    return <><button>밖</button><ui.LocaleProvider locale={window.locale ?? 'ko'}><ui.DataGrid label="작업 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
      onCellEdit={change => { window.calls.edit.push([change.rowId, change.columnId, change.value]);
        setRows(current => current.map(row => row.id === change.rowId ? {...row, [change.columnId]: change.value} : row)); }}
      onQueryChange={log('query')} onFiltersChange={log('filters')} onSortModelChange={log('sort')} onPageChange={log('page')} onPageSizeChange={log('pageSize')}
      defaultPageSize={10} showColumnFilterToggle={window.toggle} {...window.gridProps} /></ui.LocaleProvider></>;
  }
`;
const notice = '바꾼 값을 저장하거나 취소한 뒤 계속해주세요.';
const mount = async (page, globals = {}) => {
  await page.addInitScript(values => Object.assign(window, values), globals);
  return mountPackage(page, source);
};
const editButton = (page, row, column) => page.getByRole('button', {name: `작업 ${row} ${column} 편집`, exact: true});
const editor = page => page.getByRole('group', {name: /^(이름|시간) 편집$/});
const field = page => editor(page).locator('input');
const calls = page => page.evaluate(() => window.calls);
async function startDraft(page, value = '새 이름') {
  await editButton(page, 1, '이름').click();
  await field(page).fill(value);
}
/** The draft and the notice stay, and nothing was published. */
async function expectKept(page, {typing = false, value = '새 이름'} = {}) {
  await expect(field(page)).toHaveValue(value);
  await expect(typing ? editor(page) : field(page)).toBeFocused();
  await expect(editor(page).getByRole('alert')).toHaveText(notice);
  await expect(field(page)).toHaveAccessibleDescription(notice);
}

test('another cell keeps the draft until it is saved or cancelled once', {tag: '@mobile'}, async ({ page }) => {
  const errors = await mount(page);
  await startDraft(page);
  await editButton(page, 3, '이름').click();
  await expectKept(page);
  expect((await calls(page)).edit).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(editor(page)).toHaveCount(0);
  expect((await calls(page)).edit).toEqual([['1', 'name', '새 이름']]);
  await expect(page.getByRole('button', {name: '새 이름 이름 편집', exact: true})).toBeFocused();

  await editButton(page, 2, '이름').click();
  await field(page).fill('버릴 값');
  await editButton(page, 3, '시간').click();
  await expectKept(page, {value: '버릴 값'});
  await editor(page).getByRole('button', {name: '이름 취소'}).click();
  await expect(editButton(page, 2, '이름')).toBeFocused();
  expect((await calls(page)).edit).toHaveLength(1);
  // A new editor starts without the notice.
  await editButton(page, 3, '시간').click();
  await expect(editor(page).getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('an unchanged or restored value moves to the other cell at once', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '이름').click();
  await editButton(page, 3, '시간').click();
  await expect(field(page)).toHaveAccessibleName('시간');
  await expect(field(page)).toHaveValue('3');
  await field(page).fill('30');
  await field(page).fill('3');
  await editButton(page, 2, '이름').click();
  await expect(field(page)).toHaveValue('작업 2');
  // Rows refreshed by the app do not turn an untouched value into a draft.
  await editButton(page, 4, '시간').click();
  await page.evaluate(() => window.refresh());
  await page.getByRole('searchbox').fill('작업 1');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('searchbox')).toHaveValue('작업 1');
  expect((await calls(page)).edit).toEqual([]);
});

test('typing in the search or a column filter neither applies nor continues in the draft', {tag: '@mobile'}, async ({ page }) => {
  await mount(page);
  await startDraft(page);
  for (const target of [page.getByRole('searchbox'), page.getByRole('textbox', {name: '이름 필터'}), page.getByRole('spinbutton', {name: '시간 최솟값'})]) {
    await target.click();
    await page.keyboard.type('12 3', {delay: 10});
    await expectKept(page, {typing: true});
    await expect(target).toHaveValue('');
  }
  const {query, filters, page: pages, edit} = await calls(page);
  expect({query, filters, pages, edit}).toEqual({query: [], filters: [], pages: [], edit: []});
  await page.keyboard.press('Tab');
  await expect(field(page)).toBeFocused();
  await page.getByRole('searchbox').click();
  await page.keyboard.type('a');
  await page.keyboard.press('Escape');
  await expect(editButton(page, 1, '이름')).toBeFocused();
});

test('a Korean composition in the search leaves both the search and the draft intact', async ({ page }) => {
  await mount(page);
  await startDraft(page);
  await page.getByRole('searchbox').click();
  const client = await page.context().newCDPSession(page);
  await client.send('Input.imeSetComposition', {text: 'ㄱ', selectionStart: 1, selectionEnd: 1});
  await expect(editor(page)).toBeFocused();
  await client.send('Input.insertText', {text: '검색'}).catch(() => {});
  await expectKept(page, {typing: true});
  await expect(page.getByRole('searchbox')).toHaveValue('');
  expect((await calls(page)).query).toEqual([]);
});

test('sorting, filters, pages and hiding the edited column wait for the draft', {tag: '@mobile'}, async ({ page }) => {
  await mount(page);
  // A filter on a hidden column adds its removable summary.
  await page.getByRole('spinbutton', {name: '시간 최솟값'}).fill('1');
  const columns = page.getByRole('button', {name: '표시 열', exact: true});
  await columns.click();
  await page.getByRole('dialog').getByRole('checkbox', {name: '시간'}).uncheck();
  await page.keyboard.press('Escape');
  await startDraft(page);
  const before = JSON.stringify(await calls(page));
  const choose = async (name, option) => {
    await page.getByRole('combobox', {name}).click();
    await page.getByRole('option', {name: option, exact: true}).click();
  };
  const moves = {
    sort: () => page.getByRole('button', {name: '이름', exact: true}).click(),
    select: () => choose(/^팀 필터/, '디자인'),
    multiSelect: () => choose(/^조직 필터/, '디자인'),
    hiddenFilter: () => page.getByRole('button', {name: /^시간 필터 해제/}).click(),
    resetFilters: () => page.getByRole('button', {name: '필터 초기화', exact: true}).click(),
    page: () => page.getByRole('button', {name: '다음', exact: true}).click(),
    pageSize: () => choose(/^페이지당 행 수/, '20개'),
    column: async () => { await columns.click(); await page.getByRole('dialog').getByRole('checkbox', {name: '이름'}).click(); },
  };
  for (const [name, move] of Object.entries(moves)) {
    await move();
    await test.step(name, () => expectKept(page));
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(JSON.stringify(await calls(page)), name).toBe(before);
  }
  await expect(page.getByRole('button', {name: '이름', exact: true})).toBeVisible();
  // Tools that keep the row in place still work, and the next move works after saving.
  await page.getByRole('button', {name: '촘촘한 행 간격'}).click();
  await columns.click();
  await page.getByRole('dialog').getByRole('checkbox', {name: '팀'}).uncheck();
  await page.keyboard.press('Escape');
  await expect(field(page)).toHaveValue('새 이름');
  await editor(page).getByRole('button', {name: '이름 저장'}).click();
  await page.getByRole('button', {name: '다음', exact: true}).click();
  expect((await calls(page)).page.at(-1)).toBe(2);
  expect((await calls(page)).edit).toEqual([['1', 'name', '새 이름']]);
});

test('turning column filters off waits for the draft', async ({ page }) => {
  await mount(page, {toggle: true});
  const toggle = page.getByRole('button', {name: '컬럼 필터', exact: true});
  await toggle.click();
  await startDraft(page);
  await toggle.click();
  await expectKept(page);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect((await calls(page)).filters).toEqual([]);
});

test('an invalid number and a validation error are drafts as well', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '시간').click();
  await field(page).press('End');
  await page.keyboard.type('e');
  await editButton(page, 2, '시간').click();
  await expect(field(page)).toBeFocused();
  await expect(editor(page).getByRole('alert')).toHaveText(notice);
  await page.keyboard.press('Escape');
  await startDraft(page, 'x');
  await page.keyboard.press('Enter');
  await expect(editor(page).getByRole('alert')).toHaveText('2자 이상 입력해주세요.');
  await page.getByRole('button', {name: '다음', exact: true}).click();
  await expect(field(page)).toHaveValue('x');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(editor(page).getByRole('alert')).toHaveCount(1);
});

test('a row the app removes ends the edit without saving and focus stays in the table', async ({ page }) => {
  await mount(page);
  await startDraft(page);
  await page.evaluate(() => window.refresh());
  await expect(field(page)).toHaveValue('새 이름');
  await page.evaluate(() => window.removeRow('1'));
  await expect(editor(page)).toHaveCount(0);
  await expect(page.locator('.idsDataGrid-scroll')).toBeFocused();
  expect((await calls(page)).edit).toEqual([]);
  await editButton(page, 2, '이름').click();
  await expect(field(page)).toHaveValue('작업 2');
  await expect(editor(page).getByRole('alert')).toHaveCount(0);
});

test('a scrolled virtual row returns into view with an English notice', async ({ page }) => {
  await mount(page, {locale: 'en', gridProps: {virtualized: true, maxHeight: 300}});
  await page.getByRole('button', {name: 'Edit 이름 of 작업 1', exact: true}).click();
  const input = page.locator('.idsDataGrid-editor input');
  await input.fill('새 이름');
  await page.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollTop = element.scrollHeight; });
  await expect(page.locator('tr[data-grid-row-id="24"]')).toBeVisible();
  await page.getByRole('button', {name: '이름', exact: true}).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('새 이름');
  await expect(page.locator('.idsDataGrid-editor').getByRole('alert')).toHaveText('Save or cancel your change before you continue.');
  const covered = await input.evaluate(element => {
    const box = element.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) !== element;
  });
  expect(covered).toBe(false);
});
