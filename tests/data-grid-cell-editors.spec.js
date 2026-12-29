const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #279: a list, a date and an app control edit a cell with the same draft, save and cancel.
const source = `
  const statuses = [{value: 'ready', label: '접수'}, {value: 'making', label: '생산 중'}, {value: 'done', label: '출고', disabled: true}, {value: '', label: '지정 안 함'}];
  const first = Array.from({length: 30}, (_, index) => ({id: String(index + 1), name: '주문 ' + (index + 1), status: index === 2 ? '' : 'ready', due: '2026-12-0' + (index % 9 + 1), count: 3, grade: 'A'}));
  window.edits = [];
  export default function () {
    const [rows, setRows] = React.useState(first);
    window.refresh = () => setRows(current => current.map(row => ({...row, status: 'making'})));
    const columns = [
      {id: 'name', header: '품목', accessor: row => row.name, width: 160, pinned: 'start', editable: row => row.id !== '2'},
      {id: 'status', header: '상태', accessor: row => row.status, width: 150, editable: row => row.id !== '2', editor: 'select', editorOptions: row => row.id === '4' ? statuses.slice(0, 2) : statuses,
        cell: row => statuses.find(item => item.value === row.status)?.label, validate: value => value === '' ? '상태를 골라주세요.' : undefined},
      {id: 'due', header: '납기일', accessor: row => row.due, width: 150, editable: true, editor: 'date', validate: value => value && value < '2026-01-01' ? '2026년 이후 날짜를 입력해주세요.' : undefined},
      {id: 'grade', header: '등급', accessor: row => row.grade, width: 220, editable: true, editor: ({label, value, onValueChange, commit, readOnly, inputProps}) =>
        <div role="group" aria-label={label}>{['A', 'B', 'C'].map(item => <button key={item} type="button" {...inputProps} aria-pressed={value === item} disabled={readOnly} onClick={() => window.instant ? commit(item) : onValueChange(item)}>{item}</button>)}</div>},
      {id: 'count', header: '수량', accessor: row => row.count, width: 150, editable: true, editor: 'number', pinned: 'end'},
    ];
    return <ui.DataGrid label="주문 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name} defaultPageSize={5}
      onCellEdit={change => { window.edits.push([change.rowId, change.columnId, change.value]); setRows(current => current.map(row => row.id === change.rowId ? {...row, [change.columnId]: change.value} : row)); }} {...window.gridProps} />;
  }
`;
const css = '#root { max-width: 900px; }';
const mount = async (page, globals = {}, options = {}) => {
  await page.addInitScript(values => Object.assign(window, values), globals);
  expect(await mountPackage(page, source, { css, ...options })).toEqual([]);
};
const edits = page => page.evaluate(() => window.edits);
const editButton = (page, row, column) => page.getByRole('button', { name: `주문 ${row} ${column} 편집`, exact: true });
const editor = (page, column) => page.getByRole('group', { name: `${column} 편집`, exact: true });
const save = (page, column) => page.getByRole('button', { name: `${column} 저장`, exact: true });

test('a status is chosen by its label and saved once by its value', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '상태').focus();
  await page.keyboard.press('Enter');
  const list = editor(page, '상태').getByRole('combobox');
  await expect(list).toBeFocused();
  await expect(list).toContainText('접수');
  // An open list takes the arrows, Enter and Escape before the cell does.
  await page.keyboard.press('Enter');
  await expect(list).toHaveAttribute('aria-expanded', 'true');
  await expect(save(page,'상태')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(list).toHaveAttribute('aria-expanded', 'false');
  await expect(save(page,'상태')).toBeVisible();
  await expect(list).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(list).toContainText('생산 중');
  await expect(list).toBeFocused();
  expect(await edits(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(editor(page, '상태')).toHaveCount(0);
  expect(await edits(page)).toEqual([['1', 'status', 'making']]);
  await expect(editButton(page, 1, '상태')).toBeFocused();
  await expect(page.locator('tbody tr').first()).toContainText('생산 중');
});

test('escape on a closed list keeps the original and other moves ask about the draft', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '상태').click();
  const list = editor(page, '상태').getByRole('combobox');
  await list.click();
  await page.getByRole('option', { name: '생산 중' }).click();
  await page.getByRole('button', { name: '다음' }).click();
  await expect(editor(page, '상태').getByRole('alert')).toHaveText('바꾼 값을 저장하거나 취소한 뒤 계속해주세요.');
  await expect(list).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('tbody tr').first()).toContainText('접수');
  await expect(editButton(page, 1, '상태')).toBeFocused();
  expect(await edits(page)).toEqual([]);
});

test('an empty option, checks and options of a row work in the list', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '상태').click();
  await editor(page, '상태').getByRole('combobox').click();
  await expect(page.getByRole('option')).toHaveText(['지정 안 함', '접수', '생산 중', '출고']);
  await expect(page.getByRole('option', { name: '출고' })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('option', { name: '지정 안 함' }).click();
  await save(page, '상태').click();
  await expect(editor(page, '상태').getByRole('alert')).toHaveText('상태를 골라주세요.');
  await expect(editor(page, '상태').getByRole('combobox')).toBeFocused();
  await expect(editor(page, '상태').getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
  await page.keyboard.press('Escape');
  await editButton(page, 4, '상태').click();
  await editor(page, '상태').getByRole('combobox').click();
  await expect(page.getByRole('option')).toHaveText(['접수', '생산 중']);
  expect(await edits(page)).toEqual([]);
  await expect(editButton(page, 2, '상태')).toHaveCount(0);
});

test('a date is typed or picked, and an unreadable one stays to be fixed', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '납기일').click();
  const input = editor(page, '납기일').getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('2026-13-45');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('2026-13-45');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await save(page, '납기일').click();
  await expect(input).toBeFocused();
  expect(await edits(page)).toEqual([]);
  await input.fill('20201231');
  await page.keyboard.press('Enter');
  await expect(editor(page, '납기일').getByRole('alert')).toHaveText('2026년 이후 날짜를 입력해주세요.');
  await input.fill('20261224');
  await page.keyboard.press('Enter');
  expect(await edits(page)).toEqual([['1', 'due', '2026-12-24']]);
  await expect(editButton(page, 1, '납기일')).toBeFocused();

  await editButton(page, 3, '납기일').click();
  await editor(page, '납기일').getByRole('button', { name: '달력 열기' }).click();
  const calendar = page.getByRole('dialog');
  await expect(calendar).toBeVisible();
  await expect(save(page,'납기일')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(save(page,'납기일')).toBeVisible();
  await expect(input).toHaveValue('2026-12-03');
  await editor(page, '납기일').getByRole('button', { name: '달력 열기' }).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(calendar).toHaveCount(0);
  await expect(input).toHaveValue('2026-12-04');
  expect(await edits(page)).toHaveLength(1);
  await save(page, '납기일').click();
  expect((await edits(page)).at(-1)).toEqual(['3', 'due', '2026-12-04']);
  // An emptied date is an empty string.
  await editButton(page, 3, '납기일').click();
  await input.fill('');
  await page.keyboard.press('Enter');
  expect((await edits(page)).at(-1)).toEqual(['3', 'due', '']);
});

test('typed text that the date picker has not read yet is still a draft', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '납기일').click();
  await editor(page, '납기일').getByRole('textbox').fill('2026-1');
  await page.getByRole('button', { name: '다음' }).click();
  await expect(editor(page, '납기일').getByRole('textbox')).toHaveValue('2026-1');
  await expect(editor(page, '납기일').getByRole('alert')).toHaveText('바꾼 값을 저장하거나 취소한 뒤 계속해주세요.');
});

test('an app control shares the draft and may save at once', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '등급').click();
  await expect(editor(page, '등급').getByRole('button', { name: 'A', exact: true })).toBeFocused();
  await editor(page, '등급').getByRole('button', { name: 'B', exact: true }).click();
  expect(await edits(page)).toEqual([]);
  await save(page, '등급').click();
  expect(await edits(page)).toEqual([['1', 'grade', 'B']]);
  await page.evaluate(() => { window.instant = true; });
  await editButton(page, 1, '등급').click();
  await editor(page, '등급').getByRole('button', { name: 'C', exact: true }).click();
  expect((await edits(page)).slice(1)).toEqual([['1', 'grade', 'C']]);
  await expect(editButton(page, 1, '등급')).toBeFocused();
});

test('a row that changes underneath leaves an untouched editor free', async ({ page }) => {
  await mount(page);
  await editButton(page, 1, '상태').click();
  await page.evaluate(() => window.refresh());
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.locator('[role="status"]').first()).toContainText('6–10');
});

for (const [name, width, gridProps] of [['a pinned grid', 900, { maxHeight: 300 }], ['a narrow panel', 360, { maxHeight: 300 }], ['cards', 360, { cardBreakpoint: 500 }]]) {
  test(`lists and calendars stay whole in ${name}`, { tag: '@theme' }, async ({ page }) => {
    await mount(page, { gridProps }, { css: `#root { max-width: ${width}px; }` });
    const inside = async locator => {
      await expect(locator).toBeVisible();
      const [box, view] = [await locator.boundingBox(), page.viewportSize()];
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(view.width);
      expect(box.y + box.height).toBeLessThanOrEqual(view.height);
      expect(await locator.evaluate(element => { const box = element.getBoundingClientRect(); return [[.1, .1], [.9, .1], [.1, .9], [.9, .9]].every(([x, y]) => element.contains(document.elementFromPoint(box.left + box.width * x, box.top + box.height * y))); })).toBe(true);
    };
    await editButton(page, 1, '상태').click();
    await editor(page, '상태').getByRole('combobox').click();
    await inside(page.getByRole('listbox'));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await editButton(page, 3, '납기일').click();
    await editor(page, '납기일').getByRole('button', { name: '달력 열기' }).click();
    await inside(page.getByRole('dialog'));
  });
}
