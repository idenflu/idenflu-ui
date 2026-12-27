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
