const {test, expect} = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');

test('calendar search keeps its destination and project planning opens the shared workspace', {tag: ['@mobile']}, async ({page}) => {
  await page.goto('/index.html#/overview');
  for (const [query, route] of [['일정 관리', 'templates/calendar'], ['프로젝트 일정 관리', 'patterns/project-planning']]) {
    const {input} = await openDocumentSearch(page);
    await input.fill(query);
    await input.press('Enter');
    await expect(page).toHaveURL(url => url.hash === '#/' + route);
    await expect(page.locator('#doc-title')).toContainText(query);
  }
});

test('both editor documents link to the shared project example and Back restores the editor', {tag: ['@mobile']}, async ({page}) => {
  for (const [name, slug] of [['GanttChart', 'gantt-chart'], ['KanbanBoard', 'kanban-board']]) {
    const hash = `#/components/${slug}?section=${slug}-playground-title`;
    await page.goto('/index.html' + hash);
    const editor = page.getByRole('group', {name: name + ' 조합 편집기', exact: true});
    await expect(editor).toBeVisible();
    await page.locator('main a[href="#/patterns/project-planning"]').first().click();
    await expect(page.locator('#doc-title')).toHaveText('프로젝트 일정 관리');
    await page.goBack();
    await expect(page).toHaveURL(url => url.hash === hash);
    await expect(editor).toBeVisible();
  }
});
