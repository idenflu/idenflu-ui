const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

// Values and who keeps the choice are checked in packages/react/tests/gantt-chart-columns.test.mjs.
const every = ['assignee', 'start', 'end', 'duration', 'progress'];
const titles = ['담당자', '시작일', '종료일', '기간', '진행률'];
const tasks = [
  { id: 'p', name: '준비' },
  { id: 'a', parentId: 'p', name: '현장 인터뷰', start: '2027-01-04', end: '2027-01-08', progress: 100, status: 'done', assignee: '박지호' },
  { id: 'b', parentId: 'p', name: '업무 흐름 정리', start: '2027-01-11', end: '2027-01-15', progress: 60, dependsOn: ['a'], status: 'delayed', assignee: '이도현' },
  { id: 'c', name: '화면 설계', start: '2027-01-13', end: '2027-01-21', progress: 20, dependsOn: ['b'], assignee: '김서윤' },
  { id: 'n', name: '교육 자료' },
  { id: 'm', name: '운영 시작', end: '2027-02-08', milestone: true, dependsOn: ['c'] },
];
const mount = (page, props = `defaultColumns={${JSON.stringify(every)}}`, { data = tasks, ...options } = {}) => mountPackage(page, `
  const data = ${JSON.stringify(data)};
  export default function () {
    const [tasks, setTasks] = React.useState(data);
    window.setTasks = setTasks;
    window.changes ??= [];
    window.kept = Object.fromEntries(tasks.map(task => [task.id, task]));
    return <main>
      <ui.GanttChart label="구축 일정" tasks={tasks} today="2027-01-13" editable
        onTasksChange={(next, change) => { window.changes.push(change.type); setTasks(next); }} ${props} />
    </main>;
  }
`, options);
const flat = text => text.replace(/\u00a0/g, ' ').trim();
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title', { hasText: name }) });
const bar = (page, name) => row(page, name).locator('.idsGanttChart-bar');
const handle = (page, name, part) => row(page, name).locator(`[data-part="${part}"]`);
const scroller = page => page.locator('.idsGanttChart-scroll');
const header = (page, title) => page.getByRole('columnheader', { name: title, exact: true });
const near = (actual, expected, tolerance = 1.5) => expect(Math.abs(actual - expected), `${actual} is near ${expected}`).toBeLessThanOrEqual(tolerance);
const settings = page => page.getByRole('button', { name: /열 설정/ });
const option = (page, title) => page.getByRole('checkbox', { name: title, exact: true }).or(page.getByRole('menuitemcheckbox', { name: title, exact: true }));
const shown = async page => (await page.getByRole('columnheader').allTextContents()).slice(1, -1).map(flat);
/** Values between the name and the bar of a task. */
const values = async (page, name) => (await row(page, name).locator('[role="gridcell"]').allTextContents()).slice(0, -1).map(flat);
const fitsPage = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
const followScheme = page => page.evaluate(() => {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  void document.body.offsetWidth;
  return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
});
/** Left and right of every header and of the cells below it, in the drawn rows. */
const edges = page => page.locator('.idsGanttChart-grid').evaluate(grid => {
  const cells = node => [...node.querySelectorAll('[role="columnheader"], [role="rowheader"], [role="gridcell"]')].map(cell => {
    const { left, right } = cell.getBoundingClientRect();
    return [left, right];
  });
  return [...grid.querySelectorAll('[role="row"]')].map(cells);
});
async function aligned(page) {
  const [head, ...rows] = await edges(page);
  expect(rows.length).toBeGreaterThan(0);
  for (const cells of rows) {
    expect(cells.length).toBe(head.length);
    cells.forEach((cell, at) => cell.forEach((side, index) => near(side, head[at][index], 1)));
  }
}

test('the columns stand between the names and the bars and pass axe', { tag: '@theme' }, async ({ page }, testInfo) => {
  const errors = await mount(page);
  await followScheme(page);
  expect(await shown(page)).toEqual(titles);
  await aligned(page);
  const [assignee, start, end, duration, progress] = await values(page, '업무 흐름 정리');
  expect([assignee, start, end]).toEqual(['이도현', expect.stringContaining('1월 11일'), expect.stringContaining('1월 15일')]);
  expect(duration).toMatch(/^5\s*일?$/);
  expect(progress).toMatch(/^60\s*%$/);
  for (const value of await values(page, '교육 자료')) expect(value).toMatch(/^[-–—]$/);
  // Nothing is cut in a chart of this width.
  const cut = await page.locator('.idsGanttChart-row [role="gridcell"]:not(.idsGanttChart-cell), [role="columnheader"]:not(.idsGanttChart-axis)')
    .evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent));
  expect(cut).toEqual([]);
  const { unexpected, incomplete } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect({ unexpected, incomplete }).toEqual({ unexpected: [], incomplete: [] });
  await fitsPage(page);
  await testInfo.attach('columns', { body: await page.screenshot(), contentType: 'image/png' });
  expect(errors).toEqual([]);
});

test('the progress in its column has the color of the bar and tells no other status', { tag: '@theme' }, async ({ page }) => {
  const work = { start: '2027-01-11', end: '2027-01-15', progress: 40 };
  const errors = await mount(page, `defaultColumns={['progress']}`, { data: [
    { id: 'plain', name: '일반', ...work },
    { id: 'done', name: '완료', ...work, status: 'done' },
    { id: 'delayed', name: '지연', ...work, status: 'delayed' },
    { id: 'onHold', name: '보류', ...work, status: 'onHold' },
    { id: 'full', name: '다 함', ...work, progress: 100 },
    { id: 'zero', name: '시작 전', ...work, progress: 0 },
    { id: 'none', name: '모름', ...work, progress: null },
    { id: 'parent', name: '상위' },
    { id: 'child', name: '하위', parentId: 'parent', ...work, status: 'delayed' },
  ] });
  await followScheme(page);
  const column = name => row(page, name).locator('[data-column="progress"]');
  /** The line below the fill, the fill of the bar and how much of the cell is filled. */
  const read = async name => {
    const bar = await row(page, name).locator('.idsGanttChart-done').evaluate(node => getComputedStyle(node).backgroundColor);
    return column(name).evaluate((cell, color) => {
      const fill = cell.querySelector('.idsGanttChart-columnProgress'), { borderBottomColor, borderBottomWidth, backgroundColor } = getComputedStyle(fill);
      return { bar: color, line: borderBottomColor, width: borderBottomWidth, fill: backgroundColor, share: Math.round((fill.getBoundingClientRect().width / cell.clientWidth) * 100) };
    }, bar);
  };
  const colors = {};
  for (const name of ['일반', '완료', '지연', '보류', '상위']) {
    const { bar: color, line, width, fill, share } = await read(name);
    expect(line, name).toBe(color);
    expect(width, name).toBe('2px');
    expect(fill, `${name} has a tint and not the full color`).not.toBe(color);
    expect(Math.abs(share - 40), `${name} ${share}%`).toBeLessThanOrEqual(2);
    colors[name] = line;
  }
  expect(new Set(Object.values(colors)).size, 'every status has its own color').toBe(5);
  // Being complete is a status of the app, not of the number.
  const full = await read('다 함');
  expect([full.line, full.bar]).toEqual([colors.일반, colors.일반]);
  expect(full.share).toBeGreaterThanOrEqual(98);
  expect((await read('시작 전')).share).toBe(0);
  await expect(column('시작 전')).toHaveText(/^0\s*%$/);
  await expect(column('모름')).toHaveText(/^[-–—]$/);
  await expect(column('모름').locator('.idsGanttChart-columnProgress')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('names stay in place while the axis scrolls and the bars pass under them', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await mount(page);
  expect(await shown(page)).toEqual(titles);
  const name = row(page, '화면 설계').locator('[role="rowheader"]'), before = await name.boundingBox(), duration = await header(page, '기간').boundingBox();
  await scroller(page).evaluate(node => { node.scrollLeft = 1e5; });
  await expect.poll(() => scroller(page).evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  near((await name.boundingBox()).x, before.x);
  near((await page.getByRole('columnheader', { name: '작업', exact: true }).boundingBox()).x, before.x);
  // The columns stay beside them.
  near((await header(page, '기간').boundingBox()).x, duration.x);
  await aligned(page);
  // The point in the middle of the name belongs to the name, also with a bar below it.
  for (const task of ['현장 인터뷰', '화면 설계']) {
    const box = await row(page, task).locator('[role="rowheader"]').boundingBox();
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('[role]').getAttribute('role'), [box.x + box.width - 8, box.y + box.height / 2])).toBe('rowheader');
  }
  // Moving to a task by key brings its whole bar out from under the columns.
  await row(page, '준비').focus();
  await page.keyboard.press('ArrowDown');
  const box = await bar(page, '현장 인터뷰').boundingBox(), area = await scroller(page).boundingBox();
  const hit = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y).closest('.idsGanttChart-cell'), [box.x + 3, box.y + box.height / 2]);
  expect(hit).toBe(true);
  expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 1);
});

for (const dir of ['ltr', 'rtl']) {
  test(`a drag changes the dates, the duration and the progress in their columns, ${dir}`, async ({ page }) => {
    await mount(page);
    await page.evaluate(value => { document.documentElement.dir = value; }, dir);
    await aligned(page);
    const name = '업무 흐름 정리', sign = dir === 'rtl' ? -1 : 1;
    const unit = await page.locator('.idsGanttChart-tick').nth(1).evaluate(node => node.getBoundingClientRect().width);
    // Keep both drop dates out of the edge region that scrolls a held pointer.
    await scroller(page).evaluate((node, left) => { node.scrollLeft = left; }, sign * unit * 4);
    const drag = async (part, days) => {
      const box = await handle(page, name, part).boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + sign * days * unit, y, { steps: 4 });
    };
    await drag('end', 1);
    // The guide still meets the bar and the day on the axis.
    await expect(page.locator('.idsGanttChart-guideTick')).toHaveText(['16']);
    const line = await page.locator('.idsGanttChart-guides .idsGanttChart-guideDay').boundingBox(), pulled = await bar(page, name).boundingBox();
    near(sign > 0 ? line.x + line.width : line.x, sign > 0 ? pulled.x + pulled.width : pulled.x, 1);
    near(line.y + line.height, pulled.y, 1);
    await expect.poll(async () => (await values(page, name))[2]).toContain('1월 16일');
    expect((await values(page, name))[3]).toMatch(/^6\s*일?$/);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect.poll(async () => (await values(page, name))[2]).toContain('1월 15일');
    await drag('end', 2);
    await page.mouse.up();
    await expect.poll(async () => (await values(page, name))[3]).toMatch(/^7\s*일?$/);
    await drag('progress', -1);
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => window.changes)).toEqual(['end', 'progress']);
    const progress = await page.evaluate(() => window.kept.b.progress);
    expect(progress).toBeLessThan(60);
    await expect.poll(async () => (await values(page, name))[4].replace(/\s/g, '')).toBe(`${progress}%`);
    // The parent follows its children.
    expect((await values(page, '준비'))[2]).toContain('1월 17일');
  });
}

test('the settings work with the keyboard, pass axe and return the focus', { tag: '@theme' }, async ({ page }) => {
  const errors = await mount(page, `defaultColumns={['start', 'end']}`);
  await followScheme(page);
  await settings(page).focus();
  await page.keyboard.press('Enter');
  for (const title of titles) await expect(option(page, title)).toBeChecked({ checked: ['시작일', '종료일'].includes(title) });
  await option(page, '담당자').focus();
  await page.keyboard.press('Space');
  await expect(header(page, '담당자')).toBeVisible();
  if (!await option(page, '담당자').isVisible()) await settings(page).press('Enter');
  await expect(option(page, '담당자')).toBeChecked();
  const { unexpected } = await auditAxe(page, { include: 'body' });
  expect(unexpected).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(option(page, '담당자')).toBeHidden();
  await expect(settings(page)).toBeFocused();
  await aligned(page);
  expect((await shown(page)).sort()).toEqual(['담당자', '시작일', '종료일'].sort());
  expect(errors).toEqual([]);
});

test('a narrow chart folds the columns into the names and brings them back', { tag: '@theme' }, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mount(page);
  await followScheme(page);
  const name = row(page, '업무 흐름 정리').locator('[role="rowheader"]');
  const folded = async () => {
    for (const title of titles) await expect(header(page, title)).toBeHidden();
    await expect(name).toContainText('1월 11일 ~ 1월 15일');
    await expect(name).toContainText('진행률 60%');
    await fitsPage(page);
    // The axis keeps room beside the names.
    const names = await name.boundingBox(), area = await scroller(page).boundingBox();
    expect(names.width).toBeLessThan(area.width * 0.7);
  };
  await folded();
  const { unexpected } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect(unexpected).toEqual([]);
  await testInfo.attach('folded', { body: await page.screenshot(), contentType: 'image/png' });
  await page.setViewportSize({ width: 1440, height: 800 });
  for (const title of titles) await expect(header(page, title)).toBeVisible();
  expect(await shown(page)).toEqual(titles);
  await expect(name).not.toContainText('1월 11일');
  await aligned(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await folded();
});

test('a finger opens the settings of a folded chart and the choice waits for more room', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await mount(page, `defaultColumns={['start']}`);
  await settings(page).tap();
  await expect(option(page, '시작일')).toBeChecked();
  await option(page, '담당자').tap();
  await fitsPage(page);
  await page.keyboard.press('Escape');
  await expect(header(page, '담당자')).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(header(page, '담당자')).toBeVisible();
  await expect(header(page, '시작일')).toBeVisible();
});

test('a virtual chart keeps the columns in line and its bars in view', async ({ page }) => {
  const day = at => new Date(Date.UTC(2027, 0, 4) + at * 864e5).toISOString().slice(0, 10);
  const data = Array.from({ length: 3000 }, (_, at) => ({
    id: `t${at}`, name: `작업 ${at}`, start: day(at % 60), end: day((at % 60) + 4), progress: at % 101, assignee: `담당 ${at % 40}`,
  }));
  const errors = await mount(page, `defaultColumns={${JSON.stringify(every)}} virtualized`, { data });
  await expect(page.getByRole('grid', { name: '구축 일정' })).toHaveAttribute('aria-rowcount', '3001');
  expect(await page.locator('.idsGanttChart-row').count()).toBeLessThan(45);
  await aligned(page);
  await row(page, '작업 0').first().focus();
  await page.keyboard.press('End');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 2999');
  await aligned(page);
  const last = page.locator('.idsGanttChart-row:focus [role="gridcell"]');
  await expect(last.first()).toHaveText('담당 39');
  // Headers stay above the rows.
  const area = await scroller(page).boundingBox();
  near((await header(page, '담당자').boundingBox()).y, area.y, 60);
  await expect(header(page, '담당자')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('long values, compact rows and forced colors keep the columns apart', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page, `defaultColumns={${JSON.stringify(every)}} density="compact"`, {
    data: [{ ...tasks[1], parentId: null, assignee: '글로벌플랫폼운영본부 서비스기획담당 Alexandria Montgomery-Featherstonehaugh' }, ...tasks.slice(3)],
  });
  expect(await shown(page)).toEqual(titles);
  await aligned(page);
  await expect(page.locator('.idsGanttChart-root')).toHaveAttribute('data-density', 'compact');
  // The text of a cell stays in it.
  const out = await page.locator('.idsGanttChart-row [role="gridcell"]:not(.idsGanttChart-cell)').evaluateAll(nodes => nodes.filter(node => {
    const cell = node.getBoundingClientRect(), words = document.createRange();
    words.selectNodeContents(node);
    const text = words.getBoundingClientRect();
    return text.right > cell.right + 1 && getComputedStyle(node).overflowX === 'visible' && [...node.children].every(child => getComputedStyle(child).overflowX === 'visible');
  }).map(node => node.textContent));
  expect(out).toEqual([]);
  await fitsPage(page);
});
