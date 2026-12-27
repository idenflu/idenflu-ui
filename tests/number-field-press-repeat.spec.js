const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #253: a held step button repeats, and its release adds no step. Only the public package and
// styles.css are loaded. The page clock is paused, so every repeat is advanced by the test.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, Suspense, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {NumberField} from './dist/index.js';
      window.changes = {};
      const record = name => value => { (window.changes[name] ??= []).push(value); };
      const never = new Promise(() => {});
      function Suspend({when}) { if (when) throw never; return null; }
      function Controlled({label, accept}) {
        const [value, setValue] = useState('5');
        return h(NumberField, {label, value, onValueChange:next => { record(label)(next); if (accept) setValue(next); }});
      }
      function App() {
        const [mode, setMode] = useState('');
        window.setMode = setMode;
        return h('main', {style:{display:'grid', gap:16, padding:16, maxWidth:320, minHeight:2000, alignContent:'start'}},
          h(Suspense, {fallback:'불러오는 중'},
            mode === 'gone' ? null : h(NumberField, {label:'수량', defaultValue:'5', min:'0', max:'100', unit:'개',
              disabled:mode === 'disabled', readOnly:mode === 'readOnly', onValueChange:record('수량')}),
            h(Suspend, {when:mode === 'suspended'})),
          h(NumberField, {label:'좌석', defaultValue:'5', min:'2', max:'8', onValueChange:record('좌석')}),
          h(Controlled, {label:'인원', accept:true}),
          h(Controlled, {label:'거절', accept:false}));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page) {
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><div id="fixture"></div></body></html>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('spinbutton', {name:'수량', exact:true})).toBeVisible();
  await page.clock.pauseAt(new Date('2026-01-01T01:00:00Z'));
}
const field = (page, name) => ({
  input:page.getByRole('spinbutton', {name, exact:true}),
  increase:page.getByRole('button', {name:`${name} 증가`, exact:true}),
  decrease:page.getByRole('button', {name:`${name} 감소`, exact:true}),
});
const changes = (page, name) => page.evaluate(name => window.changes[name] ?? [], name);
async function center(locator) {
  const box = await locator.boundingBox();
  return {x:box.x + box.width / 2, y:box.y + box.height / 2};
}
async function hold(page, locator, options) {
  const point = await center(locator);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down(options);
  return point;
}

test('a short mouse press steps once, and a held button repeats without a step on release', async ({page}) => {
  await mount(page);
  const amount = field(page, '수량');
  await amount.input.focus();

  await hold(page, amount.increase);
  await page.clock.runFor(399);
  expect(await changes(page, '수량')).toEqual([]);
  await page.mouse.up();
  await page.clock.runFor(1000);
  expect(await changes(page, '수량')).toEqual(['6']);

  await hold(page, amount.increase);
  await page.clock.runFor(400);
  expect(await changes(page, '수량')).toEqual(['6', '7']);
  await page.clock.runFor(240);
  expect(await changes(page, '수량')).toEqual(['6', '7', '8', '9']);
  await page.mouse.up();
  await page.clock.runFor(1000);
  expect(await changes(page, '수량')).toEqual(['6', '7', '8', '9']);
  await expect(amount.input).toHaveValue('9');
  await expect(amount.input).toBeFocused();

  // Keyboard activation after a hold still steps once each.
  await amount.decrease.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(amount.input).toHaveValue('7');
});

test('a longer hold steps faster and a new press starts slowly again', async ({page}) => {
  await mount(page);
  const amount = field(page, '수량');
  let time = 0;
  const at = async (ms, steps) => {
    await page.clock.runFor(ms - time);
    time = ms;
    expect((await changes(page, '수량')).length, `${ms}ms`).toBe(steps);
  };
  await hold(page, amount.increase);
  // Under 1s every 120ms, under 2s every 80ms, then every 50ms.
  for (const [ms, steps] of [[399, 0], [400, 1], [999, 5], [1000, 6], [1079, 6], [1080, 7],
    [1999, 18], [2039, 18], [2040, 19], [2089, 19], [2090, 20], [3090, 40]]) await at(ms, steps);
  await page.mouse.up();
  await expect(amount.input).toHaveValue('45');

  time = 0;
  await hold(page, amount.increase);
  for (const [ms, steps] of [[399, 40], [400, 41], [519, 41], [520, 42]]) await at(ms, steps);
  await page.mouse.up();
});

test('leaving the button or the window stops repeating, and the right button does nothing', async ({page}) => {
  await mount(page);
  const amount = field(page, '수량');

  const point = await hold(page, amount.increase);
  await page.clock.runFor(520);
  await page.mouse.move(point.x - 60, point.y);
  await page.clock.runFor(1000);
  await page.mouse.move(point.x, point.y);
  await page.clock.runFor(1000);
  await page.mouse.up();
  await page.clock.runFor(1000);
  expect(await changes(page, '수량'), 'no resume and no click step').toEqual(['6', '7']);

  await hold(page, amount.increase);
  await page.clock.runFor(400);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.clock.runFor(1000);
  await page.mouse.up();
  expect(await changes(page, '수량')).toEqual(['6', '7', '8']);

  await hold(page, amount.increase, {button:'right'});
  await page.clock.runFor(1000);
  await page.mouse.up({button:'right'});
  expect(await changes(page, '수량')).toEqual(['6', '7', '8']);
});

test('repeating stops at a bound, and a focused button hands focus to the input', async ({page}) => {
  await mount(page);
  const seats = field(page, '좌석');
  await seats.input.focus();
  await page.keyboard.press('Tab');
  await expect(seats.increase).toBeFocused();
  await hold(page, seats.increase);
  await page.clock.runFor(2000);
  expect(await changes(page, '좌석')).toEqual(['6', '7', '8']);
  await expect(seats.increase).toBeDisabled();
  await expect(seats.input).toBeFocused();
  await page.mouse.up();

  await hold(page, seats.decrease);
  await page.clock.runFor(2000);
  await page.mouse.up();
  expect(await changes(page, '좌석')).toEqual(['6', '7', '8', '7', '6', '5', '4', '3', '2']);
  await expect(seats.decrease).toBeDisabled();
});

test('a controlled field steps from the value the owner applied', async ({page}) => {
  await mount(page);
  for (const [name, expected, shown] of [['인원', ['6', '7', '8'], '8'], ['거절', ['6', '6', '6'], '5']]) {
    const current = field(page, name);
    await hold(page, current.increase);
    await page.clock.runFor(640);
    await page.mouse.up();
    await page.clock.runFor(1000);
    expect(await changes(page, name), name).toEqual(expected);
    await expect(current.input).toHaveValue(shown);
  }
});

test('invalid text shows the error and does not repeat', async ({page}) => {
  await mount(page);
  const amount = field(page, '수량');
  await amount.input.fill('abc');
  await hold(page, amount.increase);
  await page.clock.runFor(1000);
  await expect(amount.input).toHaveAttribute('aria-invalid', 'true');
  await page.mouse.up();
  await expect(amount.input).toHaveValue('abc');
  expect(await changes(page, '수량')).toEqual([]);
});

for (const mode of ['disabled', 'readOnly', 'gone', 'suspended']) {
  test(`a field that becomes ${mode} while held reports nothing more`, async ({page}) => {
    await mount(page);
    const amount = field(page, '수량');
    await hold(page, amount.increase);
    await page.clock.runFor(400);
    await page.evaluate(mode => window.setMode(mode), mode);
    if (mode === 'disabled') await expect(amount.input).toBeDisabled();
    else if (mode === 'readOnly') await expect(amount.input).toHaveAttribute('readonly', '');
    else await expect(amount.input).toBeHidden();
    await page.clock.runFor(1000);
    // The field returns while the button is still down.
    await page.evaluate(() => window.setMode(''));
    await page.clock.runFor(1000);
    await expect(amount.input).toBeEditable();
    await page.mouse.up();
    await page.clock.runFor(1000);
    expect(await changes(page, '수량')).toEqual(['6']);
  });
}

test.describe('touch', () => {
  test.use({viewport:{width:360, height:740}, hasTouch:true, isMobile:true});

  async function touchscreen(page) {
    const session = await page.context().newCDPSession(page);
    return (type, point) => session.send('Input.dispatchTouchEvent', {type, touchPoints:point ? [point] : []});
  }

  test('a tap steps once and a long press repeats without a menu, selection or extra step', async ({page}) => {
    await mount(page);
    const touch = await touchscreen(page);
    const amount = field(page, '수량');
    await page.evaluate(() => {
      window.menus = [];
      window.addEventListener('contextmenu', event => window.menus.push(event.defaultPrevented));
    });
    const point = await center(amount.increase);

    await touch('touchStart', point);
    await touch('touchEnd');
    await expect.poll(() => changes(page, '수량')).toEqual(['6']);

    await touch('touchStart', point);
    await page.clock.runFor(520);
    // The browser's long press follows its own clock, not the page's.
    await page.waitForTimeout(800);
    await page.clock.runFor(120);
    await touch('touchEnd');
    await page.waitForTimeout(300);
    await page.clock.runFor(1000);
    expect(await changes(page, '수량')).toEqual(['6', '7', '8', '9']);
    expect(await page.evaluate(() => window.menus.filter(prevented => !prevented))).toEqual([]);
    expect(await page.evaluate(() => String(getSelection()))).toBe('');
    expect(await amount.increase.evaluate(button => getComputedStyle(button.parentElement).userSelect)).toBe('none');
  });

  test('sliding off the button stops repeating', async ({page}) => {
    await mount(page);
    const touch = await touchscreen(page);
    const amount = field(page, '수량');
    const point = await center(amount.increase);
    const other = await center(amount.decrease);
    await touch('touchStart', point);
    await page.clock.runFor(400);
    await touch('touchMove', other);
    await page.clock.runFor(1000);
    await touch('touchEnd');
    await page.clock.runFor(1000);
    expect(await changes(page, '수량')).toEqual(['6']);
  });

  // Use a fresh page for each gesture. Chromium can consume the next touch to stop
  // the previous fling, even after scrollTo and advancing the page's JS clock.
  for (const [delay, expected] of [[0, []], [400, ['6']]]) {
    test(`a touch that turns into a scroll after ${delay}ms stops repeating`, async ({page}) => {
      await mount(page);
      const touch = await touchscreen(page);
      const amount = field(page, '수량');
      const point = await center(amount.increase);
      await touch('touchStart', point);
      await page.clock.runFor(delay);
      for (let distance = 30; distance <= 150; distance += 30)
        await touch('touchMove', {x:point.x, y:point.y - distance});
      await page.clock.runFor(1000);
      await touch('touchEnd');
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      expect(await changes(page, '수량'), `after ${delay}ms`).toEqual(expected);
    });
  }
});
