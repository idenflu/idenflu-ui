const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #348: a primary action beside a menu of related actions, drawn as one control.
const variants = ['default', 'soft', 'outline'];
const sizes = ['sm', 'md', 'lg'];
const longLabel = '검토 요청을 보내고 다음 문서 계속 작성';

const bundle = buildSync({
  stdin: {
    resolveDir: resolve(__dirname, '../packages/react'),
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {SplitButton, DropdownMenuItem, TextField, ButtonGroup} from './dist/index.js';
      const items = () => [
        h(DropdownMenuItem, {key:'continue', value:'continue'}, '저장 후 계속 등록'),
        h(DropdownMenuItem, {key:'copy', value:'copy', disabled:true}, '사본으로 저장'),
      ];
      window.log = [];
      function Form() {
        const [pending, setPending] = useState(false);
        return h('form', {id:'form', onSubmit:event => { event.preventDefault(); window.log.push('submit'); }},
          h(TextField, {label:'이름', defaultValue:'프로젝트'}),
          h(SplitButton, {type:'submit', loading:pending, menu:items(), onClick:() => window.log.push('click'),
            onSelect:value => { window.log.push(value); setPending(true); window.finish = () => setPending(false); }}, '저장'));
      }
      function App() {
        return h('main', null,
          ...[].concat(...${JSON.stringify(variants)}.map(variant => ${JSON.stringify(sizes)}.map(size =>
            h('div', {key:variant + size, 'data-case':variant + ' ' + size}, h(SplitButton, {variant, size, menu:items()}, '저장'))))),
          h('div', {key:'narrow', 'data-case':'narrow', style:{width:240}}, h(SplitButton, {fullWidth:true, menu:items()}, ${JSON.stringify(longLabel)})),
          h('div', {key:'group', 'data-case':'group'}, h(ButtonGroup, {size:'lg', 'aria-label':'작업 묶음'}, h(SplitButton, {size:'sm', menu:items()}, '저장'))),
          h('div', {key:'disabled', 'data-case':'disabled'}, h(SplitButton, {disabled:true, menu:items()}, '비활성')),
          h(Form, {key:'form'}),
          h('button', {key:'after', type:'button'}, '다음'));
      }
      createRoot(document.querySelector('#app')).render(h(App));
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
      main { display:flex; flex-direction:column; align-items:flex-start; gap:12px; padding:16px; }
      #form { display:flex; flex-direction:column; gap:12px; align-items:flex-start; }
    </style>
    <div id="app"></div></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: bundle });
  await page.locator('#form').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return theme;
}

const parts = scope => ({
  root: scope.locator('.idsSplitButton-root'),
  action: scope.locator('.idsSplitButton-action'),
  trigger: scope.locator('.idsSplitButton-trigger'),
});

/** Both buttons share a top and a height and meet without a gap. */
async function joined(scope, label) {
  const { action, trigger } = parts(scope);
  const [a, t] = [await action.boundingBox(), await trigger.boundingBox()];
  expect(Math.abs(a.y - t.y), `${label} top`).toBeLessThan(0.6);
  expect(Math.abs(a.height - t.height), `${label} height`).toBeLessThan(0.6);
  const gap = t.x - (a.x + a.width);
  expect(gap, `${label} gap`).toBeGreaterThanOrEqual(-1.1);
  expect(gap, `${label} gap`).toBeLessThan(0.6);
  return { a, t };
}

const look = locator => locator.evaluate(element => {
  const style = getComputedStyle(element);
  return {
    shadow: style.boxShadow, outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
    divider: parseFloat(style.borderInlineStartWidth), dividerColor: style.borderInlineStartColor,
    background: style.backgroundColor,
  };
});

async function fits(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${label} horizontal overflow`).toBeLessThanOrEqual(0);
}

test('SplitButton keeps one height, a visible divider and focus rings in every variant and width @theme @mobile', async ({ page }, testInfo) => {
  const theme = await mount(page, testInfo);
  const cases = variants.flatMap(variant => sizes.map(size => `${variant} ${size}`)).concat('narrow', 'group', 'disabled');
  for (const name of cases) await joined(page.locator(`[data-case="${name}"]`), `${theme} ${name}`);
  await fits(page, theme);

  // The group sets the size of both buttons.
  const grouped = await joined(page.locator('[data-case="group"]'), 'group');
  const large = await joined(page.locator('[data-case="default lg"]'), 'lg');
  expect(Math.abs(grouped.a.height - large.a.height)).toBeLessThan(0.6);

  // A long label wraps inside its container and the menu button keeps its width.
  const narrow = page.locator('[data-case="narrow"]');
  const wrapped = await joined(narrow, 'narrow');
  expect(wrapped.a.height).toBeGreaterThan(large.a.height);
  expect(wrapped.t.x + wrapped.t.width).toBeLessThanOrEqual((await narrow.boundingBox()).x + 240.5);
  const medium = await joined(page.locator('[data-case="default md"]'), 'md');
  expect(Math.abs(wrapped.t.width - medium.t.width)).toBeLessThan(0.6);

  for (const variant of variants) {
    const { action, trigger } = parts(page.locator(`[data-case="${variant} md"]`));
    const rest = { action: await look(action), trigger: await look(trigger) };
    // Filled variants draw a divider; the outline variant shares its border.
    if (variant !== 'outline') {
      expect(rest.trigger.divider, `${theme} ${variant} divider`).toBe(1);
      expect(rest.trigger.dividerColor, `${theme} ${variant} divider`).not.toBe(rest.trigger.background);
    } else expect(rest.trigger.shadow).not.toBe('none');

    await action.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(action).toBeFocused();
    expect(await look(action), `${theme} ${variant} action ring`).not.toEqual(rest.action);
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    expect(await look(trigger), `${theme} ${variant} trigger ring`).not.toEqual(rest.trigger);
  }

  // Forced colors keep both edges and the focus outline.
  await page.emulateMedia({ forcedColors: 'active' });
  for (const variant of variants) {
    const scope = page.locator(`[data-case="${variant} md"]`);
    await joined(scope, `forced ${variant}`);
    const { action, trigger } = parts(scope);
    for (const button of [action, trigger]) await expect(button).toHaveCSS('outline-style', 'solid');
    await action.focus();
    await page.keyboard.press('Tab');
    await expect(trigger).toHaveCSS('outline-width', /^(?!1px)/);
  }
  await page.emulateMedia({ forcedColors: 'none' });

  // The menu opens inside the screen, and opening or closing it submits nothing.
  const form = page.locator('#form');
  const { action, trigger } = parts(form);
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = form.getByRole('menu');
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await expect(menu.getByRole('menuitem', { name: '저장 후 계속 등록' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => window.log)).toEqual([]);

  // A pending request locks both buttons and gives the focus back to the menu button.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(action).toBeDisabled();
  await expect(trigger).toBeDisabled();
  expect(await page.evaluate(() => window.log)).toEqual(['continue']);
  await joined(form, 'pending');
  await page.evaluate(() => window.finish());
  await expect(trigger).toBeEnabled();
  await expect(trigger).toBeFocused();

  // Enlarged text keeps the two buttons together and inside the screen.
  await page.addStyleTag({ content: 'html { font-size:200%; }' });
  for (const name of cases) await joined(page.locator(`[data-case="${name}"]`), `200% ${name}`);
  await fits(page, '200%');
});
