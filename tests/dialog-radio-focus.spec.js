const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// A standalone app with only the public package: an opener and a Dialog or Drawer
// holding one button and a group of three radios at its start or end.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, Dialog, DialogContent, Drawer, DrawerContent, Radio} from './dist/index.js';
      function Case({kind, place, checked, disabled}) {
        const [open, setOpen] = useState(false);
        const [value, setValue] = useState(checked == null ? '' : String(checked));
        const Root = kind === 'drawer' ? Drawer : Dialog, Content = kind === 'drawer' ? DrawerContent : DialogContent;
        const radios = [0, 1, 2].map(index => h(Radio, {
          key:index, name:'option', value:String(index), label:'옵션 ' + (index + 1),
          checked:value === String(index), disabled:disabled.includes(index), onChange:() => setValue(String(index)),
        }));
        const action = h(Button, {key:'action'}, '확인');
        return h('main', null,
          h(Button, {onClick:() => setOpen(true)}, '열기'),
          h(Root, {open, onOpenChange:setOpen, 'aria-label':'설정'},
            h(Content, null, place === 'start' ? [...radios, action] : [action, ...radios])));
      }
      const root = createRoot(document.getElementById('fixture'));
      window.renderCase = options => root.render(h(Case, {key:JSON.stringify(options), ...options}));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function open(page, options) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body><div id="fixture"></div></body></html>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await page.evaluate(options => window.renderCase(options), options);
  const opener = page.getByRole('button', {name:'열기', exact:true});
  await opener.click();
  const modal = page.getByRole('dialog', {name:'설정', exact:true});
  await expect(modal).toBeVisible();
  return {opener, modal, action:modal.getByRole('button', {name:'확인', exact:true}), radio:index => modal.getByRole('radio', {name:`옵션 ${index + 1}`, exact:true})};
}
const focusInside = (page, modal) => expect.poll(() => modal.evaluate(element => document.hasFocus() && element.contains(document.activeElement))).toBe(true);

for (const kind of ['dialog', 'drawer']) {
  test(`${kind}: Tab and Shift+Tab cycle inside the modal with the radio group at either end`, {tag:'@mobile'}, async ({page}) => {
    for (const [place, checked, disabled, forward, backward] of [
      ['end', null, [], 0, 2], ['end', 0, [], 0, 0], ['end', 2, [], 2, 2], ['end', null, [0], 1, 2],
      ['start', null, [], 0, 2], ['start', 0, [], 0, 0], ['start', 2, [], 2, 2], ['start', null, [2], 0, 1],
    ]) {
      const label = `${place}, checked ${checked}, disabled ${disabled}`;
      const {modal, action, radio} = await open(page, {kind, place, checked, disabled});
      await action.focus();
      // From the button, Tab and Shift+Tab reach the group's entry on either side.
      await page.keyboard.press('Tab');
      await expect(radio(forward), label).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(action, label).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(radio(backward), label).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(action, label).toBeFocused();
      await focusInside(page, modal);
    }
  });

  test(`${kind}: arrow keys move the radio stop, and Escape returns focus to the opener`, async ({page}) => {
    const {opener, modal, action, radio} = await open(page, {kind, place:'end', checked:0, disabled:[]});
    await action.focus();
    await page.keyboard.press('Tab');
    await expect(radio(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(radio(1)).toBeFocused();
    await expect(radio(1)).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(action).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(radio(1)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(action).toBeFocused();
    await focusInside(page, modal);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(opener).toBeFocused();
  });
}
