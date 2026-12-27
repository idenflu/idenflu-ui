const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #274, #275: columns move by pointer and keyboard, and stay fixed to either edge.
const source = `
  const rows = Array.from({length: 40}, (_, index) => ({id: String(index + 1), index: index + 1}));
  const column = (id, header, options) => ({id, header, accessor: row => header + ' ' + row.index, width: 160, ...options});
  window.orders = [];
  export default function () {
    const [props, setProps] = React.useState(window.initial ?? {});
    window.setProps = next => setProps(current => ({...current, ...next}));
    const { pins = {item: 'start', manage: 'end'}, small, ...rest } = props;
    const width = small ? {width: 120} : {};
    const columns = [
      column('item', '품목', {filter: 'text', ...width}), column('partner', '거래처', width), column('status', '상태', width), column('due', '납기일', width),
      column('amount', '금액', {align: 'end', accessor: row => row.index, ...width}),
      column('manage', '관리', {sortable: false, width: 140, cell: row => <ui.Button size="sm">{'상세 ' + row.index}</ui.Button>}),
    ].map(item => ({...item, pinned: pins[item.id]}));
    return <ui.DataGrid label="발주 목록" rows={rows} columns={columns} getRowId={row => row.id} selectable reorderable defaultPageSize={5}
      onColumnOrderChange={order => window.orders.push(order)} {...rest} />;
  }
`;
const css = '#root { max-width: 900px; }';
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const setProps = async (page, props) => { await page.evaluate(props => window.setProps(props), props); await settle(page); };
const header = (page, id) => page.locator(`th[data-grid-column="${id}"]`);
const handle = (page, name) => page.getByRole('button', { name: `${name} 열 이동` });
const order = page => page.locator('th[data-grid-column]').evaluateAll(cells => cells.map(cell => cell.dataset.gridColumn));
const orders = page => page.evaluate(() => window.orders);
async function press(page, locator, toX) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + Math.sign(toX - box.x) * 10, box.y + box.height / 2);
  await page.mouse.move(toX, box.y + box.height / 2, { steps: 4 });
}
const mount = async (page, initial = {}, options = {}) => {
  await page.addInitScript(value => { window.initial = value; }, initial);
  expect(await mountPackage(page, source, { css, ...options })).toEqual([]);
  await settle(page);
};

/** Header, filter and body cells of each column, relative to the scroll area. */
const geometry = page => page.locator('.idsDataGrid-table').evaluate(table => {
  const area = table.closest('.idsTable-scroll'), box = area.getBoundingClientRect(), left = box.left + area.clientLeft;
  const cells = row => [...row.cells].map(cell => { const rect = cell.getBoundingClientRect(); return [Math.round(rect.left - left), Math.round(rect.right - left)]; });
  const visible = (cell, point) => { const hit = document.elementFromPoint(...point); return !!hit && cell.contains(hit); };
  const last = table.tBodies[0].rows[1].cells[table.tHead.rows[0].cells.length - 1], rect = last.getBoundingClientRect();
  return {
    width: area.clientWidth, scroll: area.scrollWidth - area.clientWidth, head: cells(table.tHead.rows[0]), filter: table.tHead.rows[1] && cells(table.tHead.rows[1]), body: cells(table.tBodies[0].rows[1]),
    lastOnTop: visible(last, [rect.left + rect.width / 2, rect.top + rect.height / 2]),
    filler: [...table.rows].slice(0, 4).map(row => parseFloat(getComputedStyle(row, '::after').width) || 0),
  };
});
const scrollTo = async (page, part) => { await page.locator('.idsDataGrid-scroll').evaluate((area, part) => { area.scrollLeft = (area.scrollWidth - area.clientWidth) * part * (getComputedStyle(area).direction === 'rtl' ? -1 : 1); }, part); await settle(page); };

test('dragging a header moves the column, while a click sorts and the edge resizes', async ({ page }) => {
  await mount(page);
  const partner = await header(page, 'partner').boundingBox();
  await press(page, header(page, 'status').locator('.idsDataGrid-sort'), partner.x + 20);
  await expect(header(page, 'partner')).toHaveAttribute('data-drop', 'before');
  expect(await order(page), 'the table keeps its order until the drop').toEqual(['item', 'partner', 'status', 'due', 'amount', 'manage']);
  await page.mouse.up();
  expect(await order(page)).toEqual(['item', 'status', 'partner', 'due', 'amount', 'manage']);
  await expect(header(page, 'status')).toHaveAttribute('aria-sort', 'none');
  await expect(page.locator('tbody tr').first().locator('td').nth(2)).toHaveText('상태 1');
  expect(await orders(page)).toHaveLength(1);
  // The next press on the same header sorts again.
  await header(page, 'status').locator('.idsDataGrid-sort').click();
  await expect(header(page, 'status')).toHaveAttribute('aria-sort', 'ascending');
  const before = await header(page, 'status').boundingBox();
  await press(page, page.getByRole('separator', { name: '상태 열 너비' }), before.x + before.width + 40);
  await page.mouse.up();
  expect((await header(page, 'status').boundingBox()).width).toBeGreaterThan(before.width + 20);
  expect(await orders(page)).toHaveLength(1);
});

test('escape cancels a drag without sorting or moving', async ({ page }) => {
  await mount(page);
  const due = await header(page, 'due').boundingBox();
  await press(page, header(page, 'partner').locator('.idsDataGrid-sort'), due.x + due.width - 10);
  await expect(header(page, 'partner')).toHaveAttribute('data-moving', 'true');
  await page.keyboard.press('Escape');
  await expect(header(page, 'partner')).not.toHaveAttribute('data-moving', 'true');
  await page.mouse.up();
  expect(await orders(page)).toEqual([]);
  await expect(header(page, 'partner')).toHaveAttribute('aria-sort', 'none');
  // Keyboard sorting still works right after the cancelled drag.
  await header(page, 'partner').locator('.idsDataGrid-sort').focus();
  await page.keyboard.press('Enter');
  await expect(header(page, 'partner')).toHaveAttribute('aria-sort', 'ascending');
});

test('a drag near the edge scrolls to columns outside the view', async ({ page }) => {
  await mount(page, {}, { css: '#root { max-width: 620px; }' });
  const area = await page.locator('.idsDataGrid-scroll').boundingBox();
  await press(page, header(page, 'partner').locator('.idsDataGrid-sort'), area.x + area.width - 12);
  await expect.poll(() => page.locator('.idsDataGrid-scroll').evaluate(area => area.scrollWidth - area.clientWidth - area.scrollLeft)).toBeLessThan(2);
  await page.mouse.up();
  expect(await order(page)).toEqual(['item', 'status', 'due', 'amount', 'partner', 'manage']);
});

for (const direction of ['ltr', 'rtl']) test(`the keyboard moves a column and keeps focus in ${direction}`, async ({ page }) => {
  await mount(page);
  await page.evaluate(value => { document.documentElement.dir = value; }, direction);
  await settle(page);
  const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  await handle(page, '거래처').focus();
  await page.keyboard.press('Space');
  await expect(handle(page, '거래처')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press(forward);
  await page.keyboard.press(forward);
  await expect(page.locator('.idsDataGrid-root > [aria-live]')).toHaveText('거래처 열, 6개 중 4번째 위치');
  await page.keyboard.press('Enter');
  expect(await order(page)).toEqual(['item', 'status', 'due', 'partner', 'amount', 'manage']);
  await expect(page.locator('.idsDataGrid-root > [aria-live]')).toHaveText('거래처 열을 6개 중 4번째로 옮겼습니다.');
  await expect(handle(page, '거래처')).toBeFocused();
});

test('a header drag follows the pointer in right-to-left layouts', async ({ page }) => {
  await mount(page);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await settle(page);
  const status = await header(page, 'status').boundingBox();
  await press(page, header(page, 'partner').locator('.idsDataGrid-sort'), status.x + 20);
  await page.mouse.up();
  expect(await order(page)).toEqual(['item', 'status', 'partner', 'due', 'amount', 'manage']);
});

for (const direction of ['ltr', 'rtl']) test(`both pinned edges stay aligned while scrolling in ${direction}`, { tag: '@theme' }, async ({ page }) => {
  await mount(page, { pins: { item: 'start', amount: 'end', manage: 'end' } });
  await page.evaluate(value => { document.documentElement.dir = value; }, direction);
  await settle(page);
  for (const part of [0, .5, 1]) {
    await scrollTo(page, part);
    const box = await geometry(page);
    expect(box.scroll).toBeGreaterThan(80);
    expect(box.filter).toEqual(box.head);
    expect(box.body).toEqual(box.head);
    const [amount, manage] = box.head.slice(-2);
    expect([amount, manage]).toEqual(direction === 'rtl' ? [[140, 300], [0, 140]] : [[box.width - 300, box.width - 140], [box.width - 140, box.width]]);
    expect(box.head.slice(0, 2)).toEqual(direction === 'rtl' ? [[box.width - 52, box.width], [box.width - 212, box.width - 52]] : [[0, 52], [52, 212]]);
    expect(box.lastOnTop).toBe(true);
  }
});

test('hiding, resizing and moving keep the end columns side by side', async ({ page }) => {
  await mount(page, { pins: { item: 'start', due: 'end', amount: 'end', manage: 'end' } });
  const check = async () => {
    const { head, body, width } = await geometry(page);
    expect(body).toEqual(head);
    const end = head.slice(-3);
    expect(end[2][1]).toBe(width);
    expect(end[1][1]).toBe(end[2][0]);
    expect(end[0][1]).toBe(end[1][0]);
    return end.map(([left, right]) => right - left);
  };
  expect(await check()).toEqual([160, 160, 140]);
  // The separator of an end column is on its start edge and follows the pointer.
  const separator = page.getByRole('separator', { name: '금액 열 너비' }), box = await separator.boundingBox();
  await press(page, separator, box.x - 40);
  await page.mouse.up();
  expect((await check())[1]).toBeGreaterThan(190);
  await handle(page, '금액').focus();
  for (const key of ['Enter', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'Enter']) await page.keyboard.press(key);
  expect(await order(page)).toEqual(['item', 'partner', 'status', 'amount', 'due', 'manage']);
  await check();
  await setProps(page, { hiddenColumnIds: ['due', 'partner'] });
  const { head, body, width } = await geometry(page);
  expect(body).toEqual(head);
  expect(head.at(-1)[1]).toBe(width);
  expect(head.at(-2)[1]).toBe(head.at(-1)[0]);
});

test('spare width goes before the end columns with their lines and header', { tag: '@theme' }, async ({ page }) => {
  await mount(page, { small: true, hiddenColumnIds: ['partner', 'due'], showColumnDividers: true, defaultSelectedRowIds: ['2'] });
  const box = await geometry(page);
  expect(box.scroll).toBe(0);
  expect(box.body).toEqual(box.head);
  expect(box.head.at(-1)).toEqual([box.width - 140, box.width]);
  expect(Math.min(...box.filler)).toBeGreaterThan(200);
  // The header of the gap is painted by the filler, not by the body behind it.
  const [gap, base] = await page.locator('.idsDataGrid-table').evaluate(table => ['::after', null].map(part => getComputedStyle(part ? table.tHead.rows[0] : table.tHead.rows[0].cells[1], part).backgroundColor));
  expect(gap).toBe(base);
});

test('one line separates the scrolling and the end columns', async ({ page }) => {
  await mount(page, { showColumnDividers: true, showSideBorders: true });
  const lines = await page.locator('tbody tr').first().evaluate(row => {
    const [before, last] = [...row.cells].slice(-2).map(cell => getComputedStyle(cell));
    return { shadow: before.boxShadow, end: before.borderInlineEndWidth, start: last.borderInlineStartWidth, outer: last.borderInlineEndWidth, own: last.boxShadow };
  });
  expect(lines).toMatchObject({ end: '0px', start: '1px', outer: '0px', own: 'none' });
  expect(lines.shadow).toBe('none');
  // The shade of the hidden columns stands before the pinned one.
  const shade = await page.locator('.idsDataGrid-scroll').evaluate(area => { const { insetInlineStart, inlineSize } = getComputedStyle(area, '::after'); return area.clientWidth - parseFloat(insetInlineStart) - parseFloat(inlineSize); });
  expect(Math.round(shade)).toBe(140);
});

test('narrow panels and phones release both edges, and widening pins them again', async ({ page }) => {
  await mount(page, { pins: { item: 'start', manage: 'end' } });
  const first = await geometry(page);
  await page.locator('#root').evaluate(root => { root.style.width = '360px'; });
  await settle(page);
  await expect(page.locator('.idsDataGrid-root')).toHaveAttribute('data-pinning', 'released');
  const check = async () => {
    await scrollTo(page, 0);
    const before = await geometry(page);
    for (let index = 1; index < before.body.length; index += 1) expect(before.body[index][0]).toBe(before.body[index - 1][1]);
    expect(before.head).toEqual(before.body);
    // Every middle column and the last action can be reached with the keyboard.
    for (const name of ['거래처', '상태', '납기일', '금액']) {
      await page.locator('th').getByRole('button', { name, exact: true }).focus();
      await settle(page);
      const [cell, area] = [await page.locator('th').getByRole('button', { name, exact: true }).boundingBox(), await page.locator('.idsDataGrid-scroll').boundingBox()];
      expect(cell.x).toBeGreaterThanOrEqual(area.x - 1);
      expect(cell.x + cell.width).toBeLessThanOrEqual(area.x + area.width + 1);
    }
    await page.getByRole('button', { name: '상세 2', exact: true }).focus();
    await settle(page);
    expect((await geometry(page)).lastOnTop).toBe(true);
  };
  await check();
  await page.locator('#root').evaluate(root => { root.style.width = ''; });
  await settle(page);
  await scrollTo(page, 0);
  expect((await geometry(page)).head).toEqual(first.head);
  await page.setViewportSize({ width: 320, height: 700 });
  await settle(page);
  await check();
});

test('virtual rows keep both edges and focus moves clear of them', async ({ page }) => {
  await mount(page, { virtualized: true, maxHeight: 300 });
  await page.locator('.idsDataGrid-scroll').evaluate(area => { area.scrollTop = 900; area.scrollLeft = 120; });
  await settle(page);
  const box = await geometry(page);
  expect(box.body).toEqual(box.head);
  expect(box.head.at(-1)).toEqual([box.width - 140, box.width]);
  await scrollTo(page, 0);
  await page.locator('th').getByRole('button', { name: '금액', exact: true }).focus();
  await settle(page);
  const [cell, last] = [await page.locator('th').getByRole('button', { name: '금액', exact: true }).boundingBox(), await header(page, 'manage').boundingBox()];
  expect(cell.x + cell.width).toBeLessThanOrEqual(last.x + 1);
});

test('cards follow the order without handles', async ({ page }) => {
  await mount(page, { defaultColumnOrder: ['item', 'amount', 'partner', 'status', 'due', 'manage'], cardBreakpoint: 500 });
  await page.locator('#root').evaluate(root => { root.style.width = '360px'; });
  await settle(page);
  await expect(page.locator('.idsDataGrid-card').first().locator('dt')).toHaveText(['금액', '거래처', '상태', '납기일', '관리']);
  await expect(page.locator('[data-grid-move]')).toHaveCount(0);
});

test('touch drags only from the handle', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1000, height: 700 } });
  const page = await context.newPage();
  await page.goto(test.info().project.use.baseURL + '/tests/fixtures/blank.html');
  await mount(page);
  const session = await context.newCDPSession(page);
  const drag = async (locator, toX) => {
    const box = await locator.boundingBox(), y = box.y + box.height / 2;
    const send = (type, x) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', box.x + box.width / 2);
    for (const part of [.2, .5, 1]) await send('touchMove', box.x + box.width / 2 + (toX - box.x - box.width / 2) * part);
    await send('touchEnd');
    await settle(page);
  };
  const status = await header(page, 'status').boundingBox();
  await drag(header(page, 'partner').locator('.idsDataGrid-sort'), status.x + 140);
  expect(await orders(page)).toEqual([]);
  await scrollTo(page, 0);
  await drag(handle(page, '거래처'), status.x + 140);
  expect(await order(page)).toEqual(['item', 'status', 'partner', 'due', 'amount', 'manage']);
  await context.close();
});
