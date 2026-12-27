const { test, expect } = require('@playwright/test');
const { open } = require('./tests/playground.cjs');

const route = '/index.html#/components/gantt-chart';
const row = (root, name) => root.locator('.idsGanttChart-row').filter({ has: root.page().locator('.idsGanttChart-title').getByText(name, { exact: true }) });
const dialog = page => page.locator('dialog[open]');
const add = async (page, root, name) => {
  await root.getByRole('button', { name: '작업 추가', exact: true }).click();
  await dialog(page).getByLabel('작업 이름').fill(name);
  await dialog(page).getByRole('button', { name: '저장' }).click();
  await expect(row(root, name)).toBeFocused();
};

test('the documented charts manage, link and export their tasks', { tag: ['@mobile', '@theme'] }, async ({ page }, testInfo) => {
  await page.goto(route);
  for (const [section, button] of [['management', '작업 추가'], ['dependencies', '작업 연결'], ['export', /내보내기$/]]) {
    const demo = page.locator(`#gantt-chart-${section}`), tool = demo.locator('.idsGanttChart-root').getByRole('button', { name: button });
    await tool.scrollIntoViewIfNeeded();
    await expect(tool).toBeEnabled();
    await expect(demo.locator('.idsGanttChart-todayLine')).toBeInViewport();
    await testInfo.attach(section, { body: await demo.screenshot(), contentType: 'image/png' });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('the management example adds and deletes tasks and keeps the read-only one', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-management');
  await add(page, demo, '간판 교체');
  await demo.getByRole('button', { name: '간판 교체 작업 관리' }).click();
  await page.getByRole('menuitem', { name: '작업 삭제' }).click();
  await dialog(page).getByRole('button', { name: '작업 삭제' }).click();
  await expect(row(demo, '간판 교체')).toHaveCount(0);
  await expect(row(demo, '재개장')).toBeFocused();
  await row(demo, '시공 계약').locator('.idsGanttChart-title').click();
  await demo.getByRole('button', { name: '시공 계약 작업 관리' }).click();
  await expect(page.getByRole('menu')).toContainText('읽기 전용 작업입니다.');
});

const grip = (root, name) => root.getByRole('button', { name: `${name} 순서와 단계 변경`, exact: true });
const number = (root, name, value) => row(root, name).getByRole('button', { name: `작업 ID ${value} 복사`, exact: true });

test('the reorder example moves a task below another parent, renumbers it and takes the move back', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-reorder'), parent = demo.getByText(/^직원 안내\(MOV-400\)의 상위 작업:/);
  await expect(parent).toHaveText('직원 안내(MOV-400)의 상위 작업: 없음');
  await expect(number(demo, '직원 안내', '4')).toBeVisible();
  const handle = grip(demo, '직원 안내'), undo = demo.getByRole('button', { name: '이동 실행 취소', exact: true });
  await expect(undo).toBeDisabled();
  await expect(grip(demo, '새 사무실 계약')).toHaveCount(0);
  // The row leads to its handle. Escape and Tab put the task back without a change.
  for (const cancel of ['Escape', 'Tab']) {
    await row(demo, '직원 안내').focus();
    await page.keyboard.press('Tab');
    await expect(handle).toBeFocused();
    for (const key of ['Enter', 'ArrowRight', cancel]) await page.keyboard.press(key);
    await expect(number(demo, '직원 안내', '4')).toBeVisible();
    await expect(undo).toBeDisabled();
  }
  await handle.focus();
  for (const key of ['Enter', 'ArrowRight', 'Enter']) await page.keyboard.press(key);
  await expect(parent).toHaveText('직원 안내(MOV-400)의 상위 작업: 이사');
  await expect(number(demo, '직원 안내', '3.3')).toBeVisible();
  await undo.click();
  await expect(parent).toHaveText('직원 안내(MOV-400)의 상위 작업: 없음');
  await expect(number(demo, '직원 안내', '4')).toBeVisible();
  await expect(undo).toBeDisabled();
  // Pressing the handle without dragging offers the same moves.
  for (const [item, value] of [['들여쓰기', '3.3'], ['위로 이동', '3.2'], ['이동 실행 취소', '3.3'], ['내어쓰기', '4']]) {
    await handle.click();
    await page.getByRole('menuitem', { name: item, exact: true }).click();
    await expect(number(demo, '직원 안내', value), item).toBeVisible();
  }
});

test('a task that moves into a closed parent opens it', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-reorder');
  await demo.getByRole('button', { name: '모두 접기' }).click();
  await expect(row(demo, '짐 포장')).toHaveCount(0);
  await grip(demo, '직원 안내').click();
  await page.getByRole('menuitem', { name: '들여쓰기', exact: true }).click();
  await expect(row(demo, '짐 포장')).toBeVisible();
  await expect(number(demo, '직원 안내', '3.3')).toBeVisible();
});

test('the reorder example drags a task and refuses to nest linked tasks', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-reorder');
  const handle = grip(demo, '가구 발주');
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox(), to = await row(demo, '네트워크 공사').boundingBox();
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, from.y - 4, { steps: 3 });
  await page.mouse.move(x, to.y + 3, { steps: 6 });
  await page.mouse.up();
  await expect(number(demo, '가구 발주', '2.1')).toBeVisible();
  await expect(number(demo, '네트워크 공사', '2.2')).toBeVisible();
  await demo.getByRole('button', { name: '이동 실행 취소', exact: true }).click();
  await expect(number(demo, '가구 발주', '2.2')).toBeVisible();
  // It waits for the task right above it, so it cannot become a part of that task.
  await grip(demo, '장비 이전').focus();
  for (const key of ['Enter', 'ArrowRight', 'Enter']) await page.keyboard.press(key);
  await expect(number(demo, '장비 이전', '3.2')).toBeVisible();
  await page.keyboard.press('Escape');
});

test('playground settings keep the edited tasks and another number of tasks starts over', async ({ page, context }) => {
  const playground = await open(page, context, 'gantt-chart', 'GanttChart'), { preview } = playground;
  await playground.toggle('작업 관리');
  await playground.toggle('작업 연결');
  await add(page, preview, '사후 점검');
  // The new task gets a predecessor as well.
  await preview.getByRole('button', { name: /작업 연결$/ }).click();
  await dialog(page).getByRole('button', { name: '선행 작업 추가' }).click();
  await dialog(page).getByRole('combobox', { name: /선행 작업/ }).first().click();
  await page.getByRole('option', { name: /^공개 / }).click();
  await dialog(page).getByRole('button', { name: '저장' }).click();
  await expect(row(preview, '사후 점검')).toContainText('선행 작업: 공개');

  await playground.toggle('이름 칸 손잡이');
  await playground.toggle('내보내기');
  await playground.choose('행 간격', '좁게');
  await playground.root.getByRole('combobox', { name: '처음 배율' }).click();
  await page.getByRole('option', { name: '월', exact: true }).click();
  await expect(preview.getByRole('button', { name: '월', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(preview.getByRole('separator', { name: '작업 이름 칸 너비' })).toBeVisible();
  await expect(row(preview, '사후 점검')).toContainText('선행 작업: 공개');

  await playground.choose('작업 수', '10,000건');
  await expect(preview.getByRole('treegrid', { name: '시설 점검 일정' })).toHaveAttribute('aria-rowcount', '10001');
  expect(await preview.locator('.idsGanttChart-row').count()).toBeLessThan(40);
  // Tasks are managed the same way in a virtual chart, also at its far end.
  await add(page, preview, '마감 회의');
  await expect(row(preview, '마감 회의')).toBeInViewport();
  await playground.choose('작업 수', '6건');
  await expect(row(preview, '사용자 조사')).toBeVisible();
  await expect(row(preview, '사후 점검')).toHaveCount(0);
});

test('moving tasks in the playground also passes the callback that it needs', { tag: '@mobile' }, async ({ page, context }) => {
  const playground = await open(page, context, 'gantt-chart', 'GanttChart'), { code, preview } = playground;
  await expect(grip(preview, '화면 설계')).toHaveCount(0);
  await playground.toggle('작업 순서와 단계 변경');
  for (const text of ['reorderable', 'onTaskListChange={setTasks}']) await expect(code).toContainText(text);
  await expect(grip(preview, '화면 설계')).toBeVisible();
  await playground.copy();
  await playground.toggle('작업 순서와 단계 변경', false);
  await expect(code).not.toContainText(/reorderable|onTaskListChange/);
  await expect(grip(preview, '화면 설계')).toHaveCount(0);
});

test('every new tool of the playground is in the copied code', { tag: '@mobile' }, async ({ page, context }) => {
  const playground = await open(page, context, 'gantt-chart', 'GanttChart'), { root, code, preview } = playground;
  await expect(root.getByRole('group', { name: '파일 형식', exact: true })).toHaveCount(0);
  await playground.toggle('일정 수정', false);
  for (const name of ['작업 관리', '작업 연결', '내보내기']) await playground.toggle(name);
  await playground.choose('파일 형식', 'PNG');
  await playground.choose('작업 수', '1,000건');
  for (const text of ['onTaskListChange={setTasks}', 'onDependenciesChange={setTasks}', 'exportable', 'exportFormats={["png"]}', 'virtualized', 'maxHeight={420}'])
    await expect(code).toContainText(text);
  await expect(code).not.toContainText('onTasksChange');
  await playground.copy();
  for (const name of [/작업 추가$/, /작업 연결$/, /내보내기$/]) await expect(preview.getByRole('button', { name })).toBeVisible();
  await playground.reset();
  await expect(preview.getByRole('button', { name: /작업 추가$/ })).toHaveCount(0);
});
