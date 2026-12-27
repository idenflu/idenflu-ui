const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// A legend button that the mouse or the keyboard is on makes its series stand out in its own chart.
// The built package and styles.css alone. Hiding series is checked in tests/chart-view.spec.js.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {BarChart, ComboChart, LineChart} from './dist/index.js';
      const channels = ['web', 'phone', 'mail', 'visit'].map((key, index) => ({key, label:['홈페이지', '전화', '이메일', '방문'][index]}));
      const data = [28,19,24,31].map((web, index) => ({id:'w' + (index + 1), name:(index + 1) + '주', web, phone:[21,23,18,26][index], mail:[17,18,27,19][index], visit:[23,14,14,24][index]}));
      const base = {data, categoryKey:'id', formatCategory:row => row.name, formatValue:value => value + '건', series:channels, legendToggle:true};
      const own = channels.map((item, index) => index === 1 ? {...item, color:'#ffe08a'} : index === 2 ? {...item, color:'#3b1d6e'} : item);
      const mixed = channels.map((item, index) => ({...item, type:index < 2 ? 'bar' : 'line', ...(index === 3 ? {axis:'right'} : {})}));
      const charts = {
        line:props => h(LineChart, {label:'선', ...base, ...props}),
        strong:props => h(LineChart, {label:'강조', emphasizedKey:'mail', ...base, ...props}),
        grouped:props => h(BarChart, {label:'묶음', ...base, ...props}),
        stacked:props => h(BarChart, {label:'누적', stacked:true, height:320, ...base, ...props}),
        across:props => h(BarChart, {label:'가로', orientation:'horizontal', stacked:true, ...base, ...props}),
        own:props => h(BarChart, {label:'개별 색', stacked:true, height:320, bordered:true, incompleteKeys:['w4'], colors:{light:['#0b7285'], dark:['#99e9f2']}, ...base, series:own.map((item, index) => index === 3 ? {...item, tone:'muted'} : item), ...props}),
        combo:props => h(ComboChart, {label:'복합', ...base, series:mixed, ...props}),
        fixed:props => h(BarChart, {label:'정적', stacked:true, height:320, ...base, legendToggle:false, ...props}),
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
const toggled = ['line', 'strong', 'grouped', 'stacked', 'across', 'own', 'combo'];

async function mount(page, testInfo) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><title>차트</title><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; } main { display:grid; grid-template-columns:minmax(0, 1fr); gap:24px; }
    section { min-width:0; padding:16px; background:var(--ids-surface-raised); }
  </style></head><body><main id="charts"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await expect(page.locator('.idsChart-shapes')).toHaveCount(toggled.length + 1);
  await page.evaluate(() => document.fonts.ready);
}
const button = (scope, name) => scope.getByRole('button', { name: new RegExp(`^${name}`) });

/** The colors, line widths and box of every shape of a chart by series, and the texts with their boxes. */
const paint = chart => chart.locator('.idsChart-plot').evaluate(plot => {
  const series = {};
  // An unfinished bar is filled with lines in the color of its series.
  const drawn = fill => fill.startsWith('url') ? getComputedStyle(plot.querySelector(`#${CSS.escape(fill.match(/#([^")]+)/)[1])} .idsBarChart-hatchLine`)).fill : fill;
  for (const shape of plot.querySelectorAll('.idsBarChart-fill, .idsLineChart-line, .idsChart-marker')) {
    const { fill, stroke, strokeWidth } = getComputedStyle(shape), line = shape.matches('.idsLineChart-line');
    const key = shape.closest('[data-series]').dataset.series;
    series[key] ??= { colors: new Set(), widths: new Set() };
    series[key].colors.add(line ? stroke : drawn(fill));
    if (line) series[key].widths.add(strokeWidth);
  }
  // Whichever line comes last, the places of the shapes and texts stay the same.
  const boxes = [...plot.querySelectorAll('.idsBarChart-bar, .idsLineChart-line, .idsChart-marker, text')].map(node => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return [node.textContent, x + scrollX, y + scrollY, width, height].map(part => typeof part === 'number' ? Math.round(part * 10) / 10 : part).join(' ');
  }).sort();
  return { series: Object.fromEntries(Object.entries(series).map(([key, { colors, widths }]) => [key, { colors: [...colors], widths: [...widths] }])), boxes };
});
/** `key` keeps its colors and every other series loses some of its own. */
function expectFound(now, rest, key) {
  expect(now.boxes).toEqual(rest.boxes);
  expect(Object.keys(now.series).sort()).toEqual(Object.keys(rest.series).sort());
  for (const [name, { colors }] of Object.entries(now.series)) {
    if (name === key) expect(colors, name).toEqual(rest.series[name].colors);
    else expect(colors.some(color => rest.series[name].colors.includes(color)), name).toBe(false);
  }
}
/** Puts the keyboard focus on a button. A focus from a script alone can count as one of the mouse. */
async function tabTo(page, target) {
  await target.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(target).toBeFocused();
}

test('the mouse on a legend button finds its series in that chart alone @theme', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const all = async () => Object.fromEntries(await Promise.all([...toggled, 'fixed'].map(async name => [name, await paint(page.locator(`#${name}`))])));
  const rest = await all();
  for (const name of toggled) {
    const chart = page.locator(`#${name}`);
    for (const [key, label] of [['phone', '전화'], ['visit', '방문']]) {
      await button(chart, label).hover();
      const now = await all();
      expectFound(now[name], rest[name], key);
      expect({ ...now, [name]: null }).toEqual({ ...rest, [name]: null });
    }
    await page.mouse.move(0, 0);
    expect(await paint(chart)).toEqual(rest[name]);
  }
  // The line that is found is thicker and lies over the others. The app's own emphasis comes back.
  const strong = page.locator('#strong');
  const last = () => strong.locator('.idsChart-plot g[data-series]').last().getAttribute('data-series');
  expect(rest.strong.series.mail.widths).toEqual(['3px']);
  expect(await last()).toBe('mail');
  await button(strong, '전화').hover();
  expect((await paint(strong)).series.phone.widths).toEqual(['3px']);
  expect(await last()).toBe('phone');
  await page.mouse.move(0, 0);
  expect(await last()).toBe('mail');
});

test('the keyboard finds a series too, and hiding it or showing it again keeps the others readable @theme', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of toggled) {
    const chart = page.locator(`#${name}`), phone = button(chart, '전화');
    const rest = await paint(chart);
    await tabTo(page, phone);
    expectFound(await paint(chart), rest, 'phone');
    await expect(phone).toHaveCSS('outline-style', 'solid');
    // A hidden series is nowhere to be found, so nothing gets fainter.
    await page.keyboard.press('Enter');
    await expect(phone).toHaveAttribute('aria-pressed', 'false');
    await expect(phone).toBeFocused();
    const without = await paint(chart), { phone: _, ...others } = rest.series;
    expect(without.series).toEqual(others);
    await page.keyboard.press('Tab');
    expectFound(await paint(chart), without, 'mail');
    await page.keyboard.press('Shift+Tab');
    expect(await paint(chart)).toEqual(without);
    await page.keyboard.press('Space');
    await expect(phone).toHaveAttribute('aria-pressed', 'true');
    expectFound(await paint(chart), rest, 'phone');
    await phone.evaluate(node => node.blur());
    expect(await paint(chart)).toEqual(rest);
  }
});

test('Tab moves the highlight even when the mouse stays on the previous name', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const line = page.locator('#line'), phone = button(line, '전화');
  const rest = await paint(line);
  await phone.click();
  await phone.click();
  await page.keyboard.press('Tab');
  await expect(button(line, '이메일')).toBeFocused();
  expectFound(await paint(line), rest, 'mail');
  await phone.hover({ position: { x: 5, y: 5 } });
  expectFound(await paint(line), rest, 'phone');
  await page.mouse.move(0, 0);
  expectFound(await paint(line), rest, 'mail');
});

test('a press, a hidden name and the last series leave nothing faint behind', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of toggled) {
    const chart = page.locator(`#${name}`), phone = button(chart, '전화');
    const rest = await paint(chart), { phone: _, ...others } = rest.series;
    await phone.click();
    expect((await paint(chart)).series).toEqual(others);
    await page.mouse.move(0, 0);
    await phone.hover();
    expect((await paint(chart)).series).toEqual(others);
    await phone.click();
    expectFound(await paint(chart), rest, 'phone');
    // The focus of a press has no ring and does not keep the series.
    await page.mouse.move(0, 0);
    await expect(phone).toBeFocused();
    expect(await paint(chart)).toEqual(rest);
    for (const label of ['전화', '이메일', '방문']) await button(chart, label).click();
    await page.mouse.move(0, 0);
    const alone = await paint(chart);
    await button(chart, '홈페이지').hover();
    expect(await paint(chart)).toEqual(alone);
    await page.mouse.move(0, 0);
    await chart.getByRole('button', { name: '모두 표시' }).click();
    await page.mouse.move(0, 0);
    expect(await paint(chart)).toEqual(rest);
  }
  // Buttons that are taken away under the mouse take their state with them.
  const line = page.locator('#line'), rest = await paint(line);
  await button(line, '전화').hover();
  await page.evaluate(() => window.update({ legend: 'none' }));
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.update({}));
  expect((await paint(line)).series).toEqual(rest.series);
  // A press on another legend still releases a kept item.
  const plot = line.getByRole('slider');
  await plot.focus();
  await page.keyboard.press('Home');
  await expect(line.locator('.idsChart-tooltip')).toHaveCount(1);
  await button(page.locator('#grouped'), '전화').click();
  await expect(line.locator('.idsChart-tooltip')).toHaveCount(0);
});

test('a tap shows and hides without a lasting hover @mobile @mobile-only', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of toggled) {
    const chart = page.locator(`#${name}`), phone = button(chart, '전화');
    const rest = await paint(chart), { phone: _, ...others } = rest.series;
    await phone.tap();
    await expect(phone).toHaveAttribute('aria-pressed', 'false');
    expect((await paint(chart)).series).toEqual(others);
    await phone.tap();
    await expect(phone).toHaveAttribute('aria-pressed', 'true');
    expect(await paint(chart)).toEqual(rest);
  }
});

test('numbers inside the bars keep 4.5:1 while their bars are faint @theme', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of ['stacked', 'across', 'own']) {
    const chart = page.locator(`#${name}`);
    for (const label of ['홈페이지', '전화', '이메일', '방문']) {
      await button(chart, label).hover();
      const ratios = await chart.locator('.idsChart-plot').evaluate(plot => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
        const light = color => {
          canvas.fillStyle = color;
          canvas.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(part => part / 255).map(part => part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const bars = [...plot.querySelectorAll('.idsBarChart-bar')];
        return [...plot.querySelectorAll('.idsBarChart-inside')].map(text => {
          const at = text.getBoundingClientRect(), x = at.x + at.width / 2, y = at.y + at.height / 2;
          const bar = bars.find(node => { const box = node.getBoundingClientRect(); return x > box.left && x < box.right && y > box.top && y < box.bottom; });
          const a = light(getComputedStyle(text).fill), b = light(getComputedStyle(bar.querySelector('.idsBarChart-fill')).fill);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
      expect(ratios.length).toBeGreaterThanOrEqual(12);
      expect(Math.min(...ratios), `${name} with ${label}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  const { unexpected } = await auditAxe(page, { include: '#charts' });
  expect(unexpected).toEqual([]);
});

test('forced colors mark the series with a system color and paper shows all of them as before', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const media of [{ forcedColors: 'active' }, { forcedColors: 'none', media: 'print' }]) {
    for (const name of toggled) {
      const chart = page.locator(`#${name}`);
      await page.mouse.move(0, 0);
      await page.emulateMedia({ forcedColors: 'none', media: 'screen', ...media });
      const rest = await paint(chart);
      await page.emulateMedia({ forcedColors: 'none', media: 'screen' });
      await button(chart, '전화').hover();
      await page.emulateMedia({ forcedColors: 'none', media: 'screen', ...media });
      const now = await paint(chart);
      if (media.media === 'print') { expect(now).toEqual(rest); continue; }
      const { phone: before, ...others } = rest.series, { phone, ...same } = now.series;
      expect(same).toEqual(others);
      expect(phone.colors.some(color => before.colors.includes(color))).toBe(false);
    }
  }
});

test('a legend without buttons stays plain text and changes nothing', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const chart = page.locator('#fixed'), rest = await paint(chart);
  await expect(chart.getByRole('button')).toHaveCount(0);
  await chart.locator('.idsChart-key').nth(1).hover();
  await chart.locator('.idsChart-key').nth(1).click();
  await expect(chart.locator('.idsChart-key [tabindex], .idsChart-key[tabindex]')).toHaveCount(0);
  expect(await paint(chart)).toEqual(rest);
});
