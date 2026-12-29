const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #298, #300: one column formats, converts and applies its number, and each edit is saved once.
const source = `
  window.calls = {parse: [], edits: []};
  const first = [
    {id: 'A', name: '가', project: {budget: 1250000, code: 'x'}, progress: 0.56},
    {id: 'B', name: '나', project: {budget: 900, code: 'y'}, progress: 0.07},
  ];
  const columns = [
    {id: 'budget', header: '예산', accessor: row => row.project.budget, width: 300, align: 'end', editable: true, editor: 'number', filter: 'number',
      numberOptions: {grouping: true, decimals: 0, suffix: '원', min: 0, step: 1000},
      valueSetter: (row, value) => ({...row, project: {...row.project, budget: value === '' ? null : Number(value)}})},
    {id: 'progress', header: '진행률', accessor: row => row.progress, width: 220, editable: true, editor: 'number',
      numberOptions: {decimals: 0, suffix: '%', min: 0, max: 100},
      valueFormatter: value => Math.round(Number(value) * 100) + '%',
      valueParser: value => { window.calls.parse.push(value); if (value === '13') throw new Error('13은 쓸 수 없습니다.'); return String(Number(value) / 100); },
      validate: value => value === '0.99' ? '99%로 저장할 수 없습니다.' : undefined},
    {id: 'name', header: '이름', accessor: row => row.name, width: 200, editable: true},
  ];
  export default function Example() {
    const [rows, setRows] = React.useState(first);
    const apply = change => setRows(list => list.map(row => row.id !== change.rowId ? row
      : change.nextRow ?? {...row, [change.columnId]: change.columnId === 'progress' ? Number(change.value) : change.value}));
    const record = change => window.calls.edits.push([change.rowId, change.columnId, change.value, change.nextRow?.project]);
    const save = change => new Promise((resolve, reject) => {
      record(change);
      window.accept = () => { apply(change); resolve(); };
      window.fail = () => reject(new Error('network'));
    });
    return <><ui.DataGrid label="예산" rows={rows} columns={columns} getRowId={row => row.id} pagination={false} editOnTab
      onCellEdit={change => { record(change); apply(change); }} onCellSave={window.remote ? save : undefined} />
      <output>{JSON.stringify(rows)}</output><output>{String(first[0].project.budget)}</output></>;
  }
`;
const mount = async (page, remote = false) => {
  expect(await mountPackage(page, (remote ? 'window.remote = true;' : '') + source, { css: '#root { max-width: 900px; }' })).toEqual([]);
};
const pencil = (page, name) => page.getByRole('button', { name: `${name} 편집`, exact: true });
const editor = (page, column) => page.getByRole('group', { name: `${column} 편집`, exact: true });
const input = (page, column) => editor(page, column).getByRole('spinbutton');
const calls = page => page.evaluate(() => window.calls);

test('an amount keeps its separators, unit and caret from cell to editor to filter', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await mount(page);
  const cell = page.locator('tbody tr').first();
  await expect(cell).toContainText('1,250,000원');
  await pencil(page, 'A 예산').click();
  const amount = input(page, '예산');
  await expect(amount).toHaveValue('1,250,000');
  await expect(amount).toHaveAccessibleDescription('원');
  // Typing after the second digit keeps the caret at that digit while the commas move.
  await amount.evaluate(element => element.setSelectionRange(3, 3));
  await amount.pressSequentially('9');
  await expect(amount).toHaveValue('12,950,000');
  expect(await amount.evaluate(element => element.selectionStart)).toBe(4);
  await amount.press('Backspace');
  await expect(amount).toHaveValue('1,250,000');
  await amount.press('ArrowUp');
  await expect(amount).toHaveValue('1,251,000');
  await amount.fill('1,300,000원');
  await amount.press('Enter');
  await expect(cell).toContainText('1,300,000원');
  expect((await calls(page)).edits).toEqual([['A', 'budget', '1300000', { budget: 1300000, code: 'x' }]]);
  await expect(page.locator('output').last(), 'the original row is untouched').toHaveText('1250000');
  const min = page.getByRole('spinbutton', { name: '예산 최솟값' });
  await min.pressSequentially('1000');
  await expect(min).toHaveValue('1,000');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await min.press('ArrowUp');
  await expect(min).toHaveValue('2,000');
});

test('limits refuse a draft, an empty amount is not zero and escape saves nothing', async ({ page }) => {
  await mount(page);
  await pencil(page, 'A 예산').click();
  const amount = input(page, '예산');
  for (const [value, message] of [['-1', /0/], ['1.5', '정수만 입력해주세요.'], ['많이', '올바른 숫자를 입력해주세요.']]) {
    await amount.fill(value);
    await amount.press('Enter');
    await expect(editor(page, '예산').getByRole('alert')).toHaveText(message);
    await expect(amount).toHaveValue(value);
  }
  await amount.press('Escape');
  expect((await calls(page)).edits).toEqual([]);
  await pencil(page, 'A 예산').click();
  await amount.fill('');
  await amount.press('Enter');
  expect((await calls(page)).edits).toEqual([['A', 'budget', '', { budget: null, code: 'x' }]]);
});

test('Enter, Tab and the save button convert a percentage once, and an untouched one never', async ({ page }) => {
  await mount(page);
  await pencil(page, 'A 진행률').click();
  const percent = input(page, '진행률');
  await expect(percent).toHaveValue('56');
  await percent.press('Enter');
  await expect(editor(page, '진행률')).toHaveCount(0);
  expect(await calls(page)).toEqual({ parse: [], edits: [] });
  await pencil(page, 'A 진행률').click();
  await percent.fill('13');
  await percent.press('Tab');
  await expect(editor(page, '진행률').getByRole('alert')).toHaveText('13은 쓸 수 없습니다.');
  await percent.fill('99');
  await percent.press('Enter');
  await expect(editor(page, '진행률').getByRole('alert')).toHaveText('99%로 저장할 수 없습니다.');
  await expect(percent).toHaveValue('99');
  expect((await calls(page)).edits).toEqual([]);
  await percent.fill('75');
  await editor(page, '진행률').getByRole('button', { name: '진행률 저장' }).click();
  await pencil(page, 'B 진행률').click();
  await percent.fill('8');
  await percent.press('Tab');
  await expect(page.getByRole('textbox', { name: '이름', exact: true })).toBeFocused();
  expect((await calls(page)).edits.map(edit => edit.slice(0, 3))).toEqual([['A', 'progress', '0.75'], ['B', 'progress', '0.08']]);
  await expect(page.locator('tbody tr').first()).toContainText('75%');
});

test('a failed save keeps the typed percentage and amount, and a retry applies each once', async ({ page }) => {
  await mount(page, true);
  await pencil(page, 'A 진행률').click();
  await input(page, '진행률').fill('75');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.fail());
  await expect(editor(page, '진행률').getByRole('alert')).toBeVisible();
  // Leaving and coming back continues from the typed text, not from the converted value.
  await expect(input(page, '진행률')).toHaveValue('75');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.fail());
  await page.getByRole('button', { name: 'A 진행률 저장 실패, 다시 편집' }).click();
  await expect(input(page, '진행률')).toHaveValue('75');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.accept());
  await expect(page.locator('tbody tr').first()).toContainText('75%');
  expect((await calls(page)).edits.map(edit => edit[2])).toEqual(['0.75', '0.75', '0.75']);
  await pencil(page, 'A 예산').click();
  await input(page, '예산').fill('2000');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.fail());
  await expect(editor(page, '예산').getByRole('alert')).toBeVisible();
  await expect(page.locator('output').first()).toContainText('"budget":1250000');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.accept());
  await expect(page.locator('output').first()).toContainText('"project":{"budget":2000,"code":"x"}');
});
