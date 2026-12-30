const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

const bundle = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
    import { createElement as h } from 'react';
    import { createRoot } from 'react-dom/client';
    import { BarChart, ComboChart, GaugeChart, WaterfallChart } from './dist/index.js';
    const series = ['a', 'b', 'c'].map(key => ({ key, label: key }));
    const data = Array.from({ length: 1000 }, (_, i) => ({ day: (i+1)+'일', a: 20, b: 30, c: i+1 }));
    const base = { label: '일별', motion: false, data, series, categoryKey: 'day', onValueChange: v => window.chosen = v };
    const items = [
      { id: 'a', label: '시작', type: 'start', value: 30 },
      { id: 'b', label: '출고', value: -40 },
      { id: 'c', label: '소계', type: 'total' },
      { id: 'd', label: '입고', value: 25 },
      { id: 'e', label: '잔액', type: 'total' },
    ];
    const referenceBands = [{ label: '적정', from: 10, to: 20, tone: 'success' }, { label: '역순', from: 4, to: 1 }];
    const referenceLines = [{ label:'하한', value: 10 }, { label: '상한', value: 20 }];
    const root = createRoot(document.querySelector('main'));
    window.draw = (name, reading = 16) => root.render({
      stock: h(WaterfallChart, { label:'재고', items, exportable:true }),
      gauge: h(GaugeChart, { label:'부하', value: reading, min: -10, max: 50, target: 24, bands: referenceBands }),
      quarter: h(BarChart, { ...base, data: data.slice(0,90) }),
      dense: h(BarChart, { ...base, exportable:true }),
      week: h(BarChart, { ...base, range: { start:'7일', end:'13일' } }),
      limits: h(BarChart, { ...base, data:data.slice(0,2), orientation:'horizontal', referenceLines, referenceBands }),
      dual: h(ComboChart, { ...base, data:data.slice(0,3), series:[
        { ...series[0], type:'bar' }, { ...series[1], type:'line', axis:'right' }
      ], leftAxis:{referenceBands}, rightAxis:{referenceLines,formatValue:n=>n+'%'} }),
    }[name]);
  ` },
  bundle: true, write: false, define: { 'process.env.NODE_ENV': '"production"' },
});
const sizes = { tag: ['@theme', '@mobile'] };

async function mount(page, info, name) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${info.project.use.colorScheme}">
    <meta name="viewport" content="width=device-width"><title>차트</title>
    <body style="background:var(--ids-surface-raised);color:var(--ids-text)"><main style="max-width:268px"></main></body></html>`);
  await page.addStyleTag({ url:'/packages/react/dist/styles.css' });
  await page.addScriptTag({ content:bundle.outputFiles[0].text });
  await page.evaluate(n => window.draw(n), name);
  await expect(page.locator('.idsChart-shapes')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return page.getByRole('slider');
}

async function csv(page) {
  await page.getByRole('button', { name:/내보내기$/ }).click();
  const pending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name:'CSV', exact:true }).click();
  return (await readFile(await (await pending).path(), 'utf8')).trim().split(/\r?\n/).map(line => line.replaceAll('"', ''));
}

test('waterfall reads signed changes with a pointer and keys and exports the running total', sizes, async ({ page }, info) => {
  const plot = await mount(page, info, 'stock');
  await plot.locator('.idsWaterfallChart-bar').nth(1).click();
  await expect(plot).toHaveAttribute('aria-valuetext', '출고, 감소 -40, 합계 -10');
  await plot.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuetext', '소계, 합계 -10');
  await plot.press('End');
  await expect(plot).toHaveAttribute('aria-valuetext', '잔액, 합계 15');
  const rows = await csv(page);
  expect(rows.slice(1)).toEqual(['시작,,30', '출고,-40,-10', '소계,,-10', '입고,25,15', '잔액,,15']);
});

test('gauge keeps its reading and target inside the card without relying on color', sizes, async ({ page }, info) => {
  await mount(page, info, 'gauge');
  const meter = page.getByRole('meter', { name:'부하' });
  await expect(meter).toHaveAttribute('aria-valuetext', '16, 적정, 목표 24');
  await expect(meter).toContainText('적정');
  const tick = meter.locator('.idsGaugeChart-target');
  await expect(tick).toBeVisible();
  await expect(meter.locator('text')).toHaveText(['16', '목표 24', '-10', '50']);
  const position = await tick.boundingBox();
  await page.evaluate(() => window.draw('gauge', 32));
  await expect(meter).toHaveAttribute('aria-valuenow', '32');
  expect(await tick.boundingBox()).toEqual(position);
  for (const forcedColors of ['none','active']) {
    await page.emulateMedia({ forcedColors, reducedMotion:'reduce' });
    if (info.project.use.colorScheme === 'dark' && forcedColors === 'none') {
      await expect(tick).toHaveCSS('stroke', 'rgb(20, 20, 20)');
      await expect(tick).toHaveCSS('stroke-width', '2px');
      await expect(tick).toHaveCSS('paint-order', 'stroke');
      await expect(tick).toHaveCSS('fill', 'rgb(232, 232, 232)');
    } else {
      await expect(tick).toHaveCSS('stroke', 'none');
    }
    expect(await meter.evaluate(root => {
      const frame = root.getBoundingClientRect();
      return [...root.querySelectorAll('text,path,rect')].every(el => {
        const b = el.getBoundingClientRect();
        return b.left >= frame.left && b.right <= frame.right && b.top >= frame.top && b.bottom <= frame.bottom;
      });
    })).toBe(true);
  }
});

test('the last bar of day ten picks day ten before and after zoom, with every original row available', sizes, async ({ page }, info) => {
  const plot = await mount(page, info, 'quarter');
  async function choose(index) {
    // The nested SVG clips a rounded fill which extends past its visible baseline.
    const slice = plot.locator('[data-series="c"]').nth(index);
    const bar = await slice.boundingBox();
    const height = Number(await slice.getAttribute('height'));
    await page.mouse.click(bar.x + bar.width / 2, bar.y + height / 2);
    await expect(plot).toHaveAttribute('aria-valuetext', /^10일, a 20, b 30, c 10$/);
    expect(await page.evaluate(() => window.chosen)).toBe('10일');
  }
  await choose(9);
  await page.evaluate(() => window.draw('dense'));
  await expect(plot).toHaveAttribute('aria-valuemax', '1000');
  await expect(plot.locator('.idsBarChart-fill')).toHaveCount(3);
  await plot.press('End');
  await plot.press('ArrowLeft');
  await expect(plot).toHaveAttribute('aria-valuetext', /^999일, .*c 999$/);
  const rows = await csv(page);
  expect(rows).toHaveLength(1001);
  expect(rows.at(-1)).toBe('1000일,20,30,1000');
  await page.evaluate(() => window.draw('week'));
  await expect(plot.locator('.idsBarChart-fill')).toHaveCount(21);
  await choose(3);
});

test('limits follow the direction and units of their own axis', sizes, async ({ page }, info) => {
  const plot = await mount(page, info, 'limits');
  await expect(plot).toHaveAccessibleDescription(/적정 10 – 20.*하한 10.*상한 20/);
  await expect(plot.locator('.idsChart-zone')).toHaveCount(1);
  const lines = plot.locator('.idsChart-reference');
  await expect(lines).toHaveCount(2);
  expect(await lines.evaluateAll(els => els.every(el => el.getAttribute('x1') === el.getAttribute('x2')))).toBe(true);
  await page.evaluate(() => window.draw('dual'));
  await expect(plot).toHaveAccessibleDescription(/왼쪽 축.*적정 10 – 20.*오른쪽 축.*하한 10%.*상한 20%/);
  expect(await lines.evaluateAll(els => els.every(el => el.getAttribute('y1') === el.getAttribute('y2')))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
