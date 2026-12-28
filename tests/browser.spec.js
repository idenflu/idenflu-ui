const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const documents = require('../site/routes.json');
const sprite = readFileSync(resolve(__dirname, '../packages/react/assets/icons/icons.svg'), 'utf8');
const fillSprite = readFileSync(resolve(__dirname, '../packages/react/assets/icons/icons-fill.svg'), 'utf8');

async function checkCatalog(page, source) {
  const names = [...source.matchAll(/<symbol\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]).sort();
  const icons = page.locator('.site-icon-card > svg[aria-hidden="true"]');
  await expect(icons).toHaveCount(names.length);
  const rendered = await icons.evaluateAll((nodes, source) => {
    const original = new DOMParser().parseFromString(source, 'image/svg+xml');
    // Instance IDs differ. Compare the drawing elements and their path data.
    const drawing = root => [...root.querySelectorAll('*')].map(node => [node.localName, node.getAttribute('d'), node.getAttribute('fill')]);
    return nodes.map(svg => {
      const name = svg.parentElement.querySelector('span').textContent;
      const symbol = original.getElementById(name);
      const { width, height } = svg.getBoundingClientRect();
      return {
        name,
        drawn:width > 0 && height > 0 && svg.getAttribute('viewBox') === symbol?.getAttribute('viewBox'),
        matches:!!symbol && JSON.stringify(drawing(svg)) === JSON.stringify(drawing(symbol)),
      };
    });
  }, source);
  expect(rendered).toEqual(names.map(name => ({name, drawn:true, matches:true})));
}

test('every route has one heading and no page overflow', {tag:'@mobile'}, async ({ page }, testInfo) => {
  const errors = [];
  const deprecatedStyles = /\/(?:tokens|base|fields|theme)\.css$/;
  const deprecatedImports = /@idenflu\/idf-ui-react\/(?:tokens|base|fields|theme)\.css/;
  const deprecatedRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', request => {
    if (deprecatedStyles.test(new URL(request.url()).pathname)) deprecatedRequests.push(request.url());
  });
  await page.goto('/index.html#/overview');
  for (const {route, title} of documents) {
    await page.evaluate((value) => { location.hash = `#/${value}`; }, route);
    await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
    await expect(page.locator('h1:visible')).toHaveCount(1);
    await expect(page.getByRole('heading', {level:1})).toHaveText(route === 'overview' ? /Form follows\s*function\./ : title);
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    expect(dimensions.scroll, route).toBeLessThanOrEqual(dimensions.width);
    const snippets = await page.locator('.site-code pre, .idsCodeBlock-body').allTextContents();
    expect(snippets.join('\n'), route).not.toMatch(deprecatedImports);
  }
  expect(errors).toEqual([]);
  expect(deprecatedRequests).toEqual([]);
  for (const route of ['components/select', 'patterns/data-states']) {
    await page.evaluate((value) => { location.hash = `#/${value}`; }, route);
    await expect(page.locator(`[data-route="${route}"]`)).toBeVisible();
    const image = await page.screenshot({ fullPage: false });
    await testInfo.attach(route.replaceAll('/', '-') + '.png', { body: image, contentType: 'image/png' });
  }
});

test('system high contrast and reduced motion retain focus and state', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/index.html#/components/buttons');
  const button = page.locator('[data-route="components/buttons"] button').first();
  await button.focus();
  await page.keyboard.press('Tab');
  expect(await page.locator(':focus').evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe('none');
  await page.evaluate(() => { location.hash = '#/components/spinner'; });
  const spinner = page.getByRole('status', {name:'기본 링 로딩 중', exact:true});
  await expect(spinner).toBeVisible();
  expect(await spinner.evaluate(element => element.getAnimations({subtree:true}).length)).toBe(0);
});

test('hover tooltip accepts pointer movement and Escape without trigger focus', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Touch devices have no persistent hover');
  await page.goto('/index.html#/components/tooltip');
  await page.locator('#doc-title').focus();
  const wrap = page.locator('.route-tooltip .idsTooltip-root').first();
  await wrap.locator('button').hover();
  const content = wrap.locator('.idsTooltip-content');
  await expect(content).toBeVisible();
  await content.hover();
  await expect(content).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(content).toBeHidden();
});

test('tooltip delays pointer enter and leave and cancels pending actions', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'Touch devices have no persistent hover');
  await page.goto('/index.html#/components/tooltip');
  const button = page.getByRole('button', {name: '지연 툴팁'});
  const tooltip = button.locator('..').getByRole('tooltip', {includeHidden: true});
  await button.hover();
  await expect(tooltip).toBeHidden();
  await expect(tooltip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toBeHidden();
  await button.hover();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(600);
  await expect(tooltip).toBeHidden();
  await button.focus();
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});

test('a delayed example bundle cannot replace the next page or steal its focus', {tag:'@smoke'}, async ({ page }) => {
  await page.goto('/dist/index.html#/overview');
  await expect(page.locator('[data-route="overview"]')).toBeVisible();
  // The overview must not fetch the entire examples bundle. Hold its first
  // request while navigating away, then reuse that module on a later visit.
  const part = /\/dist\/docs-dist\/part-[\w-]+\.js$/;
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route(part, async route => {
    await gate;
    await route.continue();
  });
  const request = page.waitForRequest(part);
  await page.evaluate(() => { location.hash = '#/components/buttons'; });
  await request;
  await page.evaluate(() => { location.hash = '#/overview'; });
  await expect(page).toHaveTitle(/Overview/);
  resume();
  await page.unrouteAll({behavior:'wait'});
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-route="overview"]')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/foundations/tokens?section=token-web-react-space-06'; });
  await expect(page.locator('#token-web-react-space-06-title')).toBeFocused();
  await page.evaluate(() => { location.hash = '#/components/buttons'; });
  await expect(page.locator('[data-route="components/buttons"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#token-web-react-space-06-title')).toBeFocused();
});

test('built React documentation works without the legacy HTML runtime', {tag:'@smoke'}, async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/dist/index.html#/components/select');
  const basicSelect = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {level:2, name:'기본 선택', exact:true})});
  await expect(basicSelect.getByRole('combobox', {name:'담당 팀: 디자인', exact:true})).toBeVisible();
  expect(await page.evaluate(() => typeof window.IdenfluMono)).toBe('undefined');
  // The local Vite server injects its client and React refresh preamble into every HTML page it serves.
  const modules = await page.locator('script[type="module"]').evaluateAll(scripts => scripts
    .filter(script => !script.src.includes('/@vite/') && !script.textContent.includes('/@react-refresh')).length);
  expect(modules).toBe(1);
  const response = await page.request.get('/dist/manifest.json');
  const manifest = await response.json();
  expect(manifest.files.runtime).toBeUndefined();
  expect(manifest.files.styles).toBeUndefined();
  await basicSelect.getByRole('combobox', {name:'담당 팀: 디자인', exact:true}).click();
  await basicSelect.getByRole('option', {name:'개발', exact:true}).click();
  await expect(basicSelect.getByRole('combobox', {name:'담당 팀: 개발', exact:true})).toBeVisible();
  // The static server returns 404; the local Vite server answers unknown paths with its HTML page fallback.
  for (const file of ['runtime.js', 'components.js', 'script.js']) {
    const response = await page.request.get(`/${file}`);
    expect(response.status() === 404 || response.headers()['content-type']?.startsWith('text/html'), file).toBe(true);
  }
  expect(errors).toEqual([]);
});

for (const prefix of ['', '/dist']) {
  test(`foundation icons use the sprite catalog (${prefix || 'dev'})`, async ({page}) => {
    const failures = [];
    page.on('response', response => { if (response.status() >= 400 && /\.svg(?:$|\?)/.test(response.url())) failures.push(response.url()); });
    await page.goto(`${prefix}/index.html#/foundations/icons`);
    await checkCatalog(page, sprite);
    await expect(page.locator('pre[aria-label="아이콘 사용 예시 코드"] code')).toContainText('<SaveIcon />');
    await expect(page.locator('pre[aria-label="동적 Icon 예시 코드"] code')).toContainText("import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';");
    await page.getByRole('group', {name:'아이콘 형태'}).getByRole('button', {name:'Fill', exact:true}).click();
    await checkCatalog(page, fillSprite);
    const search = page.getByRole('searchbox', {name:'아이콘 검색'});
    await search.fill('BookmarkIcon');
    await expect(page.locator('.site-icons li')).toHaveCount(1);
    await expect(page.locator('.site-icons li')).toContainText('bookmark');
    await search.fill('책갈피');
    await expect(page.locator('.site-icons li')).toHaveCount(1);
    await page.getByRole('button', {name:'bookmark 사용 코드', exact:true}).click();
    const code = page.getByRole('dialog', {name:'아이콘 사용 코드'}).locator('code');
    await expect(code).toContainText("import { BookmarkFillIcon } from '@idenflu/idf-ui-react/icons';");
    await expect(code).toContainText('<BookmarkFillIcon size={24} />');
    expect(failures).toEqual([]);
  });
}

test('built docs site switches theme and restores it on reload', {tag:'@smoke'}, async ({page}) => {
  await page.goto('/dist/index.html#/components/buttons');
  const root = page.locator('html');
  const canvas = () => root.evaluate(node => getComputedStyle(node).getPropertyValue('--ids-canvas').trim());
  await expect(root).toHaveAttribute('data-theme', 'light');
  const light = await canvas();
  expect(light).toBeTruthy();
  await page.getByRole('button', {name:'다크 모드로 전환'}).click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect.poll(canvas).toMatch(/^#[\da-f]{6}$/i);
  const dark = await canvas();
  expect(dark).not.toBe(light);
  await page.reload();
  await expect(page.getByRole('button', {name:'라이트 모드로 전환'})).toBeVisible();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect.poll(canvas).toBe(dark);
});

for (const prefix of ['', '/dist']) {
  const tags = prefix ? ['@mobile', '@smoke', '@smokeMobile'] : ['@mobile'];
  test(`site root opens the documentation and its search (${prefix || 'dev'})`, {tag:tags}, async ({page,isMobile}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${prefix}/`);
    await expect(page.locator('[data-route="overview"]')).toBeVisible();
    // The Vite server renders the source entry, never a stale docs-dist build left in the repository root.
    if (!prefix && !process.env.CI) await expect(page.locator('script[src*="docs-dist/"], link[href*="docs-dist/"]')).toHaveCount(0);
    expect((await page.request.get(`${prefix}/assets/favicon.ico`)).ok()).toBe(true);
    await expect(page.getByRole('link', {name:'디자인 시스템 갤러리'})).toHaveCount(0);
    // Enter opens the document whose title matches exactly, even when an earlier result also contains it (Datetime picker for Time picker).
    for (const route of ['components/data-grid', 'components/time-picker']) {
      const title = documents.find(item => item.route === route).title;
      await page.getByRole('button', {name:'문서 검색', exact:true}).click();
      const dialog = page.getByRole('dialog', {name:'문서 검색', exact:true});
      const search = dialog.getByRole('combobox', {name:'문서 검색', exact:true});
      await search.fill(title);
      await expect(dialog.getByRole('option').first()).toContainText(title);
      await search.press('Enter');
      // DataGrid mounts dozens of examples after the URL changes, as in data-grid-xlsx.spec.cjs.
      const renderOptions = route === 'components/data-grid' ? { timeout: 20_000 } : {};
      await expect(page.locator(`[data-route="${route}"]`)).toBeVisible(renderOptions);
      await expect(page).toHaveURL(url => url.hash === `#/${route}`);
      await expect(page.getByRole('heading', {level:1})).toHaveText(title);
      await expect(page.getByRole('heading', {level:1})).toBeFocused();
      if (isMobile) {
        await expect.poll(() => page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      }
    }
    expect(errors).toEqual([]);
  });
  test(`site root bookmarks open the route without redirecting (${prefix || 'dev'})`, async ({page}) => {
    await page.goto(`${prefix}/?source=bookmark#/components/time-picker`);
    await expect(page).toHaveURL(new RegExp(`${prefix}/\\?source=bookmark#/components/time-picker$`));
    await expect(page.locator('[data-route="components/time-picker"]')).toBeVisible();
  });
}
