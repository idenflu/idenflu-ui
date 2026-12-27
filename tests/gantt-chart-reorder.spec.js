const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

// What a move does to the list, undo and refusals are checked in packages/react/tests/gantt-chart-reorder.test.mjs.
const tasks = [
  { id: 'a21', parentId: 'a2', name: '초안', start: '2027-01-06', end: '2027-01-07', progress: 40, cost: 300 },
  { id: 'a1', parentId: 'a', name: '인터뷰', start: '2027-01-04', end: '2027-01-05', assignee: '박지호' },
  { id: 'a', name: '준비' },
  { id: 'b', name: '개발', start: '2027-01-11', end: '2027-01-15', dependsOn: ['a21'] },
  { id: 'a2', parentId: 'a', name: '정리' },
  { id: 'c', name: '검수', start: '2027-01-18', end: '2027-01-19', dependencies: [{ taskId: 'a1', type: 'SS' }] },
];
const start = '준비[인터뷰 정리[초안]] 개발 검수';
const mount = (page, props = '', { data = tasks, ...options } = {}) => mountPackage(page, `
  const data = ${JSON.stringify(data)};
  export default function () {
    const [tasks, setTasks] = React.useState(data);
    window.calls ??= 0;
    window.kept = tasks;
    const save = next => { window.calls += 1; setTasks(next); };
    return <main><ui.GanttChart label="구축 일정" tasks={tasks} today="2027-01-06" reorderable onTaskListChange={save} ${props} /></main>;
  }
`, options);
const tree = page => page.evaluate(() => {
  const list = window.kept, known = new Set(list.map(({ id }) => id));
  const below = parent => list.filter(({ parentId }) => (known.has(parentId) ? parentId : null) === parent)
    .map(({ id, name }) => { const inner = below(id); return inner ? `${name}[${inner}]` : name; }).join(' ');
  return below(null);
});
const calls = page => page.evaluate(() => window.calls);
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title', { hasText: new RegExp(`^${name}$`) }) });
const handle = (page, name) => page.getByRole('button', { name: `${name} 순서와 단계 변경`, exact: true });
const undo = page => page.getByRole('button', { name: '이동 실행 취소' });
const line = page => page.locator('.idsGanttChart-moveLine');
const label = page => page.locator('.idsGanttChart-moveLabel');
const scroller = page => page.locator('.idsGanttChart-scroll');
const middle = box => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
const fitsPage = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
const followScheme = page => page.evaluate(() => {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  void document.body.offsetWidth;
  return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
});
const mouse = page => ({
  down: async ({ x, y }) => { await page.mouse.move(x, y); await page.mouse.down(); },
  move: ({ x, y }) => page.mouse.move(x, y, { steps: 5 }),
  up: () => page.mouse.up(),
});
const finger = async page => {
  const cdp = await page.context().newCDPSession(page);
  let last;
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  return {
    down: at => { last = at; return send('touchStart', [at]); },
    move: async at => {
      for (let step = 1; step <= 5; step += 1) await send('touchMove', [{ x: last.x + ((at.x - last.x) * step) / 5, y: last.y + ((at.y - last.y) * step) / 5 }]);
      last = at;
    },
    up: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  };
};
/** Takes a handle to the upper or lower part of another row and to the side. The pointer stays down. */
async function pull(page, pointer, name, { over = name, part = 0.5, by = 0 } = {}) {
  await handle(page, name).scrollIntoViewIfNeeded();
  const from = middle(await handle(page, name).boundingBox()), target = await row(page, over).boundingBox();
  await pointer.down(from);
  await pointer.move({ x: from.x + by, y: over === name ? from.y : target.y + target.height * part });
}

const moves = [
  ['검수', { over: '개발', part: 0.15 }, '준비[인터뷰 정리[초안]] 검수 개발'],
  ['개발', { over: '검수', part: 0.85 }, '준비[인터뷰 정리[초안]] 검수 개발'],
  ['준비', { over: '검수', part: 0.85 }, '개발 검수 준비[인터뷰 정리[초안]]'],
  ['검수', { by: 26 }, '준비[인터뷰 정리[초안]] 개발[검수]'],
  ['정리', { over: '인터뷰', part: 0.15 }, '준비[정리[초안] 인터뷰] 개발 검수'],
];
for (const [name, to, result] of moves) {
  test(`the mouse takes ${name} ${to.over ? `to ${to.over}` : 'one level down'}`, async ({ page }) => {
    const errors = await mount(page), pointer = mouse(page);
    await pull(page, pointer, name, to);
    expect(await calls(page)).toBe(0);
    expect(await tree(page)).toBe(start);
    await pointer.up();
    await expect.poll(() => tree(page)).toBe(result);
    expect(await calls(page)).toBe(1);
    // The dates and links are the same tasks as before.
    expect(await page.evaluate(() => [...window.kept].sort((a, b) => a.id.localeCompare(b.id)).map(({ parentId, ...task }) => task)))
      .toEqual([...tasks].sort((a, b) => a.id.localeCompare(b.id)).map(({ parentId, ...task }) => task));
    await undo(page).click();
    await expect.poll(() => tree(page)).toBe(start);
    expect(await calls(page)).toBe(2);
    expect(errors).toEqual([]);
  });
}

test('a pull to the left leaves the parents, and right to left turns the sides around', async ({ page }) => {
  for (const dir of ['ltr', 'rtl']) {
    await mount(page);
    await page.evaluate(value => { document.documentElement.dir = value; }, dir);
    const sign = dir === 'rtl' ? -1 : 1, pointer = mouse(page);
    await pull(page, pointer, '초안', { by: sign * -26 });
    await pointer.up();
    await expect.poll(() => tree(page), dir).toBe('준비[인터뷰 정리 초안] 개발 검수');
    await pull(page, pointer, '초안', { by: sign * -26 });
    await pointer.up();
    await expect.poll(() => tree(page), dir).toBe('준비[인터뷰 정리] 초안 개발 검수');
    await pull(page, pointer, '검수', { by: sign * 70 });
    await pointer.up();
    await expect.poll(() => tree(page), dir).toBe('준비[인터뷰 정리] 초안 개발[검수]');
  }
});

test('four pixels start a move, and less is a press that opens the menu', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }, testInfo) => {
  const errors = await mount(page);
  await followScheme(page);
  if (isMobile) await handle(page, '검수').tap();
  else {
    const at = middle(await handle(page, '검수').boundingBox());
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x + 2, at.y + 1);
    await page.mouse.up();
  }
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveCount(5);
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {}));
  const { unexpected } = await auditAxe(page, { include: 'body' });
  expect(unexpected).toEqual([]);
  await fitsPage(page);
  await testInfo.attach('menu', { body: await page.screenshot(), contentType: 'image/png' });
  const item = menu.getByRole('menuitem', { name: '들여쓰기' });
  await (isMobile ? item.tap() : item.click());
  await expect.poll(() => tree(page)).toBe('준비[인터뷰 정리[초안]] 개발[검수]');
  await expect(menu).toHaveCount(0);
  if (!isMobile) {
    // A pull ends without the menu.
    await pull(page, mouse(page), '검수', { by: -26 });
    await page.mouse.up();
    await expect.poll(() => tree(page)).toBe(start);
    await expect(menu).toHaveCount(0);
  }
  expect(await calls(page)).toBe(2 - Number(isMobile));
  expect(errors).toEqual([]);
});

test('Escape and a cancelled pointer leave the list, and the bars still move dates', async ({ page }) => {
  await mount(page, 'editable onTasksChange={next => { window.dates = next; }}');
  const pointer = mouse(page);
  await pull(page, pointer, '검수', { over: '개발', part: 0.15 });
  await page.keyboard.press('Escape');
  await pointer.up();
  await expect(line(page)).toHaveCount(0);
  expect([await calls(page), await tree(page)]).toEqual([0, start]);
  // The handle neither starts a bar nor the bar a move.
  await pull(page, pointer, '검수', { by: 26 });
  await pointer.up();
  await expect.poll(() => calls(page)).toBe(1);
  expect(await page.evaluate(() => window.dates)).toBeUndefined();
  const bar = middle(await row(page, '인터뷰').locator('.idsGanttChart-bar').boundingBox());
  await pointer.down(bar);
  await pointer.move({ x: bar.x + 80, y: bar.y });
  await pointer.up();
  await expect.poll(() => page.evaluate(() => window.dates?.length)).toBe(tasks.length);
  expect(await calls(page)).toBe(1);
});

test('the preview shows the number and the new parent', { tag: '@theme' }, async ({ page }, testInfo) => {
  await mount(page, "defaultColumns={['id', 'start']}");
  await followScheme(page);
  const pointer = mouse(page);
  await pull(page, pointer, '검수', { by: 26 });
  await expect(label(page)).toHaveText(/^2\.1 · .*개발$/);
  // Another place moves the line to the edge between its rows.
  const next = await row(page, '인터뷰').boundingBox();
  await page.mouse.move(next.x + 40, next.y + 4, { steps: 3 });
  await expect(label(page)).toHaveText(/^1\.1 · .*준비$/);
  expect(Math.abs((await line(page).boundingBox()).y - next.y)).toBeLessThanOrEqual(1.5);
  const last = await row(page, '개발').boundingBox(), from = middle(await handle(page, '검수').boundingBox());
  await page.mouse.move(from.x, last.y + 4, { steps: 3 });
  await expect(label(page)).toHaveText('2 · 최상위');
  await page.mouse.move(from.x + 26, from.y, { steps: 3 });
  await expect(label(page)).toHaveText(/^2\.1 · .*개발$/);
  const { unexpected } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect(unexpected).toEqual([]);
  await testInfo.attach('preview', { body: await page.screenshot(), contentType: 'image/png' });
  await pointer.up();
  await expect(line(page)).toHaveCount(0);
  await expect(row(page, '검수').getByRole('button', { name: /(^|\s)2\.1(\s|$)/ })).toBeVisible();
});

test('a refused place tells the reason beside the line, and the drop does nothing', async ({ page }, testInfo) => {
  await mount(page, '', { data: tasks.map(task => (task.id === 'c' ? { ...task, dependencies: undefined, dependsOn: ['b'] } : task)) });
  await pull(page, mouse(page), '검수', { by: 26 });
  await expect(line(page)).toHaveAttribute('data-refused', 'true');
  await expect(label(page)).toContainText('연결');
  await testInfo.attach('refused', { body: await page.screenshot(), contentType: 'image/png' });
  await page.mouse.up();
  await expect(line(page)).toHaveCount(0);
  await expect(page.getByRole('menu')).toHaveCount(0);
  expect([await calls(page), await tree(page)]).toEqual([0, start]);
});

test('the handles stand before the names, after an open ID, and pass axe', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }, testInfo) => {
  for (const props of ['', "defaultColumns={['id']}"]) {
    await mount(page, props);
    await followScheme(page);
    await row(page, '정리').hover({ position: { x: 5, y: 8 } });
    const place = await handle(page, '정리').boundingBox(), title = await row(page, '정리').locator('.idsGanttChart-title').boundingBox();
    expect(place.x + place.width).toBeLessThanOrEqual(title.x + 1);
    expect(Math.min(place.width, place.height)).toBeGreaterThanOrEqual(24);
    if (props) {
      const id = await row(page, '정리').getByRole('button', { name: /(^|\s)1\.2(\s|$)/ }).boundingBox();
      // A phone keeps the number above the name, and the handle stands beside both.
      if (isMobile) expect(place.x + place.width).toBeLessThanOrEqual(id.x + 1);
      else expect(id.x + id.width).toBeLessThanOrEqual(place.x + 1);
    }
    const { unexpected } = await auditAxe(page, { include: '.idsGanttChart-root' });
    expect(unexpected).toEqual([]);
    await fitsPage(page);
    await testInfo.attach(`handles ${props}`, { body: await page.screenshot(), contentType: 'image/png' });
  }
});

test('the keyboard reaches a handle, moves the task and goes on from there', async ({ page }) => {
  const errors = await mount(page, 'selectionMode="single"');
  await row(page, '검수').focus();
  await page.keyboard.press('Tab');
  await expect(handle(page, '검수')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect.poll(() => tree(page)).toBe('준비[인터뷰 정리[초안]] 검수 개발');
  await expect(handle(page, '검수')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(handle(page, '검수')).toBeFocused();
  expect(await calls(page)).toBe(1);
  await expect(row(page, '검수')).toHaveAttribute('aria-selected', 'false');
  expect(errors).toEqual([]);
});

test('a finger moves a task on a phone and undoes it', { tag: ['@mobile', '@mobile-only'] }, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const errors = await mount(page), pointer = await finger(page);
  await pull(page, pointer, '검수', { over: '개발', part: 0.15 });
  await testInfo.attach('finger', { body: await page.screenshot(), contentType: 'image/png' });
  await fitsPage(page);
  const tip = await label(page).boundingBox();
  expect(tip.x).toBeGreaterThanOrEqual(0);
  expect(tip.x + tip.width).toBeLessThanOrEqual(320);
  await pointer.up();
  await expect.poll(() => tree(page)).toBe('준비[인터뷰 정리[초안]] 검수 개발');
  await undo(page).tap();
  await expect.poll(() => tree(page)).toBe(start);
  expect(await calls(page)).toBe(2);
  // The system may take the finger away.
  await pull(page, pointer, '검수', { over: '개발', part: 0.15 });
  await pointer.cancel();
  await expect(line(page)).toHaveCount(0);
  expect([await calls(page), await tree(page)]).toEqual([2, start]);
  expect(errors).toEqual([]);
});

test('a virtual chart scrolls while a task is pulled and keeps it in hand', async ({ page }) => {
  const data = Array.from({ length: 1000 }, (_, at) => ({ id: `t${at}`, name: `작업 ${at}`, start: '2027-01-04', end: '2027-01-08' }));
  const errors = await mount(page, 'virtualized', { data }), pointer = mouse(page);
  await pull(page, pointer, '작업 1', { over: '작업 3', part: 0.5 });
  const area = await scroller(page).boundingBox(), { x } = middle(await handle(page, '작업 1').boundingBox());
  await pointer.move({ x, y: area.y + area.height - 8 });
  await expect.poll(async () => {
    await page.mouse.move(x + Math.random(), area.y + area.height - 8);
    return scroller(page).evaluate(node => node.scrollTop);
  }).toBeGreaterThan(1200);
  await pointer.move({ x, y: area.y + area.height / 2 });
  await pointer.up();
  await expect.poll(() => calls(page)).toBe(1);
  const at = await page.evaluate(() => window.kept.findIndex(({ id }) => id === 't1'));
  expect(at).toBeGreaterThan(12);
  expect(await page.evaluate(() => [window.kept.length, new Set(window.kept.map(({ id }) => id)).size])).toEqual([1000, 1000]);
  // The rest keeps its order.
  expect(await page.evaluate(() => window.kept.filter(({ id }) => id !== 't1').every(({ id }, index) => id === `t${index ? index + 1 : 0}`))).toBe(true);
  expect(await page.locator('.idsGanttChart-row').count()).toBeLessThan(80);
  expect(errors).toEqual([]);
});
