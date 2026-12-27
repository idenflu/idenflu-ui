const { test, expect } = require('@playwright/test');
const routes = require('./routes.json');

test('Box renders the requested and default tags with token-based styles', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.goto('/index.html#/components/box');

  const box = page.getByRole('region', { name: '프로젝트 정보', exact: true });
  await expect(box).toHaveJSProperty('tagName', 'SECTION');
  await expect(box).toHaveCSS('display', 'flex');
  await expect(box).toHaveCSS('flex-direction', 'column');
  await expect(box).toHaveCSS('gap', '8px');
  await expect(box).toHaveCSS('padding', '8px 12px 12px 20px');
  await expect(box).toHaveCSS('margin', '8px 8px 16px 6px');
  await expect(box).toHaveCSS('border-top-width', '1px');
  await expect(box).toHaveCSS('border-radius', '0px');
  const content = box.locator('div');
  await expect(content).toHaveText('프로젝트 이름과 공유 설정을 관리합니다.');
  await expect(content).toHaveCSS('padding-top', '0px');
  for (const name of ['as', 'display', 'gap', 'padding', 'margin', 'border', 'pt', 'pb', 'pr', 'pl', 'mt', 'mb', 'ml', 'mr']) {
    expect(await box.getAttribute(name)).toBeNull();
  }

  await expect(page.getByRole('region', { name: 'React 사용 예시 코드' })).toContainText("import { Box } from '@idenflu/idf-ui-react'");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test('bordered examples and frames of every document follow --ids-control-radius', async ({ page }) => {
  await page.goto('/index.html#/components/box');
  await page.evaluate(() => document.documentElement.style.setProperty('--ids-control-radius', '12px'));
  const square = [];
  for (const { route: path } of routes) {
    await page.evaluate(route => { location.hash = `#/${route}`; }, path);
    await expect(page.locator(`.route-view[data-route="${path}"] :is(p, h2, button):visible`).first()).toBeVisible();
    // Drawings of a screen (aria-hidden), cells inside a table outline, options that share the lines of a Segmented
    // and the radius samples keep their own corners. A theme preview shows the edited radius, not the document's.
    square.push(...await page.locator('.route-view').evaluate((view, route) => [...view.querySelectorAll('*')].filter(element => {
      if (element.closest('svg, table, .idsSegmented-item, [aria-hidden="true"], [data-radius], .site-theme-scope')) return false;
      const style = getComputedStyle(element), { width, height } = element.getBoundingClientRect();
      const outlined = ['Top', 'Right', 'Bottom', 'Left'].every(side => parseFloat(style[`border${side}Width`]) > 0);
      const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(corner => parseFloat(style[`border${corner}Radius`]));
      return outlined && width > 40 && height > 24 && style.borderTopColor !== 'rgba(0, 0, 0, 0)' && corners.every(radius => radius === 0);
    }).map(element => `${route}: ${element.tagName.toLowerCase()}.${element.className}`), path));
  }
  expect([...new Set(square)]).toEqual([]);
});

test('backgrounds that touch a rounded frame stay inside its corners', { tag: '@mobile' }, async ({ page, isMobile }) => {
  const corners = locator => locator.evaluate(element => {
    const style = getComputedStyle(element);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
  });
  const round = () => page.evaluate(() => document.documentElement.style.setProperty('--ids-control-radius', '12px'));

  await page.goto('/index.html#/components/buttons');
  const editor = page.locator('#button-playground .site-playground-workspace');
  await expect(editor).toBeVisible();
  await round();
  expect(await corners(editor)).toEqual(['12px', '12px', '12px', '12px']);
  // The controls sit beside the preview, or below it on a narrow screen.
  expect(await corners(editor.locator('.preview-width-bar'))).toEqual(isMobile ? ['11px', '11px', '0px', '0px'] : ['11px', '0px', '0px', '0px']);
  expect(await corners(editor.locator('.site-playground-controls'))).toEqual(isMobile ? ['0px', '0px', '11px', '11px'] : ['0px', '11px', '11px', '0px']);

  await page.goto('/index.html#/components/progress');
  await expect(page.locator('.site-progress-controls')).toBeVisible();
  expect(await corners(page.locator('.site-progress-controls'))).toEqual(['0px', '0px', '11px', '11px']);

  await page.goto('/index.html#/components/splitter');
  await page.getByRole('button', { name: '옅은 중립색', exact: true }).click();
  await expect(page.locator('.projectPanels')).toHaveCSS('background-image', /linear-gradient/);
  expect(await corners(page.locator('.projectPanels'))).toEqual(['0px', '0px', '0px', '11px']);
});
