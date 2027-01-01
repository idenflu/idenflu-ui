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
  await expect(groups).toHaveCount(6);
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
  for (const id of ['structure', 'list', 'detail', 'input', 'access', 'flow', 'compositions']) {
    await expect(page.locator(`#patterns-overview-${id}-title`)).toHaveCount(1);
  }
  await expectNoPageOverflow(page);
  // Titles and descriptions wrap inside their cards at 320px.
  for (const card of await groups.locator('article').all()) {
    const [scroll, client] = await card.evaluate((element) => [element.scrollWidth, element.clientWidth]);
    expect(scroll).toBeLessThanOrEqual(client);
  }
});

test('a task description leads to input validation, failed-query recovery and the Layout sample by keyboard', {tag:['@mobile','@theme']}, async ({page}) => {
  for (const [group, title, route, hint] of [
    ['input', '입력 검증과 오류 처리', 'patterns/form/project', '오류'],
    ['access', '권한 관리', 'patterns/permissions', '역할'],
    ['list', '데이터 상태', 'patterns/data-states', '조회 실패와 재시도'],
    ['structure', '앱 레이아웃', 'patterns/layout', '샘플'],
    ['flow', '프로젝트 일정 관리', 'patterns/project-planning', '같은 작업의 일정'],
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

test('both ways of finding a pattern move to their section and the back button returns', async ({page}) => {
  await page.goto(overview);
  const finder = page.getByRole('navigation', {name:'패턴 찾는 방법'});
  for (const [name, id] of [['업무별 찾기', 'patterns-overview-structure'], ['화면 배치로 찾기', 'patterns-overview-compositions']]) {
    const link = finder.getByRole('link', {name});
    await expect(link).toBeInViewport();
    await link.focus();
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp(`section=${id}$`));
    await expect(page.locator(`#${id}-title`)).toBeFocused();
    // Choosing the open section again moves there once more.
    await link.focus();
    await link.press('Enter');
    await expect(page.locator(`#${id}-title`)).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/#\/patterns\/overview$/);
    await expect(page.getByRole('heading', {level:1})).toBeFocused();
  }
});

test('the representative flow goes from the list to editing and saving', async ({page}) => {
  await page.goto(overview);
  const links = page.getByRole('list', {name:'대표 흐름'}).getByRole('link');
  await expect(links).toHaveText(['조회와 목록', '상세 조회와 수정', '등록과 저장']);
  for (const [index, route] of ['project-list', 'project-detail', 'save-form'].entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', `#/patterns/${route}`);
  }
  await links.first().click();
  await expect(page).toHaveURL(/#\/patterns\/project-list$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/patterns\/overview$/);
});

// Cards in one row share a top edge; the number of left edges is the number of columns.
const columnsOf = (cards) => cards.evaluateAll((items) => new Set(items.map((item) => Math.round(item.getBoundingClientRect().left))).size);

test('pattern cards fill the row by their number and open from blank space or the keyboard', async ({page}) => {
  await page.goto(overview);
  for (const group of await page.locator('[data-pattern-group]').all()) {
    const cards = group.locator('article');
    const count = await cards.count();
    await expect.poll(() => columnsOf(cards)).toBe(count === 1 ? 1 : count === 3 ? 3 : 2);
  }
  const card = page.locator('[data-pattern-group] article').first();
  const link = card.getByRole('link');
  const href = await link.getAttribute('href');
  await link.focus();
  await expect(card).toHaveCSS('outline-style', 'solid');
  const {width, height} = await card.boundingBox();
  await card.click({position:{x:width - 8, y:height - 8}});
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

for (const [name, path, selector] of [
  ['pattern', overview, '[data-pattern-group] .pattern-card'],
  ['template', '/index.html#/templates', '#templates-list .pattern-card'],
]) {
  test(`${name} cards keep a plain title until they are pointed at or focused`, {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
    await page.goto(path);
    const card = page.locator(selector).first();
    const link = card.getByRole('link');
    await expect(link).toBeVisible();
    const text = await page.locator('h1').evaluate((node) => getComputedStyle(node).color);
    await expect(link).toHaveCSS('color', text);
    await expect(link).toHaveCSS('text-decoration-line', 'none');
    // A touch screen cannot hover, so an arrow marks the card instead.
    const arrow = await card.locator('h3').evaluate((node) => getComputedStyle(node, '::after').content);
    if (isMobile) expect(arrow).toContain('→');
    else {
      expect(arrow).toBe('none');
      const border = await card.evaluate((node) => getComputedStyle(node).borderTopColor);
      await card.hover();
      await expect(link).toHaveCSS('text-decoration-line', 'underline');
      await expect(link).not.toHaveCSS('color', text);
      await expect(card).not.toHaveCSS('border-top-color', border);
      await page.mouse.move(0, 0);
      await expect(link).toHaveCSS('text-decoration-line', 'none');
    }

    // Tab away and back, so that the focus comes from the keyboard.
    await link.focus();
    await page.keyboard.press('Tab');
    await expect(card).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Shift+Tab');
    await expect(link).toBeFocused();
    await expect(card).toHaveCSS('outline-style', 'solid');
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await page.emulateMedia({forcedColors:'active'});
    await expect(card).toHaveCSS('outline-style', 'solid');
    await expect(card).toHaveCSS('border-top-style', 'solid');
    await expectNoPageOverflow(page);
  });
}

test('links inside sentences keep their underline', async ({page}) => {
  await page.goto(overview);
  await expect(page.locator('#patterns-overview-flow p').getByRole('link', {name:'템플릿 개요', exact:true})).toHaveCSS('text-decoration-line', 'underline');
});

test('a wide document compares three layouts in a row with both actions on one line', async ({page}) => {
  await page.setViewportSize({width:1920, height:1000});
  await page.goto(overview);
  const cards = page.locator('#patterns-overview-compositions [data-composition]');
  await expect.poll(() => columnsOf(cards)).toBe(3);
  for (const card of await cards.all()) {
    const bounds = await card.boundingBox();
    const [first, second] = await Promise.all((await card.getByRole('button').all()).map((button) => button.boundingBox()));
    expect(second.y).toBe(first.y);
    expect(second.x + second.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    for (const button of await card.getByRole('button').all()) {
      const [scroll, client] = await button.evaluate((node) => [node.scrollWidth, node.clientWidth]);
      expect(scroll).toBeLessThanOrEqual(client);
    }
  }
});

test('existing Form, data state and Layout addresses keep working', async ({page}) => {
  // Documents merged into another one still open from their former address.
  for (const [former, route, title] of [
    ['form/basic', 'form/basic', '기본 입력과 수정'],
    ['form/profile', 'form/basic', '기본 입력과 수정'],
    ['form/preferences', 'form/basic', '기본 입력과 수정'],
    ['form/states', 'form/basic', '기본 입력과 수정'],
    ['form/password', 'form/project', '입력 검증과 오류 처리'],
    ['form/booking', 'form/project', '입력 검증과 오류 처리'],
    ['form/inquiry', 'files', '파일 관리'],
    ['layout', 'layout', '앱 레이아웃'],
  ]) {
    await page.goto(`/index.html#/patterns/${former}`);
    await expect(page).toHaveURL(new RegExp(`#/patterns/${route}(\\?|$)`));
    await expect(page.getByRole('heading', {level:1, name:title, exact:true})).toBeVisible();
  }
  await page.goto('/index.html#/patterns/data-states?section=data-state-query');
  await expect(page.locator('#data-state-query-title')).toBeFocused();
});
