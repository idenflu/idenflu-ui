const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

// Pulling links between bars. Rules, texts and the dialog itself are checked in packages/react/tests/gantt-chart-dependencies.test.mjs.
const tasks = [
  { id: 'a', name: '현장 조사', start: '2027-01-04', end: '2027-01-06', progress: 100 },
  { id: 'b', name: '화면 설계', start: '2027-01-08', end: '2027-01-11', progress: 40, dependsOn: ['a'] },
  { id: 'c', name: '연동 개발', start: '2027-01-13', end: '2027-01-15', progress: 0 },
  { id: 'p', name: '검수' },
  { id: 'd', parentId: 'p', name: '사용자 검수', start: '2027-01-08', end: '2027-01-12' },
  { id: 'e', parentId: 'p', name: '결과 정리', start: '2027-01-13', end: '2027-01-14', dependencies: [{ taskId: 'd', type: 'FS' }] },
  { id: 'locked', name: '계약', start: '2027-01-08', end: '2027-01-12', readOnly: true, dependsOn: ['a'] },
];
const mount = (page, props = '', { data = tasks, ...options } = {}) => mountPackage(page, `
  const data = ${JSON.stringify(data)};
  export default function () {
    const [tasks, setTasks] = React.useState(data);
    window.setTasks = setTasks;
    window.saves ??= 0;
    window.kept = Object.fromEntries(tasks.map(task => [task.id, task]));
    return <main>
      <ui.GanttChart label="구축 일정" tasks={tasks} today="2027-01-06" ${props}
        onDependenciesChange={next => { window.saves += 1; setTasks(next); }} />
    </main>;
  }
`, options);
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title', { hasText: new RegExp(`^${name}$`) }) });
const bar = (page, name) => row(page, name).locator('.idsGanttChart-bar');
const dot = (page, name, side) => row(page, name).locator(`.idsGanttChart-linkDot[data-side="${side}"]`);
const links = (page, id) => page.evaluate(key => (window.kept[key].dependencies ?? window.kept[key].dependsOn?.map(taskId => ({ taskId, type: 'FS' })) ?? []).map(({ taskId, type }) => `${taskId} ${type}`), id);
const saves = page => page.evaluate(() => window.saves);
const status = page => page.locator('[role="status"].idsGanttChart-visuallyHidden');
const middle = box => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
const sideOf = async (page, name, side) => {
  const box = await bar(page, name).boundingBox();
  return { x: box.x + (side === 'left' ? 3 : box.width - 3), y: box.y + box.height / 2 };
};
/** Keeps what the page received from a finger or the mouse, which a failed test prints. */
const record = page => page.evaluate(() => {
  window.received = [];
  const name = node => node?.className?.baseVal ?? node?.className ?? node?.nodeName ?? String(node);
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'gotpointercapture', 'lostpointercapture', 'touchstart', 'touchend', 'touchcancel', 'mousedown', 'click', 'blur'])
    window.addEventListener(type, event => {
      const { clientX: x, clientY: y } = event.changedTouches?.[0] ?? event;
      window.received.push([Math.round(event.timeStamp), type, event.pointerType ?? '', name(event.target), x === undefined ? '' : `${x},${y} on ${name(document.elementFromPoint(x, y))}`,
        document.querySelector('.idsGanttChart-row[tabindex="0"] .idsGanttChart-title')?.textContent, document.querySelectorAll('dialog[open]').length].join(' | '));
    }, true);
});
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus || page.isClosed()) return;
  const received = await page.evaluate(() => window.received?.join('\n')).catch(() => null);
  if (!received) return;
  console.log(`${testInfo.title}\n${received}`);
  await testInfo.attach('received-events', { body: received, contentType: 'text/plain' });
});
/** Presses the dot beside a bar and moves to a point without letting go. */
async function pull(page, name, side, goal) {
  await row(page, name).hover({ position: { x: 20, y: 10 } });
  const from = middle(await dot(page, name, side).boundingBox());
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + goal.x) / 2, (from.y + goal.y) / 2, { steps: 3 });
  await page.mouse.move(goal.x, goal.y, { steps: 3 });
}
/** A point on the line of a link that no bar covers. */
const onLine = (page, index = 0) => page.locator('.idsGanttChart-linkHit').nth(index).evaluate(node => {
  const length = node.getTotalLength(), matrix = node.getScreenCTM();
  for (let at = 0.1; at < 1; at += 0.05) {
    const { x, y } = node.getPointAtLength(length * at).matrixTransform(matrix);
    if (document.elementFromPoint(x, y) === node) return { x, y };
  }
  return null;
});

for (const [side, half, type] of [['F', 'left', 'FS'], ['S', 'left', 'SS'], ['F', 'right', 'FF'], ['S', 'right', 'SF']]) {
  test(`pulling from ${side} to the ${half} half of a bar makes ${type}`, async ({ page }) => {
    const errors = await mount(page, 'selectionMode="single"');
    await pull(page, '화면 설계', side, await sideOf(page, '연동 개발', half));
    await expect(page.getByRole('tooltip')).toContainText('화면 설계 → 연동 개발');
    await expect(page.getByRole('tooltip')).toContainText(`(${type})`);
    // The line ends at the side of the bar that is named, not at the pointer.
    const line = await page.locator('.idsGanttChart-pulledLink path').evaluate(node => node.getBoundingClientRect().toJSON());
    const from = await bar(page, '화면 설계').boundingBox(), to = await bar(page, '연동 개발').boundingBox();
    expect(line.left).toBeCloseTo(side === 'F' ? from.x + from.width : from.x, -0.5);
    expect(line.right).toBeCloseTo(half === 'left' ? to.x : to.x + to.width, -0.5);
    expect(await saves(page)).toBe(0);
    await page.mouse.up();
    expect(await links(page, 'c')).toEqual([`b ${type}`]);
    expect(await saves(page)).toBe(1);
    await expect(status(page)).toContainText('연동 개발의 선행 작업 변경: 화면 설계');
    await expect(page.locator('.idsGanttChart-pulledLink')).toHaveCount(0);
    // A pull is neither a click on the row nor on the dot.
    await expect(row(page, '화면 설계')).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('a task that takes the focus during a pull keeps its details back until the pull ends', async ({ page }) => {
  const errors = await mount(page);
  const tips = page.getByRole('tooltip');
  // Keys make the focus visible, which opens the details of a task at once.
  await row(page, '현장 조사').focus();
  await page.keyboard.press('ArrowDown');
  await expect(tips).toHaveText(/^화면 설계/);
  await pull(page, '화면 설계', 'S', await sideOf(page, '연동 개발', 'left'));
  await expect(tips).toHaveText(/^화면 설계 → 연동 개발.*\(SS\)$/);
  await page.keyboard.press('ArrowDown');
  await expect(row(page, '연동 개발')).toBeFocused();
  await row(page, '화면 설계').focus();
  await expect(row(page, '화면 설계')).toBeFocused();
  await expect(tips).toHaveText([/^화면 설계 → 연동 개발.*\(SS\)$/]);
  // The details did open, so they show as soon as the pull is over.
  await page.keyboard.press('Escape');
  await expect(page.locator('.idsGanttChart-pulledLink')).toHaveCount(0);
  await expect(tips).toHaveText([/^화면 설계1월/]);
  await page.mouse.up();
  expect(await saves(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('Escape, empty space and links that cannot be leave the data alone', async ({ page }) => {
  await mount(page);
  const refused = async (from, side, to, half, reason) => {
    await pull(page, from, side, await sideOf(page, to, half));
    await expect(page.getByRole('tooltip')).toContainText(reason);
    await expect(page.locator('.idsGanttChart-pulledLink')).toHaveAttribute('data-invalid', 'true');
    await page.mouse.up();
    await expect(status(page)).toContainText('작업 연결을 바꾸지 않았습니다.');
  };
  await refused('화면 설계', 'F', '현장 조사', 'left', '순환');
  await refused('현장 조사', 'F', '화면 설계', 'right', '이미 연결한');
  await refused('검수', 'F', '사용자 검수', 'left', '상위 작업과 하위 작업');
  await refused('화면 설계', 'F', '계약', 'left', '읽기 전용');

  await pull(page, '화면 설계', 'F', await sideOf(page, '연동 개발', 'left'));
  await page.keyboard.press('Escape');
  await expect(page.locator('.idsGanttChart-pulledLink')).toHaveCount(0);
  await page.mouse.up();
  const name = await row(page, '연동 개발').locator('.idsGanttChart-name').boundingBox();
  await pull(page, '화면 설계', 'F', middle(name));
  await expect(page.getByRole('tooltip')).toContainText('막대의 시작이나 끝에 놓으세요');
  await page.mouse.up();
  expect(await saves(page)).toBe(0);
  // A task that is gone ends the pull.
  await pull(page, '화면 설계', 'F', await sideOf(page, '연동 개발', 'left'));
  await page.evaluate(() => window.setTasks(list => list.filter(({ id }) => id !== 'b')));
  await expect(page.locator('.idsGanttChart-pulledLink')).toHaveCount(0);
  await page.mouse.up();
  expect(await saves(page)).toBe(0);
  // A read-only task may still come first.
  await pull(page, '계약', 'F', await sideOf(page, '연동 개발', 'left'));
  await page.mouse.up();
  expect(await links(page, 'c')).toEqual(['locked FS']);
});

test('a line shows its ends, which move to another bar, and a click opens its fields', async ({ page }) => {
  await mount(page);
  // Links of a read-only task take no pointer.
  await expect(page.locator('.idsGanttChart-links g')).toHaveCount(3);
  await expect(page.locator('.idsGanttChart-linkHit')).toHaveCount(2);
  const knob = moves => page.locator(`.idsGanttChart-linkKnob[data-moves="${moves}"]`);
  const move = async (moves, goal) => {
    // The arrows of a bar under the pointer are drawn last.
    await page.mouse.move(0, 0);
    await expect(page.locator('.idsGanttChart-links g[data-active]')).toHaveCount(0);
    const at = await onLine(page);
    await page.mouse.move(at.x, at.y);
    const end = middle(await knob(moves).boundingBox());
    await page.mouse.move(end.x, end.y, { steps: 4 });
    await page.mouse.down();
    await page.mouse.move(goal.x, goal.y, { steps: 6 });
    await page.mouse.up();
  };
  await move('to', await sideOf(page, '연동 개발', 'right'));
  expect([await links(page, 'b'), await links(page, 'c')]).toEqual([[], ['a FF']]);
  await expect(status(page)).toContainText('화면 설계의 선행 작업 연결을 모두 삭제했습니다.');
  await move('from', await sideOf(page, '화면 설계', 'left'));
  expect(await links(page, 'c')).toEqual(['b SF']);
  expect(await saves(page)).toBe(2);
  await page.mouse.move(0, 0);
  await expect(page.locator('.idsGanttChart-linkKnob')).toHaveCount(0);

  const at = await onLine(page);
  await page.mouse.click(at.x, at.y);
  const dialog = page.getByRole('dialog', { name: '작업 연결' });
  await expect(dialog.getByRole('combobox', { name: '연결할 작업' })).toHaveValue('연동 개발');
  await expect(dialog.getByRole('combobox', { name: '연결 방식' })).toBeFocused();
  await dialog.getByRole('button', { name: '선행 작업 1 연결 삭제' }).click();
  await dialog.getByRole('button', { name: '저장' }).click();
  expect(await links(page, 'c')).toEqual([]);
});

test('the keyboard adds, changes and removes a link in the dialog', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  const errors = await mount(page);
  await page.evaluate(() => { document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; });
  await row(page, '연동 개발').focus();
  await page.getByRole('button', { name: '작업 연결' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '작업 연결' });
  await expect(dialog.getByRole('combobox', { name: '연결할 작업' })).toBeFocused();
  await dialog.getByRole('button', { name: '선행 작업 추가' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('combobox', { name: '선행 작업' })).toBeFocused();
  await page.keyboard.type('화면');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await dialog.getByRole('combobox', { name: '연결 방식' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('option', { name: /시작 후 시작/ }).waitFor();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {}));
  const { unexpected, incomplete } = await auditAxe(page, { include: 'dialog[open]' });
  expect({ unexpected, incomplete }).toEqual({ unexpected: [], incomplete: [] });
  await testInfo.attach('dialog', { body: await page.screenshot(), contentType: 'image/png' });
  await dialog.getByRole('button', { name: '저장' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  expect(await links(page, 'c')).toEqual(['b SS']);
  await expect(page.getByRole('button', { name: '작업 연결' })).toBeFocused();
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: '선행 작업 1 연결 삭제' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: '선행 작업 추가' })).toBeFocused();
  await dialog.getByRole('button', { name: '저장' }).click();
  expect(await links(page, 'c')).toEqual([]);
  expect(errors).toEqual([]);
});

test('a closed parent takes links itself and shows one line for those of its children', async ({ page }) => {
  await mount(page, 'defaultCollapsed={["p"]}', { data: tasks.map(task => (['d', 'e'].includes(task.id) ? { ...task, dependencies: [{ taskId: 'a', type: 'SS' }], start: '2027-01-08', end: '2027-01-12' } : task)) });
  await expect(page.locator('.idsGanttChart-linkHit')).toHaveCount(2);
  const at = await onLine(page, 1);
  await page.mouse.move(at.x, at.y);
  // Two links on one line have no ends to pull.
  await expect(page.locator('.idsGanttChart-links g[data-active]')).toHaveCount(1);
  await expect(page.locator('.idsGanttChart-linkKnob')).toHaveCount(0);
  await pull(page, '연동 개발', 'F', await sideOf(page, '검수', 'left'));
  await page.mouse.up();
  expect(await links(page, 'p')).toEqual(['c FS']);
});

test('dots leave the handles of an editable bar free, also from right to left', async ({ page }) => {
  await mount(page, 'editable');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await row(page, '화면 설계').hover({ position: { x: 20, y: 10 } });
  const [edge, link] = [await row(page, '화면 설계').locator('[data-part="end"]').boundingBox(), await dot(page, '화면 설계', 'F').boundingBox()];
  expect(link.x + link.width).toBeLessThanOrEqual(edge.x + 0.5);
  await pull(page, '화면 설계', 'F', await sideOf(page, '연동 개발', 'right'));
  await expect(page.getByRole('tooltip')).toContainText('(FS)');
  await page.mouse.up();
  expect(await links(page, 'c')).toEqual(['b FS']);
});

test('a pull scrolls a virtual chart to rows that were not drawn', async ({ page }) => {
  const day = at => new Date(Date.UTC(2027, 0, 4 + at)).toISOString().slice(0, 10);
  const data = Array.from({ length: 2000 }, (_, at) => ({ id: `t${at}`, name: `작업 ${at}번`, start: day(at % 5), end: day(at % 5 + 2) }));
  const errors = await mount(page, 'virtualized', { data });
  const box = await page.locator('.idsGanttChart-scroll').boundingBox();
  await expect(row(page, '작업 30번')).toHaveCount(0);
  const start = await sideOf(page, '작업 0번', 'left');
  await pull(page, '작업 0번', 'F', { x: start.x, y: box.y + box.height - 6 });
  // The pointer rests at the edge while the rows go by.
  await expect.poll(() => page.locator('.idsGanttChart-scroll').evaluate(node => node.scrollTop)).toBeGreaterThan(1500);
  // Away from the edge the chart rests.
  await page.mouse.move(start.x, box.y + box.height / 2);
  const id = await page.evaluate(([x, y]) => document.elementsFromPoint(x, y).map(node => node.closest('.idsGanttChart-row')).find(Boolean).querySelector('.idsGanttChart-title').textContent, [start.x, box.y + box.height / 2]);
  const goal = await sideOf(page, id, 'left');
  await page.mouse.move(goal.x, goal.y, { steps: 2 });
  await expect(page.getByRole('tooltip')).toContainText(`작업 0번 → ${id}`);
  await page.mouse.up();
  expect(await links(page, `t${id.match(/\d+/)[0]}`)).toEqual(['t0 FS']);
  expect(errors).toEqual([]);
});

test('a press on a dot that pulls nothing opens the links of its task, also right after a pull', { tag: '@mobile' }, async ({ page }) => {
  const errors = await mount(page, 'defaultScale="week" selectionMode="single"');
  const dialog = page.getByRole('dialog', { name: '작업 연결' });
  // Without hover, as on a phone, the dots stand beside the row that is active.
  await row(page, '화면 설계').focus();
  const press = async (name, side, travel) => {
    await expect(dot(page, name, side)).toHaveCSS('opacity', '1');
    const { x, y } = middle(await dot(page, name, side).boundingBox());
    await page.mouse.move(x, y);
    await page.mouse.down();
    if (travel) await page.mouse.move(x + travel, y);
    await page.mouse.up();
  };
  const opens = async (name) => {
    await expect(dialog.getByRole('combobox', { name: '연결할 작업' })).toHaveValue(name);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  };
  // A hand is never quite still. Less than the travel of a pull is a click.
  for (const travel of [0, 1, 2, 3]) {
    await press('화면 설계', 'F', travel);
    await opens('화면 설계');
  }
  await press('화면 설계', 'S', 0);
  await opens('화면 설계');
  expect(await saves(page)).toBe(0);
  await pull(page, '화면 설계', 'F', await sideOf(page, '연동 개발', 'left'));
  await page.mouse.up();
  await press('화면 설계', 'F', 0);
  await opens('화면 설계');
  expect(await links(page, 'c')).toEqual(['b FS']);
  expect(await saves(page)).toBe(1);
  await expect(page.locator('.idsGanttChart-row[aria-selected="true"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a finger pulls a link after its row was tapped', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await mount(page, 'defaultScale="week"');
  await record(page);
  await row(page, '화면 설계').locator('.idsGanttChart-name').tap();
  await expect(dot(page, '화면 설계', 'F')).toHaveCSS('opacity', '1');
  await expect(dot(page, '연동 개발', 'F')).toHaveCSS('opacity', '0');
  await page.locator('.idsGanttChart-scroll').evaluate(node => { node.scrollLeft = 0; });
  const from = middle(await dot(page, '화면 설계', 'F').boundingBox()), to = await sideOf(page, '연동 개발', 'left');
  const session = await page.context().newCDPSession(page);
  const touch = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }) => ({ x, y })) });
  await touch('touchStart', [from]);
  for (let step = 1; step <= 5; step += 1) await touch('touchMove', [{ x: from.x + ((to.x - from.x) * step) / 5, y: from.y + ((to.y - from.y) * step) / 5 }]);
  await touch('touchEnd', []);
  await expect.poll(() => links(page, 'c')).toEqual(['b FS']);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Without pulling, the dot opens the same links as fields.
  await dot(page, '화면 설계', 'F').tap();
  await expect(page.getByRole('dialog', { name: '작업 연결' }).getByRole('combobox', { name: '연결할 작업' })).toHaveValue('화면 설계');
});

for (const clicks of ['no click', 'a late click']) {
  test(`a tap on a dot opens its links once with ${clicks} after it`, { tag: '@mobile' }, async ({ page, hasTouch }) => {
    const errors = await mount(page, 'defaultScale="week" selectionMode="single"');
    const dialog = page.getByRole('dialog', { name: '작업 연결' }), field = dialog.getByRole('combobox', { name: '연결할 작업' });
    const scroll = page.locator('.idsGanttChart-scroll');
    await record(page);
    await page.evaluate((late) => {
      // Every opening builds the fields again.
      window.opened = 0;
      new MutationObserver(list => {
        for (const { addedNodes } of list) for (const node of addedNodes) if (node.querySelector?.('form') || node.matches?.('form')) window.opened += 1;
      }).observe(document.body, { childList: true, subtree: true });
      window.lose = event => event.stopImmediatePropagation();
      if (!late) window.addEventListener('click', window.lose, true);
      // The click that a browser may still send after a touch lands on whatever is there by then.
      // The mouse sends its own.
      else document.addEventListener('pointerup', ({ clientX, clientY, pointerType }) => {
        if (window.late && pointerType === 'touch') requestAnimationFrame(() => document.elementFromPoint(clientX, clientY).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX, clientY })));
      }, true);
      window.late = late;
    }, clicks === 'a late click');
    await row(page, '화면 설계').focus();
    await scroll.evaluate(node => { node.scrollLeft = 0; });
    await expect(dot(page, '화면 설계', 'F')).toHaveCSS('opacity', '1');
    const { x, y } = middle(await dot(page, '화면 설계', 'F').boundingBox());
    const session = hasTouch && await page.context().newCDPSession(page);
    const touch = (type, ...points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const ways = hasTouch
      ? [() => dot(page, '화면 설계', 'F').tap(), async () => { await touch('touchStart', { x, y }); await touch('touchEnd'); }, () => page.mouse.click(x, y)]
      : [() => page.mouse.click(x, y)];
    for (const [index, way] of ways.entries()) {
      await way();
      await expect(field).toHaveValue('화면 설계');
      await expect(field).toBeFocused();
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await expect(dialog).toHaveCount(1);
      await expect(field).toBeFocused();
      expect(await page.evaluate(() => window.opened)).toBe(index + 1);
      // The next click is a new one and arrives.
      await page.evaluate(() => { window.removeEventListener('click', window.lose, true); window.late = false; });
      const cancel = dialog.getByRole('button', { name: '취소' });
      await (hasTouch ? cancel.tap() : cancel.click());
      await expect(dialog).toHaveCount(0);
      await page.evaluate((late) => { if (late) window.late = true; else window.addEventListener('click', window.lose, true); }, clicks === 'a late click');
    }
    if (hasTouch) {
      // The browser takes the finger away, or it comes back from a pull.
      await touch('touchStart', { x, y });
      await touch('touchCancel');
      await touch('touchStart', { x, y });
      await touch('touchMove', { x: x + 20, y });
      await touch('touchMove', { x, y });
      await touch('touchEnd');
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await expect(dialog).toHaveCount(0);
      expect(await page.evaluate(() => window.opened)).toBe(ways.length);
    }
    expect(await saves(page)).toBe(0);
    await expect(page.locator('.idsGanttChart-row[aria-selected="true"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
