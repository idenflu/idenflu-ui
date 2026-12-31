const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #351: an inquiry list and an entry form keep their proportions at each screen density.
const areas = ['none', 'compact', 'default', 'comfortable'];
const base = { none: 36, compact: 32, default: 36, comfortable: 40 };

const bundle = buildSync({
  stdin: {
    resolveDir: resolve(__dirname, '../packages/react'),
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, TextField, Card, CardTitle, CardFooter, DataGrid, FilterBar} from './dist/index.js';
      import {createDensityCss} from './dist/theme.cjs';
      function Grid({name, ...props}) {
        const [rows, setRows] = useState([{id:'a', project:'봄 기획전', owner:'김하늘'}, {id:'b', project:'멤버십 개편', owner:'이바다'}]);
        return h(DataGrid, {label:name, rows, getRowId:row => row.id, selectable:true,
          columns:[{id:'project', header:'프로젝트', accessor:row => row.project, editable:true, valueSetter:(row, value) => ({...row, project:String(value)})},
            {id:'owner', header:'담당자', accessor:row => row.owner}],
          onCellEdit:change => setRows(list => list.map(row => row.id === change.rowId ? change.nextRow : row)), ...props});
      }
      const screen = area => h('section', {key:area, 'data-area':area, ...(area === 'none' ? {} : {'data-screen-density':area})},
        h(FilterBar, {label:area + ' 조회', onSearch() {}, onReset() {}}, h(TextField, {label:'검색어'})),
        h('div', {className:'form'},
          h(TextField, {label:'외부 협력사와 함께 확인할 프로젝트의 긴 이름', helperText:'목록과 알림에 표시합니다.', error:'프로젝트 이름을 입력해 주세요. 공백만으로는 저장할 수 없고 같은 이름은 다시 쓸 수 없습니다.'}),
          h('div', {className:'actions'}, ...['sm','md','lg'].map(size => h(Button, {key:size, size, 'data-size-button':size}, '저장')))),
        h(Card, null, h(CardTitle, null, '요약'), h(CardFooter, null, h(Button, {variant:'outline'}, '자세히'))),
        h('div', {'data-grid':'default'}, h(Grid, {name:area + ' 목록', pagination:{pageSize:10}})),
        h('div', {'data-grid':'compact'}, h(Grid, {name:area + ' 조밀 목록', density:'compact', pagination:false})));
      createRoot(document.querySelector('#app')).render(h('main', null,
        h('style', null, createDensityCss() + ' .app-controls { --ids-control-base-height: 44px; }'),
        areas.map(screen),
        h('section', {'data-screen-density':'compact'},
          h('div', {'data-screen-density':'default', 'data-nested':true}, h(Button, null, '안쪽')),
          h(Button, {'data-outer':true}, '바깥')),
        h('section', {'data-screen-density':'comfortable', className:'app-controls', 'data-override':true}, h(Button, null, '앱 설정'))));
    `.replace('areas.map', JSON.stringify(areas) + '.map'),
  },
  bundle: true, write: false,
}).outputFiles[0].text;

async function mount(page, testInfo) {
  const theme = testInfo.project.use.colorScheme ?? 'light';
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      *, *::before, *::after { transition:none !important; }
      body { margin:0; background:var(--ids-canvas); }
      main { max-width:720px; padding:8px; }
      section, .form { display:grid; grid-template-columns:minmax(0, 1fr); gap:var(--ids-space-03); }
      section { margin-bottom:24px; }
      .actions { display:flex; flex-wrap:wrap; align-items:flex-start; gap:var(--ids-space-02); }
    </style>
    <div id="app"></div></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: bundle });
  await page.locator('[data-override]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return theme;
}

const measure = area => area.evaluate(section => {
  const height = selector => section.querySelector(selector).getBoundingClientRect().height;
  const style = selector => getComputedStyle(section.querySelector(selector));
  return {
    sm: height('[data-size-button="sm"]'), md: height('[data-size-button="md"]'), lg: height('[data-size-button="lg"]'),
    head: height('[data-grid="default"] thead tr'), row: height('[data-grid="default"] tbody tr'),
    compactHead: height('[data-grid="compact"] thead tr'), compactRow: height('[data-grid="compact"] tbody tr'),
    card: style('.idsCard-root').paddingTop, footer: style('.idsCard-footer').marginTop,
    toolbar: style('[data-grid="default"] .idsDataGrid-toolbar').paddingTop,
    font: style('[data-grid="default"] tbody td:last-child').fontSize,
    radius: style('[data-size-button="md"]').borderRadius,
  };
});

/** Error text stays between its field and the buttons, and nothing spills out sideways. */
async function readable(page, area, label) {
  const field = area.locator('.form .idsField-root').first();
  const [error, input, actions] = [
    await field.locator('.idsField-error').boundingBox(),
    await field.locator('input').boundingBox(),
    await area.locator('.actions').boundingBox(),
  ];
  expect(error.y, `${label} error below the input`).toBeGreaterThanOrEqual(input.y + input.height - 0.5);
  expect(actions.y, `${label} buttons below the error`).toBeGreaterThanOrEqual(error.y + error.height - 0.5);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${label} page overflow`).toBeLessThanOrEqual(0);
}

test('screen densities keep list and form proportions, explicit sizes and nested areas @theme @mobile', async ({ page }, testInfo) => {
  const theme = await mount(page, testInfo);
  const facts = {};
  for (const name of areas) facts[name] = await measure(page.locator(`[data-area="${name}"]`));

  // Without the attribute the screen is the default one.
  expect(facts.default).toEqual(facts.none);
  for (const name of areas) {
    const item = facts[name];
    // Explicit sizes stay 4px around the density height.
    expect([item.sm, item.md, item.lg], `${theme} ${name} buttons`).toEqual([base[name] - 4, base[name], base[name] + 4]);
    // The DataGrid header follows the density; its own compact rows stay tighter than the default.
    expect(item.head, `${theme} ${name} header`).toBeCloseTo(base[name] + 12, 0);
    expect(item.compactHead, `${theme} ${name} compact header`).toBeCloseTo(base[name] + 4, 0);
    expect(item.compactRow, `${theme} ${name} compact row`).toBeLessThan(item.row);
    expect(item.head, `${theme} ${name} header above rows`).toBeGreaterThan(item.row);
    expect([item.font, item.radius], `${theme} ${name} keeps type and corners`).toEqual([facts.none.font, facts.none.radius]);
  }
  for (const key of ['row', 'head', 'compactRow']) {
    expect(facts.compact[key], key).toBeLessThan(facts.default[key]);
    expect(facts.comfortable[key], key).toBeGreaterThan(facts.default[key]);
  }
  expect([facts.compact.card, facts.default.card, facts.comfortable.card]).toEqual(['18px', '24px', '30px']);
  expect([facts.compact.footer, facts.default.footer, facts.comfortable.footer]).toEqual(['18px', '24px', '30px']);
  expect([facts.compact.toolbar, facts.default.toolbar, facts.comfortable.toolbar]).toEqual(['12px', '16px', '20px']);

  // An inner density wins inside its area only, and an app value declared later wins over the preset.
  await expect(page.locator('[data-nested] button')).toHaveCSS('min-height', '36px');
  await expect(page.locator('[data-outer]')).toHaveCSS('min-height', '32px');
  await expect(page.locator('[data-override] button')).toHaveCSS('min-height', '44px');

  for (const name of areas) await readable(page, page.locator(`[data-area="${name}"]`), `${theme} ${name}`);

  // Selection, editing and focus stay identifiable in the compact table.
  const compact = page.locator('[data-area="compact"] [data-grid="compact"]');
  const row = compact.locator('tbody tr').first();
  const checkbox = row.getByRole('checkbox');
  const cell = row.locator('td').last();
  const unselected = await cell.evaluate(element => getComputedStyle(element).backgroundColor);
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(checkbox).toBeChecked();
  await page.mouse.move(0, 0);
  expect(await cell.evaluate(element => getComputedStyle(element).backgroundColor), `${theme} selected row`).not.toBe(unselected);
  const edit = row.getByRole('button', { name: /편집|수정/ }).first();
  await page.keyboard.press('Tab');
  await expect(edit).toBeFocused();
  expect(await edit.evaluate(element => {
    const style = getComputedStyle(element);
    return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
  }), `${theme} focus ring`).toBe(true);
  await page.keyboard.press('Enter');
  const editor = row.getByRole('textbox');
  await expect(editor).toBeFocused();
  const [editorBox, rowBox] = [await editor.boundingBox(), await row.boundingBox()];
  expect(editorBox.y).toBeGreaterThanOrEqual(rowBox.y - 0.5);
  expect(editorBox.y + editorBox.height).toBeLessThanOrEqual(rowBox.y + rowBox.height + 0.5);
  await editor.fill('가을 기획전');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('가을 기획전');

  // Enlarged text keeps errors, labels and buttons apart at every density.
  await page.addStyleTag({ content: 'html { font-size:200%; }' });
  for (const name of areas) await readable(page, page.locator(`[data-area="${name}"]`), `200% ${name}`);
});
