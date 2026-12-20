const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #59: a focused step button that reaches a bound disables itself. Keyboard focus moves to
// the same input instead of the body, so arrow keys and Tab continue from the field. Only
// the public package and styles.css are loaded.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, NumberField} from './dist/index.js';
      window.changes = {};
      const record = name => value => { (window.changes[name] ??= []).push(value); };
      function Controlled({label, delay = 0}) {
        const [value, setValue] = useState('2');
        return h(NumberField, {label, value, min:'0', max:'3', onValueChange:next => {
          record(label)(next);
          if (delay) setTimeout(() => setValue(next), delay); else setValue(next);
        }});
      }
      function App() {
        return h('main', {style:{display:'grid', gap:16, padding:16, maxWidth:320}},
          h(Button, {variant:'outline'}, '이전 항목'),
          h(NumberField, {label:'좌석', defaultValue:'4', min:'0', max:'5', unit:'석', onValueChange:record('좌석')}),
          h(NumberField, {label:'대기', defaultValue:'1', min:'0', max:'5', onValueChange:record('대기')}),
          h(Controlled, {label:'인원'}),
          h(Controlled, {label:'지연 인원', delay:1000}),
          h(NumberField, {label:'고정', defaultValue:'5', min:'0', max:'5', readOnly:true}),
          h(Button, {variant:'outline'}, '다음 항목'));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body style="margin:0"><div id="fixture"></div></body></html>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('spinbutton', {name:'좌석', exact:true})).toBeVisible();
}
const field = (page, name) => ({
  input:page.getByRole('spinbutton', {name, exact:true}),
  increase:page.getByRole('button', {name:`${name} 증가`, exact:true}),
  decrease:page.getByRole('button', {name:`${name} 감소`, exact:true}),
});
const changes = (page, name) => page.evaluate(name => window.changes[name] ?? [], name);
// Leaving an input commits its value, so the record restarts just before the measured key.
const resetChanges = (page, name) => page.evaluate(name => { window.changes[name] = []; }, name);
// The field group draws the focus ring around its focused input.
const ring = input => input.locator('xpath=..').evaluate(group => getComputedStyle(group, '::after').boxShadow);

test('Enter and Space at the maximum move focus to the input and change the value once', async ({page}) => {
  await mount(page);
  const seats = field(page, '좌석');
  for (const key of ['Space', 'Enter']) {
    await seats.input.focus();
    await page.keyboard.press('Tab');
    await expect(seats.increase).toBeFocused();
    await resetChanges(page, '좌석');
    await page.keyboard.press(key);
    await expect(seats.input).toHaveValue('5');
    await expect(seats.increase).toBeDisabled();
    await expect(seats.input, key).toBeFocused();
    await expect.poll(() => ring(seats.input), key).not.toBe('none');
    expect(await changes(page, '좌석'), `${key} changes the value once`).toEqual(['5']);
    // The opposite arrow key continues from the field.
    await page.keyboard.press('ArrowDown');
    await expect(seats.input).toHaveValue('4');
    await expect(seats.input).toBeFocused();
    expect(await changes(page, '좌석'), key).toEqual(['5', '4']);
  }

  // Tab and Shift+Tab continue from the input after the button disabled itself.
  await seats.input.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(seats.input).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(seats.decrease).toBeFocused();
  await seats.input.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', {name:'이전 항목', exact:true})).toBeFocused();
});

test('the minimum moves focus to the input only on the step that disables the button', async ({page}) => {
  await mount(page);
  const wait = field(page, '대기');
  await wait.input.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(wait.decrease).toBeFocused();
  await resetChanges(page, '대기');
  await page.keyboard.press('Space');
  await expect(wait.input).toHaveValue('0');
  await expect(wait.decrease).toBeDisabled();
  await expect(wait.input).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(wait.input).toHaveValue('1');
  expect(await changes(page, '대기')).toEqual(['0', '1']);

  // A step that does not reach the bound keeps focus on its button.
  await page.keyboard.press('Tab');
  await expect(wait.increase).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(wait.input).toHaveValue('2');
  await expect(wait.increase).toBeFocused();
});

test('controlled values move focus when the bound arrives, and focus moved elsewhere stays', async ({page}) => {
  await mount(page);
  const people = field(page, '인원');
  await people.input.focus();
  await page.keyboard.press('Tab');
  await expect(people.increase).toBeFocused();
  await resetChanges(page, '인원');
  await page.keyboard.press('Space');
  await expect(people.input).toHaveValue('3');
  await expect(people.increase).toBeDisabled();
  await expect(people.input).toBeFocused();
  expect(await changes(page, '인원')).toEqual(['3']);

  // The owner applies the value a second later; the user has already moved on with Tab.
  const delayed = field(page, '지연 인원');
  await delayed.input.focus();
  await page.keyboard.press('Tab');
  await expect(delayed.increase).toBeFocused();
  await resetChanges(page, '지연 인원');
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(delayed.decrease).toBeFocused();
  expect(await delayed.input.inputValue(), 'focus moved before the owner applied the value').toBe('2');
  await expect(delayed.input).toHaveValue('3');
  await expect(delayed.increase).toBeDisabled();
  await expect(delayed.decrease).toBeFocused();
  expect(await changes(page, '지연 인원')).toEqual(['3']);
});

test('pointer steps leave focus where it was, and read-only fields hide their disabled steps', async ({page}) => {
  await mount(page);
  const seats = field(page, '좌석');
  await page.mouse.click(300, 4);
  await expect(page.locator(':focus')).toHaveCount(0);
  await seats.increase.click();
  await expect(seats.input).toHaveValue('5');
  await expect(seats.increase).toBeDisabled();
  await expect(page.locator(':focus')).toHaveCount(0);

  await seats.decrease.click();
  await seats.input.focus();
  await seats.increase.click();
  await expect(seats.input).toHaveValue('5');
  await expect(seats.input).toBeFocused();
  expect(await changes(page, '좌석')).toEqual(['5', '4', '5']);

  // #75: read-only steps stay disabled and are not drawn, so they leave the accessibility tree.
  const fixed = field(page, '고정');
  const fixedSteps = fixed.input.locator('xpath=..').locator('.idsNumberField-step');
  await expect(fixedSteps).toHaveCount(2);
  for (const step of await fixedSteps.all()) {
    await expect(step).toBeDisabled();
    await expect(step).toBeHidden();
  }
  await expect(fixed.increase).toHaveCount(0);
  await expect(fixed.decrease).toHaveCount(0);
  await fixed.input.focus();
  await page.keyboard.press('ArrowDown');
  await expect(fixed.input).toHaveValue('5');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', {name:'다음 항목', exact:true})).toBeFocused();
});
