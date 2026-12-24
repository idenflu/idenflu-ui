const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #79: with only the public package and styles.css, a search or condition reset made with Enter
// or Space keeps focus where the next search is typed, or in the first column filter when the
// grid has no search field. A reset the owner applies later never takes focus back.
const script = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
    import {createElement as h, useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import {DataGrid} from './dist/index.js';
    const rows = [
      {id:'p1', name:'디자인 시스템', owner:'김민수'},
      {id:'p2', name:'결제 개선', owner:'이서연'},
      {id:'p3', name:'접근성 점검', owner:'박지훈'},
    ];
    const columns = [
      {id:'name', header:'프로젝트', accessor:row => row.name, filter:'text'},
      {id:'owner', header:'담당자', accessor:row => row.owner, filter:'text'},
    ];
    const base = {rows, columns, getRowId:row => row.id, getRowLabel:row => row.name, pagination:false};
    window.resetRequests = 0;
    // The owner applies typed text at once but clears the search only when the test says so.
    function Deferred() {
      const [query, setQuery] = useState('');
      window.applyReset = () => setQuery('');
      return h(DataGrid, {...base, label:'지연 목록', searchLabel:'지연 검색', query,
        onQueryChange: next => { if (next) setQuery(next); else window.resetRequests += 1; }});
    }
    function App() {
      return h('main', null, h('h1', null, '초기화 후 포커스'),
        h(DataGrid, {...base, label:'프로젝트 목록', searchLabel:'프로젝트 검색', selectable:true}),
        h(DataGrid, {...base, label:'필터 목록', searchable:false}),
        h(Deferred));
    }
    createRoot(document.getElementById('root')).render(h(App));
  ` },
  bundle: true, write: false, logLevel: 'silent',
}).outputFiles[0].text;

async function mount(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>초기화 후 포커스</title><style>
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    main { display:grid; gap:32px; max-width:960px; }
  </style></head><body><div id="root"></div></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('group', { name: '지연 목록', exact: true })).toBeVisible();
}
const grid = (page, name) => page.getByRole('group', { name, exact: true });

test('clearing the search with Enter or Space keeps typing in the search field', async ({ page }) => {
  await mount(page);
  const projects = grid(page, '프로젝트 목록');
  const search = projects.getByRole('searchbox', { name: '프로젝트 검색', exact: true });
  const clear = projects.getByRole('button', { name: '검색 초기화', exact: true });
  const density = projects.getByRole('button', { name: '촘촘한 행 간격', exact: true });
  const rows = projects.locator('tbody tr[data-grid-row-id]');
  for (const key of ['Enter', 'Space']) {
    await search.fill('결제');
    await expect(rows).toHaveCount(1);
    await clear.focus();
    await clear.press(key);
    await expect(clear).toHaveCount(0);
    await expect(search, `${key}: focus stays in the grid`).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(rows).toHaveCount(3);
    await page.keyboard.press('Tab');
    await expect(density, `${key}: Tab continues to the next tool`).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(search).toBeFocused();
    await page.keyboard.type('접근');
    await expect(search).toHaveValue('접근');
    await expect(rows).toHaveCount(1);
  }
});

test('the condition reset with Enter or Space returns to the search field and keeps the selection', {tag:'@mobile'}, async ({ page }) => {
  await mount(page);
  const projects = grid(page, '프로젝트 목록');
  const search = projects.getByRole('searchbox', { name: '프로젝트 검색', exact: true });
  const owner = projects.getByRole('textbox', { name: '담당자 필터', exact: true });
  const reset = projects.locator('.idsDataGrid-state').getByRole('button', { name: '조건 초기화', exact: true });
  const rows = projects.locator('tbody tr[data-grid-row-id]');
  const count = projects.locator('.idsDataGrid-selectionCount');
  await rows.first().getByRole('checkbox').check();
  await expect(count).toHaveText('1개 선택됨');
  for (const key of ['Enter', 'Space']) {
    await owner.fill('김');
    await search.fill('없는 프로젝트');
    await expect(rows).toHaveCount(0);
    await reset.focus();
    await reset.press(key);
    await expect(reset).toHaveCount(0);
    await expect(search, `${key}: focus returns to the search field`).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(owner).toHaveValue('');
    await expect(rows).toHaveCount(3);
    await expect(count).toHaveText('1개 선택됨');
    // With a row selected, the selection tools follow the search field.
    await page.keyboard.press('Tab');
    await expect(projects.getByRole('button', { name: '선택 해제', exact: true })).toBeFocused();
  }
});

test('without a search field the resets continue in the first column filter', async ({ page }) => {
  await mount(page);
  const filters = grid(page, '필터 목록');
  const name = filters.getByRole('textbox', { name: '프로젝트 필터', exact: true });
  const owner = filters.getByRole('textbox', { name: '담당자 필터', exact: true });
  await expect(filters.getByRole('searchbox')).toHaveCount(0);
  await owner.fill('없는 담당자');
  const reset = filters.locator('.idsDataGrid-state').getByRole('button', { name: '조건 초기화', exact: true });
  await reset.focus();
  await reset.press('Enter');
  await expect(reset).toHaveCount(0);
  await expect(name).toBeFocused();
  await expect(owner).toHaveValue('');
  await page.keyboard.press('Tab');
  await expect(owner).toBeFocused();

  await name.fill('디자인');
  const toolbarReset = filters.getByRole('button', { name: '필터 초기화', exact: true });
  await toolbarReset.focus();
  await toolbarReset.press('Space');
  await expect(toolbarReset).toHaveCount(0);
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
  await expect(filters.locator('tbody tr[data-grid-row-id]')).toHaveCount(3);
  await page.keyboard.press('Tab');
  await expect(owner).toBeFocused();
});

test('a reset the owner applies later returns focus only while the user stays on the button', async ({ page }) => {
  await mount(page);
  const deferred = grid(page, '지연 목록');
  const search = deferred.getByRole('searchbox', { name: '지연 검색', exact: true });
  const clear = deferred.getByRole('button', { name: '검색 초기화', exact: true });
  const density = deferred.getByRole('button', { name: '촘촘한 행 간격', exact: true });
  const requests = () => page.evaluate(() => window.resetRequests);
  const request = async key => {
    await search.fill('결제');
    const before = await requests();
    await clear.focus();
    await clear.press(key);
    await expect.poll(requests).toBe(before + 1);
  };

  await request('Enter');
  await expect(clear, 'nothing moves before the owner applies the reset').toBeFocused();
  await page.evaluate(() => window.applyReset());
  await expect(clear).toHaveCount(0);
  await expect(search).toBeFocused();

  await request('Space');
  await page.keyboard.press('Tab');
  await expect(density).toBeFocused();
  await page.evaluate(() => window.applyReset());
  await expect(search).toHaveValue('');
  await expect(clear).toHaveCount(0);
  await expect(density, 'focus stays on the tool the user moved to').toBeFocused();

  await request('Enter');
  await page.getByRole('heading', { name: '초기화 후 포커스', exact: true }).click();
  await page.evaluate(() => window.applyReset());
  await expect(search).toHaveValue('');
  await expect(clear).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === document.body), 'a click elsewhere is respected').toBe(true);
});
