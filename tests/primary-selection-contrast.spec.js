const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #60: a custom Primary from the docs site screen settings, previewed live and applied as copied CSS
// next to the public styles.css only, keeps marks, selected dates and selected accents readable.
const packageDirectory = resolve(__dirname, '../packages/react');
const preferences = resolve(__dirname, '../site/preferences.js');
const script = buildSync({
  stdin: { resolveDir: packageDirectory, contents: `
    import {createElement as h} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Checkbox, DatePicker, Segmented, Switch, Tree} from './dist/index.js';
    createRoot(document.getElementById('cases')).render([
      h(Checkbox, {key:'checked', label:'선택', defaultChecked:true}),
      h(Checkbox, {key:'mixed', label:'부분 선택', indeterminate:true}),
      h(Switch, {key:'switch', label:'알림', defaultChecked:true}),
      h(Segmented, {key:'segmented', label:'보기', defaultValue:'list', options:[{value:'list', label:'목록'}, {value:'grid', label:'격자'}]}),
      h(Tree, {key:'tree', label:'메뉴', defaultValue:'a', items:[{value:'a', label:'현재 항목'}, {value:'b', label:'다른 항목'}]}),
      h(DatePicker, {key:'date', label:'마감일', defaultValue:'2026-11-12'}),
    ]);
  ` },
  bundle: true, write: false, logLevel: 'silent',
}).outputFiles[0].text;

const combinations = [['light', '#ffeb3b'], ['dark', '#134674'], ['light', '#767676']];

async function mount(page, theme, css = '') {
  await page.goto('/tests/fixtures/blank.html');
  await page.evaluate(() => localStorage.clear());
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head><style>
    *, *::before, *::after { transition:none !important; }
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    #cases { display:grid; gap:16px; max-width:480px; }
  </style></head><body><main id="cases"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  if (css) await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: script });
  await page.getByRole('button', { name: /달력/ }).click();
  await expect(page.locator('.idsDatePicker-day[aria-pressed="true"]')).toBeVisible();
}

// Reads the drawn colors of every state the issue lists, including the selected date under the pointer.
async function measure(page) {
  const read = (selector, pseudo) => page.locator(selector).first().evaluate((element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    return { color: style.color, background: style.backgroundColor };
  }, pseudo);
  await page.mouse.move(0, 0);
  const result = {
    check: (await read('.idsSelection-input:checked:not(:indeterminate) + .idsSelection-indicator .idsSelection-checkIcon')).color,
    checkFill: (await read('.idsSelection-checkbox .idsSelection-input:checked + .idsSelection-indicator')).background,
    minus: (await read('.idsSelection-input:indeterminate + .idsSelection-indicator .idsSelection-minusIcon')).color,
    minusFill: (await read('.idsSelection-input:indeterminate + .idsSelection-indicator')).background,
    thumb: (await read('.idsSelection-switch .idsSelection-indicator', '::after')).background,
    track: (await read('.idsSelection-switch .idsSelection-indicator')).background,
    segmented: await read('.idsSegmented-item[aria-pressed="true"]'),
    tree: await read('.idsTree-item[aria-current]'),
    date: await read('.idsDatePicker-day[aria-pressed="true"]'),
  };
  await page.locator('.idsDatePicker-day[aria-pressed="true"]').hover();
  result.dateHover = await read('.idsDatePicker-day[aria-pressed="true"]');
  await page.mouse.move(0, 0);
  return result;
}

const channels = value => {
  const numbers = value.match(/-?\d*\.?\d+/g).slice(0, 3).map(Number);
  return value.startsWith('color(') ? numbers.map(number => number * 255) : numbers;
};
function contrast(foreground, background) {
  const luminance = color => channels(color).map(channel => channel / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  const [high, low] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

for (const [theme, primary] of combinations) {
  test(`${theme} Primary ${primary} keeps selection readable in the live preview and the copied CSS`, async ({ page }) => {
    await mount(page, theme);
    const packageDefault = await measure(page);
    await page.addScriptTag({ path: preferences });
    const cssText = await page.evaluate(([theme, primary]) => {
      window.IdenfluPreferences.set({ colors: { [theme]: { '--ids-primary': primary } } });
      return window.IdenfluPreferences.cssText();
    }, [theme, primary]);
    const live = await measure(page);
    const label = `${theme} ${primary}`;
    expect(contrast(live.check, live.checkFill), `${label} check mark`).toBeGreaterThanOrEqual(3);
    expect(contrast(live.minus, live.minusFill), `${label} minus mark`).toBeGreaterThanOrEqual(3);
    expect(contrast(live.thumb, live.track), `${label} switch thumb`).toBeGreaterThanOrEqual(3);
    for (const name of ['date', 'dateHover', 'segmented', 'tree']) {
      expect(contrast(live[name].color, live[name].background), `${label} ${name}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(live.dateHover.background, `${label} the selected date changes under the pointer`).not.toBe(live.date.background);

    // Reset restores the package palette on the same page.
    await page.evaluate(() => window.IdenfluPreferences.reset());
    expect(await measure(page)).toEqual(packageDefault);

    // The copied CSS alone reproduces the live preview.
    await mount(page, theme, cssText);
    expect(await measure(page)).toEqual(live);

    // Keyboard focus on the selected date stays separate from its fill.
    const day = page.locator('.idsDatePicker-day[aria-pressed="true"]');
    await day.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(day).toBeFocused();
    await expect(day).toHaveCSS('outline-style', 'solid');
  });
}
