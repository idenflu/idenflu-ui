const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// A standalone save form with only the public package. The request settles when
// the test calls window.settle(ok), so each step is observed while loading.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, TextField} from './dist/index.js';
      function Save() {
        const [loading, setLoading] = useState(false);
        const [shown, setShown] = useState(true);
        const [result, setResult] = useState('');
        const [saves, setSaves] = useState(0);
        window.settle = ok => { setLoading(false); setResult(ok ? '저장했습니다.' : '저장하지 못했습니다.'); };
        window.hideButton = () => setShown(false);
        return h('form', {onSubmit:event => { event.preventDefault(); setSaves(count => count + 1); setLoading(true); setResult(''); }},
          h(TextField, {label:'메모'}),
          shown && h(Button, {type:'submit', loading}, '저장하기'),
          h(Button, {variant:'outline', color:'secondary'}, '취소'),
          h('p', {role:'status'}, result),
          h('output', {'aria-label':'저장 횟수'}, String(saves)));
      }
      createRoot(document.getElementById('fixture')).render(h(Save));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, theme = 'light') {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head></head><body><div id="fixture"></div></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  const save = page.getByRole('button', {name:'저장하기', exact:true});
  await expect(save).toBeVisible();
  return {
    save,
    memo:page.getByRole('textbox', {name:'메모', exact:true}),
    cancel:page.getByRole('button', {name:'취소', exact:true}),
  };
}
const settle = (page, ok) => page.evaluate(ok => window.settle(ok), ok);

test('Enter and Space keep keyboard focus on the button after success and failure', async ({page}) => {
  const {save} = await mount(page);
  for (const [key, ok] of [['Enter', true], ['Space', false]]) {
    await save.focus();
    await page.keyboard.press(key);
    await expect(save).toBeDisabled();
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).toHaveAccessibleName('저장하기');
    await settle(page, ok);
    await expect(save).toBeEnabled();
    await expect(save).toBeFocused();
    expect(await page.evaluate(() => document.hasFocus())).toBe(true);
  }
});

test('loading blocks duplicate submission, and focus stays where the user moved it', async ({page}) => {
  const {save, memo, cancel} = await mount(page);
  const saves = page.locator('output');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toBeDisabled();
  // Neither a repeated click nor implicit submission from the field starts another save.
  await save.click({force:true});
  await memo.press('Enter');
  await expect(saves).toHaveText('1');
  await cancel.focus();
  await settle(page, false);
  await expect(save).toBeEnabled();
  await expect(cancel).toBeFocused();

  await save.focus();
  await page.keyboard.press('Enter');
  await page.mouse.click(5, 5);
  await settle(page, true);
  await expect(save).toBeEnabled();
  await expect(save).not.toBeFocused();

  await save.focus();
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.hideButton());
  await settle(page, true);
  await expect(save).toHaveCount(0);
  await expect(page.locator(':focus')).toHaveCount(0);
});

test('Button background and text colors transition for 120ms and settle on the final hover, pressed and focus styles', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  const {save, cancel} = await mount(page, theme);
  expect(await page.evaluate(() => CSS.supports('transition', 'background-color 120ms ease-in-out, color 120ms ease-in-out'))).toBe(true);
  await expect(save).toHaveCSS('transition-property', 'background-color, color');
  await expect(save).toHaveCSS('transition-duration', '0.12s, 0.12s');
  const settled = locator => locator.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
    const style = getComputedStyle(element);
    return {background:style.backgroundColor, color:style.color};
  });
  // The settled value equals the same state with transitions turned off.
  const final = locator => locator.evaluate(element => {
    element.style.transition = 'none';
    const style = getComputedStyle(element);
    const value = {background:style.backgroundColor, color:style.color};
    element.style.transition = '';
    return value;
  });
  for (const button of [save, cancel]) {
    await page.mouse.move(0, 0);
    const rest = await settled(button);
    await button.hover();
    const hover = await settled(button);
    expect(hover).toEqual(await final(button));
    expect(hover.background).not.toBe(rest.background);
    await page.mouse.down();
    const pressed = await settled(button);
    expect(pressed).toEqual(await final(button));
    expect(pressed.background).not.toBe(hover.background);
    // Release away from the button so the save does not start.
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  await page.mouse.move(0, 0);
  await save.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(save).toBeFocused();
  await expect(save).not.toHaveCSS('box-shadow', 'none');

  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(save).toHaveCSS('transition-duration', '0s');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(save).toHaveCSS('transition-duration', '0.12s, 0.12s');
});
