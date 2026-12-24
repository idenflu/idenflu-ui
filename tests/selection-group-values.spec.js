const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #74: with only the public package and styles.css, a CheckboxGroup that owns the selection
// never checks items together when they have no value, and the console tells the developer why.
// Items with unique values keep the click, Space, FormData and reset behavior of #43.
const script = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
    import {createElement as h} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Button, Checkbox, CheckboxGroup, Switch} from './dist/index.js';
    window.changes = {missing: [], valid: []};
    function App() {
      return h('main', null, h('h1', null, '선택 묶음 값'),
        h(CheckboxGroup, {label:'채널', onValueChange: next => window.changes.missing.push(next)},
          h(Checkbox, {label:'이메일'}),
          h(Checkbox, {label:'문자'})),
        h('form', {id:'channels'},
          h(CheckboxGroup, {label:'알림 채널', name:'channels', defaultValue:['push'], onValueChange: next => window.changes.valid.push(next)},
            h(Checkbox, {label:'이메일', value:'email'}),
            h(Checkbox, {label:'문자', value:'sms'}),
            h(Switch, {label:'푸시', value:'push'})),
          h(Button, {type:'reset', variant:'outline'}, '되돌리기')));
    }
    createRoot(document.getElementById('root')).render(h(App));
  ` },
  bundle: true, write: false, logLevel: 'silent',
}).outputFiles[0].text;

async function mount(page) {
  const errors = [];
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>선택 묶음 값</title><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    main, form { display:grid; gap:24px; max-width:640px; }
    form > button { justify-self:start; }
  </style></head><body><div id="root"></div></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('group', { name: '알림 채널', exact: true })).toBeVisible();
  return {
    errors,
    missing: page.getByRole('group', { name: '채널', exact: true }),
    valid: page.getByRole('group', { name: '알림 채널', exact: true }),
  };
}
const isReport = text => text.startsWith('CheckboxGroup');

test('duplicate initial values keep only the first item selected after mounting', async ({ page }) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<form id="duplicate"></form>');
  const fixture = buildSync({
    stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Radio, RadioGroup, Checkbox, CheckboxGroup, Switch} from './dist/index.js';
      createRoot(document.querySelector('form')).render(h('div', null,
        h(RadioGroup, {label:'주기', name:'period', defaultValue:'daily'},
          h(Radio, {label:'매일',value:'daily'}), h(Radio, {label:'아침', value:'daily'}), h(Radio, {label:'매주',value:'weekly'})),
        h(CheckboxGroup, {label:'채널', name:'channel', defaultValue:['push']},
          h(Checkbox, {label:'푸시',value:'push'}), h(Switch, {label:'알림',value:'push'}))));
    ` },
    bundle: true, write: false, logLevel: 'silent',
  }).outputFiles[0].text;
  await page.addScriptTag({content: fixture});
  const values = () => page.locator('form').evaluate(form => [...new FormData(form)]);
  await expect(page.getByLabel('매일')).toBeChecked({timeout:1500});
  await expect(page.getByLabel('푸시')).toBeChecked();
  expect(await values()).toEqual([['period','daily'], ['channel','push']]);
  await page.getByLabel('매주').check();
  expect(await values()).toEqual([['period','weekly'], ['channel','push']]);
});

test('items without a value check only the pressed item and the console names the cause', {tag:'@mobile'}, async ({ page }) => {
  const { errors, missing } = await mount(page);
  const email = missing.getByRole('checkbox', { name: '이메일', exact: true });
  const sms = missing.getByRole('checkbox', { name: '문자', exact: true });
  await missing.getByText('이메일', { exact: true }).click();
  await expect(email).toBeChecked();
  await expect(sms).not.toBeChecked();
  await sms.focus();
  await page.keyboard.press('Space');
  await expect(sms).toBeChecked();
  await expect(email).toBeChecked();
  await page.keyboard.press('Space');
  await expect(sms).not.toBeChecked();
  await expect(email).toBeChecked();
  expect(await page.evaluate(() => window.changes.missing)).toEqual([]);
  // The items keep the native checkbox value instead of a generated one.
  await expect(email).not.toHaveAttribute('value');

  await expect.poll(() => errors.filter(isReport).length).toBe(1);
  const [report] = errors.filter(isReport);
  expect(report).toContain('CheckboxGroup "채널"');
  expect(report).toContain('항목마다 고유한 value가 필요합니다');
  expect(report).toContain('value가 없는 항목 2개');
  expect(errors.filter(text => !isReport(text))).toEqual([]);
});

test('unique Checkbox and Switch values toggle by click and Space, submit and reset', async ({ page }) => {
  const { errors, valid } = await mount(page);
  const email = valid.getByRole('checkbox', { name: '이메일', exact: true });
  const push = valid.getByRole('switch', { name: '푸시', exact: true });
  const values = () => page.locator('#channels').evaluate(form => new FormData(form).getAll('channels'));
  await expect(push).toBeChecked();
  await valid.getByText('이메일', { exact: true }).click();
  await push.focus();
  await page.keyboard.press('Space');
  await expect(email).toBeChecked();
  await expect(push).not.toBeChecked();
  await expect(valid.getByRole('checkbox', { name: '문자', exact: true })).not.toBeChecked();
  expect(await page.evaluate(() => window.changes.valid)).toEqual([['push', 'email'], ['email']]);
  expect(await values()).toEqual(['email']);

  await page.getByRole('button', { name: '되돌리기', exact: true }).click();
  await expect(push).toBeChecked();
  await expect(email).not.toBeChecked();
  expect(await values()).toEqual(['push']);
  expect(await page.evaluate(() => window.changes.valid)).toHaveLength(2);
  // Only the group with missing values on the same page reports; this one stays quiet.
  await expect.poll(() => errors.filter(isReport).length).toBe(1);
  expect(errors.filter(text => text.includes('"알림 채널"'))).toEqual([]);
  expect(errors.filter(text => !isReport(text))).toEqual([]);
});
