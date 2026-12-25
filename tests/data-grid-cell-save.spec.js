const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #280: a cell waits for the server, keeps a refused draft and never answers for another cell.
const source = `
  const first = Array.from({length: 12}, (_, index) => ({id: String(index + 1), name: '작업 ' + (index + 1), team: '개발', hours: index + 1}));
  window.requests = [];
  export default function () {
    const [rows, setRows] = React.useState(first), [loading, setLoading] = React.useState(false);
    window.setLoading = setLoading;
    window.setRows = update => setRows(current => (0, eval)(update)(current));
    const save = change => new Promise((resolve, reject) => window.requests.push({
      change: [change.rowId, change.columnId, change.value],
      accept: value => { setRows(current => current.map(row => row.id === change.rowId ? {...row, [change.columnId]: value ?? change.value} : row)); resolve(); },
      refuse: error => resolve({error}), fail: () => reject(new Error('network')),
    }));
    const columns = [
      {id: 'name', header: '이름', accessor: row => row.name, width: 240, editable: row => !row.locked, validate: value => value.trim() ? undefined : '이름을 입력해주세요.'},
      {id: 'team', header: '팀', accessor: row => row.team, width: 200, editable: true, editor: 'select', editorOptions: ['개발', '디자인'].map(value => ({value, label: value}))},
      {id: 'hours', header: '시간', accessor: row => row.hours, width: 220, editable: true, editor: 'number'},
    ];
    return <><button>밖</button><ui.DataGrid label="작업 목록" rows={rows} loading={loading} columns={columns} getRowId={row => row.id} getRowLabel={row => 'R' + row.id} defaultPageSize={5}
      onCellEdit={() => window.requests.push('sync')} onCellSave={save} /></>;
  }
`;
const mount = async page => { expect(await mountPackage(page, source, { css: '#root { max-width: 900px; }', strict: true })).toEqual([]); };
const requests = page => page.evaluate(() => window.requests.map(item => item.change ?? item));
const answer = (page, index, method, value) => page.evaluate(([index, method, value]) => { window.requests[index][method](value); }, [index, method, value]);
const editor = (page, column = '이름') => page.getByRole('group', { name: `${column} 편집`, exact: true });
const cellButton = (page, name) => page.getByRole('button', { name, exact: true });
const input = page => editor(page).locator('input');
async function send(page, value = '새 이름', row = 1) {
  await cellButton(page, `R${row} 이름 편집`).click();
  await input(page).fill(value);
  await page.keyboard.press('Enter');
}
const live = page => page.locator('.idsDataGrid-root > [aria-live]');

test('enter and the save button send one request, and success returns to the cell', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  await cellButton(page, 'R1 이름 편집').click();
  await input(page).fill('새 이름');
  // Both presses reach the editor before React renders the first one.
  await page.evaluate(() => { const [save] = document.querySelectorAll('.idsDataGrid-editorButton'); save.click(); save.click(); });
  await page.keyboard.press('Enter');
  expect(await requests(page)).toEqual([['1', 'name', '새 이름']]);
  await expect(editor(page)).toHaveAttribute('aria-busy', 'true');
  await expect(editor(page).getByRole('status')).toHaveText('저장하고 있습니다.');
  await expect(input(page)).toBeFocused();
  await expect(input(page)).toHaveAttribute('readonly', '');
  // The server may store another value than the one that was typed.
  await answer(page, 0, 'accept', '확정한 이름');
  await expect(editor(page)).toHaveCount(0);
  await expect(page.locator('tbody tr').first()).toContainText('확정한 이름');
  await expect(cellButton(page, 'R1 이름 편집')).toBeFocused();
  await expect(live(page)).toHaveText('R1 이름 저장 완료');
});

test('unchanged and invalid values never reach the server', async ({ page }) => {
  await mount(page);
  await send(page, '작업 1');
  await expect(editor(page)).toHaveCount(0);
  await send(page, ' ');
  await expect(editor(page).getByRole('alert')).toHaveText('이름을 입력해주세요.');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  expect(await requests(page)).toEqual([]);
});

test('a refused draft keeps its value and reason, and a retry or the original ends it', async ({ page }) => {
  await mount(page);
  await send(page);
  await answer(page, 0, 'refuse', '같은 이름이 있습니다.');
  await expect(editor(page).getByRole('alert')).toHaveText('저장하지 못했습니다. 같은 이름이 있습니다.');
  await expect(input(page)).toHaveValue('새 이름');
  await expect(input(page)).toBeFocused();
  await expect(input(page), 'the value itself passed the checks').not.toHaveAttribute('aria-invalid', 'true');
  await expect(input(page)).toHaveAccessibleDescription('저장하지 못했습니다. 같은 이름이 있습니다.');
  await page.keyboard.press('Enter');
  await answer(page, 1, 'fail');
  await expect(editor(page).getByRole('alert')).toHaveText('저장하지 못했습니다. 잠시 후 다시 저장해주세요.');
  await input(page).fill('다른 이름');
  await expect(editor(page).getByRole('alert')).toHaveCount(0);
  await cellButton(page, '이름 저장').click();
  await answer(page, 2, 'accept');
  await expect(page.locator('tbody tr').first()).toContainText('다른 이름');
  expect(await requests(page)).toEqual([['1', 'name', '새 이름'], ['1', 'name', '새 이름'], ['1', 'name', '다른 이름']]);
  await send(page, '버릴 이름');
  await answer(page, 3, 'refuse', '거절');
  await expect(editor(page).getByRole('alert')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('tbody tr').first()).toContainText('다른 이름');
  await expect(cellButton(page, 'R1 이름 편집')).toBeFocused();
});

test('answers in another order reach their own cells and leave the focus alone', async ({ page }) => {
  await mount(page);
  await send(page, '하나', 1);
  // The first cell waits without holding up the second one.
  await send(page, '둘', 2);
  await expect(cellButton(page, 'R1 이름 저장 중')).toBeVisible();
  await page.getByRole('button', { name: '밖' }).focus();
  await answer(page, 1, 'accept');
  await expect(page.locator('tbody tr').nth(1)).toContainText('둘');
  await expect(editor(page)).toHaveCount(0);
  await answer(page, 0, 'refuse', '하나는 쓸 수 없습니다.');
  await expect(page.getByRole('button', { name: '밖' })).toBeFocused();
  await expect(cellButton(page, 'R2 이름 편집')).toBeVisible();
  await expect(live(page)).toHaveText('R1 이름 저장 실패, 다시 편집. 저장하지 못했습니다. 하나는 쓸 수 없습니다.');
  await expect(page.locator('tbody tr').first()).toContainText('작업 1');
  await cellButton(page, 'R1 이름 저장 실패, 다시 편집').click();
  await expect(input(page)).toHaveValue('하나');
  await expect(editor(page).getByRole('alert')).toHaveText('저장하지 못했습니다. 하나는 쓸 수 없습니다.');
  // The refused value is a draft again.
  await page.getByRole('button', { name: '다음' }).click();
  await expect(editor(page).getByRole('alert')).toBeVisible();
  await expect(input(page)).toBeFocused();
});

test('sorting, paging, reloading and removing rows never show the answer elsewhere', async ({ page }) => {
  await mount(page);
  await send(page, '하나', 1);
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.locator('tbody tr').first()).toContainText('작업 6');
  await answer(page, 0, 'refuse', '거절');
  await expect(page.locator('tbody')).not.toContainText('거절');
  await expect(page.locator('tbody [role="alert"]')).toHaveCount(0);
  await expect(page.locator('tbody .idsIcon-root').first()).toBeVisible();
  await page.getByRole('button', { name: '이전' }).click();
  await expect(cellButton(page, 'R1 이름 저장 실패, 다시 편집')).toBeVisible();
  // The list is read again in another order while the second request runs.
  await cellButton(page, 'R1 이름 저장 실패, 다시 편집').click();
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.setLoading(true));
  await page.evaluate(() => { window.setRows('rows => [...rows].reverse()'); window.setLoading(false); });
  await expect(page.locator('tbody tr').first()).toContainText('작업 12');
  await expect(page.locator('tbody [aria-label*="저장"]')).toHaveCount(0);
  await answer(page, 1, 'accept');
  await expect(page.locator('tbody')).not.toContainText('하나');
  // A row that is gone cannot show its answer, and its ID keeps nothing for others.
  await send(page, '열둘', 12);
  await page.evaluate(() => window.setRows("rows => rows.filter(row => row.id !== '12')"));
  await answer(page, 2, 'fail');
  await expect(page.locator('tbody [aria-label*="저장"]')).toHaveCount(0);
  await expect(page.locator('tbody tr').first()).toContainText('작업 11');
});

test('escape stops watching a slow request, and the cell keeps showing it', async ({ page }) => {
  await mount(page);
  await cellButton(page, 'R1 팀 편집').click();
  await editor(page, '팀').getByRole('combobox').click();
  await page.getByRole('option', { name: '디자인' }).click();
  await page.keyboard.press('Enter');
  await expect(editor(page, '팀')).toHaveAttribute('aria-busy', 'true');
  await page.keyboard.press('Escape');
  const waiting = cellButton(page, 'R1 팀 저장 중');
  await expect(waiting).toBeFocused();
  await waiting.click();
  await expect(editor(page, '팀').getByRole('status')).toHaveText('저장하고 있습니다.');
  await page.keyboard.press('Enter');
  expect(await requests(page)).toEqual([['1', 'team', '디자인']]);
  await answer(page, 0, 'accept');
  await expect(page.locator('tbody tr').first()).toContainText('디자인');
  await expect(cellButton(page, 'R1 팀 편집')).toBeFocused();
});

test('a row that becomes read-only drops its open editor and cannot save the draft', async ({ page }) => {
  await mount(page);
  const button = cellButton(page, 'R1 이름 편집');
  await button.click();
  await input(page).fill('저장 전');
  await page.evaluate(() => window.setRows('rows => rows.map(row => ({...row, locked: true}))'));
  await expect(editor(page)).toHaveCount(0);
  await expect(button).toHaveCount(0);
  await page.keyboard.press('Enter');
  expect(await requests(page)).toEqual([]);
  await page.evaluate(() => window.setRows('rows => rows.map(row => ({...row, locked: false}))'));
  await button.click();
  await expect(input(page)).toHaveValue('작업 1');
});

test('a late save in another grid leaves the current editor focused', async ({ page }) => {
  const two = source.replace('export default function ()', 'function Grid()')
    + 'export default function Pair() { return <><Grid /><Grid /></>; }';
  expect(await mountPackage(page, two)).toEqual([]);
  const buttons = cellButton(page, 'R1 이름 편집');
  await buttons.first().click();
  await input(page).fill('새 이름');
  await page.keyboard.press('Enter');
  await buttons.last().click();
  await expect(input(page).last()).toBeFocused();
  await answer(page, 0, 'accept');
  await expect(editor(page)).toHaveCount(1);
  await expect(input(page)).toBeFocused();
});
