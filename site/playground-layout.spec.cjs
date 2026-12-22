const {test, expect} = require('@playwright/test');
const {editor, open, noOverflow, views} = require('./tests/playground.cjs');

const settle = dialog => dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
const overflow = region => region.evaluate(element => ({
  x: element.scrollWidth > element.clientWidth + 1,
  y: element.scrollHeight > element.clientHeight + 1,
}));

test('Dialog follows size and closeOnBackdrop and returns focus to its button', views, async ({page, context}) => {
  const editing = await open(page, context, 'dialog', 'Dialog');
  const opener = editing.preview.getByRole('button', {name: '팀원 초대 열기', exact: true});
  const dialog = page.getByRole('dialog', {name: '팀원 초대', exact: true});
  await opener.focus();
  await opener.press('Enter');
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  await editing.choose('size', 'sm');
  await editing.toggle('closeOnBackdrop');
  await editing.resize('Home');
  await opener.focus();
  await opener.press('Enter');
  await expect(dialog).toBeVisible();
  await settle(dialog);
  // The dialog follows the screen, not the narrow example area.
  const width = await dialog.evaluate(element => element.offsetWidth);
  expect(Math.abs(width - Math.min(360, page.viewportSize().width - 60))).toBeLessThanOrEqual(1);
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  await expect(editing.code).toContainText('<Dialog size="sm" closeOnBackdrop open={open}');
  await editing.copy();
  await editing.reset();
  await expect(editing.code).toContainText('<Dialog open={open}');
  expect(await noOverflow(page)).toBe(true);
});

test('Drawer opens from each side and keeps open on the backdrop when set', views, async ({page, context}) => {
  const editing = await open(page, context, 'drawer', 'Drawer');
  const opener = editing.preview.getByRole('button', {name: '작업 요약 열기', exact: true});
  const drawer = page.getByRole('dialog', {name: '작업 요약', exact: true});
  const viewport = page.viewportSize();
  const show = async () => {
    await opener.focus();
    await opener.press('Enter');
    await expect(drawer).toBeVisible();
    await settle(drawer);
  };
  await editing.choose('size', 'sm');
  for (const side of ['left', 'top', 'right', 'bottom']) {
    await editing.choose('side', side);
    await show();
    const box = await drawer.boundingBox();
    const gap = {left: box.x, top: box.y, right: viewport.width - box.x - box.width, bottom: viewport.height - box.y - box.height};
    expect(Math.abs(gap[side]), side).toBeLessThanOrEqual(1);
    const length = side === 'left' || side === 'right' ? box.width : box.height;
    expect(Math.abs(length - 320), side).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
  }
  // The bottom panel leaves the backdrop above it free on every screen.
  await show();
  await page.mouse.click(10, 10);
  await expect(drawer).toBeHidden();
  await editing.toggle('closeOnBackdrop', false);
  await show();
  await page.mouse.click(10, 10);
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(editing.code).toContainText('<Drawer side="bottom" size="sm" closeOnBackdrop={false} open={open}');
  await editing.copy();
  await editing.reset();
  await expect(editing.root.getByRole('switch', {name: 'closeOnBackdrop', exact: true})).toBeChecked();
  await expect(editing.code).toContainText('<Drawer open={open}');
  expect(await noOverflow(page)).toBe(true);
});

test('Table scrolls inside its own region in both directions', views, async ({page, context}) => {
  const editing = await open(page, context, 'table', 'Table');
  const region = editing.preview.getByRole('region', {name: '지점별 매출', exact: true});
  const row = region.locator('tbody tr').first();
  const height = () => row.evaluate(element => element.getBoundingClientRect().height);
  expect((await overflow(region)).y).toBe(false);
  const initial = await height();
  await editing.choose('size', 'sm');
  await expect.poll(height).toBeLessThan(initial);
  await editing.choose('size', 'lg');
  await expect.poll(height).toBeGreaterThan(initial);

  await editing.choose('maxHeight', '200');
  await expect.poll(async () => (await overflow(region)).y).toBe(true);
  await region.focus();
  await page.keyboard.press('PageDown');
  await expect.poll(() => region.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await expect(region.getByRole('columnheader', {name: '지점', exact: true})).toBeInViewport();

  await editing.resize('Home');
  await expect.poll(async () => (await overflow(region)).x).toBe(true);
  expect(await noOverflow(page)).toBe(true);
  await expect(editing.code).toContainText('<Table scrollLabel="지점별 매출" size="lg" maxHeight={200} style=');
  await editing.copy();
  await editing.reset();
  await expect.poll(async () => (await overflow(region)).y).toBe(false);
});

test('DataGrid sorts and pages only while they are allowed', views, async ({page, context}) => {
  const editing = await open(page, context, 'data-grid', 'DataGrid');
  const grid = editing.preview.getByRole('group', {name: '최근 주문', exact: true});
  const rows = grid.locator('tbody tr[data-grid-row-id]');
  const sort = grid.locator('.idsDataGrid-sort');
  const scroll = grid.locator('.idsDataGrid-scroll');
  await expect(rows).toHaveCount(5);
  await sort.last().focus();
  await sort.last().press('Enter');
  await expect(grid.locator('thead th').last()).toHaveAttribute('aria-sort', 'ascending');
  await expect(rows.first()).toContainText('화이트보드');
  const next = grid.getByRole('button', {name: '다음', exact: true});
  await next.focus();
  await next.press('Enter');
  await expect(grid.getByRole('status')).toContainText('6–10 / 12');
  await expect(rows.first()).toContainText('책상 조명');

  await editing.toggle('열 정렬 허용', false);
  await expect(sort).toHaveCount(0);
  await editing.toggle('페이지 나누기', false);
  await expect(rows).toHaveCount(12);
  await expect(rows.first()).toContainText('무선 키보드');
  await expect(next).toHaveCount(0);
  expect((await overflow(scroll)).y).toBe(true);
  await editing.resize('Home');
  await expect.poll(async () => (await overflow(scroll)).x).toBe(true);
  expect(await noOverflow(page)).toBe(true);
  await expect(editing.code).toContainText('pagination={false}');
  expect((await editing.code.textContent()).match(/sortable: false/g)).toHaveLength(3);
  await editing.copy();
  await editing.reset();
  await expect(rows).toHaveCount(5);
  await expect(sort).toHaveCount(3);
  // Page size and pagination must stay inside the preview even at its smallest width.
  await expect.poll(() => editing.preview.evaluate(node => node.scrollWidth - node.clientWidth)).toBe(0);
});

test('shared settings open in a new tab, reset there only, and earlier section links still work', views, async ({page, context}) => {
  for (const [name, id, off, code] of [
    ['Drawer', 'drawer', 'closeOnBackdrop', 'closeOnBackdrop={false}'],
    ['DataGrid', 'data-grid', '페이지 나누기', 'pagination={false}'],
  ]) {
    const editing = await open(page, context, id, name);
    await editing.toggle(off, false);
    const link = await editing.link();
    const tab = await context.newPage();
    await tab.goto(link);
    const shared = editor(tab, name);
    const control = shared.root.getByRole('switch', {name: off, exact: true});
    await expect(control).not.toBeChecked();
    await expect(shared.code).toContainText(code);
    await shared.reset();
    await expect(control).toBeChecked();
    await expect(editing.code).toContainText(code);
    await tab.close();
  }
  for (const [route, title] of [['dialog', '다이얼로그 너비 비교'], ['drawer', '위치와 크기'], ['table', '스크롤 테이블']]) {
    await page.goto(`/index.html#/components/${route}?section=doc-components-${route}-section-2`);
    await expect(page.getByRole('heading', {name: title, exact: true, level: 2})).toBeFocused();
  }
});
