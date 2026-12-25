const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// #261: TreeGrid with the built package and styles.css alone. State and roles are checked in packages/react/tests/tree-grid.test.mjs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {TreeGrid} from './dist/index.js';
      const row = (id, name, count, children) => ({id, name, count, children});
      const rows = [
        row('hq', '본사', 1284000, [
          row('dev', '개발부', 840000, [row('dev-ops', '운영팀', 320000), row('dev-long', '디지털 전환 및 고객 경험 플랫폼 서비스 운영 자동화와 품질을 함께 관리하는 팀', 520000)]),
          row('ops', '운영팀', 444000),
        ]),
        row('branch', '지사', 98000, [row('branch-ops', '운영팀', 98000)]),
      ];
      const columns = [
        {id:'name', header:'조직', accessor:item => item.name},
        {id:'count', header:'처리 건수', accessor:item => item.count, cell:item => item.count.toLocaleString('ko-KR') + '건', align:'end', width:140},
        {id:'state', header:'상태', accessor:() => '정상', width:120},
        {id:'last', header:'마지막 열', accessor:item => item.id, width:140},
      ];
      function App() {
        const [expanded, setExpanded] = useState(['hq', 'dev']);
        window.collapseAll = () => setExpanded([]);
        return h(TreeGrid, {label:'조직', columns, rows, getRowId:item => item.id, getChildRows:item => item.children, expanded, onExpandedChange:setExpanded, showColumnDividers:true});
      }
      createRoot(document.getElementById('grid')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
async function mount(page, testInfo, dir = 'ltr') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head><title>계층 표</title><meta name="viewport" content="width=device-width"><style>body { margin:0; padding:16px; }</style></head><body><main id="grid"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await expect(page.getByRole('treegrid', { name: '조직' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const body = page => page.locator('tbody tr');

test('every level, long name and last column fits or scrolls into view', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const layout = await body(page).evaluateAll(rows => rows.map(row => {
    const name = row.querySelector('[id]'), cell = row.cells[0].getBoundingClientRect(), box = name.getBoundingClientRect();
    return { left: Math.round(box.left - cell.left), inside: box.right <= cell.right + 0.5, cut: [...row.cells].some(item => item.scrollWidth > item.clientWidth + 1) };
  }));
  // 본사, 개발부, 운영팀, the long team, 운영팀, 지사. Each level moves by one step, with or without a button.
  const [first, second, third] = layout.map(({ left }) => left);
  expect(second - first).toBe(20);
  expect(layout.map(({ left }) => left)).toEqual([first, second, third, third, second, first]);
  expect(third - second).toBe(20);
  expect(layout.every(({ inside, cut }) => inside && !cut)).toBe(true);
  // The keys bring the last column into the scroll area.
  await page.keyboard.press('Tab');
  await page.keyboard.press('End');
  const last = body(page).first().locator('td').last();
  await expect(last).toBeFocused();
  const [cell, area] = await Promise.all([last.boundingBox(), page.getByRole('region').boundingBox()]);
  expect(cell.x + cell.width).toBeLessThanOrEqual(area.x + area.width + 1);
  await page.keyboard.press('Home');
  expect(await page.getByRole('region').evaluate(node => node.scrollLeft)).toBe(0);
  expect((await auditAxe(page, { include: '#grid' })).unexpected).toEqual([]);
});

test('the button opens rows by mouse and touch and is large enough to press', { tag: '@mobile' }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const button = page.getByRole('button', { name: '개발부 접기' });
  const press = locator => testInfo.project.use.hasTouch ? locator.tap() : locator.click();
  const size = await button.evaluate(node => {
    const { left, top, height } = node.getBoundingClientRect(), hit = (x, y) => document.elementFromPoint(x, y) === node;
    return { width: node.offsetWidth, padding: hit(left - 6, top + height / 2) && hit(left + 12, top - 6) && hit(left + 12, top + height + 6) };
  });
  expect(size).toEqual({ width: 24, padding: true });
  await press(button);
  await expect(body(page)).toHaveCount(4);
  await expect(page.getByRole('rowheader', { name: '개발부' })).toBeFocused();
  await press(page.getByRole('button', { name: '개발부 펼치기' }));
  await expect(body(page)).toHaveCount(6);
});

test('a focused row that closes hands its focus ring to its visible parent', { tag: '@theme' }, async ({ page }, testInfo) => {
  await mount(page, testInfo);
  // Tab should reach the next control, without relying on how the browser
  // reports activeElement when focus moves to its own address bar.
  await page.locator('main').evaluate(main => main.insertAdjacentHTML('afterend', '<input aria-label="목록 다음">'));
  await page.keyboard.press('Tab');
  for (const key of ['ArrowDown', 'ArrowDown']) await page.keyboard.press(key);
  await expect(body(page).nth(2).locator('td').first()).toBeFocused();
  await page.evaluate(() => window.collapseAll());
  const parent = page.getByRole('rowheader', { name: '본사' });
  await expect(parent).toBeFocused();
  expect(await parent.evaluate(node => { const style = getComputedStyle(node); return [style.outlineStyle, style.outlineWidth, style.outlineOffset]; })).toEqual(['solid', '2px', '-2px']);
  await page.keyboard.press('ArrowRight');
  await expect(body(page)).toHaveCount(4);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('textbox', { name: '목록 다음' })).toBeFocused();
});

test('right-to-left pages mirror the arrows and their keys', async ({ page }, testInfo) => {
  await mount(page, testInfo, 'rtl');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expect(body(page)).toHaveCount(2);
  const arrow = page.getByRole('button', { name: '본사 펼치기' }).locator('svg');
  expect(await arrow.evaluate(node => getComputedStyle(node).transform)).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  await page.keyboard.press('ArrowLeft');
  await expect(body(page)).toHaveCount(6);
  await page.keyboard.press('ArrowLeft');
  await expect(body(page).first().locator('td').nth(1)).toBeFocused();
});
