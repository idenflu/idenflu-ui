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
async function mount(page, testInfo, dir = 'ltr', script = bundle) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head><title>계층 표</title><meta name="viewport" content="width=device-width"><style>body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }</style></head><body><main id="grid"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: script.outputFiles[0].text });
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

// #287, #288, #289: choosing, sorting and loading rows. The app keeps the state, as in the documents.
const controls = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Link, TreeGrid} from './dist/index.js';
      const rows = [
        {id:'hq', name:'본사', count:74, children:[{id:'ops', name:'운영팀', count:26}, {id:'dev', name:'개발팀', count:48}, {id:'closed', name:'출력실', count:null}]},
        {id:'branch', name:'지사', count:42, children:[{id:'sales', name:'영업팀', count:24}, {id:'help', name:'지원팀', count:18}]},
        {id:'lazy', name:'대전지사', count:31, lazy:true},
      ];
      const columns = [
        {id:'name', header:'조직', accessor:item => item.name, sortable:true},
        {id:'count', header:'인원', accessor:item => item.count, align:'end', sortable:true, width:120},
        {id:'link', header:'담당자', accessor:() => '담당자', cell:item => h(Link, {href:'#' + item.id}, '담당자 보기'), width:120},
      ];
      function App() {
        const [status, setStatus] = useState('idle');
        const [mode, setMode] = useState('multiple');
        window.setStatus = setStatus; window.setMode = setMode; window.requests = window.requests ?? 0;
        return h(TreeGrid, {label:'조직', columns, rows, getRowId:item => item.id,
          getChildRows:item => item.lazy ? (status === 'loaded' ? [{id:'lab', name:'연구소', count:31}] : []) : item.children,
          getChildRowsStatus:item => item.lazy ? status : undefined,
          onLoadChildRows:() => { window.requests += 1; setStatus('loading'); },
          defaultExpanded:['hq', 'branch'], selectionMode:mode, isRowSelectable:item => item.id !== 'closed'});
      }
      createRoot(document.getElementById('grid')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const row = (page, name) => page.getByRole('row', { name: new RegExp(name) });
const names = page => body(page).evaluateAll(rows => rows.map(item => item.cells[0].querySelector('[id]:not(input)').textContent));

test('rows of two parents are chosen by press and key, and stay chosen while a parent is closed', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo, 'ltr', controls);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await row(page, '개발팀').getByRole('checkbox', { includeHidden: true }).click();
  await expect(row(page, '개발팀')).toHaveAttribute('aria-selected', 'true');
  await row(page, '영업팀').getByRole('rowheader').press('Space');
  await expect(row(page, '영업팀')).toHaveAttribute('aria-selected', 'true');
  // The parents are rows of their own, and a link or a toggle only does its own job.
  await expect(row(page, '본사')).toHaveAttribute('aria-selected', 'false');
  await row(page, '운영팀').getByRole('link').click();
  await expect(row(page, '운영팀')).toHaveAttribute('aria-selected', 'false');
  await row(page, '본사').getByRole('button').click();
  await expect(row(page, '개발팀')).toHaveCount(0);
  await expect(row(page, '본사')).toHaveAttribute('aria-selected', 'false');
  await row(page, '본사').getByRole('button').click();
  await expect(row(page, '개발팀')).toHaveAttribute('aria-selected', 'true');
  await expect(row(page, '출력실')).not.toHaveAttribute('aria-selected', /./);
  // Buttons, boxes and names stand in one line, inside their cell.
  const uneven = await body(page).evaluateAll(rows => rows.filter(item => {
    const cell = item.cells[0].getBoundingClientRect(), box = item.querySelector('input').getBoundingClientRect(), name = item.cells[0].querySelector('[id]:not(input)').getBoundingClientRect();
    return Math.abs((box.top + box.bottom) - (name.top + name.bottom)) > 4 || box.left < cell.left || name.right > cell.right + 0.5 || box.right > name.left;
  }).map(item => item.textContent));
  expect(uneven).toEqual([]);
  const { unexpected } = await auditAxe(page, { include: '#grid' });
  expect(unexpected).toEqual([]);
  await page.evaluate(() => window.setMode('single'));
  await expect(page.locator('[aria-selected="true"]')).toHaveCount(1);
});

test('a heading sorts brothers and sisters and keeps the focus and the open rows', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo, 'ltr', controls);
  const start = await names(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const heading = page.getByRole('columnheader', { name: /인원/ }), button = heading.getByRole('button');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(heading).toHaveAttribute('aria-sort', 'ascending');
  expect(await names(page)).toEqual(['대전지사', '지사', '지원팀', '영업팀', '본사', '운영팀', '개발팀', '출력실']);
  await page.keyboard.press('Space');
  await expect(heading).toHaveAttribute('aria-sort', 'descending');
  // The row without a number stays last both ways.
  expect(await names(page)).toEqual(['본사', '개발팀', '운영팀', '출력실', '지사', '영업팀', '지원팀', '대전지사']);
  await expect(button).toBeFocused();
  await button.click();
  await expect(heading).toHaveAttribute('aria-sort', 'none');
  expect(await names(page)).toEqual(start);
});

test('a parent waits, fails and loads in its own place, always at the height of a row', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  await mount(page, testInfo, 'ltr', controls);
  const parent = row(page, '대전지사').first(), state = page.locator('tr[data-status]');
  await parent.getByRole('button').click();
  await expect(state).toHaveAttribute('data-status', 'loading');
  const height = async item => (await item.boundingBox()).height, usual = await height(parent);
  expect(Math.abs(await height(state) - usual)).toBeLessThanOrEqual(1);
  // Closing and opening while it waits asks for nothing new.
  await parent.getByRole('button').click();
  await parent.getByRole('button').click();
  expect(await page.evaluate(() => window.requests)).toBe(1);
  await page.evaluate(() => window.setStatus('error'));
  const retry = state.getByRole('button', { name: '대전지사 다시 시도' });
  await expect(retry).toBeInViewport({ ratio: 1 });
  expect(Math.abs(await height(state) - usual)).toBeLessThanOrEqual(1);
  const { unexpected } = await auditAxe(page, { include: '#grid' });
  expect(unexpected).toEqual([]);
  await retry.click();
  await expect(state).toHaveAttribute('data-status', 'loading');
  await expect(state.getByRole('gridcell')).toBeFocused();
  expect(await page.evaluate(() => window.requests)).toBe(2);
  await page.evaluate(() => window.setStatus('loaded'));
  await expect(row(page, '연구소')).toBeVisible();
  await expect(parent.getByRole('rowheader')).toBeFocused();
});

// The first column and the header stay in place on their own or together.
const pinnedBundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {TreeGrid} from './dist/index.js';
      const team = (parent, index) => ({id:parent + index, name:'팀 ' + index});
      const rows = ['a', 'b', 'c'].map(id => ({id, name:'본부 ' + id, children:[1, 2, 3, 4].map(index => team(id, index))}));
      const columns = [
        {id:'name', header:'조직', accessor:item => item.name, width:140, sortable:true},
        ...[1, 2, 3, 4, 5, 6, 7, 8].map(month => ({id:'m' + month, header:month + '월', accessor:item => item.id + '-' + month, width:120, sortable:true})),
      ];
      window.show = props => root.render(h(TreeGrid, {label:'조직', columns, rows, getRowId:item => item.id, getChildRows:item => item.children, defaultExpanded:['a', 'b', 'c'],
        getChildRowsStatus:item => item.id === 'c' ? 'error' : undefined, selectionMode:'multiple', defaultSelectedRowIds:['a1'], ...props}));
      // Force horizontal overflow on desktop too, keeping the mobile viewport's smaller width.
      const grid = document.getElementById('grid');
      grid.style.maxWidth = '640px';
      const root = createRoot(grid);
      window.show({stickyFirstColumn:true, maxHeight:240});
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
async function scrollTo(page, left, top) {
  const position = await page.getByRole('region').evaluate((node, [x, y]) => {
    node.scrollLeft = getComputedStyle(node).direction === 'rtl' ? -x : x;
    node.scrollTop = y;
    return [Math.abs(node.scrollLeft), node.scrollTop];
  }, [left, top]);
  expect(position).toEqual([left, top]);
}
/** Where the first header, the first cell of a row and the area start. The start is right in RTL. */
const edges = page => page.getByRole('region').evaluate(node => {
  const rtl = getComputedStyle(node).direction === 'rtl', view = node.getBoundingClientRect();
  const start = item => { const box = item.getBoundingClientRect(); return Math.round(rtl ? view.right - box.right : box.left - view.left); };
  const top = item => Math.round(item.getBoundingClientRect().top - view.top);
  return { header: [start(node.querySelector('th')), top(node.querySelector('th'))], cell: start(node.querySelector('tbody td')) };
});

for (const dir of ['ltr', 'rtl']) {
  test(`the first column and header stay above scrolled cells (${dir})`, { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
    await mount(page, testInfo, dir, pinnedBundle);
    await scrollTo(page, 200, 90);
    expect(await edges(page)).toEqual({ header: [0, 0], cell: 0 });
    // The pinned cells are what the pointer finds, and they let nothing through.
    const found = await page.getByRole('region').evaluate(node => {
      const rtl = getComputedStyle(node).direction === 'rtl', view = node.getBoundingClientRect(), x = rtl ? view.right - 100 : view.left + 100;
      const clear = color => /rgba\(.*, 0\)|transparent/.test(color);
      const row = [...node.querySelectorAll('tbody tr:not([data-status])')].find(item => item.getBoundingClientRect().top > view.top + 60);
      const box = row.getBoundingClientRect(), at = y => document.elementFromPoint(x, y).closest('th, td');
      return { corner: at(view.top + 10) === node.querySelector('th'), name: at(box.top + box.height / 2) === row.cells[0],
        opaque: [...node.querySelectorAll('[data-pinned]')].every(cell => !clear(getComputedStyle(cell).backgroundColor)) };
    });
    expect(found).toEqual({ corner: true, name: true, opaque: true });
    const [selected, plain] = await body(page).evaluateAll(rows => [1, 2].map(index => [getComputedStyle(rows[index]).backgroundColor, getComputedStyle(rows[index].cells[0]).backgroundColor]));
    expect(selected[0]).toBe(selected[1]);
    expect(plain[0]).toBe(plain[1]);
    expect(selected[0]).not.toBe(plain[0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await auditAxe(page, { include: '#grid' })).unexpected).toEqual([]);
  });

  test(`arrow keys never leave the focus behind the pinned parts (${dir})`, { tag: '@mobile' }, async ({ page }, testInfo) => {
    await mount(page, testInfo, dir, pinnedBundle);
    await body(page).first().locator('td').first().focus();
    const clear = () => page.getByRole('region').evaluate(node => {
      const cell = document.activeElement, view = node.getBoundingClientRect(), box = cell.getBoundingClientRect();
      const head = node.querySelector('thead').getBoundingClientRect(), first = node.querySelector('tbody td').getBoundingClientRect(), rtl = getComputedStyle(node).direction === 'rtl';
      const spans = cell.colSpan > 1, own = spans || !cell.cellIndex;
      const left = view.left + (rtl || own ? 0 : first.width), right = view.left + node.clientWidth - (rtl && !own ? first.width : 0);
      return box.top >= head.bottom - 1 && box.bottom <= view.top + node.clientTop + node.clientHeight + 1 && (spans || (box.left >= left - 1 && box.right <= right + 1));
    });
    const [forward, back] = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    const keys = [...Array(8).fill(forward), ...Array(15).fill('ArrowDown'), ...Array(15).fill('ArrowUp'), ...Array(7).fill(back)];
    for (const [index, key] of keys.entries()) {
      await page.keyboard.press(key);
      expect(await clear(), `${index}: ${key}`).toBe(true);
    }
  });
}

test('each part is pinned alone and the state of child rows keeps its text in view', async ({ page }, testInfo) => {
  await mount(page, testInfo, 'ltr', pinnedBundle);
  await page.evaluate(() => window.show({ stickyFirstColumn: true }));
  await expect(page.getByRole('region')).not.toHaveAttribute('data-scroll-vertically', 'true');
  await scrollTo(page, 200, 0);
  expect((await edges(page)).cell).toBe(0);
  const area = await page.getByRole('region').boundingBox(), retry = await page.getByRole('button', { name: '본부 c 다시 시도' }).boundingBox();
  expect(retry.x).toBeGreaterThanOrEqual(area.x);
  await page.evaluate(() => window.show({ maxHeight: 240 }));
  await expect(page.getByRole('region')).toHaveAttribute('data-scroll-vertically', 'true');
  await scrollTo(page, 200, 90);
  expect(await edges(page)).toEqual({ header: [-200, 0], cell: -200 });
});

test('the first column scrolls away while there is no room beside it', async ({ page }, testInfo) => {
  await mount(page, testInfo, 'ltr', pinnedBundle);
  const width = value => page.locator('#grid').evaluate((node, next) => { node.style.width = next; }, value);
  // 140px for the name and 120px for a month.
  await width('260px');
  await scrollTo(page, 100, 0);
  expect((await edges(page)).cell).toBe(0);
  await width('250px');
  await scrollTo(page, 100, 0);
  expect((await edges(page)).cell).toBe(-100);
});
