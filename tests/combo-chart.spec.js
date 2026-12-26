const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// #259: ComboChart with the built package and styles.css alone. Values are checked in packages/react/tests/combo-chart.test.mjs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {ComboChart} from './dist/index.js';
      const data = [[142,150,78],[168,160,82],[155,160,null],[181,170,88],[173,180,91],[200,180,85]].map(([received, goal, rate], index) => ({id:'m' + (index + 6), name:(index + 6) + '월', received, goal, rate, closed:received - 12}));
      const base = {data, categoryKey:'id', formatCategory:row => row.name, formatValue:value => value.toLocaleString('ko-KR') + '건'};
      const bar = {type:'bar', key:'received', label:'접수'}, rate = {type:'line', key:'rate', label:'처리율', axis:'right'};
      const right = {label:'처리율 (%)', domain:[0, 100], formatValue:value => value + '%'};
      const charts = {
        single:h(ComboChart, {label:'목표', ...base, series:[bar, {type:'line', key:'goal', label:'목표'}], leftAxis:{label:'건'}}),
        dual:h(ComboChart, {label:'처리율', ...base, series:[bar, rate], leftAxis:{label:'접수 (건)'}, rightAxis:right}),
        large:h(ComboChart, {label:'큰 수', ...base, data:data.map(row => ({...row, received:row.received * 12345, closed:row.closed * 12345})), legend:'right', series:[{...bar, tone:'muted'}, {type:'bar', key:'closed', label:'처리 완료'}, rate], leftAxis:{label:'아주 긴 이름을 가진 왼쪽 접수 건수 축'}, rightAxis:{...right, label:'아주 긴 이름을 가진 오른쪽 처리율 축'}}),
      };
      const root = createRoot(document.getElementById('charts'));
      const show = charts => root.render(Object.entries(charts).map(([name, chart]) => h('section', {key:name, id:name}, chart)));
      const view = legend => h(ComboChart, {label:legend, ...base, legend, legendToggle:true, rangeSelection:true, series:[bar, rate], leftAxis:{label:'접수 (건)'}, rightAxis:right});
      window.showViews = () => show({top:view('top'), bottom:view('bottom'), right:view('right')});
      show(charts);
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
async function mount(page, testInfo, media = { reducedMotion: 'reduce' }) {
  await page.emulateMedia(media);
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><title>차트</title><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; } main { display:grid; grid-template-columns:minmax(0, 1fr); gap:24px; } section { min-width:0; padding:16px; background:var(--ids-surface-raised); }
  </style></head><body><main id="charts"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await expect(page.locator('.idsChart-shapes')).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
}

test('both axes, their units and every mark fit at each width and theme', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const problems = await page.locator('.idsChart-plot > svg').evaluateAll(charts => charts.flatMap(svg => {
    const frame = svg.getBoundingClientRect(), chart = svg.closest('section').id, found = [];
    const texts = [...svg.querySelectorAll('text')].map(node => [node.textContent, node.getBoundingClientRect()]);
    // The shape in the frame of a bar goes on past the baseline, where the frame cuts it off.
    const shapes = [...svg.querySelectorAll('.idsBarChart-bar')].map(node => {
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(name => Number(node.getAttribute(name)));
      return ['bar', { left: frame.left + x, right: frame.left + x + width, top: frame.top + y, bottom: frame.top + y + height }];
    });
    texts.forEach(([name, a], index) => {
      if (a.left < frame.left - 1 || a.right > frame.right + 1 || a.top < frame.top - 1 || a.bottom > frame.bottom + 1) found.push(`${chart}: ${name} outside`);
      for (const [other, b] of [...texts.slice(index + 1), ...shapes]) {
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.push(`${chart}: ${name} / ${other}`);
      }
    });
    return found;
  }));
  expect(problems).toEqual([]);
  await expect(page.locator('#single [data-axis="right"]')).toHaveCount(0);
  expect(await page.locator('#dual [data-axis="right"]').count()).toBeGreaterThan(1);
  expect((await auditAxe(page, { include: '#charts' })).unexpected).toEqual([]);
});

test('the point of 180 is as high as a bar of 180 and in its middle', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  // July has 160 as its goal and 181 closes above the 170 of September.
  const places = await page.locator('#single').evaluate(card => {
    const bars = [...card.querySelectorAll('.idsBarChart-bar[data-series]')].map(node => node.getBoundingClientRect());
    const points = [...card.querySelectorAll('.idsChart-shapes .idsChart-marker')].map(node => node.getBoundingClientRect());
    return bars.map((bar, index) => ({ aside: points[index].left + points[index].width / 2 - bar.left - bar.width / 2, above: bar.top - points[index].top - points[index].height / 2 }));
  });
  for (const { aside } of places) expect(Math.abs(aside)).toBeLessThan(0.6);
  const [first, second, third] = places.map(({ above }) => above);
  // 142 to 150, 168 to 160 and 155 to 160 on a 150px plot that ends at 200.
  expect(first).toBeCloseTo(6, 0);
  expect(second).toBeCloseTo(-6, 0);
  expect(third).toBeCloseTo(3.75, 0);
});

test('a pointer, a finger and arrow keys choose the same month @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const chart = page.locator('#dual'), plot = chart.getByRole('slider');
  await plot.scrollIntoViewIfNeeded();
  const bar = await chart.locator('.idsBarChart-bar[data-series]').last().boundingBox(), box = await plot.boundingBox();
  const at = { x: bar.x + bar.width / 2, y: box.y + box.height / 2 };
  const read = async () => {
    await expect(plot).toHaveAttribute('aria-valuetext', '11월, 접수 200건, 처리율 85%');
    await expect(chart.locator('.idsChart-tooltipRow')).toHaveText(['접수 · 왼쪽 축200건', '처리율 · 오른쪽 축85%']);
  };
  if (testInfo.project.use.hasTouch) await page.touchscreen.tap(at.x, at.y);
  else { await page.mouse.move(at.x, at.y); await read(); await page.mouse.down(); await page.mouse.up(); }
  await read();
  await page.keyboard.press('Escape');
  await expect(chart.locator('.idsChart-tooltip')).toHaveCount(0);
  await plot.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('End');
  await read();
});

test('bars and lines differ in form in forced colors, and appear once with motion', async ({ page }, testInfo) => {
  await mount(page, testInfo, { reducedMotion: 'no-preference' });
  await expect(page.locator('.idsChart-shapes[data-enter]')).toHaveCount(0);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const styles = await page.locator('#dual').evaluate(card => {
    const read = (selector, name) => getComputedStyle(card.querySelector(selector))[name];
    return { line: read('.idsLineChart-line', 'stroke'), casing: read('.idsComboChart-casing', 'stroke'), outline: read('[data-series="received"] .idsBarChart-outline', 'display') };
  });
  expect(styles.line).not.toBe(styles.casing);
  expect(styles.outline).toBe('inline');
});

// #286: hiding series and zooming at once. Dragging and touch are shared with the other charts in tests/chart-view.spec.js.
test('names, axes and range controls stay apart while a series and its axis are away', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await page.evaluate(() => window.showViews());
  const cards = page.locator('section'), card = page.locator('#top');
  await expect(cards).toHaveCount(3);
  await expect(page.locator('.idsChart-shapes')).toHaveCount(3);
  const overlaps = () => cards.evaluateAll(cards => cards.flatMap(card => {
    const frame = card.getBoundingClientRect(), found = [];
    const boxes = [...card.querySelectorAll('button, select, .idsChart-plot svg text')].map(node => [node.textContent.slice(0, 12), node.getBoundingClientRect()]);
    boxes.forEach(([name, a], index) => {
      if (a.left < frame.left || a.right > frame.right) found.push(`${card.id}: ${name} outside`);
      for (const [other, b] of boxes.slice(index + 1)) {
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.push(`${card.id}: ${name} / ${other}`);
      }
    });
    return found;
  }));
  expect(await overlaps()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const color = () => card.locator('.idsBarChart-bar[data-series="received"] .idsBarChart-fill').first().evaluate(node => getComputedStyle(node).fill);
  const before = await color();
  await expect(card.locator('[data-unit="right"]')).toHaveCount(1);
  for (const chart of await cards.all()) await chart.getByRole('button', { name: /^처리율/ }).press('Enter');
  await expect(card.locator('[data-unit="right"]')).toHaveCount(0);
  await expect(card.locator('[data-unit="left"]')).toHaveCount(1);
  expect(await color()).toBe(before);
  await card.getByRole('combobox', { name: '시작', exact: true }).selectOption({ label: '7월' });
  await card.getByRole('combobox', { name: '끝', exact: true }).selectOption({ label: '9월' });
  const plot = card.getByRole('slider');
  await expect(plot).toHaveAttribute('aria-valuemax', '3');
  await plot.press('End');
  await expect(plot).toHaveAttribute('aria-valuetext', /^9월.*접수 181건/);
  await expect(plot).not.toHaveAttribute('aria-valuetext', /처리율/);
  await expect(page.locator('.idsChart-tooltip')).not.toContainText('처리율');
  expect(await overlaps()).toEqual([]);
  await plot.press('Escape');
  await card.getByRole('button', { name: '전체 보기' }).click();
  await expect(plot).toHaveAttribute('aria-valuemax', '6');
  await expect(card.getByRole('button', { name: /^처리율/ })).toHaveAttribute('aria-pressed', 'false');
  await card.getByRole('button', { name: /^접수/ }).click();
  await expect(card.getByText('모든 계열을 숨겼습니다.')).toBeVisible();
  await card.getByRole('button', { name: '모두 표시' }).click();
  await expect(card.locator('[data-unit]')).toHaveCount(2);
  const { unexpected } = await auditAxe(page, { include: '#charts' });
  expect(unexpected).toEqual([]);
});
