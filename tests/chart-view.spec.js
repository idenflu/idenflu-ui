const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// #266, #277 and #278: hiding series and zooming into a range with the built package and styles.css alone.
// The values themselves are checked in packages/react/tests/chart-view.test.mjs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {BarChart, LineChart} from './dist/index.js';
      const channels = ['web', 'phone', 'mail', 'visit'].map((key, index) => ({key, label:['홈페이지', '전화', '이메일', '방문'][index]}));
      const data = [15,19,17,23,18,21,24,28].map((web, index) => ({id:'w' + (index + 1), name:(index + 1) + '주', web, phone:[11,13,0,13,null,13,12,15][index], mail:[7,8,7,9,8,12,7,10][index], visit:[3,4,4,4,4,5,4,5][index]}));
      const base = {data, categoryKey:'id', formatCategory:row => row.name, formatValue:value => value + '건', series:channels, legendToggle:true, rangeSelection:true};
      const charts = {
        line:props => h(LineChart, {label:'선', ...base, ...props}),
        bar:props => h(BarChart, {label:'막대', ...base, ...props}),
        stacked:props => h(BarChart, {label:'누적', stacked:true, ...base, ...props}),
        right:props => h(LineChart, {label:'오른쪽', legend:'right', ...base, ...props}),
        plain:props => h(LineChart, {label:'기본', ...base, legendToggle:false, rangeSelection:false, ...props}),
      };
      function App() {
        const [props, setProps] = useState({});
        window.update = next => flushSync(() => setProps(next));
        return Object.entries(charts).map(([name, draw]) => h('section', {key:name, id:name}, draw(props)));
      }
      createRoot(document.getElementById('charts')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});

async function mount(page, testInfo, { motion = false } = {}) {
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><title>차트</title><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; } main { display:grid; grid-template-columns:minmax(0, 1fr); gap:24px; }
    section { min-width:0; padding:16px; background:var(--ids-surface-raised); }
  </style></head><body><main id="charts"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await expect(page.locator('.idsChart-shapes')).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
}
const plot = scope => scope.getByRole('slider');
const series = (scope, name) => scope.getByRole('button', { name: new RegExp(`^${name}`) });
const end = (scope, name) => scope.getByRole('combobox', { name, exact: true });
const drawn = scope => scope.locator('.idsLineChart-line').evaluateAll(lines => lines.map(line => {
  const { stroke, strokeDasharray } = getComputedStyle(line);
  return [line.parentElement.dataset.series, stroke, strokeDasharray].join(' ');
}));
/** How a legend button looks. `edge` is whether a line is drawn around it. */
const look = button => button.evaluate(node => {
  const style = getComputedStyle(node), { width, height } = node.getBoundingClientRect();
  return {
    edge: style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0 && style.borderTopColor !== 'rgba(0, 0, 0, 0)',
    edgeStyle: style.borderTopStyle,
    background: style.backgroundColor,
    outline: style.outlineStyle,
    name: getComputedStyle(node.querySelector('.idsChart-toggleName')).textDecorationLine,
    mark: getComputedStyle(node.querySelector('.idsChart-mark')).opacity,
    size: [width, height],
  };
});
/** The middle of a shown item of a line chart in the page. */
async function item(scope, index) {
  // The mouse only reaches what is in the window.
  await plot(scope).scrollIntoViewIfNeeded();
  const box = await plot(scope).boundingBox();
  const at = await scope.locator('.idsLineChart-line').first().evaluate((line, index) => {
    const xs = [...line.getAttribute('d').matchAll(/[ML]([\d.]+) /g)].map(match => Number(match[1]));
    return xs[index];
  }, index);
  return { x: box.x + at, y: box.y + box.height / 2 };
}

test('two channels are compared over weeks 3 to 6 with the keyboard and return to the whole period @theme @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const line = page.locator('#line'), before = await drawn(line), height = (await line.boundingBox()).height;
  await series(line, '이메일').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(series(line, '방문')).toHaveAttribute('aria-pressed', 'false');
  expect(await drawn(line)).toEqual(before.slice(0, 2));
  await end(line, '시작').selectOption('3주');
  await end(line, '끝').selectOption('6주');
  await expect(plot(line)).toHaveAttribute('aria-valuemax', '4');
  await plot(line).focus();
  await page.keyboard.press('Home');
  await expect(plot(line)).toHaveAttribute('aria-valuetext', '3주, 홈페이지 17건, 전화 0건');
  await expect(line.locator('.idsChart-tooltipTitle')).toHaveText('3주');
  await page.keyboard.press('Escape');
  const all = line.getByRole('button', { name: '전체 보기' });
  await all.focus();
  await page.keyboard.press('Enter');
  await expect(plot(line)).toHaveAttribute('aria-valuemax', '8');
  await expect(all).toBeFocused();
  await expect(series(line, '이메일')).toHaveAttribute('aria-pressed', 'false');
  await line.getByRole('button', { name: '모두 표시' }).click();
  await expect(series(line, '이메일')).toBeFocused();
  expect(await drawn(line)).toEqual(before);
  expect((await line.boundingBox()).height).toBe(height);
});

test('a mouse drag zooms both ways, stops at the edges and gives way to Escape', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const line = page.locator('#line');
  const drag = async (from, to) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
  };
  await drag(await item(line, 5), await item(line, 2));
  await expect(line.locator('.idsChart-band')).toHaveCount(1);
  await expect(line.locator('.idsChart-tooltip')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(line.locator('.idsChart-band')).toHaveCount(0);
  await expect(plot(line)).toHaveAttribute('aria-valuemax', '8');
  await drag(await item(line, 5), await item(line, 2));
  await page.mouse.up();
  await expect(line.getByRole('status')).toHaveText('3주부터 6주까지, 전체 8개 중 4개 표시');
  // Out of the chart to the right, and released there.
  const start = await item(line, 1), box = await plot(line).boundingBox();
  await drag(start, { x: box.x + box.width + 12, y: box.y + box.height + 60 });
  await page.mouse.up();
  await expect(line.getByRole('status')).toHaveText('4주부터 6주까지, 전체 8개 중 3개 표시');
  // A press chooses one item as before.
  const middle = await item(line, 1);
  await page.mouse.click(middle.x, middle.y);
  await expect(line.locator('.idsChart-tooltipTitle')).toHaveText('5주');
  await expect(plot(line)).toHaveAttribute('aria-valuemax', '3');
  // Without the option a drag reads items.
  const plain = page.locator('#plain');
  await drag(await item(plain, 1), await item(plain, 4));
  await page.mouse.up();
  await expect(plot(plain)).toHaveAttribute('aria-valuemax', '8');
  await expect(plot(plain)).toHaveAttribute('aria-valuenow', '5');
});

test('touch taps series and range controls, and a vertical swipe still scrolls @mobile @mobile-only', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const bar = page.locator('#bar');
  for (const control of [...await bar.getByRole('button').all(), ...await bar.getByRole('combobox').all()]) {
    if (!await control.isVisible()) continue;
    expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await series(bar, '전화').tap();
  await expect(bar.locator('[data-series="phone"]')).toHaveCount(0);
  await expect(bar.locator('[data-series="web"]')).toHaveCount(8);
  const line = page.locator('#line');
  await line.scrollIntoViewIfNeeded();
  const session = await page.context().newCDPSession(page);
  const touch = (type, point) => session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  const swipe = async (from, to) => {
    await touch('touchStart', from);
    for (let part = 1; part <= 8; part++) await touch('touchMove', { x: from.x + (to.x - from.x) * part / 8, y: from.y + (to.y - from.y) * part / 8 });
    await touch('touchEnd');
  };
  const start = await item(line, 2), before = await page.evaluate(() => scrollY);
  await swipe(start, { x: start.x + 4, y: start.y - 120 });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await expect(plot(line)).toHaveAttribute('aria-valuemax', '8');
  await expect(line.locator('.idsChart-band')).toHaveCount(0);
  await line.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, 0));
  await swipe(await item(line, 2), await item(line, 5));
  await expect(line.getByRole('status')).toHaveText('3주부터 6주까지, 전체 8개 중 4개 표시');
});

test('a legend button has no edge and shows hover, hidden and focus apart from each other @theme @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const clear = 'rgba(0, 0, 0, 0)', touch = testInfo.project.name === 'mobile';
  for (const name of ['line', 'bar', 'stacked', 'right']) {
    const button = series(page.locator(`#${name}`), '전화');
    await page.mouse.move(0, 0);
    const rest = await look(button);
    expect(rest).toMatchObject({ edge: false, background: clear, outline: 'none', name: 'none', mark: '1' });
    expect(rest.size[1]).toBeGreaterThanOrEqual(touch ? 44 : 24);
    if (touch) await button.tap();
    else {
      await button.hover();
      const hover = await look(button);
      expect(hover).toEqual({ ...rest, background: hover.background });
      expect(hover.background).not.toBe(clear);
      await button.click();
      expect((await look(button)).background).toBe(hover.background);
      await page.mouse.move(0, 0);
    }
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    // Neither the edge nor the size moves, and a tap leaves no background behind.
    const hidden = { ...rest, name: 'line-through', mark: '0.4' };
    expect(await look(button)).toEqual(hidden);
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    expect(await look(button)).toEqual({ ...hidden, outline: 'solid' });
    await page.keyboard.press('Space');
    expect(await look(button)).toEqual({ ...rest, outline: 'solid' });
  }
  // The last value of a hidden line is as quiet as its name.
  const quiet = button => button.locator('.idsLineChart-latest').evaluate(node =>
    getComputedStyle(node).color === getComputedStyle(node.previousElementSibling).color);
  const line = page.locator('#line');
  expect(await quiet(series(line, '이메일'))).toBe(false);
  await series(line, '이메일').click();
  expect(await quiet(series(line, '이메일'))).toBe(true);
  // Hiding moves no name and no plot, also for the series drawn strongest.
  await page.evaluate(() => window.update({ emphasizedKey: 'phone' }));
  for (const name of ['line', 'bar', 'stacked', 'right']) {
    const chart = page.locator(`#${name}`), all = chart.getByRole('button', { name: '모두 표시' });
    if (await all.isVisible()) await all.click();
    const places = () => chart.evaluate(card => [...card.querySelectorAll('.idsChart-toggle, .idsChart-plot')].map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x + scrollX, y + scrollY, width, height].map(Math.round);
    }));
    const before = await places();
    expect(before).toHaveLength(5);
    for (const channel of ['홈페이지', '전화', '이메일']) {
      await series(chart, channel).click();
      expect(await places(), `${name} without ${channel}`).toEqual(before);
    }
  }
  // Names that only tell the series apart stay plain text.
  await page.evaluate(() => window.update({ legend: 'top' }));
  const plain = page.locator('#plain');
  await expect(plain.locator('.idsChart-key')).toHaveCount(4);
  await expect(plain.getByRole('button')).toHaveCount(0);
  await expect(plain.locator('.idsChart-key').first()).toHaveCSS('border-top-width', '0px');
});

test('controls fit every width and keep their state without color @theme @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of ['line', 'bar', 'stacked', 'right']) await series(page.locator(`#${name}`), '전화').click();
  await page.mouse.move(0, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await look(series(page.locator('#line'), '전화'))).toMatchObject({ edge: false, name: 'line-through', mark: '0.4' });
  // Controls stay inside their card and apart from each other.
  const problems = await page.locator('section').evaluateAll(cards => cards.flatMap(card => {
    const frame = card.getBoundingClientRect(), found = [];
    const boxes = [...card.querySelectorAll('button, select, .idsChart-plot')].map(node => [node.textContent.slice(0, 8) || node.tagName, node.getBoundingClientRect()]);
    boxes.forEach(([name, a], index) => {
      if (a.left < frame.left || a.right > frame.right) found.push(`${card.id}: ${name} outside`);
      for (const [other, b] of boxes.slice(index + 1)) {
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) found.push(`${card.id}: ${name} / ${other}`);
      }
    });
    return found;
  }));
  expect(problems).toEqual([]);
  const { unexpected } = await auditAxe(page, { include: '#charts' });
  expect(unexpected).toEqual([]);
});

test('hiding all series explains itself and leaves the legend in place', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of ['line', 'bar']) {
    const chart = page.locator(`#${name}`), legend = chart.getByRole('group', { name: /표시할 계열$/ });
    const before = await chart.boundingBox();
    for (const channel of ['홈페이지', '전화', '이메일', '방문']) await series(chart, channel).click();
    await expect(chart.getByText('모든 계열을 숨겼습니다.')).toBeVisible();
    await expect(plot(chart)).toHaveCount(0);
    const after = await chart.boundingBox();
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(8);
    await legend.getByRole('button', { name: '모두 표시' }).click();
    await expect(plot(chart)).toHaveCount(1);
  }
});

test('zooming and hiding change at once while motion is on, and forced colors keep the state', async ({ page }, testInfo) => {
  await mount(page, testInfo, { motion: true });
  const line = page.locator('#line');
  await expect(line.locator('.idsChart-shapes[data-enter]')).toHaveCount(0);
  const moving = await line.evaluate(async card => {
    const button = [...card.querySelectorAll('button')].find(node => node.textContent.startsWith('전화'));
    button.click();
    await new Promise(requestAnimationFrame);
    return card.querySelector('.idsChart-shapes').getAnimations().length;
  });
  expect(moving).toBe(0);
  await end(line, '시작').selectOption('5주');
  expect(await line.locator('.idsChart-shapes').evaluate(node => node.getAnimations().length)).toBe(0);
  await expect(line.locator('.idsChart-plot')).not.toContainText('4주');
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const hidden = series(line, '전화');
  // System colors draw the edge of a button, shown or hidden. The name and the mark tell the two apart.
  expect(await look(series(line, '홈페이지'))).toMatchObject({ edge: true, edgeStyle: 'solid', name: 'none', mark: '1' });
  expect(await look(hidden)).toMatchObject({ edge: true, edgeStyle: 'solid', name: 'line-through', mark: '0.4' });
  await hidden.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  expect(await look(hidden)).toMatchObject({ outline: 'solid' });
});
