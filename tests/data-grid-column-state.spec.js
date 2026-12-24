const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #185: hidden columns and widths that an app saved lay out the same after a reload, and one
// pointer or keyboard action reports one change.
const source = `
  const rows = Array.from({length: 6}, (_, index) => ({id: String(index + 1), name: '항목 ' + (index + 1)}));
  const text = (id, header, options) => ({id, header, accessor: row => row.name + ' ' + header, ...options});
  const columns = [
    text('name', '이름', {pinned: 'start', width: 160, minWidth: 120, maxWidth: 260}),
    text('title', '제목', {flex: 2, minWidth: 140}),
    text('ratio', '비율', {width: '20%', minWidth: 100}),
    text('owner', '담당', {flex: 1, minWidth: 120, maxWidth: 240}),
    text('memo', '메모', {flex: 1, minWidth: 120}),
  ];
  const load = () => JSON.parse(localStorage.getItem('grid') || '{}');
  window.widthCalls = [];
  window.hiddenCalls = [];
  export default function () {
    const [saved, setSaved] = React.useState(load);
    const save = next => setSaved(current => {
      const value = {...current, ...next};
      localStorage.setItem('grid', JSON.stringify(value));
      return value;
    });
    const controlled = !window.uncontrolled;
    return <ui.DataGrid label="요청 목록" rows={rows} columns={columns} getRowId={row => row.id} searchable={false}
      {...(controlled
        ? {hiddenColumnIds: saved.hidden ?? [], columnWidths: saved.widths ?? {}}
        : {defaultHiddenColumnIds: load().hidden ?? [], defaultColumnWidths: load().widths ?? {}})}
      onHiddenColumnIdsChange={hidden => { window.hiddenCalls.push(hidden); if (!window.refuse) save({hidden}); }}
      onColumnWidthsChange={widths => { window.widthCalls.push(widths); if (!window.refuse) save({widths}); }} />;
  }
`;
const css = '#root { max-width: 900px; }';
const separator = (page, name) => page.getByRole('separator', {name: `${name} 열 너비`});
const layout = page => page.locator('.idsDataGrid-table thead tr').first().locator('th').evaluateAll(cells => cells.map(cell => {
  const {left, right} = cell.getBoundingClientRect();
  return {name: cell.textContent.slice(0, 2), left: Math.round(left), right: Math.round(right)};
}));
const widths = async page => Object.fromEntries((await layout(page)).map(cell => [cell.name, cell.right - cell.left]));
/** Columns stay side by side, and a pinned one only covers others after scrolling. */
function expectSideBySide(cells) {
  for (let index = 1; index < cells.length; index += 1) expect(cells[index].left).toBe(cells[index - 1].right);
}
async function drag(page, name, distance) {
  await separator(page, name).scrollIntoViewIfNeeded();
  const box = await separator(page, name).boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const part of [.25, .5, .75, 1]) await page.mouse.move(x + distance * part, y);
  return () => page.mouse.up();
}
const calls = page => page.evaluate(() => window.widthCalls);

for (const uncontrolled of [false, true]) {
  test(`${uncontrolled ? 'default' : 'controlled'} settings lay out the same after a reload`, async ({ page }) => {
    await page.addInitScript(value => { window.uncontrolled = value; }, uncontrolled);
    let errors = await mountPackage(page, source, {css, strict: true});
    const before = await widths(page);
    const end = await drag(page, '담당', 40);
    expect((await widths(page))['담당']).toBe(before['담당'] + 40);
    expect(await calls(page), 'nothing is reported while dragging').toEqual([]);
    await end();
    expect(await calls(page)).toHaveLength(1);
    const dragged = await widths(page);
    expect(dragged).toMatchObject({이름: 160, 제목: before['제목'], 비율: before['비율'], 담당: before['담당'] + 40});
    await separator(page, '이름').press('ArrowRight');
    expect(await calls(page)).toHaveLength(2);

    await page.getByRole('button', {name: '표시 열'}).click();
    await page.getByRole('checkbox', {name: '비율'}).click();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => window.hiddenCalls)).toEqual([['ratio']]);
    const saved = await layout(page);
    expectSideBySide(saved);
    expect(saved.map(cell => cell.name)).toEqual(['이름', '제목', '담당', '메모']);
    expect(errors).toEqual([]);

    errors = await mountPackage(page, source, {css, strict: true});
    expect(await layout(page)).toEqual(saved);
    expect(await calls(page), 'restoring is not a change').toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('restored widths respect limits, pinning and a narrower viewport', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('grid', JSON.stringify({widths: {name: 900, title: 10, owner: 500, gone: 300}, hidden: ['gone']})));
  const errors = await mountPackage(page, source, {css});
  expect(await widths(page)).toMatchObject({이름: 260, 제목: 140, 담당: 240});
  expectSideBySide(await layout(page));
  await page.setViewportSize({width: 640, height: 700});
  await expect.poll(async () => (await widths(page))['비율']).toBe(121);
  expect(await widths(page)).toEqual({이름: 260, 제목: 140, 비율: 121, 담당: 240, 메모: 120});
  expectSideBySide(await layout(page));
  await page.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollLeft = 200; });
  const [name, title] = await layout(page);
  expect(name.left, 'the pinned column stays at the start').toBe(await page.locator('.idsDataGrid-scroll').evaluate(element => Math.round(element.getBoundingClientRect().left)));
  expect(title.left).toBeLessThan(name.right);
  expect(errors).toEqual([]);
});

test('a refused change returns to the previous widths and columns', async ({ page }) => {
  await page.addInitScript(() => { window.refuse = true; });
  const errors = await mountPackage(page, source, {css});
  const before = await layout(page);
  const end = await drag(page, '담당', 40);
  expect(await layout(page)).not.toEqual(before);
  await end();
  expect(await layout(page)).toEqual(before);
  await separator(page, '제목').press('ArrowRight');
  expect(await layout(page)).toEqual(before);
  expect(await calls(page)).toHaveLength(2);
  await page.getByRole('button', {name: '표시 열'}).click();
  await page.getByRole('checkbox', {name: '비율'}).click();
  await expect(page.getByRole('checkbox', {name: '비율'})).toBeChecked();
  expect(await layout(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('double click and Enter reset one column and report once', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('grid', JSON.stringify({widths: {name: 200, memo: 300}})));
  await mountPackage(page, source, {css});
  await separator(page, '이름').dblclick();
  expect((await widths(page))['이름']).toBe(160);
  expect(await calls(page)).toEqual([{memo: 300}]);
  await separator(page, '메모').press('Enter');
  expect(await calls(page)).toEqual([{memo: 300}, {}]);
  await separator(page, '이름').dblclick();
  expect(await calls(page), 'a column at its own width has nothing to reset').toHaveLength(2);
});

test('dragging follows the pointer in a right-to-left table', async ({ page }) => {
  await mountPackage(page, source, {css});
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const before = await widths(page);
  const end = await drag(page, '이름', -30);
  await end();
  expect((await widths(page))['이름']).toBe(before['이름'] + 30);
  expect(await calls(page)).toEqual([{name: before['이름'] + 30}]);
});

test('a column removed while it is dragged leaves no unfinished width', async ({ page }) => {
  await page.addInitScript(() => { window.uncontrolled = false; });
  const errors = await mountPackage(page, source.replace('const [saved,', `const [short, setShort] = React.useState(false);
    window.remove = setShort;
    const [saved,`).replace('columns={columns}', "columns={short ? columns.filter(column => column.id !== 'owner') : columns}"), {css});
  const before = await layout(page);
  const end = await drag(page, '담당', 40);
  await page.evaluate(() => window.remove(true));
  await end();
  await page.evaluate(() => window.remove(false));
  expect(await layout(page)).toEqual(before);
  expect(await calls(page)).toEqual([]);
  expect(errors).toEqual([]);
});
