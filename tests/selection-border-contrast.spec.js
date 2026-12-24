const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #63: unchecked Checkbox and Radio outlines keep 3:1 against their face and whatever row or
// menu state sits behind them, with only the public styles.css loaded.
const script = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
    import {createElement as h} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Checkbox, DataGrid, MultiSelect, Radio} from './dist/index.js';
    const rows = [{id:'1', name:'디자인 시스템'}, {id:'2', name:'컴포넌트 가이드'}];
    createRoot(document.getElementById('cases')).render([
      h('div', {key:'standalone', 'data-case':'standalone'},
        h(Checkbox, {label:'알림 받기'}),
        h(Radio, {label:'매일', name:'cycle'}),
        h(Checkbox, {label:'비활성', disabled:true}),
        h(Radio, {label:'비활성 라디오', name:'off', disabled:true})),
      h(DataGrid, {key:'grid', label:'프로젝트 목록', selectable:true, defaultSelectedRowIds:['2'], pagination:false,
        rows, getRowId:row => row.id, getRowLabel:row => row.name, columns:[{id:'name', header:'이름', accessor:row => row.name}]}),
      h(MultiSelect, {key:'multi', label:'참여 팀', defaultValue:['dev'],
        options:[{value:'design', label:'디자인'}, {value:'dev', label:'개발'}, {value:'ops', label:'운영'}]}),
    ]);
  ` },
  bundle: true, write: false, logLevel: 'silent',
}).outputFiles[0].text;

async function mount(page, theme) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head><style>
    *, *::before, *::after { transition:none !important; }
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    #cases { display:grid; gap:24px; max-width:640px; }
  </style></head><body><main id="cases"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('group', { name: '프로젝트 목록', exact: true })).toBeVisible();
  // Composites every background layer under an element to opaque sRGB.
  await page.addScriptTag({ content: `window.__paint = element => {
    const parse = value => {
      const numbers = value.match(/-?\\d*\\.?\\d+/g).map(Number);
      const scale = value.startsWith('color(') ? 255 : 1;
      return [...numbers.slice(0, 3).map(channel => channel * scale), numbers[3] ?? 1];
    };
    const layers = [];
    for (let node = element; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor));
    return layers.reduce((base, [r, g, b, a]) => [r, g, b].map((channel, index) => channel * a + base[index] * (1 - a)), [255, 255, 255]);
  };` });
}

const luminance = color => color.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
// Border color against the face inside the outline and the surface around it.
const outline = input => input.evaluate(element => {
  const indicator = element.nextElementSibling;
  const parse = value => value.match(/-?\d*\.?\d+/g).slice(0, 3).map(Number).map(channel => value.startsWith('color(') ? channel * 255 : channel);
  return { border: parse(getComputedStyle(indicator).borderTopColor), face: window.__paint(indicator), around: window.__paint(indicator.parentElement), raw: getComputedStyle(indicator).borderTopColor };
});
const expectOutline = async (input, label) => {
  const { border, face, around } = await outline(input);
  expect(contrast(border, face), `${label}: outline on its face`).toBeGreaterThanOrEqual(3);
  expect(contrast(border, around), `${label}: outline on the surface around it`).toBeGreaterThanOrEqual(3);
};

for (const theme of ['light', 'dark']) {
  test(`${theme}: unchecked Checkbox and Radio outlines keep 3:1 in every state and container`, async ({ page }) => {
    await mount(page, theme);
    const standalone = page.locator('[data-case="standalone"]');
    const checkbox = standalone.getByRole('checkbox', { name: '알림 받기' });
    const radio = standalone.getByRole('radio', { name: '매일' });
    // The Radio's group has nothing checked, so it also matches :indeterminate and must still react.
    await expect(radio).toHaveJSProperty('checked', false);
    for (const [input, label] of [[checkbox, 'Checkbox'], [radio, 'Radio']]) {
      await page.mouse.move(0, 0);
      await expectOutline(input, label);
      const rest = (await outline(input)).raw;
      // Hover the visible label with the real pointer, as a user would.
      await input.locator('xpath=ancestor::label[1]').hover();
      const hovered = await outline(input);
      expect(hovered.raw, `${label}: hover changes the outline`).not.toBe(rest);
      expect(contrast(hovered.border, hovered.face), `${label}: hover outline`).toBeGreaterThanOrEqual(3);
    }
    await page.mouse.move(0, 0);

    // Real keyboard order from the top of the page: Checkbox first, then Radio.
    for (const [input, label] of [[checkbox, 'Checkbox'], [radio, 'Radio']]) {
      await page.keyboard.press('Tab');
      await expect(input, `${label}: reached by Tab`).toBeFocused();
      await expect(input.locator('xpath=following-sibling::*[1]')).toHaveCSS('outline-style', 'solid');
      await expectOutline(input, `${label} focused`);
    }

    // Disabled controls keep the light divider outline so they read apart from active ones.
    const disabled = await outline(standalone.getByRole('checkbox', { name: '비활성' }));
    expect(disabled.raw).not.toBe((await outline(checkbox)).raw);
    expect((await outline(standalone.getByRole('radio', { name: '비활성 라디오' }))).raw).toBe(disabled.raw);


    // DataGrid row checkboxes on the plain and hovered rows. Marks are covered by list-selection-states.
    const grid = page.getByRole('group', { name: '프로젝트 목록', exact: true });
    await page.mouse.move(0, 0);
    await expectOutline(grid.getByRole('checkbox', { name: '디자인 시스템 선택' }), 'DataGrid row');
    await grid.getByRole('row').filter({ hasText: '디자인 시스템' }).locator('td').last().hover();
    await expectOutline(grid.getByRole('checkbox', { name: '디자인 시스템 선택' }), 'DataGrid hovered row');
    await expect(grid.getByRole('checkbox', { name: '컴포넌트 가이드 선택' })).toBeChecked();

    // MultiSelect option checkboxes, including the hovered (active) option.
    await page.getByRole('combobox', { name: /^참여 팀:/ }).click();
    const options = page.getByRole('listbox', { name: '참여 팀', exact: true });
    await expect(options).toBeVisible();
    const design = options.getByRole('option', { name: '디자인', exact: true });
    await page.mouse.move(0, 0);
    await expectOutline(design.locator('input[type="checkbox"]'), 'MultiSelect option');
    await design.hover();
    await expectOutline(design.locator('input[type="checkbox"]'), 'MultiSelect hovered option');
  });
}
