const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #350: a HEX field with a popup of suggested and recent colors.
const bundle = buildSync({
  stdin: {
    resolveDir: resolve(__dirname, '../packages/react'),
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {ColorPicker, TextField} from './dist/index.js';
      const palette = [
        {value:'#1f6feb', label:'파랑'}, {value:'#0f766e', label:'청록'}, {value:'#15803d', label:'초록'},
        {value:'#b45309', label:'호박'}, {value:'#b91c1c', label:'빨강'}, {value:'#7c3aed', label:'보라'},
      ];
      const recent = ['#336699', '#11223380', '#ffffff', '#000000'];
      window.log = [];
      createRoot(document.querySelector('#app')).render(h('main', null,
        h('form', {id:'form', onSubmit:event => { event.preventDefault(); window.log.push('submit'); }},
          h(ColorPicker, {label:'분류 색', name:'color', palette, defaultValue:'#1f6feb', defaultRecentColors:recent,
            onValueChange:value => window.log.push(value)}),
          h(TextField, {label:'이름'})),
        h('div', {id:'alpha'}, h(ColorPicker, {label:'강조 색', alpha:true, defaultValue:'#0f766e80', defaultRecentColors:recent})),
        h('div', {id:'empty'}, h(ColorPicker, {label:'빈 색'}))));
    `,
  },
  bundle: true, write: false,
}).outputFiles[0].text;

async function mount(page, testInfo) {
  const theme = testInfo.project.use.colorScheme ?? 'light';
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      *, *::before, *::after { transition:none !important; }
      body { margin:0; background:var(--ids-canvas); }
      main { display:flex; flex-direction:column; gap:16px; padding:16px; max-width:360px; }
      #form { display:flex; flex-direction:column; gap:16px; }
    </style>
    <div id="app"></div></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: bundle });
  await page.locator('#form').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return theme;
}

const swatchColor = scope => scope.locator('.idsColorPicker-preview .idsColorPicker-color')
  .evaluate(element => getComputedStyle(element).backgroundColor);

/** The open popup stays inside the screen and none of its rows is clipped sideways. */
async function fits(page, popup, label) {
  const box = await popup.boundingBox();
  expect(box.x, `${label} left`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${label} right`).toBeLessThanOrEqual(page.viewportSize().width + 0.5);
  const clipped = await popup.evaluate(element => [element, ...element.querySelectorAll('.idsColorPicker-option, .idsColorPicker-name, .idsColorPicker-current')]
    .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className + ' ' + node.textContent));
  expect(clipped, `${label} clipped`).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${label} page overflow`).toBeLessThanOrEqual(0);
}

test('ColorPicker palette fits the screen and keeps swatches, focus and errors visible @theme @mobile', async ({ page }, testInfo) => {
  const theme = await mount(page, testInfo);
  const form = page.locator('#form');
  const input = form.getByRole('textbox', { name: '분류 색' });
  const trigger = form.getByRole('button', { name: '분류 색 색상 목록 열기' });
  expect(await swatchColor(form)).toBe('rgb(31, 111, 235)');

  // Keyboard: open, move into the popup, pick a color and return to the field.
  await trigger.focus();
  await page.keyboard.press('Enter');
  const popup = form.getByRole('dialog');
  await expect(popup).toBeVisible();
  await fits(page, popup, theme);
  const selected = popup.getByRole('button', { name: '파랑 #1f6feb' });
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  await expect(selected.locator('.idsColorPicker-check')).toBeVisible();
  const teal = popup.getByRole('button', { name: '청록 #0f766e' });
  await page.keyboard.press('Tab');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(teal).toBeFocused();
  await expect(teal).toHaveCSS('outline-style', 'solid');
  await expect(selected).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Enter');
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue('#0f766e');
  expect(await swatchColor(form)).toBe('rgb(15, 118, 110)');

  // A wrong code keeps the last color and explains itself in words.
  await input.fill('#12345');
  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  const error = form.locator('.idsField-error');
  await expect(error).toBeVisible();
  await expect(error).toContainText('#RRGGBB');
  expect(await swatchColor(form)).toBe('rgb(15, 118, 110)');
  await input.press('Escape');
  await expect(input).toHaveValue('#0f766e');
  await expect(error).toBeHidden();
  expect(await page.evaluate(() => window.log)).toEqual(['#0f766e']);

  // Forced colors keep the colors themselves and the selection mark.
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await swatchColor(form)).toBe('rgb(15, 118, 110)');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(teal.locator('.idsColorPicker-check')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(teal).toBeFocused();
  await expect(teal).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ forcedColors: 'none' });

  // The empty preview is told apart from a color.
  const empty = page.locator('#empty .idsColorPicker-swatch').first();
  await expect(empty).toHaveAttribute('data-empty', 'true');
  await expect(empty).toHaveCSS('background-image', /linear-gradient/);

  // Alpha: the slider and the eight-digit value stay reachable.
  const alpha = page.locator('#alpha');
  await alpha.getByRole('button', { name: '강조 색 색상 목록 열기' }).click();
  const alphaPopup = alpha.getByRole('dialog');
  await fits(page, alphaPopup, 'alpha');
  // Two columns fit a 320px screen, also with eight-digit codes and the selection mark.
  const recentOptions = alphaPopup.getByRole('group', { name: '최근 사용 색' }).getByRole('button');
  await recentOptions.filter({ hasText: '#112233' }).click();
  const [first, second] = [await recentOptions.nth(0).boundingBox(), await recentOptions.nth(1).boundingBox()];
  expect(Math.abs(first.y - second.y)).toBeLessThan(0.6);
  await fits(page, alphaPopup, 'alpha recent selected');
  await recentOptions.filter({ hasText: '#336699' }).click();
  const slider = alphaPopup.getByRole('slider');
  await slider.focus();
  await slider.press('End');
  await expect(alpha.getByRole('textbox', { name: '강조 색' })).toHaveValue('#336699ff');
  await slider.press('Home');
  await expect(alpha.getByRole('textbox', { name: '강조 색' })).toHaveValue('#33669900');
  await slider.press('Escape');
  await expect(alphaPopup).toBeHidden();

  // Enlarged text drops to fewer columns instead of clipping names or codes.
  await page.addStyleTag({ content: 'html { font-size:200%; }' });
  await trigger.click();
  await fits(page, popup, '200%');
});
