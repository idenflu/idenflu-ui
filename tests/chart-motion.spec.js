const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #258: the motion of the charts with the built package and styles.css alone. The numbers between two states
// are checked in packages/react/tests/chart-motion.test.mjs. Here the browser runs the clock, clips and prints.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {BarChart, LineChart, PieChart, ProportionBar, Sparkline} from './dist/index.js';
      const months = {
        nov:[[42,38],[51,44],[47,46],[58,52]], oct:[[20,18],[64,30],[15,12],[33,33]],
        sep:[[0,0],[0,0],[0,0],[0,0]], aug:[],
      };
      const shares = {nov:[50,30,20], oct:[20,30,50], sep:[0,0,0], aug:[]};
      const series = [{key:'a', label:'접수'}, {key:'b', label:'완료'}];
      const rows = month => months[month].map(([a, b], index) => ({id:'w' + index, name:index + 1 + '주', a, b}));
      const items = month => shares[month].map((value, index) => ({id:'p' + index, label:['홈페이지', '전화', '방문'][index], value}));
      const axis = month => ({data:rows(month), categoryKey:'id', formatCategory:row => row.name, series});
      const charts = {
        bar:(month, props) => h(BarChart, {label:'막대', ...axis(month), ...props}),
        stacked:(month, props) => h(BarChart, {label:'누적', stacked:true, ...axis(month), ...props}),
        line:(month, props) => h(LineChart, {label:'선', ...axis(month), ...props}),
        pie:(month, props) => h(PieChart, {label:'파이', items:items(month), legend:'none', sliceGap:0, ...props}),
        donut:(month, props) => h(PieChart, {label:'도넛', variant:'donut', center:'합계', items:items(month), ...props}),
        share:(month, props) => h(ProportionBar, {label:'비율', items:items(month), size:20, ...props}),
        spark:(month, props) => h(Sparkline, {label:'추이', data:months[month].map(([a]) => a), ...props}),
      };
      function App() {
        const [state, setState] = useState({month:'nov', props:{}, own:{}});
        window.update = change => flushSync(() => setState(state => ({...state, ...change})));
        return Object.entries(charts).map(([name, draw]) => h('section', {key:name, id:name}, draw(state.month, {...state.props, ...state.own[name]})));
      }
      window.start = () => createRoot(document.getElementById('charts')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const names = ['bar', 'stacked', 'line', 'pie', 'donut', 'share', 'spark'];
/** Motions that wait for `seek`, at an even speed so that half the time is half the way. */
const slow = ':root { --ids-motion-fast:60s; --ids-motion-normal:60s; --ids-motion-slow:60s; --ids-motion-easing-out:linear; }';

/** Browsers report a broken path only in the console. */
const problems = new WeakMap();
// The width of the end labels determines the line's x coordinates. Let ResizeObserver
// report the final font metrics and React apply them before comparing two pages.
const measureLabels = page => page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});
async function mount(page, css = '') {
  const found = [];
  problems.set(page, found);
  page.on('console', message => { if (message.type() === 'error') found.push(message.text()); });
  page.on('pageerror', error => found.push(String(error)));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; } main { display:grid; grid-template-columns:minmax(0, 1fr); gap:16px; } section { min-width:0; }
  </style></head><body><main id="charts"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  if (css) await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(() => window.start());
  await expect(page.locator('.idsChart-shapes')).toHaveCount(names.length);
  await measureLabels(page);
}
const update = (page, change) => page.evaluate(change => window.update(change), change);
/** Running data motions. A slice that is chosen has a transition of its own. */
const running = page => page.locator('.idsChart-shapes').evaluateAll(nodes => nodes.flatMap(node => node.getAnimations()).length);
/** Stops every motion at a part of its way, or ends it with 1, and waits until that is drawn. */
const seek = (page, part) => page.locator('.idsChart-shapes').evaluateAll(async (nodes, part) => {
  for (const clock of nodes.flatMap(node => node.getAnimations())) {
    clock.pause();
    if (part === 1) clock.finish();
    else clock.currentTime = clock.effect.getTiming().duration * part;
  }
  for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
}, part);
/** What each chart draws, without the ids that differ per mount. */
const shapes = page => page.evaluate(names => Object.fromEntries(names.map(name =>
  [name, document.querySelector(`#${name} .idsChart-shapes`)?.outerHTML.replace(/_r_\w+_/g, 'id') ?? null])), names);
/** The shapes of a month as they are without motion. */
async function plain(browser, baseURL, options, month = 'nov') {
  const context = await browser.newContext({ baseURL, ...options }), page = await context.newPage();
  try {
    await mount(page);
    await update(page, { props: { motion: false }, month });
    await measureLabels(page);
    expect(problems.get(page)).toEqual([]);
    return await shapes(page);
  } finally {
    await context.close();
  }
}
const settings = testInfo => ({ viewport: testInfo.project.use.viewport, colorScheme: testInfo.project.use.colorScheme });

test.afterEach(({ page }) => { expect(problems.get(page)).toEqual([]); });

test('the first frame of every chart has valid paths and hides the slices', async ({ page }) => {
  await mount(page, slow);
  await seek(page, 0);
  const paths = () => page.locator('.idsChart-shapes path').evaluateAll(nodes => nodes.map(node => node.getAttribute('d')));
  expect((await paths()).filter(d => /NaN|Infinity/.test(d))).toEqual([]);
  for (const name of ['pie', 'donut']) {
    await expect(page.locator(`#${name} clipPath path`)).toHaveAttribute('d', '');
    expect(await page.locator(`#${name} .idsChart-plot svg`).evaluate(node => {
      node.scrollIntoView({ block: 'center' });
      const box = node.getBoundingClientRect();
      return [0.12, 0.88].some(x => document.elementFromPoint(box.left + box.width * x, box.top + box.height * 0.5)?.closest('.idsPieChart-slice'));
    })).toBe(false);
  }
  await seek(page, 1);
  await update(page, { month: 'oct' });
  await seek(page, 0);
  expect((await paths()).filter(d => /NaN|Infinity/.test(d))).toEqual([]);
});

test('charts follow the motion scale and end as they are without motion', async ({ page, browser, baseURL }, testInfo) => {
  // Read in the task that starts them, before any of them can end.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    window.started = [];
    Element.prototype.animate = function (frames, options) {
      window.started.push([this.closest('section').id, Math.round(options.duration), options.easing]);
      return animate.call(this, frames, options);
    };
  });
  await mount(page);
  const time = (name, duration) => [name, name === 'spark' ? 120 : duration, 'ease-out'];
  await expect.poll(() => running(page)).toBe(0);
  expect(await page.evaluate(() => window.started)).toEqual(names.map(name => time(name, 320)));
  await expect.poll(() => shapes(page)).toEqual(await plain(browser, baseURL, settings(testInfo)));

  await page.evaluate(() => { window.started = []; });
  await update(page, { month: 'oct' });
  await expect.poll(() => running(page)).toBe(0);
  expect(await page.evaluate(() => window.started)).toEqual(names.map(name => time(name, 240)));
  await expect.poll(() => shapes(page)).toEqual(await plain(browser, baseURL, settings(testInfo), 'oct'));
});

test('a chart first appears along its reading direction, with its axis and names in place', async ({ page }) => {
  await mount(page, slow);
  await seek(page, 0.5);
  // Clipped shapes answer to no pointer, so hits tell what is visible.
  const hits = (selector, points) => page.locator(selector).evaluate((node, points) => {
    node.scrollIntoView({ block: 'center' });
    const box = node.getBoundingClientRect();
    return points.map(([x, y]) => !!document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)?.closest('.idsPieChart-slice, .idsProportionBar-segment'));
  }, points);
  // The plot of a bar takes the pointer for a larger area with a pseudo element, which would be hit first.
  await page.addStyleTag({ content: '.idsProportionBar-plot::before { content:none !important; }' });
  expect(await hits('#pie .idsChart-plot svg', [[0.75, 0.4], [0.75, 0.6], [0.25, 0.4], [0.25, 0.6]])).toEqual([true, true, false, false]);
  expect(await hits('#share .idsChart-svg', [[0.1, 0.2], [0.45, 0.2], [0.55, 0.2], [0.9, 0.2]])).toEqual([true, true, false, false]);
  const line = await page.locator('#line .idsChart-shapes').evaluate(node => {
    const clip = node.querySelector('clipPath path').getBBox(), path = node.querySelector('.idsLineChart-line'), box = path.getBBox();
    return { part: (clip.x + clip.width - box.x) / box.width, clip: getComputedStyle(path).clipPath };
  });
  expect(line.part).toBeCloseTo(0.5, 1);
  expect(line.clip).toContain('url(');
  expect(await page.locator('#spark .idsChart-shapes > g').getAttribute('opacity')).toBe('0.5');
  const lengths = () => page.locator('#bar .idsBarChart-bar[data-series]').evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('height'))));
  const half = await lengths();
  expect(await page.locator('#bar .idsChart-value').count()).toBeGreaterThan(0);
  await expect(page.locator('#donut .idsPieChart-center')).toHaveText('합계');
  await seek(page, 1);
  (await lengths()).forEach((length, index) => expect(length).toBeCloseTo(half[index] * 2, 3));
  await expect(page.locator('.idsChart-shapes clipPath, .idsChart-shapes [clip-path], .idsChart-shapes [opacity]')).toHaveCount(0);
});

test('a new size, theme or choice plays nothing, also after a chart was hidden', async ({ page }) => {
  await mount(page, slow);
  await page.setViewportSize({ width: 900, height: 1000 });
  await expect.poll(() => running(page)).toBe(names.length);
  await seek(page, 1);
  expect(await running(page)).toBe(0);
  await page.setViewportSize({ width: 600, height: 1000 });
  await page.locator('html').evaluate(node => { node.dataset.theme = 'dark'; });
  await update(page, { props: { className: 'app' } });
  await update(page, { own: { bar: { value: 'w1' }, donut: { value: 'p1' } } });
  await page.locator('main').evaluate(async node => {
    const wait = async () => { for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame); };
    node.style.display = 'none'; await wait();
    node.style.display = ''; await wait();
  });
  await expect(page.locator('.idsChart-shapes')).toHaveCount(names.length);
  expect(await running(page)).toBe(0);
});

test('quick changes leave one motion and no shapes of an earlier month', async ({ page, browser, baseURL }, testInfo) => {
  await mount(page, slow);
  for (const month of ['oct', 'nov', 'oct', 'nov', 'oct']) {
    await update(page, { month });
    await seek(page, 0.4);
    expect(await running(page)).toBe(names.length);
  }
  await seek(page, 1);
  expect(await shapes(page)).toEqual(await plain(browser, baseURL, settings(testInfo), 'oct'));

  // All zero in September and no data in August.
  await update(page, { month: 'sep' });
  await seek(page, 0.5);
  await seek(page, 1);
  await expect(page.locator('.idsBarChart-bar[data-series], .idsPieChart-slice, .idsPieChart-label, .idsProportionBar-segment')).toHaveCount(0);
  await update(page, { month: 'aug' });
  await expect(page.locator('.idsChart-shapes, .idsChart-value')).toHaveCount(0);
  await update(page, { month: 'sep' });
  await seek(page, 1);
  await expect(page.locator('.idsBarChart-bar[data-series], .idsPieChart-slice, .idsPieChart-label, .idsProportionBar-segment')).toHaveCount(0);
});

test('a pointer and keys read the new values during a motion', async ({ page }) => {
  await mount(page, slow);
  await seek(page, 1);
  await update(page, { month: 'oct' });
  await seek(page, 0.1);
  const bar = page.locator('#bar .idsChart-plot');
  await bar.focus();
  await page.keyboard.press('Home');
  await expect(bar).toHaveAttribute('aria-valuetext', /접수 20, 완료 18/);
  await expect(page.locator('#bar .idsChart-tooltip')).toContainText('20');
  await page.keyboard.press('Escape');
  // In October this place belongs to the last slice, while the second one is still drawn there.
  const pie = page.locator('#pie .idsChart-plot');
  await pie.scrollIntoViewIfNeeded();
  const box = await pie.boundingBox();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.75);
  await expect(page.locator('#pie .idsChart-tooltip')).toContainText('50%');
  expect(await running(page)).toBe(names.length);
});

test('each chart has its own setting, which also ends a motion on the way', async ({ page, browser, baseURL }, testInfo) => {
  await mount(page, slow);
  await seek(page, 0.3);
  await update(page, { own: { bar: { motion: false }, pie: { motion: false } } });
  expect(await running(page)).toBe(names.length - 2);
  const still = await plain(browser, baseURL, settings(testInfo)), now = await shapes(page);
  for (const name of ['bar', 'pie']) expect(now[name]).toBe(still[name]);
  await update(page, { own: {} });
  expect(await running(page)).toBe(names.length - 2);
  await seek(page, 1);
  await update(page, { month: 'oct', own: { spark: { motion: false } } });
  expect(await running(page)).toBe(names.length - 1);
});

test('reduced motion and paper show the end at once', async ({ page, browser, baseURL }, testInfo) => {
  const nov = await plain(browser, baseURL, settings(testInfo)), oct = await plain(browser, baseURL, settings(testInfo), 'oct');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, slow);
  await update(page, { props: { motion: true } });
  expect(await running(page)).toBe(0);
  expect(await shapes(page)).toEqual(nov);
  await update(page, { month: 'oct' });
  expect(await running(page)).toBe(0);
  await expect.poll(() => shapes(page)).toEqual(oct);

  for (const media of [{ reducedMotion: 'reduce' }, { media: 'print' }]) {
    await page.emulateMedia({ reducedMotion: 'no-preference', media: 'screen' });
    await update(page, { month: 'nov' });
    await seek(page, 0.3);
    expect(await running(page)).toBe(names.length);
    await page.emulateMedia(media);
    await expect.poll(() => running(page)).toBe(0);
    await expect.poll(() => shapes(page)).toEqual(nov);
    await update(page, { month: 'oct' });
    expect(await running(page)).toBe(0);
  }

  await page.emulateMedia({ reducedMotion: 'no-preference', media: 'screen' });
  await update(page, { month: 'nov' });
  await seek(page, 0.3);
  // What the page has when the event ends is what the paper gets.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(await shapes(page)).toEqual(nov);
});

test('a chosen slice stays chosen through a change and keeps its own transition', async ({ page }) => {
  await mount(page);
  await expect.poll(() => running(page)).toBe(0);
  const choose = (value, props) => page.evaluate(([value, props]) => {
    window.update({ own: { donut: { value, ...props } } });
    const slice = document.querySelector(`#donut [data-item="${value}"] .idsPieChart-slice`);
    return [parseFloat(getComputedStyle(slice).transitionDuration) > 0, slice.closest('.idsChart-shapes').getAnimations().length];
  }, [value, props]);
  expect(await choose('p1')).toEqual([true, 0]);
  await update(page, { month: 'oct' });
  await expect(page.locator('#donut [data-selected="true"]')).toHaveAttribute('data-item', 'p1');
  await expect.poll(() => running(page)).toBe(0);
  await expect(page.locator('#donut [data-selected="true"]')).toHaveAttribute('data-item', 'p1');
  expect(await choose('p2', { motion: false })).toEqual([false, 0]);
});
