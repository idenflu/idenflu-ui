const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const tasks = [
  { id: 'p1', name: '준비' },
  { id: 'a', parentId: 'p1', name: '현장 인터뷰', start: '2027-01-04', end: '2027-01-08', progress: 100, status: 'done', baselineStart: '2027-01-04', baselineEnd: '2027-01-07' },
  { id: 'b', parentId: 'p1', name: '업무 흐름 정리', start: '2027-01-11', end: '2027-01-15', progress: 60, dependsOn: ['a'], status: 'delayed', assignee: '이도현', baselineStart: '2027-01-11', baselineEnd: '2027-01-13' },
  { id: 'c', name: '화면 설계', start: '2027-01-13', end: '2027-01-21', progress: 20, dependsOn: ['b'], status: 'normal', assignee: '김서윤' },
  { id: 'd', name: '연동 개발', start: '2027-01-22', end: '2027-02-05', progress: 0, dependsOn: ['c'], status: 'onHold', readOnly: true },
  { id: 'm', name: '운영 시작', end: '2027-02-08', milestone: true, dependsOn: ['d'] },
];
// `changes` counts the calls, `kept` is what the app stored.
const mount = (page, props = '', options) => mountPackage(page, `
  const data = ${JSON.stringify(tasks)};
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
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title', { hasText: name }) });
const bar = (page, name) => row(page, name).locator('.idsGanttChart-bar');
const handle = (page, name, part) => row(page, name).locator(`[data-part="${part}"]`);
const scroller = page => page.locator('.idsGanttChart-scroll');
const kept = (page, id) => page.evaluate(key => { const { start, end, progress } = window.kept[key]; return [start, end, progress]; }, id);
const changes = page => page.evaluate(() => window.changes);
const dayWidth = page => page.locator('.idsGanttChart-tick').nth(1).evaluate(node => node.getBoundingClientRect().width);
const near = (actual, expected, tolerance = 1.5) => expect(Math.abs(actual - expected), `${actual} is near ${expected}`).toBeLessThanOrEqual(tolerance);

/** The package follows data-theme, not the setting of the browser. Colors that still change would fail the contrast check. */
const followScheme = page => page.evaluate(() => {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  void document.body.offsetWidth;
  return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
});

/** Presses a handle and moves it by days without letting go. */
async function pull(page, name, part, days, sign = 1) {
  const box = await handle(page, name, part).boundingBox(), unit = await dayWidth(page);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + sign * 6, y);
  await page.mouse.move(x + sign * days * unit, y, { steps: 4 });
}

test('both grips appear over an editable bar and the end being pulled stays emphasized', { tag: '@theme' }, async ({ page }) => {
  await mount(page, 'onDependenciesChange={setTasks}');
  await followScheme(page);
  const name = '업무 흐름 정리', start = handle(page, name, 'start'), end = handle(page, name, 'end');
  const strokes = edge => edge.evaluate(node => {
    const grip = getComputedStyle(node, '::before');
    return [grip.borderInlineStartWidth, grip.borderInlineEndWidth];
  });
  for (const edge of [start, end]) await expect(edge).toHaveCSS('opacity', '0');
  await handle(page, name, 'move').hover();
  for (const edge of [start, end]) {
    await expect(edge).toHaveCSS('opacity', '1');
    expect(await strokes(edge)).toEqual(['1px', '1px']);
  }
  await expect(handle(page, name, 'progress')).toHaveCSS('opacity', '1');
  const box = await bar(page, name).boundingBox(), y = box.y + box.height / 2;
  // Hit the strokes inside the bar, away from the link dots outside.
  for (const [edge, x] of [[start, box.x + 5], [end, box.x + box.width - 5]]) {
    await page.mouse.move(x, y);
    await expect(edge).toHaveCSS('cursor', 'ew-resize');
    await expect.poll(() => strokes(edge)).toEqual(['2px', '2px']);
  }
  // Without pointer capture the pointer can leave the grip while the drag continues.
  await end.evaluate(node => { node.setPointerCapture = () => {}; });
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5 + await dayWidth(page), y + box.height);
  await expect(page.getByRole('tooltip')).toContainText('1월 11일 ~ 1월 16일');
  await expect(end).toHaveCSS('opacity', '1');
  expect(await strokes(end)).toEqual(['2px', '2px']);
  await page.mouse.up();
  await expect(end).toHaveCSS('opacity', '0');
  expect(await changes(page)).toEqual(['end']);
});

test('a short bar keeps its middle free between the resize grips', async ({ page }) => {
  await mount(page, 'defaultScale="week" density="compact"', { width: '730px' });
  await page.evaluate(() => window.setTasks(list => list.map(task => task.id === 'b' ? { ...task, end: task.start } : task)));
  const short = bar(page, '업무 흐름 정리');
  await expect.poll(async () => (await short.boundingBox()).width).toBeLessThan(20);
  const box = await short.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 1.5, box.y + box.height / 2);
  await page.mouse.up();
  expect(await changes(page)).toEqual(['move']);
  expect(await kept(page, 'b')).toEqual(['2027-01-12', '2027-01-12', 60]);
});

test('dragging a bar moves it, pulls either end or its progress and saves once on release', async ({ page }) => {
  const errors = await mount(page, 'selectionMode="single"');
  const before = await bar(page, '화면 설계').boundingBox(), unit = await dayWidth(page);
  await pull(page, '화면 설계', 'move', 3);
  // The preview has the new dates while the data stays.
  await expect(row(page, '화면 설계')).toContainText('1월 16일 ~ 1월 24일');
  await expect(page.getByRole('tooltip')).toContainText('1월 16일 ~ 1월 24일');
  near((await bar(page, '화면 설계').boundingBox()).x, before.x + 3 * unit);
  expect(await changes(page)).toEqual([]);
  await page.mouse.up();
  expect(await kept(page, 'c')).toEqual(['2027-01-16', '2027-01-24', 20]);
  await expect(page.getByRole('status')).toHaveText('화면 설계 변경: 1월 16일 ~ 1월 24일, 진행률 20%');
  // A drag is not a click.
  await expect(row(page, '화면 설계')).toHaveAttribute('aria-selected', 'false');

  await pull(page, '화면 설계', 'start', 2);
  await page.mouse.up();
  await pull(page, '화면 설계', 'end', -3);
  await page.mouse.up();
  expect(await kept(page, 'c')).toEqual(['2027-01-18', '2027-01-21', 20]);
  // An end stops at the other one.
  await pull(page, '화면 설계', 'end', -9);
  await page.mouse.up();
  expect(await kept(page, 'c')).toEqual(['2027-01-18', '2027-01-18', 20]);
  // 60% and two of five days more.
  await pull(page, '업무 흐름 정리', 'progress', 2);
  await expect(page.getByRole('tooltip')).toContainText('진행률 100%');
  await page.mouse.up();
  expect(await kept(page, 'b')).toEqual(['2027-01-11', '2027-01-15', 100]);
  await page.evaluate(() => { document.querySelector('.idsGanttChart-scroll').scrollLeft = 1e5; });
  await pull(page, '운영 시작', 'move', -2);
  await page.mouse.up();
  expect(await kept(page, 'm')).toEqual([undefined, '2027-02-06', undefined]);
  expect(await changes(page)).toEqual(['move', 'start', 'end', 'end', 'progress', 'move']);
  expect(errors).toEqual([]);
});

const flat = text => text.replace(/\u00a0/g, ' ');
const tipText = async page => flat(await page.getByRole('tooltip').innerText()).split('\n').filter(Boolean);
const guide = page => page.locator('.idsGanttChart-guides .idsGanttChart-guideDay');
const marked = page => page.locator('.idsGanttChart-guideTick');
const center = box => box.x + box.width / 2;

test('pulling an end marks its day down to the bar, tells the change and hides the other handles', { tag: '@theme' }, async ({ page }) => {
  await mount(page, 'onDependenciesChange={setTasks}');
  await followScheme(page);
  const name = '업무 흐름 정리', dots = page.locator('.idsGanttChart-linkDot'), task = row(page, name);
  await handle(page, name, 'move').hover();
  await expect(task.locator('.idsGanttChart-linkDot').first()).toBeVisible();
  await pull(page, name, 'end', 1);
  await expect.poll(() => tipText(page)).toEqual([name, '종료일 1월 15일 → 1월 16일 (+1일)', '1월 11일 ~ 1월 16일, 영업일 5일']);
  await expect(marked(page)).toHaveText(['16']);
  await expect(guide(page)).toHaveCount(1);
  // The line stands on the end of the bar and reaches from the axis to its top.
  const line = await guide(page).boundingBox(), end = await bar(page, name).boundingBox(), head = await page.locator('.idsGanttChart-head').boundingBox();
  near(line.x + line.width, end.x + end.width, 1);
  near(line.y, head.y + head.height, 1);
  near(line.y + line.height, end.y, 1);
  await expect(guide(page)).toHaveCSS('border-right-style', 'dashed');
  await expect(guide(page)).toHaveCSS('border-left-style', 'none');
  // The number lies exactly over the one of its day, and the text leaves the day free.
  const number = await marked(page).boundingBox(), tip = await page.getByRole('tooltip').boundingBox();
  const tick = await page.locator('.idsGanttChart-tick').filter({ hasText: /^16$/ }).first().boundingBox();
  for (const side of ['x', 'y', 'width', 'height']) near(number[side], tick[side], 1);
  expect(tip.x + tip.width).toBeLessThanOrEqual(line.x + 1);
  const { unexpected } = await auditAxe(page, { include: '.idsGanttChart-root' });
  expect(unexpected).toEqual([]);

  await expect(handle(page, name, 'end')).toBeVisible();
  await expect(handle(page, name, 'end')).toHaveCSS('opacity', '1');
  for (const part of ['start', 'progress']) await expect(handle(page, name, part)).toBeHidden();
  for (const dot of await dots.all()) await expect(dot).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(guide(page)).toHaveCount(0);
  await expect(marked(page)).toHaveCount(0);
  for (const part of ['start', 'progress', 'end']) await expect(handle(page, name, part)).toBeVisible();
  await expect(task.locator('.idsGanttChart-linkDot').first()).toBeVisible();
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);

  // Back on the first date nothing has changed, and the drop brings the handles back too.
  await pull(page, name, 'end', 1);
  const unit = await dayWidth(page), at = await handle(page, name, 'end').boundingBox();
  await page.mouse.move(center(at) - unit, at.y + at.height / 2);
  await expect.poll(() => tipText(page)).toEqual([name, '종료일 1월 15일', '1월 11일 ~ 1월 15일, 영업일 5일']);
  await page.mouse.move(center(at), at.y + at.height / 2);
  await page.mouse.up();
  await expect(guide(page)).toHaveCount(0);
  await expect(handle(page, name, 'start')).toBeVisible();
  expect(await changes(page)).toEqual(['end']);
});

test('moving a bar marks both ends, a milestone its day, and progress none', async ({ page }) => {
  await mount(page);
  await page.evaluate(() => window.setTasks(list => [...list, { id: 's', name: '시작만 정함', start: '2027-01-14' }]));
  const edges = () => guide(page).evaluateAll(nodes => nodes.map(({ dataset }) => ['start', 'end', 'center'].filter(edge => dataset[edge] === 'true').join()));
  await pull(page, '화면 설계', 'move', 3);
  await expect.poll(() => tipText(page)).toEqual(['화면 설계', '1월 13일 ~ 1월 21일 → 1월 16일 ~ 1월 24일 (+3일)', '영업일 5일']);
  await expect(marked(page)).toHaveText(['16', '24']);
  await expect.poll(edges).toEqual(['start', 'end']);
  const moved = await bar(page, '화면 설계').boundingBox(), first = await guide(page).first().boundingBox(), last = await guide(page).last().boundingBox();
  near(first.x, moved.x, 1);
  near(last.x + last.width, moved.x + moved.width, 1);
  expect((await page.getByRole('tooltip').boundingBox()).y).toBeGreaterThan(moved.y + moved.height);
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await pull(page, '화면 설계', 'start', 1);
  await expect.poll(async () => (await tipText(page))[1]).toBe('시작일 1월 13일 → 1월 14일 (+1일)');
  await expect(marked(page)).toHaveText(['14']);
  await expect.poll(edges).toEqual(['start']);
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await pull(page, '업무 흐름 정리', 'progress', 1);
  await expect.poll(() => tipText(page)).toEqual(['업무 흐름 정리', '진행률 80%']);
  await expect(guide(page)).toHaveCount(0);
  await expect(marked(page)).toHaveCount(0);
  for (const part of ['start', 'end']) await expect(handle(page, '업무 흐름 정리', part)).toBeHidden();
  await expect(handle(page, '업무 흐름 정리', 'progress')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();

  // A date the task did not have.
  await pull(page, '시작만 정함', 'end', 2);
  await expect.poll(async () => (await tipText(page))[1]).toBe('종료일 미정 → 1월 16일');
  await expect.poll(edges).toEqual(['end']);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await pull(page, '시작만 정함', 'move', 2);
  await expect.poll(async () => (await tipText(page))[1]).toBe('시작일 1월 14일 → 1월 16일 (+2일)');
  await expect.poll(edges).toEqual(['start']);
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await scroller(page).evaluate(node => { node.scrollLeft = 1e5; });
  await pull(page, '운영 시작', 'move', -2);
  await expect.poll(() => tipText(page)).toEqual(['운영 시작', '2월 8일 → 2월 6일 (-2일)']);
  await expect(marked(page)).toHaveText(['6']);
  await expect.poll(edges).toEqual(['center']);
  near(center(await guide(page).boundingBox()), center(await bar(page, '운영 시작').boundingBox()), 1);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);
});

test('narrow scales label the dragged dates and join labels that would touch', async ({ page }) => {
  await mount(page, 'defaultScale="week"', { width: '900px' });
  const labels = page.locator('.idsGanttChart-guideLabel');
  const drag = async (name, part, days) => {
    const box = await handle(page, name, part).boundingBox(), y = box.y + box.height / 2, axis = page.locator('.idsGanttChart-axis');
    // Every tick is a week here.
    const unit = (await axis.boundingBox()).width / (await page.locator('.idsGanttChart-tick').count()) / 7;
    await page.mouse.move(center(box), y);
    await page.mouse.down();
    await page.mouse.move(center(box) + 6, y);
    await page.mouse.move(center(box) + days * unit, y, { steps: 4 });
  };
  await drag('화면 설계', 'move', 1);
  await expect(labels).toHaveCount(2);
  await expect.poll(async () => (await labels.allTextContents()).map(flat)).toEqual(['1월 14일', '1월 22일']);
  await expect(marked(page)).toHaveCount(0);
  await expect(guide(page).first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const moved = await bar(page, '화면 설계').boundingBox();
  near((await guide(page).first().boundingBox()).x, moved.x, 1);
  const [one, two] = await Promise.all([labels.first().boundingBox(), labels.last().boundingBox()]);
  expect(one.x + one.width).toBeLessThanOrEqual(two.x);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.evaluate(() => window.setTasks(list => list.map(task => task.id === 'c' ? { ...task, end: '2027-01-15' } : task)));
  await expect(row(page, '화면 설계')).toContainText('1월 13일 ~ 1월 15일');
  await drag('화면 설계', 'move', 1);
  await expect.poll(async () => (await labels.allTextContents()).map(flat)).toEqual(['1월 14일 ~ 1월 16일']);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);
});

test('guides keep to the bar from right to left, while the axis scrolls and in a virtual chart', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await mount(page, 'virtualized showWeekdays');
  const follows = async (name, side) => {
    const line = await guide(page).boundingBox(), box = await bar(page, name).boundingBox();
    near(side === 'left' ? line.x : line.x + line.width, side === 'left' ? box.x : box.x + box.width, 1);
    near(line.y + line.height, box.y, 1);
  };
  const name = '업무 흐름 정리';
  await pull(page, name, 'end', 1);
  await expect(marked(page)).toHaveText([/^16토$/]);
  await follows(name, 'right');
  // The axis moves a day under the pointer, which the next pointer move picks up.
  const grip = await handle(page, name, 'end').boundingBox();
  await scroller(page).evaluate((node, by) => { node.scrollLeft += by; }, await dayWidth(page));
  await follows(name, 'right');
  await page.mouse.move(center(grip) + 1, grip.y + grip.height / 2);
  await expect(marked(page)).toHaveText([/^17일$/]);
  await follows(name, 'right');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  // The grip in the middle of the axis, away from the edges where a drag scrolls.
  const fromMiddle = async () => {
    const area = await scroller(page).boundingBox(), names = await row(page, name).locator('.idsGanttChart-name').boundingBox();
    return center(await handle(page, name, 'end').boundingBox()) - (area.x + names.x) / 2;
  };
  await expect.poll(async () => {
    const off = await fromMiddle();
    await scroller(page).evaluate((node, by) => { node.scrollLeft += by; }, off);
    return Math.abs(await fromMiddle());
  }).toBeLessThan(2);
  await pull(page, name, 'end', 1, -1);
  await expect(marked(page)).toHaveText([/^16토$/]);
  await expect(guide(page)).toHaveCSS('border-left-style', 'dashed');
  await follows(name, 'left');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);
});

test('forced colors keep the guide and the marked day', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page);
  await pull(page, '업무 흐름 정리', 'end', 1);
  await expect(guide(page)).toHaveCSS('border-right-style', 'dashed');
  const highlight = await page.evaluate(() => {
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'color: Highlight; forced-color-adjust: none' }));
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  await expect(guide(page)).toHaveCSS('border-right-color', highlight);
  await expect(marked(page)).toHaveCSS('border-bottom-color', highlight);
  await page.keyboard.press('Escape');
  await page.mouse.up();
});

/** Middle of the strokes that a handle draws. */
const grip = (page, name, part) => handle(page, name, part).evaluate(node => {
  const { left, width } = getComputedStyle(node, '::before');
  return node.getBoundingClientRect().left + parseFloat(left) + parseFloat(width) / 2;
});

for (const dir of ['ltr', 'rtl']) {
  test(`a finger on the strokes of a grip pulls that end, ${dir}`, { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
    await mount(page, 'onDependenciesChange={setTasks} defaultScale="week"');
    await page.evaluate(value => { document.documentElement.dir = value; }, dir);
    const name = '화면 설계', sign = dir === 'rtl' ? -1 : 1, task = row(page, name);
    await task.scrollIntoViewIfNeeded();
    await task.locator('.idsGanttChart-name').tap();
    /** Scrolls a point of the bar to the middle of the axis, away from the edges where a drag scrolls. */
    const toMiddle = async where => {
      const off = async () => {
        const area = await scroller(page).boundingBox(), names = await task.locator('.idsGanttChart-name').boundingBox();
        return await where() - (sign > 0 ? (names.x + names.width + area.x + area.width) / 2 : (area.x + names.x) / 2);
      };
      await expect.poll(async () => {
        const by = await off();
        await scroller(page).evaluate((node, pixels) => { node.scrollLeft += pixels; }, by);
        return Math.abs(await off());
      }).toBeLessThan(2);
      const box = await bar(page, name).boundingBox();
      return { box, y: box.y + box.height / 2 };
    };
    const middle = async () => center(await bar(page, name).boundingBox());
    const partAt = (x, y) => page.evaluate(([left, top]) => document.elementFromPoint(left, top)?.dataset.part, [x, y]);
    const whole = await toMiddle(middle), day = whole.box.width / 9;
    expect(await partAt(center(whole.box), whole.y)).toBe('move');
    const cdp = await page.context().newCDPSession(page);
    for (const [part, days] of [['end', 2], ['start', 1]]) {
      const { box, y } = await toMiddle(() => grip(page, name, part));
      const at = await grip(page, name, part), area = await handle(page, name, part).boundingBox();
      expect(at > box.x && at < box.x + box.width, `${part} is drawn inside the bar`).toBe(true);
      // Both strokes, and at least the area it had before.
      for (const x of [at - 3, at, at + 3]) expect(await partAt(x, y), `${part} at ${x}`).toBe(part);
      expect(area.width).toBeGreaterThanOrEqual(28);
      // 24px outside the bar, up to the dot where a link begins.
      const atLeft = (part === 'start') === (sign > 0);
      near(atLeft ? box.x - area.x : area.x + area.width - box.x - box.width, 24, 0.5);
      const dot = await task.locator(`.idsGanttChart-linkDot[data-side="${part === 'start' ? 'S' : 'F'}"]`).boundingBox();
      if (atLeft) expect(dot.x + dot.width).toBeLessThanOrEqual(area.x + 0.5);
      else expect(dot.x).toBeGreaterThanOrEqual(area.x + area.width - 0.5);
      const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await touch('touchStart', at);
      for (const step of [0.5, 1]) await touch('touchMove', at + sign * days * day * step);
      await expect(guide(page)).toHaveCount(1);
      await touch('touchEnd');
      await expect(guide(page)).toHaveCount(0);
    }
    await cdp.detach();
    await expect.poll(() => changes(page)).toEqual(['end', 'start']);
    expect(await kept(page, 'c')).toEqual(['2027-01-14', '2027-01-23', 20]);
    // A short bar keeps its middle to move.
    await page.evaluate(() => window.setTasks(list => list.map(item => (item.id === 'c' ? { ...item, start: '2027-01-14', end: '2027-01-14' } : item))));
    await expect.poll(async () => (await bar(page, name).boundingBox()).width).toBeLessThan(24);
    const short = await toMiddle(middle);
    expect(await partAt(center(short.box), short.y)).toBe('move');
  });
}

test('a finger sees the short change and the day it pulls', { tag: ['@mobile', '@mobile-only'] }, async ({ page }, testInfo) => {
  await mount(page, 'onDependenciesChange={setTasks}');
  const name = '업무 흐름 정리', cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const unit = await dayWidth(page);
  // The end of January 15 a day before the edge.
  const show = () => scroller(page).evaluate((node, size) => {
    const visible = node.clientWidth - node.querySelector('.idsGanttChart-name').offsetWidth;
    node.scrollLeft = 19 * size - visible + 2.5 * size;
  }, unit);
  await row(page, name).scrollIntoViewIfNeeded();
  await show();
  const box = await bar(page, name).boundingBox(), y = box.y + box.height / 2;
  await page.touchscreen.tap(box.x + box.width - 1.5 * unit, y);
  await expect(handle(page, name, 'start')).toHaveCSS('opacity', '1');
  await show();
  // The finger lands on the strokes themselves.
  const x = await grip(page, name, 'end');
  await touch('touchStart', x, y);
  await touch('touchMove', x + unit / 2, y);
  await touch('touchMove', x + unit, y);
  await expect(marked(page)).toHaveText(['16']);
  await expect.poll(() => tipText(page)).toEqual(['15일 → 16일 (+1일)']);
  await expect(handle(page, name, 'start')).toBeHidden();
  await expect(handle(page, name, 'end')).toBeVisible();
  await expect(row(page, name).locator('.idsGanttChart-linkDot').first()).toBeHidden();
  const line = await guide(page).boundingBox(), pulled = await bar(page, name).boundingBox();
  near(line.x + line.width, pulled.x + pulled.width, 1);
  near(line.y + line.height, pulled.y, 1);
  // The text stands beside the line, clear of the name of the task, and the grip inside the bar.
  const tip = await page.getByRole('tooltip').boundingBox();
  const nameEnd = await row(page, name).locator('.idsGanttChart-title').evaluate(node => {
    const words = document.createRange();
    words.selectNodeContents(node);
    return words.getBoundingClientRect().right;
  });
  near(tip.x + tip.width, line.x + line.width - 4, 1.5);
  expect(tip.x).toBeGreaterThanOrEqual(nameEnd);
  const inner = await handle(page, name, 'end').evaluate(node => {
    const strokes = getComputedStyle(node, '::before');
    return node.getBoundingClientRect().left + parseFloat(strokes.left) + parseFloat(strokes.width);
  });
  expect(inner).toBeLessThanOrEqual(pulled.x + pulled.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await testInfo.attach('touch', { body: await page.screenshot(), contentType: 'image/png' });
  await touch('touchEnd');
  await cdp.detach();
  await expect.poll(() => changes(page)).toEqual(['end']);
  await expect(guide(page)).toHaveCount(0);
});

test('Escape, a refusal, new data and a small movement leave the task alone', async ({ page }) => {
  await mount(page, `selectionMode="single" validateTaskChange={({ task }) => (task.start < '2027-01-11' ? '착수일보다 빠릅니다.' : null)}`);
  await pull(page, '화면 설계', 'move', 3);
  await page.keyboard.press('Escape');
  await expect(row(page, '화면 설계')).toContainText('1월 13일 ~ 1월 21일');
  await expect(page.getByRole('status')).toHaveText('화면 설계 일정을 바꾸지 않았습니다.');
  await page.mouse.up();
  await expect(row(page, '화면 설계')).toHaveAttribute('aria-selected', 'false');

  await pull(page, '화면 설계', 'move', -4);
  await expect(bar(page, '화면 설계')).toHaveAttribute('data-blocked', 'true');
  await expect(page.getByRole('tooltip')).toContainText('착수일보다 빠릅니다.');
  await page.mouse.up();
  await expect(page.getByRole('status')).toHaveText('착수일보다 빠릅니다. 화면 설계 일정을 바꾸지 않았습니다.');

  // Data that arrives meanwhile wins.
  await pull(page, '화면 설계', 'move', 3);
  await page.evaluate(() => window.setTasks(list => list.map(task => (task.id === 'c' ? { ...task, end: '2027-01-20' } : task))));
  await expect(row(page, '화면 설계')).toContainText('1월 13일 ~ 1월 20일');
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);

  const box = await handle(page, '화면 설계', 'move').boundingBox();
  await page.mouse.move(box.x + 60, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 62, box.y + 5);
  await page.mouse.up();
  await expect(row(page, '화면 설계')).toHaveAttribute('aria-selected', 'true');
  expect(await changes(page)).toEqual([]);
  // Read-only tasks and parents have nothing to pull.
  for (const name of ['연동 개발', '준비']) await expect(row(page, name).locator('[data-part]')).toHaveCount(0);
});

test('a drag at the edge scrolls the axis and works from right to left', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await mount(page);
  const area = await scroller(page).boundingBox(), box = await handle(page, '화면 설계', 'move').boundingBox();
  const start = await scroller(page).evaluate(node => node.scrollLeft);
  await page.mouse.move(box.x + 40, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width - 10, box.y + 5, { steps: 5 });
  await expect.poll(() => scroller(page).evaluate(node => node.scrollLeft)).toBeGreaterThan(start + 100);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await changes(page)).toEqual([]);

  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await row(page, '화면 설계').focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(100);
  const before = await bar(page, '업무 흐름 정리').boundingBox();
  // To the left is later here.
  await pull(page, '업무 흐름 정리', 'move', 2, -1);
  await page.mouse.up();
  expect(await kept(page, 'b')).toEqual(['2027-01-13', '2027-01-17', 60]);
  expect((await bar(page, '업무 흐름 정리').boundingBox()).x).toBeLessThan(before.x);
});

test('the editor changes the same values with the keyboard and returns the focus', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await mount(page, `validateTaskChange={({ task }) => (task.progress === 90 ? '검수 전에는 90%로 저장할 수 없습니다.' : undefined)}`);
  await followScheme(page);
  await row(page, '화면 설계').focus();
  await page.keyboard.press('F2');
  const dialog = page.getByRole('dialog', { name: '일정 수정' });
  await expect(dialog).toContainText('화면 설계');
  const progress = dialog.getByRole('spinbutton', { name: '진행률' });
  await progress.fill('90');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog.getByRole('alert')).toContainText('검수 전에는');
  const { unexpected } = await auditAxe(page, { include: 'dialog[open]' });
  expect(unexpected).toEqual([]);
  await progress.fill('45');
  // Enter confirms the number, as in every NumberField. The button saves.
  await progress.press('Enter');
  await dialog.getByRole('button', { name: '저장' }).press('Enter');
  await expect(dialog).toBeHidden();
  await expect(row(page, '화면 설계')).toBeFocused();
  expect(await kept(page, 'c')).toEqual(['2027-01-13', '2027-01-21', 45]);
  expect(await changes(page)).toEqual(['edit']);
  await page.keyboard.press('F2');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(row(page, '화면 설계')).toBeFocused();
  // Neither a parent nor a read-only task opens it.
  await row(page, '연동 개발').focus();
  await page.keyboard.press('F2');
  await expect(dialog).toBeHidden();
  expect(await changes(page)).toEqual(['edit']);
});

test('a finger scrolls the chart and pulls a bar only after its row was tapped', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await mount(page);
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (x, y, by) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (by * step) / 6, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await row(page, '업무 흐름 정리').scrollIntoViewIfNeeded();
  const place = async () => {
    const box = await bar(page, '업무 흐름 정리').boundingBox(), { x, width } = await row(page, '업무 흐름 정리').locator('.idsGanttChart-name').boundingBox();
    return { x: Math.max(box.x, x + width) + 30, y: box.y + box.height / 2 };
  };
  const left = () => scroller(page).evaluate(node => node.scrollLeft);
  let at = await place();
  const start = await left();
  // Wait for this swipe's momentum to end before positioning the next gesture.
  const settled = await scroller(page).evaluateHandle(node => {
    const done = new Promise(resolve => node.addEventListener('scrollend', () => resolve(true), { once: true }));
    return { done };
  });
  await swipe(at.x + 40, at.y, -70);
  await expect.poll(left).toBeGreaterThan(start);
  await settled.evaluate(({ done }) => done);
  await settled.dispose();
  expect(await changes(page)).toEqual([]);
  // The whole bar from January 11, a week after the first day with a week of room.
  await scroller(page).evaluate((node, unit) => { node.scrollLeft = 13 * unit; }, await dayWidth(page));
  at = await place();
  await expect(handle(page, '업무 흐름 정리', 'start')).toHaveCSS('opacity', '0');
  await page.touchscreen.tap(at.x, at.y);
  await expect(page.getByRole('tooltip')).toContainText('업무 흐름 정리');
  await expect(handle(page, '업무 흐름 정리', 'start')).toHaveCSS('opacity', '1');
  const held = await left(), unit = await dayWidth(page);
  await swipe(at.x, at.y, unit);
  await cdp.detach();
  await expect.poll(() => changes(page)).toEqual(['move']);
  expect(await kept(page, 'b')).toEqual(['2027-01-12', '2027-01-16', 60]);
  expect(await left()).toBe(held);
  // A new tap after the committed drag opens the editor with the updated dates.
  await expect(page.getByRole('status')).toContainText('업무 흐름 정리 변경: 1월 12일 ~ 1월 16일');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  const edit = page.getByRole('button', { name: '업무 흐름 정리 일정 수정' });
  await expect(edit).toBeInViewport({ ratio: 1 });
  // Separate the gestures. Chromium can suppress the click of a tap immediately
  // after a fast swipe, even when both touch events reach the button.
  await page.waitForTimeout(200);
  await edit.tap();
  const dialog = page.getByRole('dialog', { name: '일정 수정' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('업무 흐름 정리');
});

test('the handle beside the names follows the pointer and keys and keeps the names in place', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mountPackage(page, `
    export default function () {
      const [width, setWidth] = React.useState(180);
      return <main><ui.GanttChart label="구축 일정" tasks={${JSON.stringify(tasks)}} today="2027-01-13" nameWidth={width} defaultNameWidth={150} onNameWidthChange={setWidth} /><output>{width}</output></main>;
    }`);
  const separator = page.getByRole('separator', { name: '작업 이름 칸 너비' });
  const width = async () => (await row(page, '화면 설계').locator('.idsGanttChart-name').boundingBox()).width;
  const expectWidth = async expected => {
    await expect(page.locator('output')).toHaveText(String(expected));
    await expect(separator).toHaveAttribute('aria-valuenow', String(expected));
    await expect.poll(async () => Math.abs(await width() - expected)).toBeLessThanOrEqual(1.5);
  };
  const view = await scroller(page).evaluate(node => node.clientWidth);
  await expectWidth(180);
  await expect(separator).toHaveAttribute('aria-valuemax', String(Math.floor(view * 0.7)));
  const box = await separator.boundingBox(), x = box.x + box.width / 2, y = box.y + 90;
  if (!isMobile) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(separator).toHaveAttribute('data-dragging', 'true');
    await page.mouse.move(x + 60, y, { steps: 3 });
    await expectWidth(240);
    await page.keyboard.press('Escape');
    await expectWidth(180);
    await page.mouse.up();
    // The browser may leave capture ungranted and send the move to the grid.
    await separator.evaluate(node => { node.setPointerCapture = () => {}; });
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 40, y, { steps: 3 });
    await page.mouse.up();
    await expectWidth(140);
    await expect(separator).not.toHaveAttribute('data-dragging', 'true');
    await separator.dblclick({ position: { x: 12, y: 90 } });
    await expectWidth(150);
  }
  // The names keep clear of the handle.
  await expect(row(page, '화면 설계').locator('.idsGanttChart-name')).toHaveCSS('padding-right', isMobile ? '16px' : '24px');
  await separator.focus();
  await page.keyboard.press('Enter');
  await expectWidth(150);
  await page.keyboard.press('ArrowRight');
  await expectWidth(158);
  await page.keyboard.press('Home');
  await expectWidth(96);
  await page.keyboard.press('End');
  await expectWidth(Math.floor(view * 0.7));
  await page.keyboard.press('Enter');
  await expectWidth(150);
  // The column and its handle stay while the axis scrolls.
  await scroller(page).evaluate(node => { node.scrollLeft = 300; });
  const area = await scroller(page).boundingBox(), name = await row(page, '화면 설계').locator('.idsGanttChart-name').boundingBox();
  near(name.x, area.x);
  near((await separator.boundingBox()).x + 20, name.x + name.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('connectors that scroll under the names do not show between the rows', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await mount(page);
  await scroller(page).evaluate(node => { node.scrollLeft = 500; });
  // Every pixel column of the line under a name has the color of the line.
  const { x, y, width, height } = await row(page, '현장 인터뷰').locator('.idsGanttChart-name').boundingBox();
  const shot = await page.screenshot({ clip: { x: x + 4, y: Math.round(y + height), width: width - 8, height: 1 } });
  const colors = await page.evaluate(async data => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: 1 }), context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return new Set(new Uint32Array(context.getImageData(0, 0, image.width, 1).data.buffer)).size;
  }, shot.toString('base64'));
  expect(colors).toBe(1);
});

test('fit shows the whole period without scrolling and a conflict stands out', async ({ page }) => {
  await page.setViewportSize({ width: 848, height: 800 });
  await mount(page, 'showIssues showCriticalPath');
  await page.getByRole('group', { name: '기간 배율' }).getByText('전체', { exact: true }).click();
  for (const width of [848, 520, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => scroller(page).evaluate(node => node.scrollWidth - node.clientWidth), String(width)).toBe(0);
    const area = await scroller(page).boundingBox();
    for (const name of ['현장 인터뷰', '운영 시작']) {
      const box = await bar(page, name).boundingBox();
      expect(box.x >= area.x && box.x + box.width <= area.x + area.width + 1, `${name} ${width}`).toBe(true);
    }
    // Labels of the axis do not run into each other.
    expect(await page.locator('.idsGanttChart-tick').evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1 && node.textContent).length), `ticks ${width}`).toBe(0);
  }
  // The end on the 15th and the start on the 13th.
  await expect(row(page, '화면 설계')).toContainText('선행 작업이 끝나기 전에 시작(3일 빠름): 업무 흐름 정리');
  const conflict = page.locator('.idsGanttChart-links [data-conflict]');
  await expect(conflict).toHaveCount(1);
  await expect(conflict.locator('.idsGanttChart-link')).toHaveCSS('stroke-dasharray', /4/);
  await page.getByRole('button', { name: '확인할 작업 1건' }).click();
  await expect(row(page, '화면 설계')).toBeFocused();
  // A drag shows the conflict it would make or settle.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('group', { name: '기간 배율' }).getByText('일', { exact: true }).click();
  await pull(page, '화면 설계', 'move', 3);
  await expect(page.getByRole('tooltip')).not.toContainText('업무 흐름 정리');
  await expect(page.getByRole('tooltip')).toContainText('연동 개발: 선행 작업이 끝나기 전에 시작(3일 빠름): 화면 설계');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(conflict).toHaveCount(1);
});

test('pointing at a task shows its details and fades the other arrows', async ({ page }) => {
  await mount(page, 'defaultScale="week" calendar={{ holidays: [{ date: "2027-01-18", name: "창립일" }] }}');
  await handle(page, '화면 설계', 'move').hover();
  const tip = page.getByRole('tooltip');
  await expect(tip).toContainText('영업일 6일');
  for (const text of ['창립일', '담당자: 김서윤', '선행 작업: 업무 흐름 정리', '후속 작업: 연동 개발']) await expect(tip).toContainText(text);
  const links = page.locator('.idsGanttChart-links');
  await expect(links).toHaveAttribute('data-dimmed', 'true');
  await expect(links.locator('[data-active]')).toHaveCount(2);
  await expect(links.locator('g:not([data-active])').first()).toHaveCSS('opacity', '0.35');
  // The pointer may move onto the text, and Escape hides it.
  await tip.hover();
  await page.waitForTimeout(250);
  await expect(tip).toBeVisible();
  await expect(links.locator('[data-active]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(links).not.toHaveAttribute('data-dimmed', 'true');
  // Linux Chromium can send mouseout without pointerout. Cover that on every host.
  await page.evaluate(() => document.addEventListener('pointerout', event => event.stopPropagation(), true));
  await handle(page, '화면 설계', 'move').hover();
  await expect(links).toHaveAttribute('data-dimmed', 'true');
  await row(page, '화면 설계').locator('.idsGanttChart-name').hover();
  await expect(links).not.toHaveAttribute('data-dimmed', 'true');
});

test('statuses, milestones, issues and compact rows pass axe in both themes', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  const errors = await mount(page, 'showIssues showCriticalPath showBaseline showWeekdays defaultNameWidth={140} selectionMode="single" defaultSelectedTaskId="c" density={window.density}');
  await followScheme(page);
  const check = async state => {
    const { unexpected, incomplete } = await auditAxe(page, { include: '.idsGanttChart-root' });
    expect({ unexpected, incomplete }, state).toEqual({ unexpected: [], incomplete: [] });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(page.viewportSize().width);
    expect(await page.locator('.idsGanttChart-name').evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).length), `names ${state}`).toBe(0);
    await testInfo.attach(state, { body: await page.screenshot(), contentType: 'image/png' });
  };
  await expect(page.locator('.idsGanttChart-baseline')).toHaveCount(3);
  await check('default');
  await page.evaluate(() => { window.density = 'compact'; window.setTasks(list => [...list]); });
  await expect(page.locator('.idsGanttChart-root')).toHaveAttribute('data-density', 'compact');
  await check('compact');
  // Hidden facts still describe the row.
  await expect(row(page, '화면 설계')).toContainText('선행 작업이 끝나기 전에 시작');
  expect((await row(page, '화면 설계').boundingBox()).height).toBeLessThan(40);
  expect(errors).toEqual([]);
});

test('a virtual chart draws the visible rows of thousands and keeps focus and connectors', async ({ page }) => {
  const errors = await mountPackage(page, `
    const day = at => new Date(Date.UTC(2027, 0, 4) + at * 864e5).toISOString().slice(0, 10);
    const data = Array.from({ length: 5000 }, (_, at) => ({
      id: 't' + at, name: '작업 ' + at, parentId: at % 10 ? 't' + (at - at % 10) : null, start: day(at % 300), end: day(at % 300 + 4), progress: at % 100,
      dependsOn: at % 10 > 1 ? ['t' + (at - 1)] : at === 4999 ? ['t1'] : [], assignee: '담당 ' + (at % 40),
    })).map(task => (task.id === 't4000' ? { ...task, dependsOn: ['t1'] } : task));
    export default function () {
      const [tasks, setTasks] = React.useState(data);
      window.setTasks = setTasks;
      return <main><ui.GanttChart label="큰 일정" tasks={tasks} today="2027-01-13" virtualized editable onTasksChange={setTasks} showIssues showCriticalPath defaultScale="week" /></main>;
    }`);
  const rows = page.locator('.idsGanttChart-row');
  await expect(page.getByRole('treegrid', { name: '큰 일정' })).toHaveAttribute('aria-rowcount', '5001');
  expect(await rows.count()).toBeLessThan(40);
  await rows.first().focus();
  // Keys reach rows that were not drawn.
  await page.keyboard.press('End');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 4999');
  await expect(page.locator('.idsGanttChart-row:focus')).toHaveAttribute('aria-rowindex', '5001');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 4998');
  // The row with the focus keeps its element while it is scrolled away.
  await scroller(page).evaluate(node => { node.scrollTop = 0; });
  await expect(rows.first().locator('.idsGanttChart-title')).toHaveText('작업 0');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 4998');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.idsGanttChart-row:focus .idsGanttChart-title')).toHaveText('작업 4997');
  expect(await rows.count()).toBeLessThan(45);
  // An arrow between rows that are both out of sight passes through, the far ones are left out.
  await scroller(page).evaluate(node => { node.scrollTop = node.scrollHeight / 3; });
  // It goes down where task 4000 begins, 101 days after the first one. The arrow keys left the axis around day 200.
  const showDay = day => scroller(page).evaluate((node, at) => {
    const axis = node.querySelector('.idsGanttChart-axis'), days = 7 * node.querySelectorAll('.idsGanttChart-tick').length;
    node.scrollLeft = (at / days) * axis.offsetWidth - (node.clientWidth - node.querySelector('.idsGanttChart-name').offsetWidth) / 2;
  }, day);
  const longArrow = () => page.evaluate(() => {
    const box = document.querySelector('.idsGanttChart-scroll').getBoundingClientRect(), names = document.querySelector('.idsGanttChart-name').getBoundingClientRect();
    const long = [...document.querySelectorAll('.idsGanttChart-link')].map(node => node.getBoundingClientRect()).find(item => item.height > 20000);
    if (!long) return 'not drawn';
    return long.top < box.top && long.bottom > box.bottom && long.right > names.right && long.right < box.right ? 'crosses the view' : 'out of view';
  });
  await showDay(101);
  await expect.poll(longArrow, { message: 'the arrow from task 1 to task 4000' }).toBe('crosses the view');
  // Sideways it is left out as well, and it comes back.
  await showDay(290);
  await expect.poll(longArrow).toBe('not drawn');
  await showDay(101);
  await expect.poll(longArrow).toBe('crosses the view');
  const count = await page.locator('.idsGanttChart-links g').count();
  expect(count).toBeGreaterThan(3);
  expect(count).toBeLessThan(80);
  expect(errors).toEqual([]);
});
