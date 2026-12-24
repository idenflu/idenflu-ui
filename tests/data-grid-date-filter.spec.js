const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #222: a date column filters by a range in the header row. Only the public package and
// styles.css are loaded.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {DataGrid, LocaleProvider} from './dist/index.js';
      const dues = {'첫날':'2026-12-01', '중간':'2026-12-10', '끝날':'2026-12-24', '다음 달':'2027-01-05', '빈 값':null,
        '날짜 아님':'미정', '늦은 시각':'2026-12-24T23:30:00Z', '이른 시각':'2026-12-01 00:10', '없는 날':'2026-02-30'};
      const rows = Object.entries(dues).map(([name, due], index) => ({id:String(index), name, due}));
      const many = Array.from({length:400}, (_, index) => ({id:'m' + index, name:'작업 ' + index, due:'2026-12-' + String(index % 28 + 1).padStart(2, '0')}));
      const columns = width => [
        {id:'name', header:'작업', accessor:row => row.name, width:140, pinned:'start', filter:'text'},
        {id:'due', header:'마감일', accessor:row => row.due, width, filter:'date', editable:true},
      ];
      const options = new URLSearchParams(location.search);
      function App() {
        const [filters, setFilters] = useState(JSON.parse(options.get('filters') ?? '{}'));
        window.filters = filters;
        window.restore = setFilters;
        const virtual = options.has('virtual');
        return h(LocaleProvider, {locale:options.get('locale') ?? 'ko'},
          h('div', {style:{width:options.get('width') ? Number(options.get('width')) : undefined}},
            h(DataGrid, {label:'작업 목록', rows:virtual ? many : rows, columns:columns(Number(options.get('column') ?? 160)), getRowId:row => row.id,
              getRowLabel:row => row.name, filters, onFiltersChange:setFilters, onCellEdit:() => {}, defaultPageSize:20,
              defaultHiddenColumnIds:options.has('hidden') ? ['due'] : [], virtualized:virtual, maxHeight:virtual ? 260 : undefined})));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, options = {}) {
  await page.goto(`/scripts/fixtures/package-smoke.html?${new URLSearchParams(options)}`);
  await page.evaluate(() => { document.body.innerHTML = '<div id="fixture"></div>'; });
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('table')).toBeVisible();
}
const from = page => page.getByRole('textbox', {name:'마감일 시작일', exact:true});
const to = page => page.getByRole('textbox', {name:'마감일 종료일', exact:true});
const names = page => page.locator('tbody tr[data-grid-row-id] > :first-child').allInnerTexts();
const fill = async (input, value) => { await input.fill(value); await input.press('Enter'); };

for (const timezoneId of ['Asia/Seoul', 'UTC', 'America/Los_Angeles']) {
  test.describe(timezoneId, () => {
    test.use({timezoneId});
    test('a range keeps the rows written within it, both ends included', async ({page}) => {
      await mount(page);
      const all = await names(page);
      expect(all).toHaveLength(9);
      await fill(from(page), '2026-12-01');
      expect(await names(page)).toEqual(['첫날', '중간', '끝날', '다음 달', '늦은 시각', '이른 시각']);
      await fill(to(page), '2026-12-24');
      expect(await names(page)).toEqual(['첫날', '중간', '끝날', '늦은 시각', '이른 시각']);
      expect(await page.evaluate(() => window.filters)).toEqual({due:{min:'2026-12-01', max:'2026-12-24'}});
      await fill(from(page), '');
      expect(await names(page)).toEqual(['첫날', '중간', '끝날', '늦은 시각', '이른 시각']);
      expect(await page.evaluate(() => window.filters)).toEqual({due:{max:'2026-12-24'}});
      await fill(to(page), '');
      expect(await names(page)).toEqual(all);

      // The calendar stores the pressed day, not one shifted by the time zone.
      await fill(from(page), '2026-12-10');
      await page.getByRole('group', {name:'마감일 필터'}).getByRole('button', {name:'달력 열기'}).click();
      await page.getByRole('dialog').getByRole('gridcell').getByText('24', {exact:true}).click();
      expect(await page.evaluate(() => window.filters)).toEqual({due:{min:'2026-12-10', max:'2026-12-24'}});
      expect(await names(page)).toEqual(['중간', '끝날', '늦은 시각']);
    });
  });
}

test('the app stores and restores a range, and clearing filters shows every row', async ({page}) => {
  await mount(page, {filters:JSON.stringify({due:{min:'2026-12-05', max:'2026-12-20'}})});
  expect(await names(page)).toEqual(['중간']);
  await expect(from(page)).toHaveValue('2026-12-05');
  await expect(to(page)).toHaveValue('2026-12-20');
  await page.getByRole('button', {name:'필터 초기화', exact:true}).click();
  expect(await names(page)).toHaveLength(9);
  await expect(from(page)).toHaveValue('');
  expect(await page.evaluate(() => window.filters)).toEqual({});
  await page.evaluate(() => window.restore({due:{min:'2027-01-01'}}));
  await expect.poll(() => names(page)).toEqual(['다음 달']);
  // Bounds that are not dates narrow nothing, like the number filter.
  await page.evaluate(() => window.restore({due:{min:'언젠가'}}));
  await expect.poll(() => names(page)).toHaveLength(9);
});

test('a hidden date column names its range in both languages', async ({page}) => {
  const cases = [
    [{min:'2026-12-01', max:'2026-12-24'}, '마감일 · 2026-12-01–2026-12-24', '2026-12-01–2026-12-24'],
    [{min:'2026-12-01'}, '마감일 · 2026-12-01부터', 'From 2026-12-01'],
    [{max:'2026-12-24'}, '마감일 · 2026-12-24까지', 'Through 2026-12-24'],
  ];
  for (const [range, korean, english] of cases) {
    await mount(page, {hidden:'', filters:JSON.stringify({due:range})});
    await expect(page.locator('.idsDataGrid-hiddenFilters .idsChip-root')).toContainText(korean);
    await mount(page, {hidden:'', locale:'en', filters:JSON.stringify({due:range})});
    await expect(page.locator('.idsDataGrid-hiddenFilters .idsChip-root')).toContainText(english);
  }
});

test('keyboard opens the calendar, picks a range and returns to the filter', async ({page}) => {
  await mount(page);
  const button = page.getByRole('group', {name:'마감일 필터'}).getByRole('button', {name:'달력 열기'});
  await fill(from(page), '2026-12-10');
  await to(page).focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => window.filters)).toEqual({due:{min:'2026-12-10', max:'2026-12-24'}});
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test('the calendar is not cut in narrow, scrolled and virtual grids', async ({page}) => {
  for (const options of [{width:320, column:110}, {width:320, column:300}, {virtual:'', width:320, column:200}, {virtual:'', column:160}]) {
    await mount(page, options);
    const context = JSON.stringify(options);
    const scroll = page.locator('.idsDataGrid-viewport [class*="scroll"], .idsTable-container').first();
    await scroll.evaluate(node => { node.scrollLeft = node.scrollWidth; });
    await page.getByRole('group', {name:'마감일 필터'}).getByRole('button', {name:'달력 열기'}).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog, context).toBeVisible();
    // Every corner of the panel belongs to it, so no table part covers or clips it.
    expect(await dialog.evaluate(node => {
      const {left, right, top, bottom} = node.getBoundingClientRect();
      return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
        && [[left + 4, top + 4], [right - 4, top + 4], [left + 4, bottom - 4], [right - 4, bottom - 4]].every(([x, y]) => node.contains(document.elementFromPoint(x, y)));
    }), context).toBe(true);
    await dialog.getByRole('gridcell').getByText('15', {exact:true}).first().click();
    await expect(dialog, context).toBeVisible();
    await dialog.getByRole('gridcell').getByText('16', {exact:true}).first().click();
    await expect(dialog, context).toBeHidden();
    expect(Object.keys(await page.evaluate(() => window.filters.due)), context).toEqual(['min', 'max']);
  }
});

test('an unsaved cell keeps its place when a date is chosen', async ({page}) => {
  await mount(page);
  await page.getByRole('button', {name:/첫날.*마감일/}).click();
  const editor = page.locator('.idsDataGrid-editor input');
  await editor.fill('2026-12-02');
  await page.getByRole('group', {name:'마감일 필터'}).getByRole('button', {name:'달력 열기'}).click();
  const days = page.getByRole('dialog').getByRole('gridcell');
  if (await days.count()) await days.getByText('15', {exact:true}).first().click();
  await expect(editor).toHaveValue('2026-12-02');
  await expect(editor).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.filters)).toEqual({});
});
