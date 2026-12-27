const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const tasks = [
  { id: 'a', name: '현장 인터뷰', start: '2027-01-04', end: '2027-01-08', progress: 100, description: '김서윤' },
  { id: 'b', name: '입고부터 출고까지 이어지는 업무 흐름을 정리하고 물류센터별 예외 사항을 확인하는 작업', start: '2027-01-11', end: '2027-01-15', progress: 60, dependsOn: ['a'] },
  { id: 'c', name: '화면 설계', start: '2027-01-13', end: '2027-01-21', progress: 20, dependsOn: ['b'] },
  { id: 'd', name: '날짜 오류', start: '2027-01-20', end: '2027-01-12' },
  { id: 'e', name: '연동 개발', start: '2027-02-15', end: '2027-02-26', dependsOn: ['c'] },
  { id: 'f', name: '운영 시작', start: '2027-03-29' },
];
const mount = (page, props = '', options) => mountPackage(page, `
  export default function () {
    const [selected, setSelected] = React.useState(null);
    return <main>
      <ui.GanttChart label="구축 일정" tasks={${JSON.stringify(tasks)}} today="2027-01-13" selectionMode="single"
        selectedTaskId={selected} onSelectedTaskIdChange={setSelected} ${props} />
      <output>{selected ?? '없음'}</output>
    </main>;
  }
`, options);
const grid = page => page.getByRole('grid', { name: '구축 일정' });
// Rows also name the tasks before them, so the title decides.
const row = (page, name) => grid(page).getByRole('row').filter({ has: page.locator('.idsGanttChart-title', { hasText: name }) });
const bar = (page, name) => row(page, name).locator('.idsGanttChart-bar');
const scroller = page => page.locator('.idsGanttChart-scroll');
const left = page => scroller(page).evaluate(node => node.scrollLeft);
/** Edges of the part of the time axis that shows, next to the names. */
const axisView = page => scroller(page).evaluate(node => {
  const area = node.getBoundingClientRect(), name = node.querySelector('.idsGanttChart-name').getBoundingClientRect();
  return { left: name.right, right: area.right, areaLeft: area.left, nameLeft: name.left, nameWidth: name.width, width: area.width };
});
const near = (actual, expected, tolerance = 1.5) => expect(Math.abs(actual - expected), `${actual} is near ${expected}`).toBeLessThanOrEqual(tolerance);

test('names stay readable beside the scrolling axis and pass axe', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  const errors = await mount(page);
  // The package follows data-theme, not the setting of the browser.
  await page.evaluate(() => {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    void document.body.offsetWidth;
    // Colors that still change would fail the contrast check.
    return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
  });
  const check = async state => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(page.viewportSize().width);
    const view = await axisView(page);
    near(view.nameLeft, view.areaLeft);
    expect(view.nameWidth / view.width).toBeLessThan(0.45);
    // Every line of the long name fits its cell.
    expect(await row(page, '입고부터').locator('.idsGanttChart-name').evaluate(node => node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight)).toBe(true);
    const { unexpected, incomplete } = await auditAxe(page, { include: '.idsGanttChart-root' });
    expect({ unexpected, incomplete }, state).toEqual({ unexpected: [], incomplete: [] });
    await testInfo.attach(state, { body: await page.screenshot(), contentType: 'image/png' });
  };
  await check('day');
  await row(page, '화면 설계').click();
  await expect(page.locator('output')).toHaveText('c');
  await page.mouse.move(0, 0);
  await check('selected');
  await page.getByRole('group', { name: '기간 배율' }).getByText('주', { exact: true }).click();
  await check('week');
  expect(errors).toEqual([]);
});

test('connectors run from the end of one bar to the start of the next', async ({ page }) => {
  await mount(page);
  for (const name of ['주', '일']) {
    await page.getByRole('group', { name: '기간 배율' }).getByText(name, { exact: true }).click();
    const boxes = Object.fromEntries(await Promise.all(['현장 인터뷰', '입고부터', '화면 설계', '연동 개발'].map(async label => [label, await bar(page, label).boundingBox()])));
    const links = await page.locator('.idsGanttChart-links').evaluate(svg => {
      const origin = svg.getBoundingClientRect();
      return [...svg.children].map(group => {
        const [line, arrow] = group.children, start = line.getPointAtLength(0), tip = arrow.getPointAtLength(0), box = arrow.getBBox();
        return { x: origin.left + start.x, y: origin.top + start.y, tip, arrow: { left: origin.left + box.x, right: origin.left + box.x + box.width, top: origin.top + box.y, bottom: origin.top + box.y + box.height } };
      });
    });
    const pairs = [['현장 인터뷰', '입고부터'], ['입고부터', '화면 설계'], ['화면 설계', '연동 개발']];
    expect(links).toHaveLength(pairs.length);
    pairs.forEach(([from, to], index) => {
      const a = boxes[from], b = boxes[to], link = links[index];
      near(link.x, a.x + a.width);
      near(link.y, a.y + a.height / 2);
      if (b.x >= a.x + a.width - 1) {
        // Onto the top edge of the later bar.
        near(link.arrow.bottom, b.y);
        expect(link.arrow.left).toBeGreaterThanOrEqual(b.x - 1);
        expect(link.arrow.right).toBeLessThanOrEqual(b.x + b.width + 1);
      } else {
        near(link.arrow.right, b.x);
        near((link.arrow.top + link.arrow.bottom) / 2, b.y + b.height / 2);
      }
    });
  }
});

test('the first view shows today and the middle day stays while the scale changes', { tag: '@mobile' }, async ({ page }) => {
  await mount(page, '', { width: '288px' });
  const line = page.locator('.idsGanttChart-todayLine');
  const shown = async () => {
    const view = await axisView(page), { x } = await line.boundingBox();
    return x >= view.left && x <= view.right;
  };
  expect(await shown()).toBe(true);
  await scroller(page).evaluate(node => { node.scrollLeft = node.scrollWidth; });
  await expect.poll(shown).toBe(false);
  await page.getByRole('button', { name: '오늘' }).click();
  await expect.poll(shown).toBe(true);
  const view = await axisView(page);
  near((await line.boundingBox()).x, (view.left + view.right) / 2, 3);
  const before = await left(page);
  const scale = page.getByRole('group', { name: '기간 배율' });
  await scale.getByText('주', { exact: true }).click();
  await expect.poll(() => left(page)).not.toBe(before);
  await scale.getByText('일', { exact: true }).click();
  await expect.poll(() => left(page)).toBe(before);
});

test('keys move between tasks and bring their bars into view', { tag: '@mobile' }, async ({ page }) => {
  await mount(page, 'maxHeight={260}', { width: '288px' });
  const visible = async name => {
    const [view, box, area, head] = await Promise.all([
      axisView(page), bar(page, name).boundingBox(), scroller(page).boundingBox(), page.locator('.idsGanttChart-head').boundingBox(),
    ]);
    near(head.y, area.y, 2);
    return box.x < view.right && box.x + box.width > view.left && box.y + box.height <= area.y + area.height + 1 && box.y >= head.y + head.height - 1;
  };
  await page.getByRole('button', { name: '오늘' }).focus();
  await page.keyboard.press('Tab');
  await expect(row(page, '현장 인터뷰')).toBeFocused();
  for (const [key, name] of [['End', '운영 시작'], ['ArrowUp', '연동 개발'], ['Home', '현장 인터뷰']]) {
    await page.keyboard.press(key);
    await expect(row(page, name)).toBeFocused();
    await expect.poll(() => visible(name), name).toBe(true);
  }
  const start = await left(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => left(page)).toBeGreaterThan(start);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => left(page)).toBe(start);
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('a');
  // The rows are left with one more Tab.
  await page.keyboard.press('Tab');
  expect(await grid(page).evaluate(node => node.contains(document.activeElement))).toBe(false);
});

test('app classes and right-to-left pages keep selection, focus and connectors', async ({ page }) => {
  await mount(page, 'classNames={{ row: "row", bar: "bar" }}');
  // After the package styles, as in an app.
  await page.addStyleTag({ content: '.row { background: rgb(255, 250, 230); } .bar { border-color: rgb(200, 0, 0); }' });
  await expect(row(page, '현장 인터뷰')).toHaveCSS('background-color', 'rgb(255, 250, 230)');
  await expect(row(page, '현장 인터뷰').locator('.idsGanttChart-name')).toHaveCSS('background-color', 'rgb(255, 250, 230)');
  await expect(bar(page, '현장 인터뷰')).toHaveCSS('border-top-color', 'rgb(200, 0, 0)');
  await row(page, '현장 인터뷰').click();
  await page.mouse.move(0, 0);
  await expect(row(page, '현장 인터뷰')).not.toHaveCSS('background-color', 'rgb(255, 250, 230)');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await page.setViewportSize({ width: 480, height: 900 });
  await row(page, '현장 인터뷰').focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  const first = await bar(page, '현장 인터뷰').boundingBox(), second = await bar(page, '입고부터').boundingBox();
  expect(second.x).toBeLessThan(first.x);
  const name = await row(page, '현장 인터뷰').locator('.idsGanttChart-name').boundingBox();
  expect(first.x + first.width).toBeLessThanOrEqual(name.x + 1);
  // The mirrored line leaves the left edge, which is where the bar ends here.
  // The connectors of the selected task are drawn last.
  const line = await page.locator('.idsGanttChart-link').last().evaluate(node => node.getBoundingClientRect().right);
  near(line, first.x);
});

test('weekends and today show through the rows, also through a selected one', async ({ page }) => {
  await mount(page, 'defaultScale="day"');
  await row(page, '연동 개발').click();
  await page.mouse.move(0, 0);
  // Neither the rows nor their cells may cover the backdrop.
  const covered = await page.evaluate(() => {
    const backdrop = document.querySelector('.idsGanttChart-backdrop');
    backdrop.style.pointerEvents = 'auto';
    const { left, width } = document.querySelector('.idsGanttChart-todayLine').getBoundingClientRect();
    return [...document.querySelectorAll('[role="row"][tabindex]')].filter(node => {
      const { top, bottom } = node.getBoundingClientRect();
      const stack = document.elementsFromPoint(left + width / 2, top + (bottom - top) / 4);
      const above = stack.slice(0, stack.findIndex(item => item.classList.contains('idsGanttChart-todayLine')));
      return above.some(item => item.matches('.idsGanttChart-root *') && !item.matches('.idsGanttChart-bar, .idsGanttChart-bar *') && getComputedStyle(item).backgroundColor !== 'rgba(0, 0, 0, 0)');
    }).length;
  });
  expect(covered).toBe(0);
});

test('forced colors keep progress, selection and focus', async ({ page }, testInfo) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page);
  await row(page, '화면 설계').click();
  await page.mouse.move(0, 0);
  const paint = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    const system = color => { probe.style.cssText = `forced-color-adjust: none; color: ${color}`; return getComputedStyle(probe).color; };
    const [done, selected] = ['.idsGanttChart-done', '[data-selected] > .idsGanttChart-name'].map(selector => document.querySelector(selector));
    return { done: getComputedStyle(done).backgroundColor, text: system('CanvasText'), mark: getComputedStyle(selected, '::before').backgroundColor, highlight: system('Highlight') };
  });
  expect(paint.done).toBe(paint.text);
  expect(paint.mark).toBe(paint.highlight);
  await testInfo.attach('forced colors', { body: await page.screenshot(), contentType: 'image/png' });
});
