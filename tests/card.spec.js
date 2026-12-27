const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const React = require('../packages/react/node_modules/react');
const { renderToStaticMarkup } = require('../packages/react/node_modules/react-dom/server');

test('card variants use the public stylesheet, shared radius and style overrides', { tag: ['@theme', '@mobile'] }, async ({ page, isMobile }, testInfo) => {
  const { Card, CardTitle, CardDescription, CardLabel, CardFooter, TextField } = require('../packages/react/dist/index.cjs');
  const h = React.createElement;
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(Card, { id: 'default', className: 'custom-card' },
      h(CardLabel, { className: 'custom-label' }, 'LABEL'),
      h(CardTitle, { as: 'h2', id: 'title' }, 'Title'),
      h(CardDescription, null, 'Description'),
      h('div', null, h('h3', { id: 'nested-title' }, 'Nested title'), h('p', { id: 'nested-text' }, 'Nested text')),
      h(CardFooter, null,
        h('span', { id: 'footer-start', style: { width: 150 } }, 'Footer start'),
        h('span', { id: 'footer-end', style: { width: 150 } }, 'Footer end'))),
    h(Card, { id: 'fill', variant: 'fill' }, h(TextField, { label: 'Name' })),
    h(Card, { id: 'string', style: { borderRadius: '1rem' } }, h(TextField, { label: 'Name' })),
    h(Card, { id: 'style', variant: 'fill', 'data-theme': 'dark', style: { borderRadius: 3 } }),
  ));
  await page.goto('/tests/fixtures/blank.html');
  const theme = testInfo.project.use.colorScheme;
  await page.setContent(`<!doctype html><html data-theme="${theme}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>h3, p { margin-top: 4px; }</style>
  </head><body>${markup}</body></html>`);
  await addPackageStyles(page);
  const card = page.getByRole('article').and(page.locator('#default'));
  await expect(card).toHaveClass('idsCard-root custom-card');
  await expect(card).toHaveCSS('border-radius', '0px');
  await expect(card).toHaveCSS('padding', '24px');
  await expect(card).toHaveCSS('border-top-width', '1px');
  await expect(card).toHaveCSS('border-color', theme === 'dark' ? 'rgb(79, 79, 79)' : 'rgb(207, 207, 207)');
  await expect(card).toHaveCSS('background-color', theme === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(255, 255, 255)');
  const fill = page.locator('#fill');
  await expect(fill).toHaveCSS('border-radius', '0px');
  await expect(fill).toHaveCSS('padding', '24px');
  await expect(fill).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
  await expect(fill).toHaveCSS('box-shadow', 'none');
  await expect(fill).toHaveCSS('background-color', theme === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(245, 245, 245)');
  await expect(fill.getByRole('textbox')).toHaveCSS('border-color', theme === 'dark' ? 'rgb(121, 121, 121)' : 'rgb(136, 136, 136)');
  expect((await fill.boundingBox()).height).toBe((await page.locator('#string').boundingBox()).height);
  await page.evaluate(() => document.documentElement.style.setProperty('--ids-control-radius', '6px'));
  await expect(card).toHaveCSS('border-radius', '6px');
  await expect(fill).toHaveCSS('border-radius', '6px');
  await expect(page.locator('#string')).toHaveCSS('border-radius', '16px');
  await expect(page.locator('#style')).toHaveCSS('border-radius', '3px');
  await expect(page.locator('#style')).toHaveCSS('background-color', 'rgb(41, 41, 41)');
  const title = card.getByRole('heading', { level: 2, name: 'Title', exact: true });
  const description = card.locator('.idsCard-description');
  await expect(title).toHaveClass('idsCard-title');
  // Card parts own their spacing, so browser and host heading or paragraph margins do not leak in.
  await expect(title).toHaveCSS('margin-top', '0px');
  await expect(title).toHaveCSS('margin-bottom', '0px');
  await expect(description).toHaveCSS('margin-top', '8px');
  await expect(description).toHaveCSS('margin-bottom', '0px');
  const titleBox = await title.boundingBox();
  const descriptionBox = await description.boundingBox();
  expect(descriptionBox.y - (titleBox.y + titleBox.height)).toBeCloseTo(8, 0);
  // Content placed inside the card keeps the host's own element styles.
  await expect(card.locator('#nested-title')).toHaveCSS('margin-top', '4px');
  await expect(card.locator('#nested-text')).toHaveCSS('margin-top', '4px');
  await expect(card.locator('.custom-label')).toHaveClass('idsCard-label custom-label');
  const footer = card.locator('.idsCard-footer');
  await expect(footer).toHaveCSS('display', 'flex');
  await expect(footer).toHaveCSS('margin-top', '24px');
  if (isMobile) {
    const start = await footer.locator('#footer-start').boundingBox();
    const end = await footer.locator('#footer-end').boundingBox();
    expect(end.y).toBeGreaterThan(start.y);
    expect(end.x + end.width).toBeLessThanOrEqual(page.viewportSize().width);
  }
});

test('cards inherit the nearest surface, respect individual overrides and stay visible in forced colors', {tag: ['@theme', '@mobile']}, async ({page}, testInfo) => {
  const { Card } = require('../packages/react/dist/index.cjs');
  const h = React.createElement;
  const markup = renderToStaticMarkup(h('main', {'data-surface-style': 'shadow', 'data-shadow-strength': 'strong'},
    h(Card, {id: 'global'}),
    h(Card, {id: 'weak', shadowStrength: 'weak'}),
    h(Card, {id: 'medium', shadowStrength: 'medium'}),
    h(Card, {id: 'pinned', variant: 'outline'}),
    h(Card, {id: 'fill', variant: 'fill'}),
    h('section', {'data-surface-style': 'flat', 'data-shadow-strength': 'medium'},
      h(Card, {id: 'local'}),
      h(Card, {id: 'shadow', variant: 'shadow'}),
      h('div', {'data-surface-style': 'outline'}, h(Card, {id: 'reset'})))));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html data-theme="${testInfo.project.use.colorScheme}"><body>${markup}</body></html>`);
  await addPackageStyles(page);
  const style = (id, name) => page.locator('#' + id).evaluate((node, property) => getComputedStyle(node)[property], name);
  await expect(page.locator('#global')).toHaveCSS('box-shadow', /8px 20px/);
  await expect(page.locator('#weak')).toHaveCSS('box-shadow', /1px 4px/);
  await expect(page.locator('#medium')).toHaveCSS('box-shadow', /6px 16px/);
  expect(await style('shadow', 'boxShadow')).toBe(await style('medium', 'boxShadow'));
  expect(await style('local', 'backgroundColor')).toBe(await style('fill', 'backgroundColor'));
  for (const id of ['local', 'fill', 'reset', 'pinned']) {
    expect(await style(id, 'boxShadow')).toBe('none');
    expect(await style(id, 'borderColor') === 'rgba(0, 0, 0, 0)').toBe(['local', 'fill'].includes(id));
  }
  await page.emulateMedia({forcedColors: 'active'});
  await expect(page.locator('#global')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('#global')).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
});
