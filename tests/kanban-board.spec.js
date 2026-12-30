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

test('a column with room left stays neutral, and the warning starts when it is full', { tag: '@theme' }, async ({ page }) => {
  await mountPackage(page, app(), { width: '960px' });
  await page.evaluate(() => { document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; });
  const column = page.getByRole('group', { name: /^진행 중/ });
  const status = column.locator('.idsKanbanBoard-limitStatus'), fill = column.locator('.idsKanbanBoard-meterFill');
  /** The color that a token has in the current theme. */
  const token = name => page.evaluate(value => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(${value})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);
  const fillTo = count => page.evaluate(total => window.setCards(Array.from({ length: total }, (_, index) => ({ id: `c${index}`, title: `작업 ${index}`, columnId: 'doing' }))), count);
  for (const [count, state, words, text, bar] of [
    [1, 'near', '1장 더 가능', '--ids-text-secondary', '--ids-text-muted'],
    [2, 'full', '가득 참', '--ids-warning', '--ids-warning'],
    [3, 'exceeded', '1장 초과', '--ids-text-danger', '--ids-danger'],
  ]) {
    await fillTo(count);
    await expect(column).toHaveAttribute('data-limit', state);
    await expect(status).toHaveText(words);
    await expect(status).toHaveCSS('color', await token(text));
    await expect(fill).toHaveCSS('background-color', await token(bar));
  }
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

/** Every option of the board at once, with cards of different heights. */
const full = (props = '', count = 6) => `
  window.changes = [];
  window.opened = [];
  window.actions = React.createRef();
  const columns = [{id:'todo', title:'할 일', color:'neutral'}, {id:'doing', title:'진행 중', color:'info', limit:${count}}, {id:'done', title:'완료', color:'success', locked:true}];
  const assignees = [{id:'kim', name:'김서연'}, {id:'lee', name:'이하늘'}];
  const initial = Array.from({length:${count}}, (_, index) => ({id:'c' + index, title:'카드 ' + index, columnId: columns[index % 2].id, team: index % 3 ? 'in' : 'out', memo: index % 4 === 0 ? '두 줄이 넘는 메모입니다. 상자마다 완충재를 넣고 겉면에 표시합니다. 담당자에게도 알립니다.' : ''}));
  const lanes = {lanes:[{id:'in', title:'입고팀'}, {id:'out', title:'출고팀'}], getLaneId: card => card.team, setLaneId: (card, team) => ({...card, team})};
  const memo = card => card.memo;
  export default () => {
    const [cards, setCards] = React.useState(initial);
    const [value, setColumns] = React.useState(columns);
    return <ui.KanbanBoard label="작업 보드" columns={value} cards={cards} renderCard={memo} actionsRef={window.actions}
      onCardsChange={(next, change) => { window.changes.push(change); setCards(next); }} ${props} />;
  };`;
const everything = 'assignees={assignees} onColumnsChange={setColumns} collapsible selectable defaultSelectedCardIds={["c2"]} onCardAdd={draft => setCards([...cards, {id:"new" + cards.length, ...draft}])} onCardOpen={card => window.opened.push(card.id)} renderCardFooter={() => "1월 6일까지"}';
const violations = async page => {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(() => window.axe.run(document.querySelector('#root')).then(result => result.violations.map(({ id, nodes }) => [id, nodes.map(node => node.html.slice(0, 160))])));
};
const listOf = (page, title) => page.getByRole('group', { name: new RegExp(`^${title}`) }).locator('.idsKanbanBoard-list');

test('dark columns sit between the canvas and cards and respect the app column class', async ({page}) => {
  await mountPackage(page, app('classNames={{column:"app-column"}}',
    '<div data-theme="dark"><div id="area">{board}</div></div>'));
  const column = page.locator('.app-column').first();
  // Resolve color-mix to the same sRGB bytes as the solid surfaces.
  const rgb = element => element.evaluate(node => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = getComputedStyle(node).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  expect(await rgb(column)).toEqual([31, 31, 31]);
  expect(await rgb(card(page, 't1'))).toEqual([38, 38, 38]);
  await page.locator('#area').evaluate(el => { el.dataset.theme = 'light'; });
  await expect(column).toHaveCSS('background-color', 'rgb(245, 245, 245)');
  await page.locator('#area').evaluate(el => { delete el.dataset.theme; });
  await page.addStyleTag({content: '.app-column { background: #202831; }'});
  await expect(column).toHaveCSS('background-color', 'rgb(32, 40, 49)');
});

test('dark selected cards keep secondary details legible with the standalone styles', {tag: '@theme'}, async ({page}) => {
  await mountPackage(page, app('selectable defaultSelectedCardIds={["t1"]} renderCardFooter={() => "1월 6일까지"}',
    '<div data-theme="dark" style={{background:"var(--ids-canvas)",color:"var(--ids-text)"}}>{board}</div>'));
  await expect(card(page, 't1')).toHaveAttribute('data-selected', 'true');
  const details = id => card(page, id).getByText('1월 6일까지');
  await expect(details('t1')).toBeVisible();
  expect(await details('t1').evaluate(node => getComputedStyle(node).color))
    .not.toBe(await details('t2').evaluate(node => getComputedStyle(node).color));
  expect(await violations(page)).toEqual([]);
});

test('focusCard reaches every card of a long column, one after another', async ({ page }) => {
  const errors = await mountPackage(page, full('virtualized onCardOpen={() => {}} style={{height: 480}}', 2000), { width: '960px' });
  expect(await page.locator('[data-kanban-card]').count()).toBeLessThan(80);
  // The next goal is out of view while the last one still has the focus.
  for (const index of [0, 1998, 1014, 6, 1014, 0, 962, 1999]) {
    expect(await page.evaluate(id => window.actions.current.focusCard(id), `c${index}`)).toBe(true);
    await expect(page.getByRole('button', { name: `카드 ${index}`, exact: true })).toBeFocused();
    await expect(card(page, `c${index}`)).toBeInViewport({ ratio: 0.9 });
  }
  expect(await page.evaluate(() => window.actions.current.focusCard('missing'))).toBe(false);
  await expect(page.getByRole('button', { name: '카드 1999', exact: true })).toBeFocused();
  // The keyboard goes on from there.
  await handle(page, '카드 1999').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Home');
  await expect(page.locator('[data-kanban-marker]')).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(handle(page, '카드 1999')).toBeFocused();
  await expect(card(page, 'c1999')).toBeInViewport({ ratio: 0.9 });
  await expect(card(page, 'c1999')).toHaveAttribute('aria-posinset', '1');
  await expect(card(page, 'c1999')).toHaveAttribute('aria-setsize', '1000');
  expect(errors).toEqual([]);
});

test('a drag scrolls a long column of uneven cards and drops the card where the marker is', async ({ page }) => {
  await mountPackage(page, full('virtualized style={{height: 420}}', 600), { width: '960px' });
  const list = listOf(page, '할 일');
  const area = await list.boundingBox();
  await grab(page, handle(page, '카드 1'));
  await page.mouse.move(area.x + 60, area.y + area.height - 6, { steps: 8 });
  await expect.poll(() => list.evaluate(node => node.scrollTop)).toBeGreaterThan(900);
  await page.mouse.move(area.x + 60, area.y + area.height / 2);
  // The dragged card stays in the document, or the pointer events would end.
  await expect(card(page, 'c1')).toHaveCount(1);
  const marker = page.locator('[data-kanban-marker]');
  await expect(marker).toBeInViewport();
  const after = await marker.evaluate(node => node.nextElementSibling.dataset.kanbanCard);
  await page.mouse.up();
  await expect(handle(page, '카드 1')).toBeFocused();
  await expect(card(page, 'c1')).toBeInViewport({ ratio: 0.9 });
  expect(await card(page, 'c1').evaluate(node => node.nextElementSibling.dataset.kanbanCard)).toBe(after);
  // Cards follow each other without a hole or an overlap, whatever their height.
  await list.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(card(page, 'c598')).toBeInViewport({ ratio: 0.9 });
  const gaps = await list.evaluate(node => [...node.querySelectorAll('[data-kanban-card]')].map(item => item.getBoundingClientRect())
    .flatMap((box, index, all) => index && box.top - all[index - 1].bottom < 40 ? [Math.round(box.top - all[index - 1].bottom)] : []));
  expect(new Set(gaps)).toEqual(new Set([8]));
});

test('the marked place is as high as the card, and the card stays marked after it lands', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mountPackage(page, full(), { width: '960px' });
  const height = (await card(page, 'c1').boundingBox()).height;
  await grab(page, card(page, 'c1'), [20, 20]);
  await over(page, card(page, 'c2'), 0.1);
  const marker = page.locator('[data-kanban-marker]');
  await expect(marker).toHaveText('카드 1');
  expect((await marker.boundingBox()).height).toBeCloseTo(height, 0);
  // The card is still seen at the place it leaves.
  await expect(card(page, 'c1')).toHaveCSS('outline-style', 'dashed');
  await page.mouse.up();
  await expect(card(page, 'c1')).toHaveAttribute('data-landed', 'true');
  await expect(card(page, 'c1')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('[data-landed]')).toHaveCount(0, { timeout: 4000 });
  // Without motion it is marked the same, and the color changes at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: '‘카드 1’ 이동 메뉴' }).click();
  await page.getByRole('menuitem', { name: '‘완료’ 열로 이동' }).click();
  await expect(card(page, 'c1')).toHaveAttribute('data-landed', 'true');
  expect(await card(page, 'c1').evaluate(node => Math.max(...getComputedStyle(node).transitionDuration.split(',').map(Number.parseFloat)))).toBeLessThan(0.01);
  await expect(card(page, 'c1')).toHaveCSS('outline-style', 'solid');
});

test('lanes line up across the columns, and a drag to another lane changes the card', { tag: ['@theme'] }, async ({ page }) => {
  await mountPackage(page, full(`swimlanes={lanes} ${everything}`), { width: '960px' });
  const boxes = await page.locator('[data-kanban-column]').evaluateAll(columns => columns.map(column => [
    column.getBoundingClientRect().left, ...[...column.querySelectorAll('.idsKanbanBoard-cell')].map(cell => Math.round(cell.getBoundingClientRect().top)),
  ]));
  expect(boxes[0][0]).toBeLessThan(40);
  expect(new Set(boxes.map(([, ...tops]) => tops.join())).size).toBe(1);
  // No heading covers a card.
  const covered = await page.evaluate(() => {
    const heads = [...document.querySelectorAll('.idsKanbanBoard-lane')].map(node => node.getBoundingClientRect());
    return [...document.querySelectorAll('[data-kanban-card]')].filter(node => { const box = node.getBoundingClientRect(); return heads.some(head => head.top < box.bottom && head.bottom > box.top); }).length;
  });
  expect(covered).toBe(0);
  const target = page.getByRole('list', { name: '출고팀 완료' });
  await grab(page, handle(page, '카드 1'));
  const box = await target.boundingBox();
  await page.mouse.move(box.x + 60, box.y + 20, { steps: 8 });
  await expect(target.locator('[data-kanban-marker]')).toHaveCount(1);
  await page.mouse.up();
  await expect(target.locator('[data-kanban-card]')).toHaveText(/카드 1/);
  expect(await page.evaluate(() => window.changes.map(change => [change.fromLaneId, change.toLaneId, change.laneCard.team, change.toColumnId]))).toEqual([['in', 'out', 'out', 'done']]);
  expect(await violations(page)).toEqual([]);
});

test('the title opens the card on a click and moves it on a drag', async ({ page }) => {
  await mountPackage(page, full('onCardOpen={card => window.opened.push(card.id)}'), { width: '960px' });
  const title = page.getByRole('button', { name: '카드 1', exact: true });
  await title.click();
  expect(await page.evaluate(() => window.opened)).toEqual(['c1']);
  await grab(page, title);
  await over(page, card(page, 'c0'), 0.1);
  await page.mouse.up();
  expect(await changes(page)).toEqual([['c1', 'todo', 0]]);
  // The release after a drag is not a click.
  expect(await page.evaluate(() => window.opened)).toEqual(['c1']);
  await title.press('Enter');
  expect(await page.evaluate(() => window.opened)).toEqual(['c1', 'c1']);
});

test('buttons lead to the columns outside the view and leave when all of them fit', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mountPackage(page, full(), isMobile ? {} : { width: '420px' });
  const nav = page.getByRole('group', { name: '열 바로가기' });
  await expect(nav.getByRole('button')).toHaveText(['할 일3', '진행 중3/6', '완료0']);
  await expect(nav.getByRole('button', { name: /할 일/ })).toHaveAttribute('aria-current', 'true');
  await nav.getByRole('button', { name: /완료/ }).click();
  const last = page.getByRole('group', { name: /^완료/ });
  await expect(last).toBeInViewport({ ratio: 0.9 });
  await expect(last).toBeFocused();
  await expect(nav.getByRole('button', { name: /완료/ })).toHaveAttribute('aria-current', 'true');
  await expect(nav.getByRole('button', { name: /할 일/ })).not.toHaveAttribute('aria-current', 'true');
  if (isMobile) return;
  await page.locator('#root').evaluate(node => { node.style.width = '900px'; for (let item = node.firstElementChild; item && !item.matches('.idsKanbanBoard-root'); item = item.firstElementChild) item.style.width = '900px'; });
  await expect(nav).toHaveCount(0);
});

test('a card dropped on a collapsed column goes to its end', async ({ page }) => {
  await mountPackage(page, full('collapsible defaultCollapsedColumnIds={["doing"]}'), { width: '960px' });
  const column = page.getByRole('group', { name: /^진행 중/ });
  expect((await column.boundingBox()).width).toBeLessThan(60);
  await grab(page, card(page, 'c0'), [20, 20]);
  const box = await column.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 100, { steps: 8 });
  await expect(column).toHaveAttribute('data-over', 'true');
  await page.mouse.up();
  expect(await changes(page)).toEqual([['c0', 'doing', 3]]);
  const expand = page.getByRole('button', { name: '‘진행 중’ 열 펼치기' });
  await expect(expand).toBeFocused();
  await expand.click();
  await expect(column.locator('[data-kanban-card]').last()).toContainText('카드 0');
});

test('every option together fits a phone and has no accessibility violation', { tag: ['@mobile', '@theme'] }, async ({ page, isMobile }) => {
  await mountPackage(page, full(everything));
  await page.getByRole('button', { name: '‘할 일’에 카드 추가' }).click();
  await page.getByRole('textbox', { name: '새 카드 제목' }).fill('라벨 확인');
  await page.keyboard.press('Enter');
  await expect(listOf(page, '할 일').locator('[data-kanban-card]').last()).toContainText('라벨 확인');
  await expect(page.getByRole('textbox', { name: '새 카드 제목' })).toBeFocused();
  await expect(page.getByRole('textbox', { name: '새 카드 제목' })).toBeInViewport();
  expect(await violations(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  for (const item of await page.locator('[data-kanban-card]').all())
    expect(await item.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  if (!isMobile) return;
  // A finger has no hover, so the buttons are large and as dark as the text.
  const [size, color, text] = await handle(page, '카드 0').evaluate(node => [node.getBoundingClientRect().width, getComputedStyle(node).color, getComputedStyle(node.closest('li')).color]);
  expect(size).toBeGreaterThanOrEqual(32);
  expect(color).toBe(text);
});

test('a long board with lanes renders a few cards and scrolls each place on its own', async ({ page }) => {
  // With a few cards the headings do not take the room that is left.
  for (const count of [6, 1200]) {
    await mountPackage(page, full('virtualized swimlanes={lanes} onCardOpen={() => {}}', count), { width: '960px' });
    const heads = await page.locator('.idsKanbanBoard-lane').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
    expect(Math.max(...heads)).toBeLessThan(48);
  }
  expect(await page.locator('[data-kanban-card]').count()).toBeLessThan(120);
  const list = page.getByRole('list', { name: '출고팀 할 일' });
  expect(await list.evaluate(node => node.scrollHeight > node.clientHeight * 2)).toBe(true);
  expect(await page.evaluate(() => window.actions.current.focusCard('c1194'))).toBe(true);
  await expect(page.getByRole('button', { name: '카드 1194', exact: true })).toBeFocused();
  await expect(card(page, 'c1194')).toBeInViewport({ ratio: 0.9 });
});
