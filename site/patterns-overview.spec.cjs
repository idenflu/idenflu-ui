const { test, expect } = require('@playwright/test');
const {openDocumentSearch} = require('./document-search.helper.cjs');
const routes = require('./routes.json');

const overview = '/index.html#/patterns/overview';
const published = new Set(routes.map((item) => item.route));
// Every pattern document the menu lists, except the overview itself.
const patterns = routes.filter((item) =>
  item.group.split(' / ')[0] === 'Patterns' && item.route !== 'patterns/overview' && !/^patterns\/(layout|page)\//.test(item.route));

async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

// Whole-screen workflows, which share the example address checked below.
const workflowRoutes = new Set(['project-list', 'project-detail', 'master-detail', 'bulk-actions', 'save-form', 'dashboard', 'files', 'permissions'].map((name) => 'patterns/' + name));

test('all eight workflows open by menu, search and a shared example address', {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
  const workflows = patterns.filter(item => workflowRoutes.has(item.route));
  expect(workflows).toHaveLength(8);
  const openMenu = async () => {
    if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  };
  await page.goto(overview);
  await openMenu();
  const nav = page.locator('#site-nav');
  for (const {route, title} of workflows) {
    await expect(nav.locator(`a.docs-tree-item[href="#/${route}"]`)).toHaveText(title);
  }
  if (isMobile) await page.keyboard.press('Escape');
  for (const {route, title} of workflows) {
    const {input:search, documents} = await openDocumentSearch(page);
    await search.fill(title);
    await expect(documents.first()).toContainText(title);
    await search.press('Enter');
    await expect(page.getByRole('heading', {level:1, name:title, exact:true})).toBeFocused();
    const id = route.split('/').pop() + '-example';
    await page.goto('/index.html#/' + route + '?section=' + id);
    await expect(page.locator('#' + id + '-title')).toBeFocused();
    await expect(page.locator('#' + id + '-title')).toBeInViewport();
    await expectNoPageOverflow(page);
  }
});

test('the patterns overview lists every published pattern once, grouped and ordered as the menu', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  await expect(page.getByRole('heading', {level:1})).toHaveText('패턴 개요');
  const groups = page.locator('[data-pattern-group]');
  await expect(groups).toHaveCount(4);
  const linked = (await groups.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))))
    .map((href) => href.replace(/^#\//, ''));
  // No link opens a page that is not published, and a pattern left out of every group fails here.
  for (const route of linked) expect(published.has(route), `${route} is not in routes.json`).toBe(true);
  expect(new Set(linked).size, 'each pattern is listed once').toBe(linked.length);
  expect(linked).toEqual(patterns.map((item) => item.route));
  for (const item of patterns) {
    const card = groups.locator('article').filter({has: page.locator(`a[href="#/${item.route}"]`)});
    await expect(card.getByRole('link')).toHaveText(item.title);
    await expect(card.locator('p')).toHaveText(/때$/);
  }
  // Each group heading is a shareable contents target.
  for (const id of ['structure', 'list', 'detail', 'input']) {
    await expect(page.locator(`#patterns-overview-${id}-title`)).toHaveCount(1);
  }
  await expectNoPageOverflow(page);
  // Titles and descriptions wrap inside their cards at 320px.
  for (const card of await groups.locator('article').all()) {
    const [scroll, client] = await card.evaluate((element) => [element.scrollWidth, element.clientWidth]);
    expect(scroll).toBeLessThanOrEqual(client);
  }
});

test('a task description leads to project registration, failed-query recovery and the Layout sample by keyboard', {tag:['@mobile','@theme']}, async ({page}) => {
  for (const [group, title, route, hint] of [
    ['input', '프로젝트 등록', 'patterns/form/project', '등록'],
    ['list', '데이터 상태', 'patterns/data-states', '조회 실패와 재시도'],
    ['structure', '앱 레이아웃', 'patterns/layout', '샘플'],
  ]) {
    await page.goto(overview);
    const section = page.locator(`#patterns-overview-${group}`);
    const card = section.locator('article').filter({has: page.locator(`a[href="#/${route}"]`)});
    await expect(card).toContainText(hint);
    const link = card.getByRole('link', {name: title, exact: true});
    await link.focus();
    await expect(link).toBeFocused();
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp(`#/${route}$`));
    await expect(page.getByRole('heading', {level:1, name: title, exact: true})).toBeVisible();
  }
});

test('the patterns overview opens from the start page, the side menu and the document search', {tag:'@mobile'}, async ({page, isMobile}) => {
  const openMenu = async () => { if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click(); };
  await page.goto('/index.html#/overview');
  const start = page.getByRole('region', {name:'문서 둘러보기'}).locator('a[href="#/patterns/overview"]');
  await expect(start).toHaveCount(1);
  await start.click();
  await expect(page).toHaveURL(/#\/patterns\/overview$/);
  await expect(page.getByRole('heading', {level:1})).toBeFocused();

  // The overview is the first document of the Patterns menu.
  await openMenu();
  const nav = page.locator('#site-nav');
  const group = nav.locator('.docs-tree-summary').filter({hasText:/^Patterns$/}).locator('..');
  await expect(group.locator('a.docs-tree-item').first()).toHaveAttribute('href', '#/patterns/overview');

  // Its previous title still finds it next to the start page.
  await page.goto('/index.html#/overview');
  const {input, documents:results} = await openDocumentSearch(page);
  await input.fill('Overview');
  await expect(results.filter({hasText:/^Overview/})).toHaveCount(1);
  await results.filter({hasText:/^패턴 개요/}).click();
  await expect(page).toHaveURL(/#\/patterns\/overview$/);
  await expect(page.getByRole('heading', {level:1})).toHaveText('패턴 개요');
});

test('existing Form, data state and Layout addresses keep working', async ({page}) => {
  for (const [route, title] of [
    ['patterns/form/basic', '기본 정보'],
    ['patterns/form/states', '읽기 전용과 비활성'],
    ['patterns/layout', '앱 레이아웃'],
  ]) {
    await page.goto(`/index.html#/${route}`);
    await expect(page.getByRole('heading', {level:1, name:title, exact:true})).toBeVisible();
  }
  await page.goto('/index.html#/patterns/data-states?section=data-state-query');
  await expect(page.locator('#data-state-query-title')).toBeFocused();
});
