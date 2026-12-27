const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const tasks = [
  { id: 'p', name: '준비' },
  { id: 'a', parentId: 'p', name: '현장 조사', start: '2027-01-04', end: '2027-01-08', progress: 100, status: 'done' },
  { id: 'b', parentId: 'p', name: '요구 정리', start: '2027-01-11', end: '2027-01-15', progress: 40, dependsOn: ['a'] },
  { id: 'c', name: '화면 설계', start: '2027-01-18', end: '2027-01-22', progress: 0, dependsOn: ['b'] },
  { id: 'x', name: '계약', start: '2027-01-04', end: '2027-01-05', readOnly: true },
];
const mount = (page, props = '', data = tasks, options) => mountPackage(page, `
  const data = ${JSON.stringify(data)};
  export default function () {
    const [tasks, setTasks] = React.useState(data);
    window.kept = tasks;
    return <main>
      <ui.GanttChart label="구축 일정" tasks={tasks} today="2027-01-13" onTaskListChange={setTasks} ${props} />
    </main>;
  }
`, options);
const row = (page, name) => page.locator('.idsGanttChart-row').filter({ has: page.locator('.idsGanttChart-title').getByText(name, { exact: true }) });
const names = page => page.locator('.idsGanttChart-title').allTextContents();
const kept = page => page.evaluate(() => window.kept);
const dialog = page => page.locator('dialog[open]');
const manage = async (page, name, command) => {
  await row(page, name).locator('.idsGanttChart-title').click();
  await page.getByRole('button', { name: `${name} 작업 관리` }).click();
  await page.getByRole('menuitem', { name: command }).click();
};
const followScheme = page => page.evaluate(() => {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  void document.body.offsetWidth;
  return Promise.all(document.getAnimations().map(animation => animation.finished)).then(() => {});
});

test('a task is added, copied and deleted from the tools beside the scale', { tag: ['@mobile', '@compat'] }, async ({ page }) => {
  const errors = await mount(page);
  await expect(page.getByRole('button', { name: '작업 관리' })).toBeDisabled();
  await page.getByRole('button', { name: '작업 추가' }).click();
  await expect(dialog(page).getByLabel('작업 이름')).toBeFocused();
  await dialog(page).getByLabel('작업 이름').fill('시범 운영');
  await dialog(page).getByRole('button', { name: '저장' }).click();
  await expect(row(page, '시범 운영')).toBeFocused();
  await expect(row(page, '시범 운영')).toBeInViewport();
  await expect(row(page, '시범 운영')).toContainText('1월 13일');

  await manage(page, '준비', '하위 작업 추가');
  await dialog(page).getByLabel('작업 이름').fill('현장 사진 정리');
  await dialog(page).getByLabel('작업 이름').press('Enter');
  await expect(row(page, '현장 사진 정리')).toBeFocused();
  expect(await names(page)).toEqual(['준비', '현장 조사', '요구 정리', '현장 사진 정리', '화면 설계', '계약', '시범 운영']);

  await manage(page, '준비', '작업 복제');
  await expect(row(page, '준비 복사본')).toBeFocused();
  expect((await kept(page)).length).toBe(11);

  await manage(page, '준비', '작업 삭제');
  await expect(dialog(page)).toContainText('하위 작업 3개도 함께 삭제합니다.');
  await expect(dialog(page).getByRole('button', { name: '취소' })).toBeFocused();
  await dialog(page).getByRole('button', { name: '작업 삭제' }).click();
  await expect(row(page, '준비 복사본')).toBeFocused();
  const left = await kept(page), ids = new Set(left.map(({ id }) => id));
  expect(left.every(task => (!task.parentId || ids.has(task.parentId)) && (task.dependsOn ?? []).every(id => ids.has(id)))).toBe(true);
  expect(errors).toEqual([]);
});

test('the keyboard manages a task and always returns to a row', async ({ page }) => {
  await mount(page);
  await row(page, '준비').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F2');
  await expect(dialog(page)).toContainText('작업 수정');
  await dialog(page).getByLabel('담당자').fill('김서윤');
  await page.keyboard.press('Enter');
  await expect(row(page, '요구 정리')).toBeFocused();
  expect((await kept(page))[2].assignee).toBe('김서윤');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Escape');
  await expect(row(page, '요구 정리')).toBeFocused();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(row(page, '화면 설계')).toBeFocused();
  await expect(page.locator('.idsGanttChart-root > [role="status"]')).toHaveText('요구 정리 작업을 삭제했습니다.');
  // A read-only task tells why it stays.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Delete');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.idsGanttChart-root > [role="status"]')).toHaveText('읽기 전용 작업입니다.');
});

test('the parent is chosen from a list that leaves out what cannot be one', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  await manage(page, '화면 설계', '작업 수정');
  await dialog(page).getByRole('combobox', { name: '상위 작업' }).click();
  await expect(page.getByRole('option', { name: /화면 설계|계약/ })).toHaveCount(0);
  await page.getByRole('option', { name: '준비', exact: true }).click();
  await dialog(page).getByRole('button', { name: '저장' }).click();
  expect(await names(page)).toEqual(['준비', '현장 조사', '요구 정리', '화면 설계', '계약']);
  await expect(page.getByRole('button', { name: '화면 설계 작업 관리' })).toBeFocused();
});

test('an empty chart starts with its first task and returns to it after the last one', { tag: '@mobile' }, async ({ page }) => {
  await mount(page, '', []);
  await page.getByRole('button', { name: '작업 추가' }).click();
  await dialog(page).getByLabel('작업 이름').fill('착수');
  await dialog(page).getByRole('button', { name: '저장' }).click();
  await expect(row(page, '착수')).toBeFocused();
  await manage(page, '착수', '작업 삭제');
  await dialog(page).getByRole('button', { name: '작업 삭제' }).click();
  await expect(page.getByRole('button', { name: '작업 추가' })).toBeFocused();
});

test('a new task of a long virtual chart is drawn, focused and in view', async ({ page }) => {
  const many = Array.from({ length: 3000 }, (_, at) => ({ id: `t${at}`, name: `작업 ${at + 1}`, start: '2027-01-04', end: '2027-01-08' }));
  await mount(page, 'virtualized maxHeight={400}', many);
  // The rows measured on the way must not push the last one out of view.
  await row(page, '작업 1').focus();
  await page.keyboard.press('End');
  await expect(row(page, '작업 3000').locator('.idsGanttChart-title')).toBeInViewport();
  await page.keyboard.press('Home');
  await page.getByRole('button', { name: '작업 추가' }).click();
  await dialog(page).getByLabel('작업 이름').fill('마지막 점검');
  await dialog(page).getByRole('button', { name: '저장' }).click();
  await expect(row(page, '마지막 점검')).toBeFocused();
  await expect(row(page, '마지막 점검').locator('.idsGanttChart-title')).toBeInViewport();
  await manage(page, '마지막 점검', '작업 삭제');
  await dialog(page).getByRole('button', { name: '작업 삭제' }).click();
  await expect(row(page, '작업 3000')).toBeFocused();
});

for (const width of [320, 1100]) test(`the tools and the dialog fit ${width}px and pass axe`, { tag: '@theme' }, async ({ page }, testInfo) => {
  await page.setViewportSize({ width, height: 760 });
  await mount(page, 'editable onTasksChange={setTasks} showIssues');
  await followScheme(page);
  await row(page, '화면 설계').locator('.idsGanttChart-title').click();
  await testInfo.attach('tools', { body: await page.screenshot(), contentType: 'image/png' });
  // Right after the scale: on the same line, or on the next one.
  const [scale, tools] = await page.locator('.idsGanttChart-toolbar > *').evaluateAll(nodes => nodes.slice(0, 2).map(node => node.getBoundingClientRect().toJSON()));
  if (width > 1000) expect(tools.left - scale.right).toBeLessThan(16);
  else expect(tools.top).toBeGreaterThan(scale.top);
  await page.getByRole('button', { name: '화면 설계 작업 관리' }).click();
  await testInfo.attach('menu', { body: await page.screenshot(), contentType: 'image/png' });
  await auditAxe(page);
  await page.getByRole('menuitem', { name: '작업 수정' }).click();
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))));
  await testInfo.attach('dialog', { body: await page.screenshot(), contentType: 'image/png' });
  await auditAxe(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const content = dialog(page).locator('.idsDialog-content');
  expect(await content.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
});
