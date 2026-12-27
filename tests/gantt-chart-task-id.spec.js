const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

// Numbers, texts and the settings are checked in packages/react/tests/gantt-chart-task-id.test.mjs.
const every = ['assignee', 'start', 'end', 'duration', 'progress'];
const titles = ['담당자', '시작일', '종료일', '기간', '진행률'];
const tasks = [
  { id: 'PLAN', name: '준비' },
  { id: 'PLAN-1', parentId: 'PLAN', name: '현장 인터뷰', start: '2027-01-04', end: '2027-01-06', progress: 100, status: 'done', assignee: '박지호' },
  { id: 'PLAN-2', parentId: 'PLAN', name: '업무 흐름 정리', start: '2027-01-08', end: '2027-01-12', progress: 60, status: 'delayed', assignee: '이도현' },
  { id: 'DESIGN', name: '화면 설계', start: '2027-01-14', end: '2027-01-20', progress: 20, assignee: '김서윤' },
];
const withId = columns => `defaultColumns={${JSON.stringify(['id', ...columns])}}`;
const mount = (page, props = withId(every), { data = tasks, ...options } = {}) => mountPackage(page, `
  const data = ${JSON.stringify(data)};
  export default function () {
    const [tasks, setTasks] = React.useState(data);
    window.saves ??= 0;
    window.kept = tasks;
    const save = next => { window.saves += 1; setTasks(next); };
    return <main>
      <ui.GanttChart label="구축 일정" tasks={tasks} today="2027-01-06" ${props} onDependenciesChange={save} />
    </main>;
  }
`, options);
const flat = text => text.replace(/\u00a0/g, ' ').trim();
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title', { hasText: new RegExp(`^${name}$`) }) });
const scroller = page => page.locator('.idsGanttChart-scroll');
const header = (page, title) => page.getByRole('columnheader', { name: title, exact: true });
const near = (actual, expected, tolerance = 1) => expect(Math.abs(actual - expected), `${actual} is near ${expected}`).toBeLessThanOrEqual(tolerance);
/** The button with the number of a task, in its column or beside the name of a narrow chart. */
const number = (page, name, value) => row(page, name).getByRole('button', { name: new RegExp(`(^|\\s)${value.replaceAll('.', '\\.')}(\\s|$)`) });
const written = page => page.evaluate(() => window.written);
const said = page => page.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].map(node => node.textContent).join(' '));
const clipboard = (page, works = true) => page.evaluate(ok => {
  window.written ??= [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async text => { if (!ok) throw new DOMException('denied', 'NotAllowedError'); window.written.push(text); },
  } });
}, works);
const fitsPage = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
const followScheme = page => page.evaluate(() => {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  void document.body.offsetWidth;
  return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
});
/** Every cell stands below its header, and no two cells of a row overlap. */
async function aligned(page) {
  const [head, ...rows] = await page.locator('.idsGanttChart-grid').evaluate(grid => [...grid.querySelectorAll('[role="row"]')].map(line =>
    [...line.querySelectorAll('[role="columnheader"], [role="rowheader"], [role="gridcell"]')].map(cell => {
      const { left, right } = cell.getBoundingClientRect();
      return [left, right];
    })));
  expect(rows.length).toBeGreaterThan(0);
  for (const cells of rows) {
    expect(cells.length).toBe(head.length);
    cells.forEach((cell, at) => cell.forEach((side, index) => near(side, head[at][index])));
  }
}
const pageErrors = errors => expect(errors).toEqual([]);

test('all six columns fit a desktop chart and pass axe', { tag: '@theme' }, async ({ page }, testInfo) => {
  const errors = await mount(page);
  await followScheme(page);
  expect((await page.getByRole('columnheader').allTextContents()).slice(0, -1).map(flat)).toEqual(['작업 ID', '작업', ...titles]);
  await aligned(page);
  for (const [name, value] of [['준비', '1'], ['현장 인터뷰', '1.1'], ['업무 흐름 정리', '1.2'], ['화면 설계', '2']]) await expect(number(page, name, value)).toBeVisible();
  const { unexpected, incomplete } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect({ unexpected, incomplete }).toEqual({ unexpected: [], incomplete: [] });
  await fitsPage(page);
  await testInfo.attach('six columns', { body: await page.screenshot(), contentType: 'image/png' });
  pageErrors(errors);
});

for (const dir of ['ltr', 'rtl']) {
  test(`the numbers stay before the names while the axis scrolls, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await mount(page, withId(['start']));
    await page.evaluate(value => { document.documentElement.dir = value; }, dir);
    const sign = dir === 'rtl' ? -1 : 1, places = async () => Promise.all(['작업 ID', '작업', '시작일'].map(async title => (await header(page, title).boundingBox()).x));
    const before = await places();
    expect(sign * (before[1] - before[0])).toBeGreaterThan(0);
    expect(sign * (before[2] - before[1])).toBeGreaterThan(0);
    await scroller(page).evaluate((node, to) => { node.scrollLeft = to; }, sign * 1e5);
    await expect.poll(() => scroller(page).evaluate(node => Math.abs(node.scrollLeft))).toBeGreaterThan(50);
    (await places()).forEach((x, at) => near(x, before[at]));
    await aligned(page);
    // Bars pass below the number.
    const box = await number(page, '화면 설계', '2').boundingBox();
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('button') !== null, [box.x + box.width / 2, box.y + box.height / 2])).toBe(true);
  });
}

test('a click and the keyboard copy the number, say so and leave the task alone', async ({ page }) => {
  const errors = await mount(page, `${withId(['start'])} selectionMode="single" editable onTasksChange={save}`);
  await clipboard(page);
  const copy = number(page, '업무 흐름 정리', '1.2');
  await copy.click();
  await expect.poll(() => written(page)).toEqual(['1.2']);
  await expect.poll(() => said(page)).toMatch(/복사했습니다.*1\.2/);
  await expect(row(page, '업무 흐름 정리')).toHaveAttribute('aria-selected', 'false');
  for (const key of ['Enter', 'Space']) {
    await number(page, '준비', '1').focus();
    await page.keyboard.press(key);
    await expect(number(page, '준비', '1')).toBeFocused();
  }
  await expect.poll(() => written(page)).toEqual(['1.2', '1', '1']);
  await expect(row(page, '준비')).toHaveAttribute('aria-selected', 'false');
  await expect(row(page, '준비')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.saves)).toBe(0);
  // The grid stays one stop for Tab, and its keys still work after a copy.
  expect(await page.locator('.idsGanttChart-body [tabindex="0"], .idsGanttChart-body button:not([tabindex="-1"])').count()).toBeLessThanOrEqual(2);
  await row(page, '준비').focus();
  await page.keyboard.press('ArrowDown');
  await expect(row(page, '현장 인터뷰')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(row(page, '현장 인터뷰')).toHaveAttribute('aria-selected', 'true');
  expect(await written(page)).toHaveLength(3);
  // The usual keys copy the number of the current row, but not over text that the user selected.
  for (const [index, key] of ['Control', 'Meta'].entries()) {
    await page.keyboard.press(`${key}+c`);
    await expect.poll(() => written(page)).toEqual(['1.2', '1', '1', '1.1', '1.1'].slice(0, 4 + index));
  }
  await row(page, '화면 설계').locator('.idsGanttChart-title').evaluate(node => getSelection().selectAllChildren(node));
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Meta+c');
  await page.evaluate(() => getSelection().removeAllRanges());
  await page.keyboard.press('Control+Shift+c');
  await page.keyboard.press('c');
  expect(await written(page)).toHaveLength(5);
  await expect(row(page, '현장 인터뷰')).toHaveAttribute('aria-selected', 'true');
  pageErrors(errors);
});

test('a refused copy is told and the next one works', async ({ page }) => {
  const errors = await mount(page);
  await clipboard(page, false);
  await number(page, '화면 설계', '2').click();
  await expect.poll(() => said(page)).toMatch(/복사하지 못했/);
  expect(await written(page)).toEqual([]);
  await clipboard(page);
  await number(page, '화면 설계', '2').click();
  await expect.poll(() => written(page)).toEqual(['2']);
  await expect.poll(() => said(page)).not.toMatch(/못했/);
  pageErrors(errors);
});

test('a pulled link names both tasks with their numbers, only while the column is chosen', async ({ page }) => {
  await mount(page, withId([]));
  const pull = async () => {
    await row(page, '현장 인터뷰').hover({ position: { x: 5, y: 10 } });
    const dot = await row(page, '현장 인터뷰').locator('.idsGanttChart-linkDot[data-side="F"]').boundingBox();
    const goal = await row(page, '업무 흐름 정리').locator('.idsGanttChart-bar').boundingBox();
    await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
    await page.mouse.down();
    await page.mouse.move(goal.x + 3, goal.y + goal.height / 2, { steps: 5 });
  };
  await pull();
  const tip = page.getByRole('tooltip');
  await expect(tip).toHaveCount(1);
  await expect(tip).toContainText(/1\.1.*→.*1\.2/);
  await expect(tip).toContainText(/현장 인터뷰.*→.*업무 흐름 정리/);
  await page.mouse.up();
  expect(await page.evaluate(() => window.kept[2].dependencies)).toEqual([{ taskId: 'PLAN-1', type: 'FS' }]);

  await mount(page, '');
  await pull();
  await expect(tip).toContainText('현장 인터뷰 → 업무 흐름 정리');
  await expect(tip).not.toContainText('1.1');
  await page.keyboard.press('Escape');
  await page.mouse.up();
});

test('the link dialog is searched by number with the keyboard', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await mount(page, withId([]));
  await followScheme(page);
  await page.getByRole('button', { name: '작업 연결' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '작업 연결' }), field = dialog.getByRole('combobox', { name: '연결할 작업' });
  await expect(field).toBeFocused();
  await field.fill('1.2');
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('option')).toContainText(/1\.2.*업무 흐름 정리/);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue(/업무 흐름 정리/);
  await expect(dialog.getByRole('button', { name: '선행 작업 추가' })).toBeVisible();
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {}));
  const { unexpected } = await auditAxe(page, { include: 'dialog[open]' });
  expect(unexpected).toEqual([]);
});

test('a chart with room for five columns keeps them when the number joins', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  for (const props of [`defaultColumns={${JSON.stringify(every)}}`, withId(every)]) {
    await mount(page, props, { width: '706px' });
    expect(await scroller(page).evaluate(node => node.offsetWidth)).toBe(706);
    for (const title of titles) await expect(header(page, title)).toBeVisible();
    await aligned(page);
  }
  // In its column or beside the name, the number is there.
  await expect(number(page, '업무 흐름 정리', '1.2')).toBeInViewport({ ratio: 1 });
  const axis = await page.locator('.idsGanttChart-axis').boundingBox(), area = await scroller(page).boundingBox();
  expect(area.x + area.width - Math.max(axis.x, area.x)).toBeGreaterThan(100);
});

test('a phone shows the number with the name and keeps the choice', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mount(page);
  await followScheme(page);
  await clipboard(page);
  for (const title of titles) await expect(header(page, title)).toBeHidden();
  const copy = number(page, '업무 흐름 정리', '1.2'), name = row(page, '업무 흐름 정리').locator('.idsGanttChart-title');
  await expect(copy).toBeInViewport({ ratio: 1 });
  await expect(name).toBeInViewport({ ratio: 1 });
  await expect(row(page, '업무 흐름 정리').locator('[role="rowheader"]')).toContainText('1월 8일 ~ 1월 12일');
  await fitsPage(page);
  await (isMobile ? copy.tap() : copy.click());
  await expect.poll(() => written(page)).toEqual(['1.2']);
  const { unexpected } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect(unexpected).toEqual([]);
  await testInfo.attach('phone', { body: await page.screenshot(), contentType: 'image/png' });
  await page.getByRole('button', { name: '열 설정' }).click();
  await expect(page.getByRole('checkbox', { name: '작업 ID', exact: true })).toBeChecked();
  await fitsPage(page);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 800 });
  for (const title of ['작업 ID', ...titles]) await expect(header(page, title)).toBeVisible();
});

test('the form is chosen with the keyboard and the numbers follow', { tag: '@theme' }, async ({ page }) => {
  await mount(page, withId([]));
  await followScheme(page);
  await page.getByRole('button', { name: '열 설정' }).focus();
  await page.keyboard.press('Enter');
  const form = name => page.getByRole('radio', { name });
  await expect(form(/계층 번호/)).toBeChecked();
  await form(/계층 번호/).focus();
  await page.keyboard.press('ArrowDown');
  await expect(form(/자동 순번/)).toBeChecked();
  await expect(number(page, '업무 흐름 정리', '3')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(form(/실제 ID/)).toBeChecked();
  await expect(number(page, '업무 흐름 정리', 'PLAN-2')).toBeVisible();
  const { unexpected } = await auditAxe(page, { include: 'body' });
  expect(unexpected).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '열 설정' })).toBeFocused();
  await aligned(page);
});

test('a long ID stays in its column and is copied whole', async ({ page }) => {
  const id = 'c56a4180-65aa-42ec-a945-5fd21dec0538/글로벌플랫폼운영본부';
  await mount(page, `${withId(['start'])} taskIdMode="id"`, { data: [{ ...tasks[3], id }, ...tasks.slice(0, 3)] });
  await clipboard(page);
  for (const width of [1100, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await expect.poll(() => scroller(page).evaluate(node => node.offsetWidth)).toBeLessThan(width);
    const line = row(page, '화면 설계'), copy = line.getByRole('button', { name: new RegExp(id) });
    // The chart measures its width before moving the ID into or out of the name cell.
    const target = width === 320 ? 'rowheader' : 'gridcell';
    await expect(line.getByRole(target).filter({ has: page.getByRole('button', { name: new RegExp(id) }) })).toBeVisible();
    const bounds = await copy.evaluate((node, role) => {
      const cell = node.closest(`[role="${role}"]`).getBoundingClientRect();
      const button = node.getBoundingClientRect();
      return { start: button.left - cell.left, end: cell.right - button.right };
    }, target);
    expect(bounds.start).toBeGreaterThanOrEqual(-1);
    expect(bounds.end).toBeGreaterThanOrEqual(-1);
    // The text does not run over the name.
    expect(await copy.evaluate(node => [node, ...node.querySelectorAll('*')].every(part => part.scrollWidth <= part.clientWidth + 1 || getComputedStyle(part).overflowX !== 'visible' || getComputedStyle(part).display === 'inline'))).toBe(true);
    expect((await line.locator('.idsGanttChart-title').boundingBox()).width).toBeGreaterThan(30);
    await fitsPage(page);
    await copy.click();
  }
  expect(await written(page)).toEqual([id, id]);
});

test('closing parents and scrolling a virtual chart keep every number', async ({ page }) => {
  const data = Array.from({ length: 3000 }, (_, at) => ({
    id: `t${at}`, parentId: at % 10 ? `t${at - (at % 10)}` : null, name: `작업 ${at}`, start: '2027-01-04', end: '2027-01-08',
  }));
  const errors = await mount(page, `${withId([])} virtualized`, { data });
  const wbs = at => `${Math.floor(at / 10) + 1}${at % 10 ? `.${at % 10}` : ''}`;
  /** Drawn rows whose number is not the one of their task. */
  const wrong = async () => {
    const found = await page.locator('.idsGanttChart-row').evaluateAll(nodes => nodes.map(node => [
      node.querySelector('.idsGanttChart-title').textContent, node.querySelector('[role="gridcell"]').textContent.trim()]));
    expect(found.length).toBeGreaterThan(3);
    expect(found.length).toBeLessThan(60);
    return found.filter(([name, shown]) => shown !== wbs(Number(name.slice(3))));
  };
  expect(await wrong()).toEqual([]);
  await row(page, '작업 0').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(row(page, '작업 0')).toHaveAttribute('aria-expanded', 'false');
  await expect(number(page, '작업 10', '2')).toBeVisible();
  expect(await wrong()).toEqual([]);
  await page.keyboard.press('End');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 2999');
  expect(await wrong()).toEqual([]);
  await aligned(page);
  await page.getByRole('button', { name: '모두 접기' }).click();
  await expect(row(page, '작업 2990')).toBeVisible();
  expect(await wrong()).toEqual([]);
  pageErrors(errors);
});

test('the last two outline numbers are legible and the drop line sits below the last row', async ({ page }) => {
  const data = Array.from({ length: 199 }, (_, index) => ({
    id: String(index + 1), name: `작업 ${index + 1}`, parentId: index >= 100 ? '100' : null,
    start: '2027-01-04', end: '2027-01-06',
  }));
  const errors = await mount(page, `${withId(every)} virtualized maxHeight={360} reorderable onTaskListChange={save}`, { data });
  await row(page, '작업 1').press('End');
  await expect(header(page, '작업 ID')).toBeVisible();
  for (const [name, id] of [['작업 198', '100.98'], ['작업 199', '100.99']]) {
    const button = number(page, name, id);
    await expect(button).toBeInViewport();
    expect(await button.evaluate(node => node.scrollWidth - node.clientWidth), id).toBeLessThanOrEqual(0);
  }
  await page.getByRole('button', { name: '작업 198 순서와 단계 변경', exact: true }).press('Enter');
  await page.keyboard.press('ArrowDown');
  const mark = page.locator('.idsGanttChart-moveMark');
  await expect(mark).toContainText('100.99');
  // At the end the label sits above the insertion line to keep the chart the same height.
  const last = await row(page, '작업 199').boundingBox();
  const y = await mark.evaluate(node => {
    const line = getComputedStyle(node, '::before');
    return node.getBoundingClientRect().top + parseFloat(line.top) + parseFloat(line.height) / 2;
  });
  near(y, last.y + last.height);
  await page.keyboard.press('Enter');
  await expect(number(page, '작업 198', '100.99')).toBeInViewport();
  await expect(number(page, '작업 199', '100.98')).toBeInViewport();
  pageErrors(errors);
});

test('forced colors keep the numbers and their focus visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page);
  await aligned(page);
  await row(page, '준비').focus();
  await page.keyboard.press('ArrowDown');
  const copy = number(page, '현장 인터뷰', '1.1');
  await copy.focus();
  await expect(copy).toBeFocused();
  const { outlineStyle, outlineWidth } = await copy.evaluate(node => {
    const { outlineStyle: style, outlineWidth: width } = getComputedStyle(node);
    return { outlineStyle: style, outlineWidth: width };
  });
  expect(outlineStyle).not.toBe('none');
  expect(parseFloat(outlineWidth)).toBeGreaterThan(0);
});
