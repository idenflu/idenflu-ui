const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// The export button of a chart and the files it saves, with the built package and styles.css alone.
// What a CSV file holds is checked in packages/react/tests/chart-export.test.mjs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {BarChart, ComboChart, LineChart, PieChart} from './dist/index.js';
      const channels = ['web', 'phone', 'mail'].map((key, index) => ({key, label:['홈페이지', '전화', '이메일'][index]}));
      const data = [28,19,24,31].map((web, index) => ({id:'w' + (index + 1), name:(index + 1) + '주', web, phone:[21,23,18,26][index], mail:[17,18,27,19][index]}));
      const base = {data, categoryKey:'id', formatCategory:row => row.name, formatValue:value => value + '건', series:channels};
      const mixed = channels.map((item, index) => ({...item, type:index < 2 ? 'bar' : 'line', ...(index === 2 ? {axis:'right'} : {})}));
      const items = channels.map(({key, label}, index) => ({id:key, label, value:[52,31,17][index]}));
      const charts = {
        bar:props => h(BarChart, {label:'막대', ...base, ...props}),
        across:props => h(BarChart, {label:'가로', orientation:'horizontal', ...base, ...props}),
        line:props => h(LineChart, {label:'선', markers:'none', ...base, ...props}),
        combo:props => h(ComboChart, {label:'복합', ...base, series:mixed, ...props}),
        pie:props => h(PieChart, {label:'비중', items, ...props}),
        outside:({legend = 'bottom', ...props}) => h(PieChart, {label:'바깥', items, valueLabelPlacement:'outside', ...props, legend}),
      };
      function App() {
        const [props, setProps] = useState({exportable:true});
        const [only, show] = useState(Object.keys(charts));
        window.update = (next, names = only) => flushSync(() => { setProps({exportable:true, ...next}); show(names); });
        return only.map(name => h('section', {key:name, id:name}, charts[name](props)));
      }
      createRoot(document.getElementById('charts')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
});
const names = ['bar', 'across', 'line', 'combo', 'pie', 'outside'];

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
  await expect(page.locator('.idsChart-shapes')).toHaveCount(names.length);
  await page.evaluate(() => document.fonts.ready);
}
const trigger = chart => chart.getByRole('button', { name: /내보내기$/ });
/** Chooses a format like a person and returns the file. */
async function save(page, chart, format, touch = false) {
  const press = target => touch ? target.tap() : target.click();
  await press(trigger(chart));
  const [download] = await Promise.all([page.waitForEvent('download'), press(chart.getByRole('menuitem', { name: format, exact: true }))]);
  await expect(trigger(chart)).not.toHaveAttribute('aria-busy', 'true');
  return { name: download.suggestedFilename(), data: await readFile(await download.path()) };
}
const box = async target => {
  const { x, y, width, height } = await target.boundingBox();
  return { left: x, top: y, right: x + width, bottom: y + height, width, height };
};
const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;

test('the button has its own place beside every legend and leaves the plot as wide as before @theme @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const legend of ['top', 'bottom', 'right', 'none']) {
    const measured = {};
    for (const exportable of [false, true]) {
      await page.evaluate(props => window.update(props), { legend, exportable, rangeSelection: false, legendToggle: true });
      for (const name of names) {
        const chart = page.locator(`#${name}`), plot = await box(chart.locator('.idsChart-plot')), key = `${legend} ${name}`;
        if (!exportable) { measured[key] = plot; continue; }
        expect(plot.width, `${key}: width`).toBeCloseTo(measured[key].width, 0);
        expect(plot.height, `${key}: height`).toBeCloseTo(measured[key].height, 0);
        const button = await box(trigger(chart)), root = await box(chart.locator('.idsChart-root'));
        expect(button.left).toBeGreaterThanOrEqual(root.left - 0.5);
        expect(button.right).toBeLessThanOrEqual(root.right + 0.5);
        expect(button.bottom, `${key}: above the plot`).toBeLessThanOrEqual(plot.top + 0.5);
        if (legend !== 'none') {
          const names = await box(chart.locator('.idsChart-legend'));
          expect(apart(button, names), `${key}: clear of the legend`).toBe(true);
          expect(apart(plot, names), `${key}: legend beside the plot`).toBe(true);
        }
        if (testInfo.project.use.hasTouch) expect(button.height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
  await auditAxe(page, 'main');
});

test('each format saves a file of its kind that shows only what the chart shows @theme @mobile', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await page.evaluate(() => window.update({ exportFileName: '주간 접수.png', legendToggle: true, rangeSelection: true, defaultHiddenSeries: ['phone'], defaultRange: { start: 'w2', end: 'w3' } }, ['bar', 'line', 'combo']));
  // The defaults of a mounted chart stay, so the parts are chosen like a person does.
  const touch = !!testInfo.project.use.hasTouch;
  for (const name of ['bar', 'line', 'combo']) {
    const chart = page.locator(`#${name}`);
    await chart.getByRole('button', { name: /^전화/ }).click();
    await chart.getByLabel('시작').selectOption('1');
    await chart.getByLabel('끝').selectOption('2');
    const svg = await save(page, chart, 'SVG', touch), text = svg.data.toString();
    expect(svg.name).toBe('주간 접수.svg');
    expect(text).toMatch(/^<svg[^>]+xmlns/);
    for (const shown of ['홈페이지', '이메일', '2주', '3주']) expect(text, `${name}: ${shown}`).toContain(shown);
    for (const left of ['전화', '1주', '4주', '내보내기', '모두 표시', '전체 보기', '시작']) expect(text, `${name}: ${left}`).not.toContain(left);
    const png = await save(page, chart, 'PNG', touch);
    expect(png.name).toBe('주간 접수.png');
    expect([...png.data.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    const csv = await save(page, chart, 'CSV', touch);
    expect(csv.name).toBe('주간 접수.csv');
    expect(csv.data.toString()).toBe('\uFEFF항목,홈페이지,이메일\r\n2주,19,18\r\n3주,24,27\r\n');
  }
});

test('an image leaves out the chosen item and the pointer, which stay in the chart', async ({ page }, testInfo) => {
  await mount(page, testInfo, { motion: true });
  await page.evaluate(() => window.update({ legendToggle: true }));
  for (const name of names) {
    const chart = page.locator(`#${name}`), plot = chart.locator('.idsChart-plot');
    // The first motion ends by itself.
    await expect.poll(() => plot.evaluate(node => [...node.querySelectorAll('.idsChart-shapes [clip-path]')].length)).toBe(0);
    await trigger(chart).focus();
    const rest = (await save(page, chart, 'SVG')).data.toString();
    await plot.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    const drawn = () => plot.evaluate(node => ({ item: node.getAttribute('aria-valuenow'), svg: node.querySelector('svg').innerHTML.replace(/ data-moves="true"/g, '') }));
    const before = await drawn();
    expect(before.item).toBe('2');
    // The menu is worked with keys, so the pointer never leaves the chosen item.
    await trigger(chart).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    expect((await readFile(await download.path())).toString(), `${name}: same image`).toBe(rest);
    await expect(trigger(chart)).toBeFocused();
    expect(await drawn(), `${name}: same chart`).toEqual(before);
    // Neither the slice nor anything else moves again when the chosen item is back.
    expect(await plot.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
    await page.keyboard.press('Escape');
  }
});

test('the menu works with keys and closes without a choice', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const chart = page.locator('#line'), button = trigger(chart);
  await button.focus();
  await page.keyboard.press('Enter');
  const items = chart.getByRole('menuitem');
  await expect(items).toHaveText(['PNG', 'SVG', 'CSV']);
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  const popup = chart.getByRole('menu');
  await button.click();
  const open = await box(popup);
  expect(open.right).toBeLessThanOrEqual(testInfo.project.use.viewport.width);
  await page.mouse.click(2, 2);
  await expect(popup).toBeHidden();
});

test('a failed file tells so beside the chart and the next one clears it', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const chart = page.locator('#bar'), plot = await box(chart.locator('.idsChart-plot'));
  await page.evaluate(() => { window.real = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function toBlob(done) { done(null); }; });
  await trigger(chart).click();
  await chart.getByRole('menuitem', { name: 'PNG' }).click();
  const alert = chart.getByRole('alert');
  await expect(alert).toHaveText('PNG 파일을 저장하지 못했습니다. 다시 시도해주세요.');
  expect((await box(chart.locator('.idsChart-plot'))).width).toBeCloseTo(plot.width, 0);
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = window.real; });
  await save(page, chart, 'PNG');
  await expect(alert).toHaveCount(0);
});

test('paper has the chart as if there were no button', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await page.emulateMedia({ media: 'print' });
  const places = {};
  for (const exportable of [false, true]) {
    await page.evaluate(props => window.update(props), { exportable });
    for (const name of names) {
      const chart = page.locator(`#${name}`), root = await box(chart.locator('.idsChart-root')), plot = await box(chart.locator('.idsChart-plot'));
      const place = [plot.left - root.left, plot.top - root.top, plot.width, plot.height].map(Math.round);
      if (exportable) { await expect(trigger(chart)).toBeHidden(); expect(place, name).toEqual(places[name]); }
      else places[name] = place;
    }
  }
});
