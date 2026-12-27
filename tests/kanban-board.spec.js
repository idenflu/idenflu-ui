const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

// The built package and styles.css alone. The app keeps the cards and records each change.
const app = (props = '', wrap = 'board') => `
  window.changes = [];
  window.opened = 0;
  const columns = [{id:'todo', title:'할 일'}, {id:'doing', title:'진행 중', limit:2}, {id:'done', title:'완료'}];
  const initial = [
    ...['입고 수량 확인', '파손 상품 사진 등록', '송장 재출력'].map((title, index) => ({id:'t' + (index + 1), title, columnId:'todo'})),
    {id:'d1', title:'반품 검수', columnId:'doing', assigneeId:'kim'},
  ];
  const assignees = [{id:'kim', name:'김서연'}, {id:'lee', name:'이하늘'}];
  export default () => {
    const [cards, setCards] = React.useState(initial);
    window.setCards = setCards;
    const board = <ui.KanbanBoard label="작업 보드" columns={columns} cards={cards} assignees={assignees}
      renderCard={card => <button type="button" className="open" onClick={() => { window.opened += 1; }}>{card.title} 상세</button>}
      onCardsChange={(next, change) => { window.changes.push(change); setCards(next); }} ${props} />;
    return ${wrap};
  };`;
const card = (page, id) => page.locator(`[data-kanban-card="${id}"]`);
const handle = (page, title) => page.getByRole('button', { name: `‘${title}’ 옮기기` });
/** Card ids of each column, in order. */
const order = page => page.locator('.idsKanbanBoard-list').evaluateAll(lists => lists.map(list => [...list.querySelectorAll('[data-kanban-card]')].map(node => node.dataset.kanbanCard).join(' ')));
const changes = page => page.evaluate(() => window.changes.map(change => [change.card.id, change.toColumnId, change.toIndex]));
async function grab(page, locator, position) {
  const box = await locator.boundingBox();
  const [x, y] = position ?? [box.width / 2, box.height / 2];
  await page.mouse.move(box.x + x, box.y + y);
  await page.mouse.down();
}
/** Moves over the upper or lower part of a card. */
async function over(page, locator, part) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * part, { steps: 8 });
}

test('dragging a card with the mouse marks the place, moves it once and focuses it', async ({ page }) => {
  const errors = await mountPackage(page, app(), { width: '960px' });
  await grab(page, card(page, 't1'), [20, 20]);
  await over(page, card(page, 'd1'), 0.9);
  await expect(page.locator('[data-over="true"]')).toHaveAccessibleName('진행 중 1장 / 최대 2장');
  await expect(page.locator('[data-kanban-marker]')).toHaveCount(1);
  expect(await order(page)).toEqual(['t1 t2 t3', 'd1', '']);
  await over(page, card(page, 'd1'), 0.1);
  await page.mouse.up();
  expect(await order(page)).toEqual(['t2 t3', 't1 d1', '']);
  await expect(handle(page, '입고 수량 확인')).toBeFocused();
  await expect(page.locator('[data-moving]')).toHaveCount(0);

  // Within a column, and into an empty one.
  await grab(page, handle(page, '송장 재출력'));
  await over(page, card(page, 't2'), 0.1);
  await page.mouse.up();
  await grab(page, card(page, 't2'), [20, 20]);
  const empty = await page.getByRole('group', { name: '완료' }).boundingBox();
  await page.mouse.move(empty.x + 60, empty.y + empty.height - 10, { steps: 8 });
  await page.mouse.up();
  expect(await order(page)).toEqual(['t3', 't1 d1', 't2']);
  expect(await changes(page)).toEqual([['t1', 'doing', 0], ['t3', 'todo', 0], ['t2', 'done', 0]]);
  expect(errors).toEqual([]);
});

test('a fast drag reaches an empty column and can be cancelled outside the board', async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  const empty = page.getByRole('group', { name: '완료' });
  const box = await empty.boundingBox();
  const board = await page.getByRole('group', { name: '작업 보드' }).boundingBox();
  // One move event, with no intermediate stop on the source or another card.
  await grab(page, card(page, 't1'), [20, 20]);
  await page.mouse.move(box.x + 60, box.y + 80);
  await expect(empty).toHaveAttribute('data-over', 'true');
  await page.mouse.move(board.x + 20, board.y + board.height + 80);
  await expect(page.locator('[data-over]')).toHaveCount(0);
  await page.mouse.up();
  await expect(page.locator('[data-moving]')).toHaveCount(0);
  expect(await changes(page)).toEqual([]);

  await grab(page, handle(page, '입고 수량 확인'));
  await page.mouse.move(box.x + 60, box.y + 80);
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['t2 t3', 'd1', 't1']);
  expect(await changes(page)).toEqual([['t1', 'done', 0]]);
});

test('without pointer capture, leaving the board cancels a drag and the next drop works', async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  const source = card(page, 't1');
  // Some browsers accept the capture request but keep targeting the element under the mouse.
  await source.evaluate(node => { node.setPointerCapture = () => {}; });
  const board = await page.getByRole('group', { name: '작업 보드' }).boundingBox();
  await grab(page, source, [20, 20]);
  await over(page, card(page, 'd1'), 0.9);
  await expect(page.locator('[data-over]')).toHaveCount(1);
  await page.mouse.move(board.x + 20, board.y + board.height + 80, { steps: 4 });
  await expect(page.locator('[data-over]')).toHaveCount(0);
  await page.mouse.up();
  await expect(page.locator('[data-moving]')).toHaveCount(0);
  expect(await changes(page)).toEqual([]);

  const empty = await page.getByRole('group', { name: '완료' }).boundingBox();
  await grab(page, source, [20, 20]);
  await page.mouse.move(empty.x + 60, empty.y + 80, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['t2 t3', 'd1', 't1']);
  expect(await changes(page)).toEqual([['t1', 'done', 0]]);
});

test('capturing the pointer keeps a click on the handle and does not move the card', async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  const tool = handle(page, '입고 수량 확인');
  await tool.click();
  await expect(tool).toHaveAttribute('aria-pressed', 'true');
  await tool.click();
  await expect(tool).toHaveAttribute('aria-pressed', 'false');
  expect(await changes(page)).toEqual([]);
});

test('a control in the card keeps its press, and a drag that ends elsewhere changes nothing', async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  const open = page.getByRole('button', { name: '입고 수량 확인 상세' });
  await open.click();
  await grab(page, open);
  await over(page, card(page, 'd1'), 0.9);
  await expect(page.locator('[data-over]')).toHaveCount(0);
  await page.mouse.up();
  expect(await page.evaluate(() => window.opened)).toBe(1);

  await grab(page, card(page, 't1'), [20, 20]);
  await over(page, card(page, 'd1'), 0.9);
  const board = await page.getByRole('group', { name: '작업 보드' }).boundingBox();
  await page.mouse.move(board.x + 20, board.y + board.height + 80, { steps: 4 });
  await expect(page.locator('[data-over]')).toHaveCount(0);
  await page.mouse.up();
  expect(await order(page)).toEqual(['t1 t2 t3', 'd1', '']);
  expect(await changes(page)).toEqual([]);
});

test('a full column shows why it refuses a card', { tag: '@theme' }, async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  await grab(page, card(page, 't1'), [20, 20]);
  await over(page, card(page, 'd1'), 0.9);
  await page.mouse.up();
  await grab(page, card(page, 't2'), [20, 20]);
  await over(page, card(page, 'd1'), 0.9);
  const column = page.locator('[data-blocked="true"][data-over="true"]');
  await expect(column).toContainText('이 열에는 카드를 최대 2장까지 둘 수 있습니다.');
  await expect(page.locator('[data-kanban-marker]')).toHaveCount(0);
  await page.mouse.up();
  await expect(page.getByRole('status')).toHaveText('이 열에는 카드를 최대 2장까지 둘 수 있습니다.');
  expect((await changes(page)).length).toBe(1);
});

test('Escape cancels a drag and a held card without closing the dialog around the board', async ({ page }) => {
  await mountPackage(page, app('', '<ui.Dialog defaultOpen aria-label="작업" size="xl">{board}</ui.Dialog>'));
  const dialog = page.getByRole('dialog', { name: '작업' });
  await grab(page, card(page, 't1'), [20, 20]);
  await over(page, card(page, 't3'), 0.9);
  await expect(page.locator('[data-moving="true"]')).not.toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-moving]')).toHaveCount(0);
  await page.mouse.up();
  await handle(page, '입고 수량 확인').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(handle(page, '입고 수량 확인')).toHaveAttribute('aria-pressed', 'false');
  await expect(dialog).toBeVisible();
  expect(await changes(page)).toEqual([]);
});

test('the keyboard moves a card to a column outside the view and keeps a visible focus', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await mountPackage(page, app());
  await handle(page, '입고 수량 확인').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-kanban-marker]')).toBeInViewport();
  await expect(page.getByRole('status')).toHaveText('‘완료’ 열, 1장 중 1번째');
  await page.keyboard.press('Enter');
  const moved = handle(page, '입고 수량 확인');
  await expect(moved).toBeFocused();
  await expect(card(page, 't1')).toBeInViewport({ ratio: 0.95 });
  expect(await moved.evaluate(node => [node.matches(':focus-visible'), getComputedStyle(node).outlineStyle])).toEqual([true, 'solid']);
  expect(await order(page)).toEqual(['t2 t3', 'd1', 't1']);
  // The app takes the move back while the focus is on the card.
  await page.evaluate(() => window.setCards(cards => cards.map(item => item.id === 't1' ? { ...item, columnId: 'todo' } : item)));
  await expect(moved).toBeFocused();
  await expect(card(page, 't1')).toBeInViewport({ ratio: 0.95 });
});

test('the move menu and the assignee field work without a drag', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mountPackage(page, app());
  const press = locator => isMobile ? locator.tap() : locator.click();
  await press(page.getByRole('button', { name: '‘입고 수량 확인’ 이동 메뉴' }));
  const menu = page.getByRole('menu', { name: '‘입고 수량 확인’ 이동 메뉴' });
  await expect(menu.getByRole('menuitem', { name: '위로 이동', exact: true })).toBeDisabled();
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await press(menu.getByRole('menuitem', { name: '‘완료’ 열로 이동' }));
  expect(await order(page)).toEqual(['t2 t3', 'd1', 't1']);
  await expect(page.getByRole('button', { name: '‘입고 수량 확인’ 이동 메뉴' })).toBeFocused();
  await expect(card(page, 't1')).toBeInViewport({ ratio: 0.95 });
  await press(page.getByRole('combobox', { name: '‘입고 수량 확인’ 담당자' }));
  await press(page.getByRole('option', { name: '이하늘' }));
  await expect(page.getByRole('combobox', { name: '‘입고 수량 확인’ 담당자' })).toHaveText('이하늘');
});

test('a finger moves a card by its handle to the next column and scrolls by the card itself', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await mountPackage(page, app());
  const session = await page.context().newCDPSession(page);
  const touch = (type, x, y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const scroller = page.locator('.idsKanbanBoard-columns');

  const title = await card(page, 't2').getByText('파손 상품 사진 등록', { exact: true }).boundingBox();
  await touch('touchStart', title.x + 100, title.y + 8);
  for (let step = 1; step <= 10; step += 1) await touch('touchMove', title.x + 100 - step * 9, title.y + 8);
  await touch('touchEnd');
  await expect.poll(() => scroller.evaluate(node => node.scrollLeft)).toBeGreaterThan(40);
  expect(await changes(page)).toEqual([]);
  await scroller.evaluate(node => { node.scrollLeft = 0; });

  const tool = handle(page, '입고 수량 확인');
  const size = await tool.boundingBox();
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(24);
  const [x, y] = [size.x + size.width / 2, size.y + size.height / 2];
  await touch('touchStart', x, y);
  for (let step = 1; step <= 10; step += 1) await touch('touchMove', x + (310 - x) * step / 10, y);
  // Held at the edge, the board keeps scrolling. Away from the edge it stops over the next column.
  await page.waitForFunction(() => document.querySelector('.idsKanbanBoard-columns').scrollLeft > 150);
  await touch('touchMove', 160, y);
  await expect(page.getByRole('group', { name: '진행 중 1장' })).toHaveAttribute('data-over', 'true');
  await touch('touchEnd');
  await expect.poll(() => order(page)).toEqual(['t2 t3', 't1 d1', '']);
});

test('columns scroll inside a limited height and long text stays inside its card', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await mountPackage(page, app('className="limited"').replace("'송장 재출력'", "'송장 재출력 요청과 출고 보류 상품의 재고 위치를 다시 확인하고 담당자에게 알림', 'ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMNOPQRSTUVWXYZ'"), { css: '.limited { height: 420px; }' });
  const list = page.locator('.idsKanbanBoard-list').first();
  expect(await list.evaluate(node => node.scrollHeight > node.clientHeight + 40)).toBe(true);
  expect((await page.getByRole('group', { name: '작업 보드' }).boundingBox()).height).toBe(420);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  for (const item of await page.locator('[data-kanban-card]').all())
    expect(await item.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  // The card under the held place comes into view.
  await handle(page, '입고 수량 확인').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await expect(page.locator('[data-kanban-marker]')).toBeInViewport();
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(() => window.axe.run(document.querySelector('#root')).then(result => result.violations.map(({ id, nodes }) => [id, nodes.map(node => node.html.slice(0, 160))])));
  expect(violations).toEqual([]);
});

test('an app class keeps the state of a card and of a column visible', async ({ page }) => {
  await mountPackage(page, app('classNames={{ column: "own", card: "own" }}'), { width: '960px', css: 'body .own { background: #fff; border-color: #ddd; box-shadow: none; }' });
  const column = page.getByRole('group', { name: '할 일 3장' });
  const before = await column.screenshot();
  await handle(page, '입고 수량 확인').focus();
  await page.keyboard.press('Enter');
  await expect(column).toHaveCSS('outline-style', 'solid');
  await expect(card(page, 't1')).toHaveCSS('outline-style', 'dashed');
  expect((await column.screenshot()).equals(before)).toBe(false);
});
