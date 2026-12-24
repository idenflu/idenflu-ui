const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// Changing tabs slides the selection line from the previous tab to the new one, as Segmented does.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {Tabs} from './dist/index.js';
      const labels = ['개요', '진행 중 프로젝트', '검토 요청', '멤버 관리', '워크스페이스 설정', '알림'];
      function Example({closable, ...props}) {
        const [items, setItems] = useState(labels);
        return h(Tabs, {label:'열린 화면', ...props, onClose:closable ? value => setItems(list => list.filter(item => item !== value)) : undefined,
          items:items.map(item => ({value:item, label:item, closable, content:item + ' 내용'}))});
      }
      const root = createRoot(document.getElementById('tabs-fixture'));
      window.renderTabs = props => flushSync(() => root.render(h(Example, props)));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
});

async function mount(page, testInfo, { width = 720, css = '', dir = 'ltr', duration = '20s', props = {} } = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head><style>
    body { margin:0; padding:64px 16px 16px; background:var(--ids-canvas); }
    #tabs-fixture { width:min(${width}px, calc(100vw - 32px)); }
  </style></head><body><main id="tabs-fixture"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addStyleTag({ content: `:root { --ids-motion-fast:${duration}; } ${css}` });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(value => window.renderTabs(value), props);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}

const settle = page => page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); });
const indicator = page => page.locator('.idsTabs-indicator');
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const box = locator => locator.evaluate(element => { const { left, top, width, height } = element.getBoundingClientRect(); return { left, top, width, height }; });
const seek = (page, progress) => indicator(page).evaluate((bar, value) => {
  for (const animation of bar.getAnimations()) { animation.pause(); animation.currentTime = value * animation.effect.getComputedTiming().duration; }
}, progress);
const finish = page => indicator(page).evaluate(bar => { for (const animation of bar.getAnimations()) animation.finish(); });

const line = locator => locator.evaluate(element => {
  const own = getComputedStyle(element), after = getComputedStyle(element, '::after');
  return { shadow: own.boxShadow, radius: own.borderRadius, after: after.content === 'none' ? null : [after.width, after.insetInlineEnd, after.backgroundColor] };
});

async function expectBox(locator, expected) {
  const actual = await box(locator);
  for (const key of ['left', 'top', 'width', 'height']) expect(Math.abs(actual[key] - expected[key]), `${key}: ${actual[key]} / ${expected[key]}`).toBeLessThan(0.6);
}

for (const [name, options] of Object.entries({
  horizontal: {},
  vertical: { props: { orientation: 'vertical' } },
  'right-to-left and scrolled': { dir: 'rtl', width: 300 },
  scrolled: { width: 300 },
  closable: { props: { closable: true } },
  scaled: { css: '#tabs-fixture { transform:scale(.8); transform-origin:0 0; }' },
})) test(`the line slides between tabs: ${name} @theme`, async ({ page }, testInfo) => {
  await mount(page, testInfo, options);
  await expect(indicator(page)).toBeHidden();
  await tab(page, '검토 요청').evaluate(element => element.click());
  await settle(page);
  await expect(indicator(page)).toBeVisible();
  await seek(page, 0);
  await expectBox(indicator(page), await box(tab(page, '개요')));
  await seek(page, 0.5);
  const from = await box(tab(page, '개요')), to = await box(tab(page, '검토 요청')), middle = await box(indicator(page));
  const axis = options.props?.orientation === 'vertical' ? 'top' : 'left';
  expect(Math.abs(middle[axis] - (from[axis] + to[axis]) / 2)).toBeLessThan(1);
  await seek(page, 0.99999);
  await expectBox(indicator(page), to);
  // The tab's own line takes over with the same look.
  const moving = await line(indicator(page));
  await finish(page);
  await expect(indicator(page)).toBeHidden();
  expect(await line(tab(page, '검토 요청'))).toEqual(moving);
});

test('only one line is drawn while it slides', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const shadow = () => tab(page, '멤버 관리').evaluate(element => getComputedStyle(element).boxShadow);
  await tab(page, '멤버 관리').click();
  await expect(indicator(page)).toBeVisible();
  expect(await shadow()).toBe('none');
  await finish(page);
  await expect(indicator(page)).toBeHidden();
  expect(await shadow()).toContain('inset');
});

test('another choice turns the line around from where it is', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await tab(page, '멤버 관리').click();
  await seek(page, 0.5);
  const middle = await box(indicator(page));
  await tab(page, '개요').click();
  await seek(page, 0);
  await expectBox(indicator(page), middle);
  await finish(page);
  await expect(indicator(page)).toBeHidden();
  await expect(tab(page, '개요')).toHaveAttribute('aria-selected', 'true');
});

test('arrow keys slide the line and keep the focus ring', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expect(indicator(page)).toBeVisible();
  await expect(tab(page, '진행 중 프로젝트')).toBeFocused();
  expect(await tab(page, '진행 중 프로젝트').evaluate(element => getComputedStyle(element).boxShadow)).toContain('inset');
});

test('closing the selected tab moves the line at once', async ({ page }, testInfo) => {
  await mount(page, testInfo, { props: { closable: true, defaultValue: '검토 요청' } });
  await page.getByRole('button', { name: '검토 요청 탭 닫기', exact: true }).click();
  await expect(tab(page, '검토 요청')).toHaveCount(0);
  await expect(page.getByRole('tab', { selected: true })).toHaveCount(1);
  await expect(indicator(page)).toBeHidden();
});

test('the line hides itself after the default duration', async ({ page }, testInfo) => {
  await mount(page, testInfo, { duration: '120ms' });
  await tab(page, '멤버 관리').click();
  await expect(indicator(page)).toBeHidden();
});

for (const media of [{ reducedMotion: 'reduce' }, { forcedColors: 'active' }]) test(`the line changes at once with ${JSON.stringify(media)}`, async ({ page }, testInfo) => {
  await page.emulateMedia(media);
  await mount(page, testInfo);
  await tab(page, '멤버 관리').click();
  await settle(page);
  await expect(indicator(page)).toBeHidden();
  await expect(tab(page, '멤버 관리')).toHaveAttribute('aria-selected', 'true');
});
