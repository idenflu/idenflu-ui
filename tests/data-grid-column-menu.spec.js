const { test, expect } = require('@playwright/test');
const { expectIcon } = require('../site/tests/icon-shapes.cjs');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #343: the settings of a column in its header.
const source = `
  const rows = Array.from({ length: 12 }, (_, index) => ({ id: String(index), index }));
  const columns = Array.from({ length: 8 }, (_, index) => ({ id: 'c' + index, header: '항목 ' + index, accessor: row => row.index * (index + 1), width: 160, align: index % 2 ? 'end' : 'start', filter: 'text', pinned: index === 0 ? 'start' : index === 7 ? 'end' : undefined }));
  window.requests = [];
  export default function Test() {
    const [request, change] = React.useState({ query: '', filters: {}, sortModel: [], page: 1, pageSize: 20 });
    const [props, set] = React.useState({});
    window.view = set;
    return <ui.DataGrid label="설정" rows={rows} columns={columns} getRowId={row => row.id} reorderable columnMenu maxHeight={260} showColumnFilterToggle
      server={{ request, rowCount: 12, onRequestChange: next => { window.requests.push(next); change(next); } }} {...props} />;
  }
`;
const button = (page, index) => page.getByRole('button', { name: `항목 ${index} 열 설정` });
const order = page => page.locator('thead [data-grid-column]').evaluateAll(cells => cells.map(cell => cell.dataset.gridColumn));

test('opening the menu neither sorts nor moves, and shows the column with its state @theme', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '800px' });
  await button(page, 1).click();
  const menu = page.getByRole('menu', { name: '항목 1 열 설정' });
  await expect(menu).toContainText('항목 1');
  await expect(menu).toContainText('정렬 안 함');
  expect(await page.evaluate(() => window.requests)).toEqual([]);
  const box = await button(page, 1).boundingBox();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button(page, 1)).toBeFocused();
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 250, box.y + 5, { steps: 4 });
  await page.mouse.up();
  expect(await order(page)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);
  expect(errors).toEqual([]);
});

test('each choice sends one request and shows in the header', async ({ page }) => {
  await mountPackage(page, source, { width: '800px' });
  await button(page, 1).press('Enter');
  await expect(page.getByRole('menuitem', { name: '오름차순 정렬' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-grid-column="c1"]')).toHaveAttribute('aria-sort', 'descending');
  expect((await page.evaluate(() => window.requests)).map(request => request.sortModel)).toEqual([[{ columnId: 'c1', direction: 'desc' }]]);
  await expect(button(page, 1)).toBeFocused();
  await button(page, 2).click();
  await page.getByRole('menuitem', { name: '필터 입력으로 이동' }).click();
  await expect(page.getByRole('textbox', { name: '항목 2 필터' })).toBeFocused();
  await page.keyboard.type('3');
  await button(page, 2).click();
  await page.getByRole('menuitem', { name: '필터 조건 지우기' }).click();
  await expect(page.getByRole('textbox', { name: '항목 2 필터' })).toHaveValue('');
  expect(await page.evaluate(() => window.requests.length)).toBe(3);
});

test('the whole menu is on screen from both pinned edges, a scrolled column and a phone @mobile', async ({ page }) => {
  await mountPackage(page, source, { width: page.viewportSize().width < 600 ? '288px' : '640px' });
  await page.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollLeft = 200; });
  for (const index of [0, 2, 7]) {
    await button(page, index).click();
    const menu = page.getByRole('menu', { name: `항목 ${index} 열 설정` });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox(), view = page.viewportSize();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    expect(box.y + box.height).toBeLessThanOrEqual(view.height + 1);
    const hit = await menu.getByRole('menuitem').first().evaluate(element => { const { left, top, width, height } = element.getBoundingClientRect(); return element.contains(document.elementFromPoint(left + width / 2, top + height / 2)); });
    expect(hit, 'nothing covers it').toBe(true);
    await page.keyboard.press('Escape');
  }
});

test('pin icons follow the inline edges and the width icons show the action in LTR and RTL', async ({ page }) => {
  await mountPackage(page, source, { width: '800px' });
  for (const dir of ['ltr', 'rtl']) {
    await page.locator('html').evaluate((html, value) => { html.dir = value; }, dir);
    await button(page, 1).click();
    const item = name => page.getByRole('menuitem', {name});
    for (const [label, icon] of [['앞쪽에 고정', 'pin-column-start'], ['끝쪽에 고정', 'pin-column-end']]) {
      const svg = await expectIcon(item(label), icon);
      await expect(svg).toHaveCSS('transform', dir === 'rtl' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    }
    await expectIcon(item(/너비 .*늘리기/), 'column-widen');
    await expectIcon(item(/너비 .*줄이기/), 'column-narrow');
    await item(dir === 'ltr' ? '끝쪽에 고정' : '앞쪽에 고정').click();
    await expect(page.locator('thead [data-grid-column="c1"]')).toHaveAttribute('data-pinned', dir === 'ltr' ? 'end' : 'start');
  }
});

test('hiding and pinning continue at a column that is still there', async ({ page }) => {
  await mountPackage(page, source, { width: '800px' });
  await button(page, 2).click();
  await page.getByRole('menuitem', { name: '열 숨기기' }).click();
  await expect(button(page, 3)).toBeFocused();
  await button(page, 3).click();
  await page.getByRole('menuitem', { name: '끝쪽에 고정' }).click();
  expect(await order(page)).toEqual(['c0', 'c1', 'c4', 'c5', 'c6', 'c3', 'c7']);
  await expect(button(page, 3)).toBeFocused();
  await expect(button(page, 3)).toBeInViewport();
  await page.getByRole('button', { name: '표시 열' }).click();
  await page.getByRole('button', { name: '기본 열 복원' }).click();
  expect(await order(page)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']);
});

test('the button leaves the label on the line of its values', async ({ page }) => {
  await mountPackage(page, source, { width: '800px' });
  const lines = await page.evaluate(() => ['c1', 'c2'].map(id => {
    const text = element => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect(); };
    const header = document.querySelector(`[data-grid-column="${id}"]`), label = text(header.querySelector('.idsDataGrid-sort > span')), value = text(document.querySelector(`tbody tr:last-child [data-grid-column-id="${id}"] > span`));
    const menu = header.querySelector('.idsDataGrid-menuButton').getBoundingClientRect(), handle = header.querySelector('.idsDataGrid-move').getBoundingClientRect(), edge = header.querySelector('.idsDataGrid-resize').getBoundingClientRect();
    const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5;
    return [Math.abs(id === 'c1' ? label.right - value.right : label.left - value.left) <= 1, apart(menu, label), apart(menu, handle), apart(menu, edge)];
  }));
  expect(lines).toEqual([[true, true, true, true], [true, true, true, true]]);
});
