const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// Issues #255 and #256: the all-tabs menu also holds the app's actions and requests to close many tabs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {Tabs} from './dist/index.js';
      const all = [{value:'home', label:'홈'}, {value:'a', label:'주문 관리', closable:true}, {value:'b', label:'거래처 관리', closable:true}, {value:'c', label:'재고 관리', closable:true, disabled:true}];
      const more = Array.from({length:20}, (_, index) => ({value:'more-' + index, label:'추가 화면 ' + (index + 1), closable:true}));
      window.calls = [];
      function Example({menu, closeMany, long, remove = true, ...props}) {
        const [items, setItems] = useState(long ? [...all, ...more] : all);
        const [value, setValue] = useState('b');
        const actions = {none:undefined, empty:[], some:[{value:'copy', label:'탭 주소 복사', onSelect:tab => window.calls.push(['copy', tab])}, {value:'off', label:'비활성 작업', disabled:true, onSelect:() => window.calls.push(['off'])}], many:Array.from({length:14}, (_, index) => ({value:'action-' + index, label:'작업 ' + (index + 1), onSelect:tab => window.calls.push(['action-' + index, tab])}))};
        return h(Tabs, {label:'열린 화면', value, onValueChange:setValue, onClose:value => window.calls.push(['close', value]), menuItems:actions[menu ?? 'none'],
          onCloseMany:closeMany ? (values, scope) => { window.calls.push([scope, values]); if (remove) { setItems(list => list.filter(item => !values.includes(item.value))); if (values.includes(value)) setValue('home'); } } : undefined,
          items:items.map(item => ({...item, content:h('button', {type:'button'}, item.label + ' 작업')})), ...props});
      }
      const root = createRoot(document.getElementById('tabs-fixture'));
      let key = 0;
      window.renderTabs = props => { window.calls.length = 0; flushSync(() => root.render(h(Example, {key:key++, ...props}))); };
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
});

async function mount(page, testInfo, { width = 640, dir = 'ltr', props = {} } = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1"><style>
    body { margin:0; padding:64px 16px 16px; background:var(--ids-canvas); }
    #tabs-fixture { width:min(${width}px, calc(100vw - 32px)); }
  </style></head><body><main id="tabs-fixture"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await show(page, props);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}
const show = async (page, props) => { await page.evaluate(value => window.renderTabs(value), props); await settle(page); };
const settle = page => page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); });
const calls = page => page.evaluate(() => window.calls);
const menuButton = page => page.getByRole('button', { name: '전체 탭', exact: true });
const menu = page => page.getByRole('dialog', { name: '전체 탭', exact: true });
const item = (page, name) => menu(page).getByRole('button', { name, exact: true });
const box = locator => locator.evaluate(element => { const { left, right, top, bottom, width, height } = element.getBoundingClientRect(); return { left, right, top, bottom, width, height }; });

test('issue #255: the button follows the tabs that overflow, the registered actions and showAllTabsButton', async ({ page }, testInfo) => {
  for (const [width, overflows] of [[640, false], [240, true]]) {
    await mount(page, testInfo, { width });
    for (const [props, shown] of [[{}, overflows], [{ menu: 'empty' }, overflows], [{ menu: 'some' }, true], [{ closeMany: true }, true], [{ menu: 'some', closeMany: true, showAllTabsButton: false }, false]]) {
      await show(page, props);
      const name = `${width}px ${JSON.stringify(props)}`;
      await expect(menuButton(page), name).toHaveCount(shown ? 1 : 0);
      await expect(page.getByRole('button', { name: '다음 탭 보기', exact: true }), name).toHaveCount(overflows ? 1 : 0);
      const list = await box(page.getByRole('tablist')), root = await box(page.locator('#tabs-fixture'));
      if (!shown) continue;
      const button = await box(menuButton(page));
      expect(Math.abs(button.right - root.right), name).toBeLessThan(1);
      expect(button.left, name).toBeGreaterThanOrEqual(list.right - 1);
    }
  }
});

for (const dir of ['ltr', 'rtl']) {
  test(`issue #255: a button kept for its actions never flickers where the tabs just fit (${dir})`, async ({ page }, testInfo) => {
    await mount(page, testInfo, { dir, props: { menu: 'some' } });
    const tabs = await page.getByRole('tab').evaluateAll(items => items.reduce((sum, tab) => sum + tab.getBoundingClientRect().width, 0));
    const content = tabs + (await box(menuButton(page))).width;
    const seen = [];
    for (const width of [content - 4, content + 3, content - 4, content + 40]) {
      seen.push(await page.evaluate(async value => {
        document.getElementById('tabs-fixture').style.width = `${value}px`;
        const counts = new Set();
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        for (let i = 0; i < 6; i++) { await new Promise(requestAnimationFrame); counts.add([document.querySelectorAll('.idsTabs-scroll').length, document.querySelectorAll('.idsTabs-allTabs').length].join()); }
        return [...counts];
      }, width));
    }
    expect(seen).toEqual([['2,1'], ['0,1'], ['2,1'], ['0,1']]);
  });
}

test('issue #255: actions sit below the scrolled tabs and run once by keyboard', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo, { props: { menu: 'some', closeMany: true, long: true, remove: false } });
  await menuButton(page).focus();
  await page.keyboard.press('Enter');
  await expect(item(page, '거래처 관리')).toBeFocused();
  const list = await box(page.locator('.idsTabs-allList')), group = await box(page.getByRole('group', { name: '탭 작업', exact: true })), popup = await box(menu(page));
  expect(group.top).toBeGreaterThan(list.bottom);
  expect(popup.left).toBeGreaterThanOrEqual(0);
  expect(popup.right).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  const divider = await page.locator('.idsTabs-allActions').evaluate(element => { const style = getComputedStyle(element); return [style.borderTopStyle, style.borderTopWidth]; });
  expect(divider).toEqual(['solid', '1px']);

  await page.keyboard.press('End');
  await expect(item(page, '모두 닫기')).toBeFocused();
  await expect(item(page, '모두 닫기')).toBeInViewport();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(item(page, '탭 주소 복사'), 'the disabled action is skipped').toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
  expect(await calls(page)).toEqual([['copy', 'b']]);
  await expect(page.getByRole('tab', { selected: true })).toHaveText('거래처 관리');

  await page.keyboard.press('Space');
  await expect(item(page, '비활성 작업')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
  expect(await calls(page)).toHaveLength(1);
});

test('issue #256: closing many asks once and focus follows the tabs the app keeps', { tag: '@mobile' }, async ({ page }, testInfo) => {
  await mount(page, testInfo, { props: { closeMany: true, remove: false } });
  await menuButton(page).click();
  await item(page, '모두 닫기').click();
  expect(await calls(page)).toEqual([['all', ['a', 'b']]]);
  await expect(page.getByRole('tab')).toHaveCount(4);
  await expect(menuButton(page)).toBeFocused();

  await show(page, { closeMany: true });
  await menuButton(page).click();
  await item(page, '다른 탭 닫기').click();
  expect(await calls(page)).toEqual([['others', ['a']]]);
  await expect(page.getByRole('tab')).toHaveText(['홈', '거래처 관리', '재고 관리']);
  await expect(page.getByRole('tab', { name: '거래처 관리', exact: true })).toBeFocused();
  await menuButton(page).click();
  await expect(item(page, '다른 탭 닫기')).toBeDisabled();
  await item(page, '모두 닫기').click();
  expect(await calls(page)).toEqual([['others', ['a']], ['all', ['b']]]);
  await expect(page.getByRole('tab', { name: '홈', exact: true })).toBeFocused();
  await menuButton(page).click();
  await expect(item(page, '모두 닫기')).toBeDisabled();
});

test('issue #255: a menu with more actions than the screen holds scrolls to the last one', { tag: '@mobile' }, async ({ page, isMobile, browserName }, testInfo) => {
  await mount(page, testInfo, { props: { menu: 'many', closeMany: true, long: true, remove: false } });
  await menuButton(page).click();
  const view = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
  if (isMobile) expect(view.width).toBe(page.viewportSize().width);
  const popup = await box(menu(page));
  expect(popup.left).toBeGreaterThanOrEqual(0);
  expect(popup.right).toBeLessThanOrEqual(view.width);
  expect(popup.top).toBeGreaterThanOrEqual(0);
  expect(popup.bottom).toBeLessThanOrEqual(view.height);
  expect(await menu(page).evaluate(element => element.scrollHeight > element.clientHeight && element.scrollWidth <= element.clientWidth)).toBe(true);

  // Swipe over the actions, outside the separately scrolling list of open tabs.
  if (isMobile && browserName === 'chromium') {
    const session = await page.context().newCDPSession(page);
    const x = popup.left + popup.width / 2;
    const touch = (type, y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x, y }] });
    await touch('touchStart', popup.bottom - 30);
    for (let y = popup.bottom - 60; y > popup.top + 20; y -= 30) await touch('touchMove', y);
    await touch('touchEnd');
    await expect(item(page, '모두 닫기')).toBeInViewport({ ratio: 1 });
    await session.detach();
  } else {
    await menu(page).evaluate(element => { element.scrollTop = element.scrollHeight; });
  }
  const last = await box(item(page, '모두 닫기'));
  expect(last.bottom).toBeLessThanOrEqual(popup.bottom);
  expect(await item(page, '모두 닫기').evaluate(element => { const rect = element.getBoundingClientRect(); return element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)); })).toBe(true);
  if (isMobile) await item(page, '모두 닫기').tap();
  else await item(page, '모두 닫기').click();
  expect((await calls(page)).map(([name]) => name)).toEqual(['all']);

  await menuButton(page).click();
  await expect(item(page, '거래처 관리')).toBeFocused();
  await expect(item(page, '거래처 관리')).toBeInViewport();
  await page.keyboard.press('End');
  await expect(item(page, '모두 닫기')).toBeFocused();
  await expect(item(page, '모두 닫기')).toBeInViewport();
});
