const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

test('NumberField steps and neighbouring Chip removals keep separate targets', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>section {margin:16px 0} aside {display:flex; margin-top:8px}</style>
    <main></main></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  const bundle = buildSync({
    stdin: {
      resolveDir: resolve(__dirname, '../packages/react'),
      contents: `
        import {createElement as h} from 'react';
        import {createRoot} from 'react-dom/client';
        import {NumberField, Chip} from './dist/index.js';
        window.removed = [];
        createRoot(document.querySelector('main')).render(['sm', 'md', 'lg'].map(size =>
          h('section', {key:size},
            h(NumberField, {size, label:size, defaultValue:'8'}),
            h('aside', null, ['A', 'B'].map(id => h(Chip, {
              size, key:id, closable:true, onClose:() => window.removed.push(size + id),
            }, size + id)))
          )));
      `,
    },
    bundle:true, write:false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.getByRole('spinbutton').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const button = name => page.getByRole('button', {name, exact:true});
  for (const size of ['sm', 'md', 'lg']) {
    const plus = await button(size + ' 증가').boundingBox();
    const minus = await button(size + ' 감소').boundingBox();
    if (!isMobile) {
      expect(plus.x).toBe(minus.x);
      expect(plus.y + plus.height).toBeCloseTo(minus.y, 0);
      continue;
    }
    expect(plus.y).toBe(minus.y);
    expect(minus.x + minus.width).toBeCloseTo(plus.x, 0);
    expect(Math.min(plus.width, minus.width, plus.height, minus.height)).toBeGreaterThanOrEqual(30);
    const field = page.getByRole('spinbutton', {name:size, exact:true});
    for (const [delta, value] of [[2, '9'], [-2, '8'], [2, '9'], [-2, '8']]) {
      await page.touchscreen.tap(plus.x + delta, plus.y + plus.height / 2);
      await expect(field).toHaveValue(value);
    }
    // Hit the enlarged area beyond the 20px remove button, including the side next to the next chip.
    for (const id of ['A', 'B']) {
      const box = await button(size + id + ' 제거').boundingBox();
      for (const delta of [-11, 11]) {
        await page.touchscreen.tap(box.x + box.width / 2 + delta, box.y + box.height / 2);
      }
      expect(await page.evaluate(() => window.removed.splice(0))).toEqual([size + id, size + id]);
    }
  }
});

test('NumberField keeps long values with units readable and keyboard bounds in both stepper layouts', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <main style="display:grid;gap:16px;padding:8px"></main></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  const bundle = buildSync({
    stdin: {
      resolveDir: resolve(__dirname, '../packages/react'),
      contents: `
        import {createElement as h} from 'react';
        import {createRoot} from 'react-dom/client';
        import {NumberField} from './dist/index.js';
        // 240px is the narrowest form column where both layouts keep a grouped 10-digit amount and its unit.
        createRoot(document.querySelector('main')).render([
          ...['sm', 'md', 'lg'].map(size => h('div', {key:size, style:{width:240}},
            h(NumberField, {size, label:size + ' 예산', defaultValue:'1234567890', grouping:true, unit:'원'}))),
          h('div', {key:'bounded', style:{width:240}},
            h(NumberField, {label:'수량', defaultValue:'99', min:'0', max:'100', unit:'개'})),
        ]);
      `,
    },
    bundle:true, write:false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.getByRole('spinbutton').first().waitFor();
  await page.evaluate(() => document.fonts.ready);

  for (const size of ['sm', 'md', 'lg']) {
    const field = page.getByRole('spinbutton', {name:size + ' 예산', exact:true});
    await expect(field).toHaveValue('1,234,567,890');
    const fits = await field.evaluate(input => {
      const control = input.parentElement.getBoundingClientRect();
      const unit = input.parentElement.querySelector('.idsNumberField-unit').getBoundingClientRect();
      return {text:input.scrollWidth <= input.clientWidth, unit:unit.left >= control.left && unit.right <= control.right};
    });
    expect(fits, `${size} 입력값과 단위`).toEqual({text:true, unit:true});
  }

  const quantity = page.getByRole('spinbutton', {name:'수량', exact:true});
  const increase = page.getByRole('button', {name:'수량 증가', exact:true});
  const decrease = page.getByRole('button', {name:'수량 감소', exact:true});
  const [plus, minus] = [await increase.boundingBox(), await decrease.boundingBox()];
  if (isMobile) expect(Math.min(plus.width, plus.height, minus.width, minus.height)).toBeGreaterThanOrEqual(30);
  else expect(plus.x).toBe(minus.x);
  await quantity.focus();
  await page.keyboard.press('ArrowUp');
  await expect(quantity).toHaveValue('100');
  await expect(increase).toBeDisabled();
  await page.keyboard.press('ArrowUp');
  await expect(quantity).toHaveValue('100');
  await page.keyboard.press('PageDown');
  await expect(quantity).toHaveValue('90');
  await expect(increase).toBeEnabled();
  await quantity.fill('5');
  await page.keyboard.press('Enter');
  await page.keyboard.press('PageDown');
  await expect(quantity).toHaveValue('0');
  await expect(decrease).toBeDisabled();
  await page.keyboard.press('ArrowDown');
  await expect(quantity).toHaveValue('0');
});
