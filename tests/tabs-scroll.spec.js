const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// Issue #224: horizontal tabs that overflow get a scroll button at each end. Touch screens swipe the
// list instead, so there the edges that hide tabs are shaded.
const labels = ['전체 프로젝트', '진행 중 프로젝트', '검토 요청', '완료된 프로젝트', '멤버 관리', '워크스페이스 설정', '알림 설정', '프로젝트 검색', '사용자 관리', '역할 및 권한', '설비 모니터링', '시스템 환경 설정', '작업 이력 조회', '활동 기록'];
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {Tabs} from './dist/index.js';
      const labels = ${JSON.stringify(labels)};
      function Example({count = labels.length, closable, ...props}) {
        const [items, setItems] = useState(labels);
        return h(Tabs, {label:'열린 화면', ...props, onClose:closable ? value => setItems(list => list.filter(item => item !== value)) : undefined,
          items:items.slice(0, count).map(item => ({value:item, label:item, closable, content:h('button', {type:'button'}, item + ' 작업')}))});
      }
      const root = createRoot(document.getElementById('tabs-fixture'));
      window.renderTabs = props => flushSync(() => root.render(h(Example, props)));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
});

async function mount(page, testInfo, { width = 480, css = '', dir = 'ltr', props = {} } = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head><style>
    body { margin:0; padding:64px 16px 16px; background:var(--ids-canvas); }
    #tabs-fixture { width:min(${width}px, calc(100vw - 32px)); }
  </style></head><body><main id="tabs-fixture"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  if (css) await page.addStyleTag({ content: css });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(value => window.renderTabs(value), props);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.idsTabs-allTabs')).toBeAttached();
  await settle(page);
}

// Resize observers report the new size a frame later and bring the selected tab back into view.
const settle = page => page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); });

const previousButton = page => page.getByRole('button', { name: '이전 탭 보기', exact: true });
const nextButton = page => page.getByRole('button', { name: '다음 탭 보기', exact: true });
const allButton = page => page.getByRole('button', { name: '전체 탭', exact: true });
const box = locator => locator.evaluate(element => { const { left, right, top, bottom, width, height } = element.getBoundingClientRect(); return { left, right, top, bottom, width, height }; });
// Tabs that are fully in view, and whether the first one starts exactly at the list's start edge.
const inView = page => page.getByRole('tablist').evaluate(list => {
  const bounds = list.getBoundingClientRect(), rtl = getComputedStyle(list).direction === 'rtl';
  const whole = [...list.querySelectorAll('[role=tab]')].filter(tab => { const rect = tab.getBoundingClientRect(); return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1; });
  const first = whole[0]?.getBoundingClientRect();
  return { names: whole.map(tab => tab.textContent), aligned: !!first && Math.abs(rtl ? bounds.right - first.right : first.left - bounds.left) < 1.5, scroll: Math.abs(list.scrollLeft), room: list.scrollWidth - list.clientWidth };
});
async function rest(page) {
  await page.getByRole('tablist').evaluate(list => new Promise(done => {
    // Firefox pauses for several frames on whole pixels near the end of a glide.
    let last = list.scrollLeft, since = performance.now();
    const tick = () => { if (list.scrollLeft !== last) { last = list.scrollLeft; since = performance.now(); } if (performance.now() - since > 200) done(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
}

for (const dir of ['ltr', 'rtl']) {
  test(`issue #224: buttons at both ends page through every tab without selecting one (${dir})`, async ({ page }, testInfo) => {
    await mount(page, testInfo, { dir });
    const root = await box(page.locator('.idsTabs-root')), list = await box(page.getByRole('tablist'));
    const previous = await box(previousButton(page)), next = await box(nextButton(page)), all = await box(allButton(page));
    const order = dir === 'ltr' ? [previous, list, next, all] : [all, next, list, previous];
    expect(Math.abs(order[0].left - root.left)).toBeLessThan(1);
    expect(Math.abs(order[3].right - root.right)).toBeLessThan(1);
    for (let i = 1; i < 4; i++) expect(Math.abs(order[i].left - order[i - 1].right)).toBeLessThan(1);
    // The arrow points where the button goes.
    expect(await previousButton(page).locator('svg.idsIcon-root').evaluate(icon => getComputedStyle(icon).transform)).toBe(dir === 'ltr' ? 'none' : 'matrix(-1, 0, 0, 1, 0, 0)');

    await expect(previousButton(page)).toBeDisabled();
    await expect(nextButton(page)).toBeEnabled();
    let state = await inView(page);
    const forward = new Set(state.names);
    for (let i = 0; i < 14 && state.scroll < state.room - 1; i++) {
      const before = state;
      await nextButton(page).click();
      await rest(page);
      state = await inView(page);
      expect(state.scroll).toBeGreaterThan(before.scroll);
      expect(labels.indexOf(state.names[0]), 'no tab is skipped').toBeLessThanOrEqual(labels.indexOf(before.names.at(-1)) + 1);
      if (state.scroll < state.room - 1) expect(state.aligned, 'a page starts with a whole tab').toBe(true);
      state.names.forEach(name => forward.add(name));
    }
    expect([...forward].sort()).toEqual([...labels].sort());
    await expect(nextButton(page)).toBeDisabled();
    await expect(previousButton(page)).toBeEnabled();
    const back = new Set(state.names);
    for (let i = 0; i < 14 && state.scroll > 1; i++) {
      const before = state;
      await previousButton(page).click();
      await rest(page);
      state = await inView(page);
      expect(state.scroll).toBeLessThan(before.scroll);
      expect(labels.indexOf(state.names.at(-1)), 'no tab is skipped').toBeGreaterThanOrEqual(labels.indexOf(before.names[0]) - 1);
      expect(state.aligned, 'a page starts with a whole tab').toBe(true);
      state.names.forEach(name => back.add(name));
    }
    expect([...back].sort()).toEqual([...labels].sort());
    await expect(previousButton(page)).toBeDisabled();
    // Nothing moved, and the screen that was open is still open.
    expect(await box(page.getByRole('tablist'))).toEqual(list);
    await expect(page.getByRole('tab', { selected: true })).toHaveText(labels[0]);
    await expect(page.getByRole('tabpanel')).toContainText(`${labels[0]} 작업`);
  });
}

test('issue #224: quick presses add up and the button that reaches the end keeps focus', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await nextButton(page).evaluate(button => { button.click(); button.click(); button.click(); });
  await rest(page);
  const quick = await inView(page);
  await mount(page, testInfo);
  for (let i = 0; i < 3; i++) { await nextButton(page).click(); await rest(page); }
  expect(quick).toEqual(await inView(page));

  // A mouse press leaves focus where it was; focus a screen reader puts on the button survives the end.
  await page.getByRole('tab', { selected: true }).focus();
  await rest(page);
  await nextButton(page).click();
  await expect(page.getByRole('tab', { selected: true })).toBeFocused();
  await nextButton(page).focus();
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Enter'); await rest(page); }
  await expect(nextButton(page)).toBeDisabled();
  await expect(nextButton(page)).toBeFocused();
  const atEnd = await inView(page);
  await page.keyboard.press('Enter');
  await rest(page);
  expect(await inView(page)).toEqual(atEnd);
});

// WebKit follows the macOS setting that leaves buttons out of the Tab order unless Alt is held.
const tabKey = browserName => browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

test('issue #224: the keyboard skips the scroll buttons and still brings each tab into view', async ({ page, browserName }, testInfo) => {
  await mount(page, testInfo);
  await page.getByRole('tab', { name: labels[0], exact: true }).focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: labels.at(-1), exact: true })).toBeFocused();
  await rest(page);
  expect((await inView(page)).names).toContain(labels.at(-1));
  await expect(nextButton(page)).toBeDisabled();
  await page.keyboard.press(tabKey(browserName));
  await expect(allButton(page)).toBeFocused();
  await page.keyboard.press(tabKey(browserName));
  await expect(page.getByRole('tabpanel')).toBeFocused();
  const owned = await page.getByRole('tablist').evaluate(list => [...list.children].filter(child => child.getAttribute('aria-hidden') !== 'true').map(child => child.getAttribute('role')));
  expect(owned).toEqual(labels.map(() => 'tab'));
});

for (const size of ['sm', 'md', 'lg']) {
  test(`issue #224: ${size} buttons share the tabs' height and bottom line`, async ({ page }, testInfo) => {
    await mount(page, testInfo, { props: { size } });
    const list = await box(page.getByRole('tablist')), tab = await box(page.getByRole('tab').first());
    for (const layer of await page.locator('.idsTabs-scroll, .idsTabs-allTabs').all()) {
      const bounds = await box(layer);
      expect(Math.abs(bounds.top - list.top)).toBeLessThan(0.6);
      expect(Math.abs(bounds.bottom - list.bottom)).toBeLessThan(0.6);
      expect(await layer.evaluate(element => getComputedStyle(element).borderBottom)).toBe(await page.getByRole('tablist').evaluate(element => getComputedStyle(element).borderBottom));
    }
    for (const button of [previousButton(page), nextButton(page), allButton(page)]) expect(Math.abs((await box(button)).height - tab.height)).toBeLessThan(0.6);
  });
}

test('issue #224: the buttons follow the width and never flicker where the tabs just fit', async ({ page }, testInfo) => {
  await mount(page, testInfo, { width: 360, props: { count: 5 } });
  const content = await page.getByRole('tab').evaluateAll(tabs => tabs.reduce((sum, tab) => sum + tab.getBoundingClientRect().width, 0));
  const seen = [];
  for (const width of [content - 40, content - 3, content + 2, content - 3, content + 40]) {
    seen.push(await page.evaluate(async value => {
      document.getElementById('tabs-fixture').style.width = `${value}px`;
      const counts = new Set();
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      for (let i = 0; i < 6; i++) { await new Promise(requestAnimationFrame); counts.add(document.querySelectorAll('.idsTabs-scroll').length); }
      return [...counts];
    }, width));
  }
  expect(seen).toEqual([[2], [2], [0], [2], [0]]);
  await expect(page.getByRole('tablist')).toHaveCSS('margin-left', '0px');
  await expect(page.getByRole('tablist')).toHaveCSS('margin-right', '0px');
});

test('issue #224: an app can hide the scroll buttons and the all-tabs button separately', async ({ page }, testInfo) => {
  for (const [css, sides] of [['.idsTabs-scroll { display:none; }', [0, 36]], ['.idsTabs-allTabs { display:none; }', [36, 36]], ['.idsTabs-scroll, .idsTabs-allTabs { display:none; }', [0, 0]]]) {
    await mount(page, testInfo, { css });
    const root = await box(page.locator('.idsTabs-root')), list = await box(page.getByRole('tablist'));
    expect([Math.round(list.left - root.left), Math.round(root.right - list.right)], css).toEqual(sides);
  }
});

test('issue #224: closing tabs updates the buttons and the shown close buttons stay inside the list', async ({ page }, testInfo) => {
  await mount(page, testInfo, { width: 360, props: { closable: true, count: 5 } });
  await nextButton(page).click();
  await rest(page);
  const list = await box(page.getByRole('tablist'));
  const reachable = await page.locator('.idsTabs-close').evaluateAll((closes, bounds) => closes.flatMap(close => {
    const rect = close.getBoundingClientRect(), x = rect.left + rect.width / 2;
    return document.elementFromPoint(x, rect.top + rect.height / 2)?.closest('.idsTabs-close') === close ? [x >= bounds.left && x <= bounds.right] : [];
  }), list);
  expect(reachable.length).toBeGreaterThan(0);
  expect(reachable.every(Boolean)).toBe(true);
  await page.getByRole('tab', { selected: true }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Delete');
  await page.evaluate(() => window.renderTabs({ closable: true, count: 2 }));
  await expect(page.locator('.idsTabs-scroll')).toHaveCount(0);
  await expect(page.getByRole('tab', { selected: true })).toBeFocused();
});

test('issue #224: tooltips name the icon buttons and leave when the list opens', async ({ page, browserName }, testInfo) => {
  await mount(page, testInfo);
  const tooltip = name => page.getByRole('tooltip', { name, exact: true }).or(page.locator('.idsTooltip-root[data-open="true"] .idsTooltip-content', { hasText: name })).first();
  for (const [button, name] of [[previousButton(page), '이전 탭 보기'], [nextButton(page), '다음 탭 보기'], [allButton(page), '전체 탭']]) {
    await button.hover();
    await expect(tooltip(name)).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(page.locator('.idsTooltip-root[data-open="true"]')).toHaveCount(0);
  }
  await page.getByRole('tab', { selected: true }).focus();
  await page.keyboard.press(tabKey(browserName));
  await expect(allButton(page)).toBeFocused();
  await expect(tooltip('전체 탭')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: '전체 탭', exact: true })).toBeVisible();
  await expect(page.locator('.idsTooltip-root[data-open="true"]')).toHaveCount(0);
});

test('issue #224: the button at the end reads as unavailable', { tag: '@theme' }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const look = button => button.evaluate(element => { const style = getComputedStyle(element); return { color: style.color, background: style.backgroundColor, cursor: style.cursor }; });
  const muted = await page.evaluate(() => { const probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'var(--ids-text-disabled)'; const { color } = getComputedStyle(probe); probe.remove(); return color; });
  const clear = 'rgba(0, 0, 0, 0)';
  await previousButton(page).hover();
  await expect.poll(() => look(previousButton(page))).toEqual({ color: muted, background: clear, cursor: 'not-allowed' });
  await page.mouse.down();
  await expect.poll(() => look(previousButton(page))).toEqual({ color: muted, background: clear, cursor: 'not-allowed' });
  await page.mouse.up();
  await nextButton(page).hover();
  await expect.poll(async () => (await look(nextButton(page))).background).not.toBe(clear);
  await page.emulateMedia({ forcedColors: 'active' });
  const gray = await page.evaluate(() => { const probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'GrayText'; const { color } = getComputedStyle(probe); probe.remove(); return color; });
  await expect.poll(async () => (await look(previousButton(page))).color).toBe(gray);
  await expect.poll(async () => (await look(nextButton(page))).color).not.toBe(gray);
});

test('issue #224: reduced motion moves the tabs at once', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, testInfo);
  const moved = await nextButton(page).evaluate(button => { button.click(); return document.querySelector('[role=tablist]').scrollLeft; });
  await rest(page);
  expect(moved).toBeGreaterThan(100);
  expect((await inView(page)).scroll).toBeCloseTo(moved, 0);
});

test('issue #224: touch screens swipe the list and shade the side that hides tabs', { tag: ['@mobile', '@mobile-only'] }, async ({ page }, testInfo) => {
  for (const dir of ['ltr', 'rtl']) {
    await mount(page, testInfo, { dir });
    await expect(previousButton(page)).toBeHidden();
    await expect(nextButton(page)).toBeHidden();
    await expect(allButton(page)).toBeVisible();
    const root = await box(page.locator('.idsTabs-root')), listBox = await box(page.getByRole('tablist'));
    expect(Math.round(root.width - listBox.width)).toBe(Math.round((await box(allButton(page))).width));
    const list = page.getByRole('tablist');
    const read = () => list.evaluate(element => {
      const shade = pseudo => { const style = getComputedStyle(element, pseudo); return style.content === 'none' ? 0 : parseFloat(style.width); };
      const tabs = [...element.querySelectorAll('[role=tab]')].map(tab => tab.getBoundingClientRect());
      return { start: shade('::before'), end: shade('::after'), extra: Math.abs(Math.round(element.scrollWidth - tabs.reduce((sum, rect) => sum + rect.width, 0))) };
    });
    const scrollTo = part => list.evaluate((element, value) => { const room = element.scrollWidth - element.clientWidth; element.scrollTo({ left: (getComputedStyle(element).direction === 'rtl' ? -1 : 1) * room * value, behavior: 'instant' }); }, part);
    await expect.poll(read).toEqual({ start: 0, end: 16, extra: 0 });
    await scrollTo(0.5);
    await expect.poll(read).toEqual({ start: 16, end: 16, extra: 0 });
    // The shades sit on the edges and let the tab underneath take the tap.
    const hits = await list.evaluate(element => { const bounds = element.getBoundingClientRect(), y = bounds.top + bounds.height / 2; return [bounds.left + 4, bounds.right - 4].map(x => !!document.elementFromPoint(x, y)?.closest('[role=tab]')); });
    expect(hits).toEqual([true, true]);
    await scrollTo(1);
    await expect.poll(read).toEqual({ start: 16, end: 0, extra: 0 });
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await read()).toEqual({ start: 0, end: 0, extra: 0 });
    await page.emulateMedia({ forcedColors: 'none' });
  }
  await page.evaluate(() => window.renderTabs({ count: 1 }));
  await expect(page.locator('.idsTabs-allTabs, [data-scroll-start], [data-scroll-end]')).toHaveCount(0);
});
