const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #36: while focus moves from a cell editor to its save or cancel button, the row keeps its
// hover, keyboard-focus or selected background. The editor boundary must keep 3:1 against
// that cell in both themes. Only the public package and styles.css are loaded.
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {DataGrid, TextField} from './dist/index.js';
      const initial = [
        {id:'t1', name:'토큰 정리', hours:12},
        {id:'t2', name:'접근성 점검', hours:8},
      ];
      const columns = [
        {id:'name', header:'작업 이름', accessor:row => row.name, width:260, editable:true,
          validate:value => value.trim().length >= 2 ? undefined : '2자 이상 입력해주세요.'},
        {id:'hours', header:'예상 시간', accessor:row => row.hours, width:220, editable:true, editor:'number'},
      ];
      function Grid({label}) {
        const [rows, setRows] = useState(initial);
        return h(DataGrid, {label, rows, columns, getRowId:row => row.id, getRowLabel:row => row.name, selectable:true,
          searchable:false, pagination:false,
          onCellEdit:({rowId, columnId, value}) => setRows(current => current.map(row => row.id === rowId ? {...row, [columnId]:value} : row))});
      }
      function App() {
        return h('main', {style:{display:'grid', gap:24, padding:16, maxWidth:720}},
          h(TextField, {label:'일반 입력'}),
          h(Grid, {label:'작업 목록'}),
          h('div', {style:{'--ids-field-border':'rgb(200, 0, 120)', '--ids-field-border-hover':'rgb(0, 120, 200)'}},
            h(Grid, {label:'재정의 목록'})));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, theme) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head></head><body style="margin:0;background:var(--ids-canvas)"><div id="fixture"></div></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('group', {name:'작업 목록', exact:true})).toBeVisible();
}

function tokens(page, names) {
  return page.evaluate(names => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const result = Object.fromEntries(names.map(name => {
      probe.style.color = `var(--${name.startsWith('_') ? '_ids-' + name.slice(1) : 'ids-' + name})`;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return result;
  }, names);
}

// The editor boundary and the first opaque background behind it, after transitions end.
const sample = input => input.evaluate(async element => {
  await Promise.all(element.closest('tr').getAnimations({subtree:true}).filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
  // NumberField draws the border on the group around its input.
  const style = getComputedStyle(element.closest('.idsField-group') || element);
  let node = element.closest('td'), background = 'rgba(0, 0, 0, 0)';
  while (node && (background = getComputedStyle(node).backgroundColor) === 'rgba(0, 0, 0, 0)') node = node.parentElement;
  return {border:style.borderTopColor, shadow:style.boxShadow, background};
});

// Computed colors are rgb() or, for color-mix() roles, color(srgb ...). Ratios are not rounded.
const channels = value => {
  const srgb = value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
  return srgb ? srgb.slice(1, 4).map(Number) : value.match(/[\d.]+/g).slice(0, 3).map(channel => Number(channel) / 255);
};
const luminance = value => {
  const [r, g, b] = channels(value).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
function expectBoundary(state, measured, context) {
  const ratio = contrast(measured.border, measured.background);
  expect(ratio, `${context}: border ${measured.border} on ${measured.background} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
  if (state) expect(measured.background, `${context}: row background`).toBe(state);
}

const editorOf = grid => grid.locator('.idsDataGrid-editor input');

test('cell editors keep a 3:1 boundary while Tab moves to save and cancel on a plain row', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['surface-hover', '_field-border']);
  const grid = page.getByRole('group', {name:'작업 목록', exact:true});
  for (const header of ['작업 이름', '예상 시간']) {
    await grid.getByRole('button', {name:`토큰 정리 ${header} 편집`, exact:true}).click();
    const input = editorOf(grid);
    await expect(input).toBeFocused();
    await page.mouse.move(0, 0);
    for (const action of ['저장', '취소']) {
      await page.keyboard.press('Tab');
      const button = grid.getByRole('button', {name:`${header} ${action}`, exact:true});
      await expect(button).toBeFocused();
      await expect(button).not.toHaveCSS('box-shadow', 'none');
      expectBoundary(color['surface-hover'], await sample(input), `${theme} plain row, ${header}, ${action} focused`);
    }
    await page.keyboard.press('Escape');
    await expect(input).toHaveCount(0);
  }
  // Other fields keep the shared boundary.
  await expect(page.getByRole('textbox', {name:'일반 입력', exact:true})).toHaveCSS('border-top-color', color['_field-border']);
});

test('cell editors keep a 3:1 boundary on selected rows, with and without hover', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['surface-selected', 'surface-selected-hover']);
  const grid = page.getByRole('group', {name:'작업 목록', exact:true});
  const row = grid.locator('tr[data-grid-row-id="t2"]');
  await grid.getByRole('checkbox', {name:'접근성 점검 선택', exact:true}).check();
  await expect(row).toHaveAttribute('data-selected', 'true');
  for (const header of ['작업 이름', '예상 시간']) {
    await grid.getByRole('button', {name:`접근성 점검 ${header} 편집`, exact:true}).click();
    const input = editorOf(grid);
    await expect(input).toBeFocused();
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    await expect(grid.getByRole('button', {name:`${header} 저장`, exact:true})).toBeFocused();
    expectBoundary(color['surface-selected'], await sample(input), `${theme} selected row, ${header}, save focused`);
    await row.locator('td').first().hover();
    expectBoundary(color['surface-selected-hover'], await sample(input), `${theme} selected row, ${header}, row hovered`);
    await grid.getByRole('button', {name:`${header} 취소`, exact:true}).hover();
    expectBoundary(color['surface-selected'], await sample(input), `${theme} selected row, ${header}, cancel hovered`);
    await expect(row).toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(input).toHaveCount(0);
  }
});

test('cell editors keep their own hover, focus and error states and app boundaries', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = testInfo.project.use.colorScheme;
  await mount(page, theme);
  const color = await tokens(page, ['_field-border-hover', 'focus', 'border-danger']);
  const grid = page.getByRole('group', {name:'작업 목록', exact:true});
  await grid.getByRole('button', {name:'토큰 정리 작업 이름 편집', exact:true}).click();
  const input = editorOf(grid);
  await expect(input).toBeFocused();
  const focused = await sample(input);
  expect([focused.border, focused.shadow], `${theme} focus`).toEqual(['rgba(0, 0, 0, 0)', `${color.focus} 0px 0px 0px 2px inset`]);
  await page.keyboard.press('Tab');
  await page.mouse.move(0, 0);
  const rest = await sample(input);
  await input.hover();
  const hovered = await sample(input);
  expect(hovered.border, `${theme} hover`).toBe(color['_field-border-hover']);
  expect(hovered.border, `${theme} hover differs from rest`).not.toBe(rest.border);
  expect(contrast(hovered.border, hovered.background)).toBeGreaterThan(contrast(rest.border, hovered.background));

  await input.fill('X');
  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(grid.getByRole('alert')).toHaveText('2자 이상 입력해주세요.');
  await page.mouse.move(0, 0);
  await page.keyboard.press('Tab');
  expect((await sample(input)).border, `${theme} error`).toBe(color['border-danger']);
  await page.keyboard.press('Escape');

  // An app --ids-field-border and --ids-field-border-hover still win over the editor boundary.
  const custom = page.getByRole('group', {name:'재정의 목록', exact:true});
  await custom.getByRole('button', {name:'토큰 정리 예상 시간 편집', exact:true}).click();
  const customInput = editorOf(custom);
  await page.keyboard.press('Tab');
  await page.mouse.move(0, 0);
  expect((await sample(customInput)).border).toBe('rgb(200, 0, 120)');
  await customInput.hover();
  expect((await sample(customInput)).border).toBe('rgb(0, 120, 200)');
});
