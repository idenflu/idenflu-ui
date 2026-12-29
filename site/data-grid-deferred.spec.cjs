const {test, expect} = require('@playwright/test');

const route = '/index.html#/components/data-grid';
const waiting = page => page.locator('[data-deferred-example]');
const gridIn = (page, section) => page.locator(`#${section} .idsDataGrid-root`);
const titleTop = (page, id) => page.locator(`#${id}`).evaluate(node => node.getBoundingClientRect().top);

/** Holds idle work, so only examples near the viewport or in the opened section mount until it is released. */
async function holdIdle(page) {
  await page.addInitScript(() => {
    const request = window.requestIdleCallback.bind(window);
    const held = [];
    let holding = true;
    window.requestIdleCallback = (run, options) => holding ? held.push(run) : request(run, options);
    window.releaseIdle = () => {
      holding = false;
      for (const run of held.splice(0)) request(run);
    };
  });
}
async function releaseIdle(page) {
  await page.evaluate(() => window.releaseIdle());
  await expect(waiting(page)).toHaveCount(0, {timeout: 30_000});
}

test('the first screen renders headings and code at once and mounts distant grids later', {tag: '@mobile'}, async ({page}) => {
  await holdIdle(page);
  await page.goto(route);
  await expect(page.getByRole('group', {name: '프로젝트 데이터그리드', exact: true})).toBeVisible();
  await expect(gridIn(page, 'data-grid-server')).toHaveCount(0);
  expect(await waiting(page).count()).toBeGreaterThan(15);
  // The contents and the text around the examples do not wait.
  await expect(page.locator('.docs-toc a[href$="section=data-grid-server-title"]')).toHaveCount(1);
  await expect(page.locator('#data-grid-server').getByRole('region', {name: '서버 조회 코드', exact: true})).toHaveCount(1);
  await expect(page.locator('#data-grid-props-title')).toHaveCount(1);

  // Reaching an example mounts it without idle time.
  await page.locator('#data-grid-server-title').scrollIntoViewIfNeeded();
  await expect(gridIn(page, 'data-grid-server')).toBeVisible();
  // The rest follow without the reader going there.
  await releaseIdle(page);
  await expect(gridIn(page, 'data-grid-export-columns')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('a section link mounts its example first and stays in place while the others mount', {tag: '@mobile'}, async ({page}) => {
  await holdIdle(page);
  await page.goto(`${route}?section=data-grid-server-title`);
  const heading = page.locator('#data-grid-server-title');
  await expect(heading).toBeFocused();
  await expect(gridIn(page, 'data-grid-server')).toBeVisible();
  await expect(page.getByRole('group', {name: '프로젝트 데이터그리드', exact: true})).toHaveCount(0);
  const before = await titleTop(page, 'data-grid-server-title');
  await releaseIdle(page);
  await expect(heading).toBeFocused();
  await expect.poll(async () => Math.abs(await titleTop(page, 'data-grid-server-title') - before)).toBeLessThanOrEqual(1);
});

test('examples mounting above keep the reader’s place, input and focus', async ({page}) => {
  await holdIdle(page);
  await page.goto(`${route}?section=data-grid-server-title`);
  const search = gridIn(page, 'data-grid-server').getByRole('searchbox');
  await expect(page.locator('#data-grid-server-title')).toBeFocused();
  // Focus leaves the heading, so the document no longer aligns the opened section by itself.
  await search.fill('한빛');
  await expect(search).toBeFocused();
  const before = await search.evaluate(node => node.getBoundingClientRect().top);
  await releaseIdle(page);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('한빛');
  await expect.poll(async () => Math.abs(await search.evaluate(node => node.getBoundingClientRect().top) - before)).toBeLessThanOrEqual(1);
});

test('the contents, Back and Forward reach examples that have not mounted and keep their state', async ({page}) => {
  await holdIdle(page);
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto(route);
  const contents = page.getByRole('navigation', {name: '이 페이지 목차', exact: true});
  await contents.locator('a[href$="section=data-grid-column-reset-title"]').click();
  await expect(page.locator('#data-grid-column-reset-title')).toBeFocused();
  const search = gridIn(page, 'data-grid-column-reset').getByRole('searchbox', {name: '요청 검색', exact: true});
  await search.fill('없는 요청');
  await contents.locator('a[href$="section=data-grid-height-demo-title"]').click();
  await expect(page.locator('#data-grid-height-demo-title')).toBeFocused();
  await expect(gridIn(page, 'data-grid-height-demo')).toHaveCount(2);
  await page.goBack();
  await expect(page.locator('#data-grid-column-reset-title')).toBeFocused();
  await expect(search).toHaveValue('없는 요청');
  await page.goForward();
  await expect(page.locator('#data-grid-height-demo-title')).toBeFocused();
  await releaseIdle(page);
  await expect(search).toHaveValue('없는 요청');
});

test('the browser find shortcut and printing mount every example', async ({page}) => {
  await holdIdle(page);
  for (const open of [
    () => page.keyboard.press('ControlOrMeta+f'),
    () => page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))),
  ]) {
    await page.goto('about:blank');
    await page.goto(route);
    await expect(page.getByRole('group', {name: '프로젝트 데이터그리드', exact: true})).toBeVisible();
    expect(await waiting(page).count()).toBeGreaterThan(15);
    await open();
    await expect(waiting(page)).toHaveCount(0);
    await expect(gridIn(page, 'data-grid-export-columns')).toHaveCount(1);
  }
});
