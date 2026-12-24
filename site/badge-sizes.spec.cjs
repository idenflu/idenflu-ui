const { test, expect } = require('@playwright/test');
const { packageStyleLinks } = require('../tests/package-styles.cjs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const requireReact = createRequire(resolve(__dirname, '../packages/react/package.json'));
const React = requireReact('react');
const { renderToStaticMarkup } = requireReact('react-dom/server');
const { Badge, Button, Table } = requireReact('./dist/index.cjs');
const { CheckCircleIcon } = requireReact('./dist/icons/index.cjs');

const sizes = ['sm', 'md', 'lg'];
const expected = {
  sm: { height: 20, font: 12, line: 16, padding: 6, gap: 4, icon: 12 },
  md: { height: 24, font: 13, line: 18, padding: 8, gap: 6, icon: 14 },
  lg: { height: 28, font: 14, line: 20, padding: 10, gap: 8, icon: 16 },
};
const sample = (page, size) => page.locator('[data-fixture-size="' + size + '"] .idsBadge-root');

async function metrics(badges) {
  return badges.evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element), bounds = element.getBoundingClientRect();
    const icon = element.querySelector(':scope > svg.idsIcon-root'), iconBounds = icon?.getBoundingClientRect();
    return {
      height: bounds.height,
      font: parseFloat(style.fontSize),
      line: parseFloat(style.lineHeight),
      padding: parseFloat(style.paddingInlineStart),
      paddingEnd: parseFloat(style.paddingInlineEnd),
      gap: parseFloat(style.columnGap),
      icon: iconBounds?.width ?? null,
      iconHeight: iconBounds?.height ?? null,
      color: style.color,
      background: style.backgroundColor,
      unclipped: element.scrollWidth <= element.clientWidth + 1 && element.scrollHeight <= element.clientHeight + 1,
    };
  }));
}

async function expectSize(badges, size) {
  const values = await metrics(badges), target = expected[size];
  expect(values.length).toBeGreaterThan(0);
  for (const value of values) {
    expect(value).toMatchObject({ height: target.height, font: target.font, line: target.line, padding: target.padding, paddingEnd: target.padding, gap: target.gap, unclipped: true });
    if (value.icon !== null) expect(value).toMatchObject({ icon: target.icon, iconHeight: target.icon });
  }
  return values;
}

test('Badge sizes share geometry across text, icon and solid examples without changing status colors', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await mountStandalone(page);
  const palettes = [];
  for (const size of sizes) {
    const badges = sample(page, size);
    await expect(badges).toHaveCount(3);
    expect(await badges.evaluateAll(elements => elements.map(element => element.getAttribute('data-size')))).toEqual([size, size, size]);
    const values = await expectSize(badges, size);
    expect(values.map(value => value.icon)).toEqual([null, expected[size].icon, expected[size].icon]);
    palettes.push(values.map(({ color, background }) => ({ color, background })));
  }
  expect(palettes[1]).toEqual(palettes[0]);
  expect(palettes[2]).toEqual(palettes[0]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('Badge follows the parent control and respects explicit sizes in a compact table', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await mountStandalone(page);
  const section = page.locator('#badge-fixture');
  const scope = section.locator('[data-fixture-scope="sm"]');
  const scopedBadges = scope.locator('.idsBadge-root');
  const compactBadges = section.locator('table[data-density="sm"] .idsBadge-root[data-size]');
  await expect(scopedBadges).toHaveCount(3);
  await expect(compactBadges).toHaveCount(3);
  expect(await scopedBadges.first().getAttribute('data-size')).toBeNull();
  for (let index = 0; index < sizes.length; index++) {
    const size = sizes[index];
    await expectSize(scopedBadges.nth(index), size);
    await expect(compactBadges.nth(index)).toHaveAttribute('data-size', size);
    await expectSize(compactBadges.nth(index), size);
  }
  for (const size of sizes) {
    const badges = section.locator(`[data-fixture-scope="${size}"] .idsBadge-root`);
    await expectSize(badges.first(), size);
    await expectSize(badges.nth(1), 'md');
    await expectSize(badges.nth(2), 'lg');
  }
  await section.evaluate(element => element.setAttribute('data-size', 'lg'));
  await expectSize(compactBadges.first(), 'sm');
  await section.locator('table[data-density="sm"]').evaluate(element => {
    element.setAttribute('data-size', 'md');
  });
  await expectSize(compactBadges.first(), 'sm');
  await expectSize(compactBadges.nth(2), 'lg');
});

function standaloneMarkup() {
  const h = React.createElement;
  const badge = (size, icon = true, variant = 'default') => h(Badge, { size, color: 'success', variant },
    icon ? h(CheckCircleIcon) : null, h('span', { 'data-badge-label': '' }, '완료'));
  const palette = variant => h('div', { 'data-palette': variant, style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
    ...['neutral', 'info', 'success', 'warning', 'danger'].map((color, index) =>
      h(Badge, { key: color, color, variant }, h(CheckCircleIcon), ['대기', '진행 중', '완료', '주의', '오류'][index])));
  return renderToStaticMarkup(h('main', { id: 'badge-fixture', style: { display: 'grid', gap: 12, padding: 8 } },
    palette('default'), palette('fill'),
    ...sizes.map(size => h('div', { key: size, 'data-fixture-size': size, style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
      badge(size, false), badge(size), badge(size, true, 'fill'))),
    h('div', { 'data-fixture-default': '' }, badge(undefined)),
    h('div', { 'data-fixture-explicit-icon': '' }, h(Badge, { size: 'lg' }, h(CheckCircleIcon, { size: 10 }), '완료')),
    ...sizes.map(size => h(Button, { key: 'button-' + size, 'data-fixture-scope': size, size }, badge(undefined), badge('md'), badge('lg'))),
    h('div', { 'data-size': 'lg' }, h('div', { 'data-fixture-nested': 'sm', 'data-size': 'sm' }, badge(undefined))),
    h('div', { 'data-size': 'sm' }, h('div', { 'data-fixture-nested': 'lg', 'data-size': 'lg' }, badge(undefined))),
    h(Table, { size: 'sm', style: { minWidth: 0 } }, h('tbody', null,
      ...sizes.map(size => h('tr', { key: size }, h('td', null, badge(size)))),
      h('tr', { 'data-fixture-compact-default': '' }, h('td', null, badge(undefined))))),
  ));
}

async function mountStandalone(page) {
  await page.goto('/tests/fixtures/blank.html');
  const theme = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  await page.setContent(`<!doctype html><html lang="ko"${theme ? ` data-theme="${theme}"` : ''}><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    ${packageStyleLinks}
    <style>body { margin:0; }</style>
    </head><body>${standaloneMarkup()}</body></html>`);
}

test('published text Badge styles expand safely with larger public font settings', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await mountStandalone(page);
  await expectSize(page.locator('[data-fixture-default] .idsBadge-root'), 'md');
  await expectSize(page.locator('[data-fixture-compact-default] .idsBadge-root'), 'md');
  const explicitIcon = page.locator('[data-fixture-explicit-icon] svg');
  await expect(explicitIcon).toHaveCSS('width', '10px');
  await expect(explicitIcon).toHaveCSS('height', '10px');
  for (const selector of ['[data-fixture-scope="sm"] .idsBadge-root', 'table[data-density="sm"] .idsBadge-root']) {
    const badges = page.locator(selector);
    for (let index = 0; index < sizes.length; index++) await expectSize(badges.nth(index), sizes[index]);
  }
  // Arbitrary data-size attributes are not controls, even when nested.
  await expectSize(page.locator('[data-fixture-nested="sm"] .idsBadge-root'), 'md');
  await expectSize(page.locator('[data-fixture-nested="lg"] .idsBadge-root'), 'md');
  expect(await page.evaluate(() => ['html', '[data-fixture-scope]', '[data-fixture-nested="lg"]'].map(selector =>
    getComputedStyle(document.querySelector(selector)).getPropertyValue('--_ids-tag-height')))).toEqual(['', '', '']);
  await page.locator('html').evaluate(element => {
    element.style.setProperty('--ids-badge-base-font-size', '20px');
    element.style.setProperty('--ids-badge-base-line-height', '32px');
  });
  const enlarged = { sm: { height: 30, font: 18, line: 26 }, md: { height: 32, font: 19, line: 28 }, lg: { height: 34, font: 20, line: 30 } };
  for (const size of sizes) {
    const badges = page.locator(`[data-fixture-size="${size}"] .idsBadge-root`);
    for (const value of await metrics(badges)) expect(value).toMatchObject({ ...enlarged[size], unclipped: true });
    const labelsInside = await badges.locator('[data-badge-label]').evaluateAll(labels => labels.every(label => {
      const text = label.getBoundingClientRect(), badge = label.closest('.idsBadge-root').getBoundingClientRect();
      return text.left >= badge.left && text.right <= badge.right && text.top >= badge.top && text.bottom <= badge.bottom;
    }));
    expect(labelsInside).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('solid badges stay readable, distinct and unclipped across themes and mobile',{tag:['@theme','@mobile']},async({page})=>{
  await mountStandalone(page);
  const soft=page.locator('[data-palette="default"] .idsBadge-root');
  const solid=page.locator('[data-palette="fill"] .idsBadge-root');
  await expect(solid).toHaveText(['대기','진행 중','완료','주의','오류']);
  const palettes=await solid.evaluateAll(elements=>elements.map(element=>{
    const style=getComputedStyle(element),bounds=element.getBoundingClientRect();
    const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(value=>{
      const channel=Number(value)/255;
      return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
    }).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
    const a=luminance(style.color),b=luminance(style.backgroundColor);
    return {background:style.backgroundColor,text:style.color,height:bounds.height,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),visible:bounds.left>=0&&bounds.right<=innerWidth};
  }));
  expect(new Set(palettes.map(item=>item.background)).size).toBe(5);
  expect(new Set(palettes.map(item=>item.text)).size).toBe(1);
  if(await page.locator('html').getAttribute('data-theme')!=='dark'){
    expect(palettes.every(item=>item.text==='rgb(255, 255, 255)')).toBe(true);
  }
  for(let index=0;index<palettes.length;index++){
    const palette=palettes[index];
    expect(palette.contrast).toBeGreaterThanOrEqual(4.5);
    expect(palette.visible).toBe(true);
    expect(palette.background).not.toBe(await soft.nth(index).evaluate(element=>getComputedStyle(element).backgroundColor));
    expect(palette.height).toBe((await soft.nth(index).boundingBox()).height);
  }
  for(const badge of await solid.all()){
    expect(await badge.locator('svg.idsIcon-root').evaluate(element=>getComputedStyle(element).color)).toBe(await badge.evaluate(element=>getComputedStyle(element).color));
  }
});
