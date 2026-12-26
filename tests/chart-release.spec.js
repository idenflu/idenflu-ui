const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// What releases an item kept in a chart, with the built package and styles.css alone.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {BarChart, ComboChart, LineChart, PieChart, ProportionBar} from './dist/index.js';
      const data = [15,19,17,23,18,21].map((web, index) => ({id:'w' + (index + 1), web, phone:11 + index}));
      const series = [{key:'web', label:'홈페이지'}, {key:'phone', label:'전화'}];
      const base = {data, categoryKey:'id', series, height:160};
      const items = [['web', '홈페이지', 40], ['phone', '전화', 35], ['mail', '이메일', 25]].map(([id, label, value]) => ({id, label, value}));
      window.calls = [];
      const log = name => value => window.calls.push([name, value]);
      const stop = event => event.stopPropagation();
      function Controlled({name, start = null, ignore, ...props}) {
        const [value, setValue] = useState(start);
        return h(LineChart, {label:name, ...base, ...props, value, onValueChange:next => { log(name)(next); if (!ignore || next !== null) setValue(next); }});
      }
      // Two charts that share one value, and a panel about the chosen item.
      function Linked() {
        const [value, setValue] = useState(null);
        window.setLinked = next => flushSync(() => setValue(next));
        const change = name => next => { log(name)(next); setValue(next); };
        return h('div', null,
          h('section', {id:'first'}, h(BarChart, {label:'first', ...base, value, onValueChange:change('first')})),
          h('section', {id:'second'}, h(LineChart, {label:'second', ...base, value, onValueChange:change('second')})),
          value && h('button', {id:'export', onClick:() => log('export')(value)}, value + ' 내보내기'));
      }
      // The same categories, and a value each.
      function Apart() {
        const [one, setOne] = useState(null), [two, setTwo] = useState(null);
        window.setTwo = next => flushSync(() => setTwo(next));
        return h('div', null,
          h('section', {id:'one'}, h(LineChart, {label:'one', ...base, value:one, onValueChange:next => { log('one')(next); setOne(next); }})),
          h('section', {id:'two'}, h(LineChart, {label:'two', ...base, value:two, onValueChange:next => { log('two')(next); setTwo(next); }})));
      }
      function Leaving() {
        const [shown, setShown] = useState(true);
        window.setShown = next => flushSync(() => setShown(next));
        return h('div', null, h('button', {id:'leave', onClick:() => setShown(false)}, '표로 보기'), shown && h(BarChart, {label:'leaving', ...base, onValueChange:log('leaving')}));
      }
      const charts = {
        bar:() => h(BarChart, {label:'bar', ...base, legendToggle:true, rangeSelection:true, onValueChange:log('bar')}),
        line:() => h(LineChart, {label:'line', ...base, onValueChange:log('line')}),
        combo:() => h(ComboChart, {label:'combo', ...base, leftAxis:{label:'건'}, series:[{...series[0], type:'bar'}, {...series[1], type:'line'}], onValueChange:log('combo')}),
        pie:() => h(PieChart, {label:'pie', items, onValueChange:log('pie')}),
        share:() => h(ProportionBar, {label:'share', items}),
        quiet:() => h(BarChart, {label:'quiet', ...base, tooltip:'none', onValueChange:log('quiet')}),
        given:() => h(BarChart, {label:'given', ...base, defaultValue:'w1', onValueChange:log('given')}),
        app:() => h(Controlled, {name:'app', start:'w1'}),
        controlled:() => h(Controlled, {name:'controlled'}),
        stubborn:() => h(Controlled, {name:'stubborn', ignore:true}),
        linked:Linked,
        apart:Apart,
        leaving:Leaving,
      };
      createRoot(document.getElementById('charts')).render([
        h('p', {key:'title', id:'title'}, '주별 접수와 처리 완료'),
        h('div', {key:'stopped', id:'stopped', onPointerDown:stop, onPointerDownCapture:stop, onPointerUp:stop, onClick:stop, onClickCapture:stop}, '전파를 막는 영역'),
        ...Object.entries(charts).map(([name, Chart]) => h('section', {key:name, id:name}, h(Chart))),
      ]);
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});

async function mount(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><title>차트</title><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; } section { padding:12px 0; } #title, #stopped { position:sticky; top:0; z-index:1; margin:0; padding:8px 0; background:#fff; } #stopped { top:36px; }
  </style></head><body><main id="charts"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await expect(page.locator('.idsChart-shapes').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const plotOf = (page, id) => page.locator(`#${id} :is(.idsChart-plot, .idsProportionBar-plot)`);
const tooltips = page => page.locator('.idsChart-tooltip');
const calls = page => page.evaluate(() => window.calls.splice(0));
/** The highlight of an item, whatever the chart draws for it. */
const marked = (page, id) => page.locator(`#${id} :is(.idsChart-band, .idsLineChart-cursor, g[data-selected])`);
/** Presses a chart at a part of its width, then takes the pointer off it. */
async function press(page, id, part = 0.75, touch = false) {
  const plot = plotOf(page, id);
  await plot.evaluate(node => node.scrollIntoView({ block: 'center' }));
  const box = await plot.boundingBox(), at = [box.x + box.width * part, box.y + Math.min(box.height / 2, 70)];
  if (touch) return page.touchscreen.tap(...at);
  await page.mouse.click(...at);
  await page.mouse.move(1, 1);
}

test('a press outside releases the item kept in every kind of chart, once', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mount(page);
  for (const outside of ['#title', '#stopped']) {
    for (const id of ['bar', 'line', 'combo', 'pie', 'share', 'quiet', 'controlled']) {
      const at = `${id} ${outside}`;
      await press(page, id, 0.75, isMobile);
      await expect(tooltips(page), at).toHaveCount(id === 'quiet' ? 0 : 1);
      if (id !== 'share') await expect(marked(page, id), at).toHaveCount(1);
      const [chosen, ...more] = await calls(page);
      expect(more, at).toEqual([]);
      if (id !== 'share') expect(chosen[1], at).toBeTruthy();
      for (let time = 0; time < 2; time++) {
        if (isMobile) await page.locator(outside).tap(); else await page.locator(outside).click();
        await expect(tooltips(page), at).toHaveCount(0);
        await expect(marked(page, id), at).toHaveCount(0);
      }
      expect(await calls(page), at).toEqual(id === 'share' ? [] : [[id, null]]);
    }
  }
});

test('a choice in another chart releases the first one, with a press, a drag or a key', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mount(page);
  await press(page, 'bar', 0.75, isMobile);
  await press(page, 'pie', 0.75, isMobile);
  await expect(tooltips(page)).toHaveCount(1);
  await expect(marked(page, 'bar')).toHaveCount(0);
  await expect(marked(page, 'pie')).toHaveCount(1);
  expect((await calls(page)).filter(([, value]) => value === null)).toEqual([['bar', null]]);
  await plotOf(page, 'line').press('Home');
  await expect(marked(page, 'pie')).toHaveCount(0);
  expect(await calls(page)).toEqual([['line', 'w1'], ['pie', null]]);
  // A drag that reads items has no click after it.
  const plot = plotOf(page, 'combo');
  await plot.evaluate(node => node.scrollIntoView({ block: 'center' }));
  const box = await plot.boundingBox(), y = box.y + 70;
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    const touch = (type, x) => session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    await touch('touchStart', box.x + 60);
    for (let step = 1; step <= 6; step++) await touch('touchMove', box.x + 60 + step * 25);
    await touch('touchEnd');
  } else {
    await page.mouse.move(box.x + 100, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 500, y, { steps: 5 });
    await page.mouse.up();
    await page.mouse.move(1, 1);
  }
  await expect(marked(page, 'line')).toHaveCount(0);
  await expect(marked(page, 'combo')).toHaveCount(1);
  await expect(tooltips(page)).toHaveCount(1);
  expect((await calls(page)).filter(([, value]) => value === null)).toEqual([['line', null]]);
});

test('the pointer leaving, the legend, the range and a drag out of the chart release nothing', async ({ page }) => {
  await mount(page);
  const bar = page.locator('#bar'), kept = () => expect(marked(page, 'bar')).toHaveCount(1);
  await press(page, 'bar', 0.5);
  await kept();
  await bar.getByRole('button', { name: '전화' }).click();
  await bar.getByRole('combobox', { name: '시작', exact: true }).selectOption('1');
  await bar.locator('.idsChart-range').click({ position: { x: 2, y: 2 } });
  await kept();
  await expect(tooltips(page)).toHaveCount(1);
  expect((await calls(page)).filter(([, value]) => value === null)).toEqual([]);
  // The first press starts inside and the second one ends inside.
  const box = await bar.locator('.idsChart-legend').boundingBox(), title = await page.locator('#title').boundingBox();
  const inside = [box.x + box.width - 5, box.y + box.height / 2], outside = [title.x + 5, title.y + 5];
  for (const [from, to] of [[inside, outside], [outside, inside]]) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(50);
    await kept();
  }
  // Other buttons and the keyboard are no press outside.
  await page.locator('#title').click({ button: 'right' });
  await page.locator('#leave').press('Enter');
  await page.waitForTimeout(50);
  await kept();
  // The series stays hidden and the range stays set, also when the item is out of sight or every series hidden.
  await page.locator('#title').click();
  await expect(marked(page, 'bar')).toHaveCount(0);
  await expect(bar.locator('[data-series="phone"]')).toHaveCount(0);
  await expect(plotOf(page, 'bar')).toHaveAttribute('aria-valuemax', '5');
  expect(await calls(page)).toEqual([['bar', null]]);
  await plotOf(page, 'bar').press('Home');
  await bar.getByRole('button', { name: '홈페이지' }).click();
  await expect(plotOf(page, 'bar')).toHaveCount(0);
  await page.locator('#title').click();
  await expect.poll(() => page.evaluate(() => window.calls)).toEqual([['bar', 'w2'], ['bar', null]]);
  await expect(bar.getByRole('button', { name: '홈페이지' })).toHaveAttribute('aria-pressed', 'false');
});

test('the item the app chose stays, and only its tooltip closes', async ({ page }) => {
  await mount(page);
  for (const id of ['given', 'app']) {
    await page.locator('#title').click();
    await expect(marked(page, id)).toHaveCount(1);
    await press(page, 'pie');
    await expect(marked(page, id)).toHaveCount(1);
    await press(page, id, 0.1);
    await expect(plotOf(page, id)).toHaveAttribute('aria-valuenow', '1');
    await expect(page.locator(`#${id} .idsChart-tooltip`)).toHaveCount(1);
    await page.locator('#title').click();
    await expect(tooltips(page)).toHaveCount(0);
    await expect(marked(page, id)).toHaveCount(1);
    expect((await calls(page)).filter(([name]) => name === id)).toEqual([]);
    // Another item is the choice of the person, like the first one after it.
    await press(page, id, 0.75);
    await page.locator('#title').click();
    await expect(marked(page, id)).toHaveCount(0);
    expect(await calls(page)).toEqual([[id, expect.any(String)], [id, null]]);
  }
  // An app that keeps the item hears about it once.
  await press(page, 'stubborn');
  await page.locator('#title').click();
  await page.locator('#title').click();
  await expect(tooltips(page)).toHaveCount(0);
  await expect(marked(page, 'stubborn')).toHaveCount(1);
  expect(await calls(page)).toEqual([['stubborn', expect.any(String)], ['stubborn', null]]);
});

test('charts that share a value pass the item on, and a button about it still finds it', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await mount(page);
  await press(page, 'first', 0.75, isMobile);
  await expect(marked(page, 'second')).toHaveCount(1);
  const [[, item]] = await calls(page);
  // The same item, then another one. Neither goes through null.
  await plotOf(page, 'second').evaluate(node => node.scrollIntoView({ block: 'center' }));
  const x = await page.locator('#second .idsLineChart-cursor').evaluate(node => node.getBoundingClientRect().x);
  const plot = await plotOf(page, 'second').boundingBox();
  await press(page, 'second', (x - plot.x) / plot.width, isMobile);
  await expect(page.locator('#second .idsChart-tooltip')).toHaveCount(1);
  await expect(tooltips(page)).toHaveCount(1);
  await expect(marked(page, 'first')).toHaveCount(1);
  expect(await calls(page)).toEqual([]);
  await press(page, 'first', 0.2, isMobile);
  await expect(page.locator('#first .idsChart-tooltip')).toHaveCount(1);
  await expect(tooltips(page)).toHaveCount(1);
  const [[name, other], ...more] = await calls(page);
  expect([name, other === item, more]).toEqual(['first', false, []]);
  const button = page.locator('#export');
  if (isMobile) await button.tap(); else await button.click();
  await expect(button).toHaveCount(0);
  await expect(marked(page, 'first')).toHaveCount(0);
  await expect(marked(page, 'second')).toHaveCount(0);
  expect(await calls(page)).toEqual([['export', other], ['first', null]]);
  // An item the app gave to both is not the choice of a person in either.
  await page.evaluate(() => window.setLinked('w1'));
  await plotOf(page, 'first').press('Home');
  await plotOf(page, 'second').press('Home');
  await expect(tooltips(page)).toHaveCount(1);
  await page.locator('#title').click();
  await expect(tooltips(page)).toHaveCount(0);
  for (const id of ['first', 'second']) await expect(marked(page, id)).toHaveCount(1);
  expect(await calls(page)).toEqual([]);
});

test('charts with the same item and a value each are not taken for charts that share one', async ({ page }) => {
  await mount(page);
  await plotOf(page, 'one').press('Home');
  await expect(marked(page, 'one')).toHaveCount(1);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => window.setTwo('w1'));
  await expect(marked(page, 'two')).toHaveCount(1);
  await plotOf(page, 'two').press('Home');
  await expect(page.locator('#two .idsChart-tooltip')).toHaveCount(1);
  await expect(marked(page, 'one')).toHaveCount(0);
  await page.locator('#title').click();
  await expect(tooltips(page)).toHaveCount(0);
  await expect(marked(page, 'two')).toHaveCount(1);
  expect(await calls(page)).toEqual([['one', 'w1'], ['one', null]]);
});

test('a chart that leaves the page takes its listeners with it', async ({ page }) => {
  await mount(page);
  await press(page, 'leaving');
  await calls(page);
  // The press that removes the chart is outside it, and tells the app so once.
  await page.locator('#leave').click();
  await expect(plotOf(page, 'leaving')).toHaveCount(0);
  expect(await calls(page)).toEqual([['leaving', null]]);
  await page.evaluate(() => window.setShown(true));
  await expect(plotOf(page, 'leaving')).toBeVisible();
  await plotOf(page, 'leaving').press('Home');
  await calls(page);
  await page.evaluate(() => window.setShown(false));
  await page.locator('#title').click();
  await press(page, 'line');
  expect(await calls(page)).toEqual([['line', expect.any(String)]]);
});

test('a swipe over the page keeps the item, and a tap without a click releases it', { tag: ['@mobile', '@mobile-only'] }, async ({ page }) => {
  await mount(page);
  await press(page, 'bar', 0.75, true);
  const session = await page.context().newCDPSession(page);
  const touch = (type, y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 4, y }] : [] });
  const before = await page.evaluate(() => scrollY);
  await touch('touchStart', 500);
  for (let step = 1; step <= 8; step++) await touch('touchMove', 500 - step * 20);
  await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await page.waitForTimeout(500);
  await expect(marked(page, 'bar')).toHaveCount(1);
  // Safari sends no click for a tap on plain text.
  await page.locator('#title').evaluate(node => {
    for (const type of ['pointerdown', 'pointerup']) node.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: 'touch' }));
  });
  await expect(marked(page, 'bar')).toHaveCount(0);
  await expect(tooltips(page)).toHaveCount(0);
});
