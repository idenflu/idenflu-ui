const { test, expect } = require('@playwright/test');
const { auditAxe } = require('../tests/axe.cjs');
const { compositions } = require('./tests/composition-actions.cjs');
const { render } = require('./tests/copied-app.cjs');

const overview = '/index.html#/patterns/overview';
const card = (page, id) => page.locator(`[data-composition="${id}"]`);
const viewer = (page, title) => page.getByRole('dialog', {name:title, exact:true});
const openButton = (page, {id, title}, name = '전체 화면으로 열기') =>
  card(page, id).getByRole('button', {name:`${title} ${name}`, exact:true});

async function expectNoPageOverflow(page) {
  const [scroll, width] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(scroll).toBeLessThanOrEqual(width);
}

/**
 * The panel fills the content area of the covered document. The layer reserves a scrollbar
 * gutter, which Chromium still counts in clientWidth but not in the root box; that strip shows
 * the same background and no document content.
 */
async function expectCovered(dialog) {
  const {box, content, height, exposed, panel, gutter} = await dialog.evaluate(node => {
    const root = document.documentElement;
    const content = root.getBoundingClientRect();
    const {left, right, top, bottom} = node.getBoundingClientRect();
    // Both edges, evenly spaced points between them, and the middle and end of the gutter.
    const columns = Array.from({length:13}, (_, index) => content.left + (content.width - 1) * index / 12);
    if (innerWidth > content.right) columns.push((content.right + innerWidth) / 2, innerWidth - 1);
    const exposed = [];
    for (const x of columns) for (let row = 0; row <= 8; row++) {
      const y = (innerHeight - 1) * row / 8;
      const hit = document.elementFromPoint(x, y);
      const emptyGutter = x >= content.right && (!hit || hit === root);
      if (!node.contains(hit) && !emptyGutter) exposed.push(`${Math.round(x)},${Math.round(y)} ${hit?.tagName}.${hit?.className}`);
    }
    const background = element => getComputedStyle(element).backgroundColor;
    // The page background is the root element's, or the body's when the root has none.
    const gutter = background(root) === 'rgba(0, 0, 0, 0)' ? background(document.body) : background(root);
    return {box:{left, right, top, bottom}, content:{left:content.left, right:content.right}, height:innerHeight, exposed, panel:background(node), gutter};
  });
  expect(box).toEqual({...content, top:0, bottom:height});
  expect(exposed).toEqual([]);
  expect(panel).not.toBe('rgba(0, 0, 0, 0)');
  expect(gutter).toBe(panel);
}

test('ten layouts are compared side by side with a schematic, their parts and the behavior to try', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto(overview);
  const section = page.locator('#patterns-overview-compositions');
  await expect(section.locator('[data-composition] h3')).toHaveText(compositions.map(item => item.title));
  // No screen runs until it is opened.
  await expect(section.locator('table, form')).toHaveCount(0);
  for (const {id, title} of compositions) {
    const item = card(page, id);
    await expect(item.locator('.composition-card-layout')).toContainText('+');
    await expect(item.locator('.composition-card-action')).toContainText(/다\.$/);
    // Every region keeps a visible size, and its name is not cut off.
    for (const block of await item.locator('.composition-block').all()) {
      const box = await block.boundingBox();
      expect(box.width, title).toBeGreaterThan(40);
      expect(box.height, title).toBeGreaterThan(20);
      const [scroll, client] = await block.locator('.composition-block-label').evaluate(node => [node.scrollWidth, node.clientWidth]);
      expect(scroll, `${title} ${await block.textContent()}`).toBeLessThanOrEqual(client);
    }
    const [scroll, client] = await item.evaluate(node => [node.scrollWidth, node.clientWidth]);
    expect(scroll, title).toBeLessThanOrEqual(client);
  }
  await expectNoPageOverflow(page);
  await section.screenshot({path:info.outputPath('compositions.png')});
});

test('a card address and the document search lead to one layout', {tag:'@mobile'}, async ({page, isMobile}) => {
  const {id, title} = compositions[7];
  await page.goto(`${overview}?section=${id}`);
  await expect(page.locator('#' + id)).toBeFocused();
  await expect(page.locator('#' + id)).toBeInViewport();
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  await page.getByRole('searchbox', {name:'문서 검색', exact:true}).fill(title);
  await expect(page.locator(`#site-nav a[href="#/patterns/overview?section=${id}"]`)).toBeVisible();
});

for (const composition of compositions) {
  const {id, title, run, layout} = composition;
  test(`${title}: the full screen and the copied app show the same layout and behavior`, {tag:['@mobile','@theme']}, async ({page, context}, info) => {
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const wide = page.viewportSize().width > 900;
    await page.goto(overview);
    await openButton(page, composition).click();
    const dialog = viewer(page, title);
    await expect(dialog).toBeFocused();
    await expectCovered(dialog);
    const screen = dialog.getByRole('tabpanel', {name:'화면', exact:true});
    await layout?.(screen, wide);
    await run(screen, page);
    await expectNoPageOverflow(page);
    expect(await dialog.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    await dialog.screenshot({path:info.outputPath('screen.png')});

    // The components and the code are in one place.
    await dialog.getByRole('tab', {name:'컴포넌트와 코드', exact:true}).click();
    const components = dialog.getByRole('list', {name:'사용한 컴포넌트', exact:true}).getByRole('link');
    expect(await components.count()).toBeGreaterThanOrEqual(5);
    await dialog.getByRole('button', {name:'코드 복사', exact:true}).click();
    await expect(dialog.getByText('코드를 복사했습니다.', {exact:true})).toBeVisible();
    const code = await page.evaluate(() => navigator.clipboard.readText());
    expect(code).toBe(await dialog.getByRole('region', {name:`${title} React 코드`, exact:true}).textContent());
    expect(code).toContain("import '@idenflu/idf-ui-react/styles.css';");
    expect(code).not.toMatch(/from ['"]\./);

    await render(page, code);
    const app = page.locator('main');
    await layout?.(app, wide);
    await run(app, page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await page.screenshot({path:info.outputPath('copied.png'), fullPage:true});
    expect(errors).toEqual([]);
  });
}

test('the full screen keeps its state beside the code and moves between layouts without losing the reader', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  const cards = compositions[8], dashboard = compositions[9], query = compositions[0];
  await openButton(page, cards).click();
  const dialog = viewer(page, cards.title);
  await dialog.getByRole('button', {name:'점검 2', exact:true}).click();
  await dialog.getByRole('tab', {name:'컴포넌트와 코드', exact:true}).click();
  await dialog.getByRole('tab', {name:'화면', exact:true}).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(2);

  // The header stays reachable at the end of a long screen, on touch screens without Escape.
  await dialog.getByRole('button', {name:'전체 8', exact:true}).click();
  await dialog.evaluate(node => { node.scrollTop = node.scrollHeight; });
  const close = dialog.getByRole('button', {name:'전체 화면 닫기', exact:true});
  await expect(close).toBeInViewport({ratio:1});

  // The document behind is inert, and a filled search box takes the first Escape.
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', true);
  const search = dialog.getByRole('searchbox', {name:'설비 검색', exact:true});
  await search.fill('포장');
  await search.press('Escape');
  await expect(dialog).toBeVisible();

  const next = page.getByRole('button', {name:'다음 구성', exact:true});
  await next.click();
  await expect(viewer(page, dashboard.title)).toBeVisible();
  await next.click();
  await expect(viewer(page, query.title)).toBeVisible();
  await expect(next).toBeFocused();
  await page.getByRole('button', {name:'이전 구성', exact:true}).click();
  await expect(viewer(page, dashboard.title)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.composition-viewer')).toHaveCount(0);
  await expect(openButton(page, dashboard)).toBeFocused();
  await expect(openButton(page, dashboard)).toBeInViewport();
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', false);

  await openButton(page, query, '코드 보기').click();
  await expect(viewer(page, query.title).getByRole('tab', {name:'컴포넌트와 코드', exact:true})).toHaveAttribute('aria-selected', 'true');
  // A component link leaves the full screen and opens its document.
  await viewer(page, query.title).getByRole('link', {name:'FilterBar', exact:true}).click();
  await expect(page.getByRole('heading', {level:1})).toBeFocused();
  await expect(page).toHaveURL(/#\/components\/filter-bar$/);
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', false);
  expect(await page.evaluate(() => document.documentElement.classList.contains('site-example-expanded'))).toBe(false);
});

/**
 * Waits for the first response and for finite motion to end. The screens adapt to their width
 * right after they open, so a control can still be fading between two accessible color pairs.
 */
async function expectSettled(dialog) {
  await expect(dialog.locator('[aria-busy="true"]')).toHaveCount(0);
  await dialog.evaluate(async node => {
    const frame = () => new Promise(requestAnimationFrame);
    for (;;) {
      await frame();
      await frame();
      const running = node.getAnimations({subtree:true})
        .filter(animation => animation.playState === 'running' && animation.effect.getComputedTiming().endTime !== Infinity);
      if (!running.length) return;
      await Promise.allSettled(running.map(animation => animation.finished));
    }
  });
}

test('the open screens and their code have no axe violations', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto(overview);
  for (const composition of compositions) {
    await openButton(page, composition).click();
    const dialog = viewer(page, composition.title);
    for (const tab of ['화면', '컴포넌트와 코드']) {
      await dialog.getByRole('tab', {name:tab, exact:true}).click();
      await expectSettled(dialog);
      const {unexpected, incomplete} = await auditAxe(page);
      // Soft, so that one run lists every screen that needs a fix.
      expect.soft([...unexpected, ...incomplete], `${composition.title} ${tab}`).toEqual([]);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('.composition-viewer')).toHaveCount(0);
  }
});
