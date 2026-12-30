const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #47, #50–#54: selection, hover, active and current states with only the public stylesheet.
// Colors are read from the rendered page and composited over every background layer below them.

const packageDirectory = resolve(__dirname, '../packages/react');

// Runs in the page. Installs color readers that composite each layer to opaque sRGB.
function installPaint() {
  const parse = value => {
    const numbers = value.match(/-?\d*\.?\d+(?:e-?\d+)?/gi);
    if (!/^(rgba?\(|color\(srgb )/.test(value) || !numbers) throw new Error(`Unsupported color: ${value}`);
    const scale = value.startsWith('color(') ? 255 : 1;
    return [...numbers.slice(0, 3).map(channel => Number(channel) * scale), numbers[3] === undefined ? 1 : Number(numbers[3])];
  };
  const over = (top, bottom) => top.slice(0, 3).map((channel, index) => channel * top[3] + bottom[index] * (1 - top[3]));
  const surface = node => {
    const layers = [];
    for (; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor));
    return layers.reduce((base, layer) => over(layer, base), [255, 255, 255]);
  };
  const pair = (foreground, background) => ({foreground:over(parse(foreground), background), background});
  window.__paint = {
    surface: element => surface(element).map(Math.round),
    text: element => pair(getComputedStyle(element).color, surface(element)),
    // A Checkbox mark is drawn with its color on the indicator fill.
    mark: input => {
      const indicator = input.nextElementSibling;
      const icon = indicator.querySelector(input.indeterminate ? '.idsSelection-minusIcon' : '.idsSelection-checkIcon');
      return {...pair(getComputedStyle(icon).color, surface(indicator)), visible:getComputedStyle(icon).display !== 'none'};
    },
    // A Switch thumb is the indicator's ::after on the track color.
    thumb: input => {
      const indicator = input.nextElementSibling;
      const thumb = getComputedStyle(indicator, '::after');
      return {...pair(thumb.backgroundColor, surface(indicator)), offset:parseFloat(thumb.left)};
    },
    token: name => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = `var(--ids-${name})`;
      document.body.append(probe);
      const color = over(parse(getComputedStyle(probe).backgroundColor), [255, 255, 255]);
      probe.remove();
      return color.map(Math.round);
    },
  };
}

// The consumer imports only styles.css and paints the page with the theme roles. Without
// colorScheme the root keeps the browser default, so native controls start from light system colors.
async function mount(page, testInfo, markup, {appCss = '', colorScheme = '', styles = true} = {}) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
      *, *::before, *::after { transition:none !important; animation:none !important; }
      body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); font:16px/1.5 Georgia, serif; }
      #cases { display:grid; gap:16px; max-width:720px; }
      .secondary { color:var(--ids-text-secondary); }
      .accent { color:var(--ids-text-accent); }
      .app-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
      ${appCss}
    </style></head><body><main id="cases">${markup}</main></body></html>`);
  await page.locator('html').evaluate((root, {theme, colorScheme}) => {
    root.dataset.theme = theme;
    if (colorScheme) root.style.colorScheme = colorScheme;
  }, {theme:testInfo.project.use.colorScheme, colorScheme});
  await page.addScriptTag({content:`(${installPaint})()`});
  if (styles) await addPackageStyles(page);
}

const addPackageStyles = page => page.addStyleTag({url:'/packages/react/dist/styles.css'});

async function render(page, source) {
  const bundle = buildSync({
    stdin:{contents:source, resolveDir:packageDirectory},
    bundle:true,
    write:false,
    logLevel:'silent',
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
}

const luminance = channels => channels.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
// The exact ratio is compared so a value just under the minimum cannot round up to a pass.
const contrast = ({foreground, background}) => {
  const [high, low] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};
const rounded = color => color.map(Math.round);
const rgb = color => `rgb(${color.join(', ')})`;

const paint = (locator, kind) => locator.evaluate((element, kind) => window.__paint[kind](element), kind);
const surfaceOf = locator => paint(locator, 'surface');
const cellSurfaces = row => row.evaluate(element => [...element.cells].map(cell => window.__paint.surface(cell)));
const tokens = (page, names) => page.evaluate(names =>
  Object.fromEntries(names.map(name => [name, window.__paint.token(name)])), names);
const boxShadow = locator => locator.evaluate(element => getComputedStyle(element).boxShadow);

async function expectReadable(locator, label, min = 4.5) {
  expect(contrast(await paint(locator, 'text')), label).toBeGreaterThanOrEqual(min);
}

test('SelectableList rows use theme text with or without color-scheme', {tag:'@theme'}, async ({page}, testInfo) => {
  const markup = renderToStaticMarkup(h(C.SelectableList, {'aria-label':'프로젝트'},
    h(C.SelectableListItem, {'aria-current':true}, '디자인 시스템'),
    h(C.SelectableListItem, null, '브랜드 가이드'),
    h(C.SelectableListItem, {disabled:true}, '보관된 프로젝트'),
    h('button', {type:'button'}, '새 프로젝트')));
  const theme = testInfo.project.use.colorScheme;

  // The issue reproduces with data-theme alone; color-scheme: dark is the comparison case.
  for (const colorScheme of ['', 'dark']) {
    await mount(page, testInfo, markup, {colorScheme});
    const label = `${theme}, color-scheme ${colorScheme || 'normal'}`;
    const list = page.getByRole('group', {name:'프로젝트'});
    const current = list.getByRole('button', {name:'디자인 시스템'});
    const item = list.getByRole('button', {name:'브랜드 가이드'});
    const disabled = list.getByRole('button', {name:'보관된 프로젝트'});
    const native = list.getByRole('button', {name:'새 프로젝트'});
    const t = await tokens(page, ['text', 'text-disabled', 'primary', 'surface-hover']);

    for (const [name, row] of [['current', current], ['item', item], ['native button', native]]) {
      const sample = await paint(row, 'text');
      expect(rounded(sample.foreground), `${label}: ${name} uses --ids-text`).toEqual(t.text);
      expect(contrast(sample), `${label}: ${name}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(rounded((await paint(disabled, 'text')).foreground), `${label}: disabled`).toEqual(t['text-disabled']);

    // The current row keeps ignoring the pointer and gains a start line next to a lighter hovered row.
    await expect(current).toHaveCSS('pointer-events', 'none');
    expect(await boxShadow(current)).toContain(rgb(t.primary));
    expect(await boxShadow(item)).toBe('none');
    if (!testInfo.project.use.hasTouch) {
      await item.hover();
      await expect.poll(() => surfaceOf(item)).toEqual(t['surface-hover']);
      await expectReadable(item, `${label}: hovered item`);
      await expectReadable(current, `${label}: current next to the hovered item`);
    }

    // The package never sets the root color scheme.
    expect(await page.locator('html').evaluate(root => getComputedStyle(root).colorScheme)).toBe(colorScheme || 'normal');
  }
});

test('SelectableList replaces only the browser button color and keeps app button rules', {tag:'@theme'}, async ({page}, testInfo) => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.SelectableList, {'aria-label':'프로젝트'},
      h(C.SelectableListItem, null, '전역 색 항목'),
      h(C.SelectableListItem, {className:'app-item'}, '앱 색 항목')),
    h('button', {type:'button', className:'app-plain'}, '앱 버튼'),
  ));
  const appCss = 'button { color:rgb(120, 60, 20); } .app-item { color:rgb(20, 100, 60); }';
  await mount(page, testInfo, markup, {appCss, styles:false});
  const plain = page.getByRole('button', {name:'앱 버튼'});
  const style = locator => locator.evaluate(element => {
    const {color, backgroundColor, display, paddingTop, borderTopWidth, fontFamily} = getComputedStyle(element);
    return {color, backgroundColor, display, paddingTop, borderTopWidth, fontFamily};
  });
  const before = await style(plain);
  await addPackageStyles(page);

  expect(await style(plain), 'buttons outside the list are untouched').toEqual(before);
  await expect(page.getByRole('button', {name:'전역 색 항목'})).toHaveCSS('color', 'rgb(120, 60, 20)');
  await expect(page.getByRole('button', {name:'앱 색 항목'})).toHaveCSS('color', 'rgb(20, 100, 60)');
  expect(await page.locator('html').evaluate(root => getComputedStyle(root).colorScheme)).toBe('normal');
});

test('Select, SearchSelect and MultiSelect keep the selected value apart from the active option', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo, '<div id="app" style="display:grid;gap:16px;max-width:360px"></div>');
  await render(page, `
    import {createElement as h, Fragment} from 'react';
    import {createRoot} from 'react-dom/client';
    import {MultiSelect, SearchSelect, Select} from './dist/index.js';
    const options = [
      {value:'design', label:'디자인', description:'제품 화면 설계'},
      {value:'development', label:'개발', description:'서비스 구현'},
      {value:'archive', label:'보관 팀', description:'더 이상 배정하지 않음', disabled:true},
    ];
    createRoot(document.getElementById('app')).render(h(Fragment, null,
      h(Select, {label:'담당 팀', options, defaultValue:'design'}),
      h(SearchSelect, {label:'선택된 팀 검색', options, defaultValue:'design'}),
      h(MultiSelect, {label:'검색 없는 복수 선택', options, defaultValue:['design']}),
    ));
  `);
  const theme = testInfo.project.use.colorScheme;
  const t = await tokens(page, ['surface-selected', 'surface-selected-hover', 'surface-hover', 'surface-pressed', 'surface-raised', 'text-disabled']);
  // Selected rows must not fall back to the neutral tones in any state.
  expect(t['surface-selected-hover']).not.toEqual(t['surface-hover']);
  expect(t['surface-selected-hover']).not.toEqual(t['surface-selected']);

  // Single selection marks the chosen row, multiple selection shows a checkbox per row.
  // Every variant opens with ArrowDown. Focus alone leaves the list closed.
  const cases = [
    {label:'담당 팀', control:page.getByRole('combobox', {name:/^담당 팀:/})},
    {label:'선택된 팀 검색', control:page.getByRole('combobox', {name:'선택된 팀 검색', exact:true})},
    {label:'검색 없는 복수 선택', control:page.getByRole('combobox', {name:/^검색 없는 복수 선택:/}), multiple:true},
  ];
  for (const {label, control, multiple} of cases) {
    const name = `${theme} ${label}`;
    const listbox = page.getByRole('listbox', {name:label, exact:true});
    const [design, development, archive] = [0, 1, 2].map(index => listbox.locator('.idsSelect-option').nth(index));
    // Label and description stay at 4.5:1 on the row's current background.
    const expectRow = async (row, background, state) => {
      await expect.poll(() => surfaceOf(row), `${name}: ${state}`).toEqual(background);
      await expectReadable(row.locator('.idsSelect-optionLabel'), `${name}: ${state} label`);
      await expectReadable(row.locator('.idsSelect-optionDescription'), `${name}: ${state} description`);
    };
    const expectMarked = async (row, marked) => {
      const box = row.locator('input[type="checkbox"]');
      if (!multiple) {
        await expect(box).toHaveCount(0);
        const icon = row.locator('.idsSelect-optionCheck');
        await expect(icon).toBeVisible({visible:marked});
        if (marked) expect(contrast(await paint(icon, 'text')), `${name}: option check icon`).toBeGreaterThanOrEqual(3);
        return;
      }
      await (marked ? expect(box).toBeChecked() : expect(box).not.toBeChecked());
      if (marked) expect(contrast(await paint(box, 'mark')), `${name}: option checkbox mark`).toBeGreaterThanOrEqual(3);
    };

    await page.mouse.move(0, 0);
    await control.focus();
    await expect(listbox, `${name}: stays closed on focus`).toBeHidden();
    await page.keyboard.press('ArrowDown');
    await expect(listbox).toBeVisible();
    // Opening makes the selected option active, so it takes the selected hover tone.
    await expect(design).toHaveAttribute('data-active', 'true');
    await expectRow(design, t['surface-selected-hover'], 'selected and active');
    await expectMarked(design, true);

    // The arrow keys move the active option away; it takes the pressed tone and the confirmed value keeps its selected tone.
    await page.keyboard.press('ArrowDown');
    await expect(development).toHaveAttribute('data-active', 'true');
    await expectRow(development, t['surface-pressed'], 'active');
    await expectRow(design, t['surface-selected'], 'selected');
    await expectMarked(design, true);
    await expectMarked(development, false);
    await expect.poll(() => surfaceOf(archive)).toEqual(t['surface-raised']);
    expect(rounded((await paint(archive.locator('.idsSelect-optionLabel'), 'text')).foreground)).toEqual(t['text-disabled']);

    if (!testInfo.project.use.hasTouch) {
      await design.hover();
      await expect(design).toHaveAttribute('data-active', 'true');
      await expectRow(design, t['surface-selected-hover'], 'selected and hovered');
      await expect.poll(() => surfaceOf(development)).toEqual(t['surface-raised']);
      await development.hover();
      await expectRow(development, t['surface-hover'], 'active under the pointer');
      await expectRow(design, t['surface-selected'], 'selected next to a hovered option');

      // Keys move the active option while the pointer rests on another row; hover and active stay distinct.
      await page.keyboard.press('ArrowUp');
      await expect(design).toHaveAttribute('data-active', 'true');
      await expectRow(design, t['surface-selected-hover'], 'selected and active under a resting pointer');
      await expectRow(development, t['surface-hover'], 'hovered but not active');
      await page.keyboard.press('ArrowDown');
      await expect(development).toHaveAttribute('data-active', 'true');
      await expectRow(development, t['surface-hover'], 'active under the pointer again');

      // The disabled option ignores the pointer, and the active row returns to the pressed tone without it.
      await archive.hover();
      await expect.poll(() => surfaceOf(archive)).toEqual(t['surface-raised']);
      await expectRow(development, t['surface-pressed'], 'active after the pointer leaves');

      // Pressing an unselected option uses the pressed tone; release elsewhere so the value does not change.
      await development.hover();
      await page.mouse.down();
      await expectRow(development, t['surface-pressed'], 'pressed');
      await archive.hover();
      await page.mouse.up();

      // Pressing the selected option keeps the selected hover tone instead of the neutral pressed tone.
      await design.hover();
      await page.mouse.down();
      await expectRow(design, t['surface-selected-hover'], 'selected and pressed');
      expect(await surfaceOf(design)).not.toEqual(t['surface-pressed']);
      await archive.hover();
      await page.mouse.up();
      await expectMarked(design, true);
      await expectMarked(development, false);
    }

    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
    await expect(control).toBeFocused();
    if (label !== '선택된 팀 검색') await expect(control).toContainText('디자인');
  }
});

test('Checkbox marks and Switch thumbs stand out from their fill in every size', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo, '<div id="app" style="display:grid;gap:12px;max-width:640px"></div>');
  await render(page, `
    import {createElement as h, Fragment} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Checkbox, DataGrid, MultiSelect, Switch} from './dist/index.js';
    createRoot(document.getElementById('app')).render(h(Fragment, null,
      ...['sm', 'md', 'lg'].map(size => h('div', {key:size, style:{display:'flex', flexWrap:'wrap', gap:12}},
        h(Checkbox, {size, label:size + ' 선택', defaultChecked:true}),
        h(Checkbox, {size, label:size + ' 부분 선택', indeterminate:true}),
        h(Checkbox, {size, label:size + ' 미선택'}),
        h(Switch, {size, label:size + ' 켜짐', defaultChecked:true}),
        h(Switch, {size, label:size + ' 꺼짐'}),
      )),
      h(Checkbox, {label:'비활성 선택', defaultChecked:true, disabled:true}),
      h(Checkbox, {label:'비활성 부분 선택', indeterminate:true, disabled:true}),
      h(DataGrid, {label:'선택 그리드', getRowId:row => row.id, selectable:true, defaultSelectedRowIds:['a'],
        rows:[{id:'a', name:'디자인'}, {id:'b', name:'개발'}],
        columns:[{id:'name', header:'이름', accessor:row => row.name}]}),
      h(MultiSelect, {label:'참여 팀', defaultValue:['design'],
        options:[{value:'design', label:'디자인'}, {value:'development', label:'개발'}]}),
    ));
  `);
  const theme = testInfo.project.use.colorScheme;
  const field = name => page.getByLabel(name, {exact:true});
  const expectMark = async (input, label) => {
    const sample = await paint(input, 'mark');
    expect(sample.visible, `${theme} ${label} shows its mark`).toBe(true);
    expect(contrast(sample), `${theme} ${label}`).toBeGreaterThanOrEqual(3);
  };

  // Keyboard focus reaches the checkbox and the switch with a visible indicator outline.
  // This runs first, while sequential navigation still starts at the top of the page.
  await expect(field('lg 부분 선택')).toHaveJSProperty('indeterminate', true);
  await page.keyboard.press('Tab');
  await expect(field('sm 선택')).toBeFocused();
  await expect(field('sm 선택').locator('xpath=following-sibling::*[1]')).not.toHaveCSS('outline-style', 'none');
  await expectMark(field('sm 선택'), 'focused sm checked');
  for (let index = 0; index < 3; index++) await page.keyboard.press('Tab');
  await expect(field('sm 켜짐')).toBeFocused();
  await expect(field('sm 켜짐').locator('xpath=following-sibling::*[1]')).not.toHaveCSS('outline-style', 'none');

  for (const size of ['sm', 'md', 'lg']) {
    await expect(field(`${size} 부분 선택`)).toHaveJSProperty('indeterminate', true);
    await expectMark(field(`${size} 선택`), `${size} checked`);
    await expectMark(field(`${size} 부분 선택`), `${size} indeterminate`);
    expect((await paint(field(`${size} 미선택`), 'mark')).visible).toBe(false);

    const on = await paint(field(`${size} 켜짐`), 'thumb');
    const off = await paint(field(`${size} 꺼짐`), 'thumb');
    expect(contrast(on), `${theme} ${size} switch on`).toBeGreaterThanOrEqual(3);
    expect(contrast(off), `${theme} ${size} switch off`).toBeGreaterThanOrEqual(3);
    // Position shows the state as well as color.
    expect(on.offset).toBeGreaterThan(off.offset);
  }

  // Disabled boxes have a neutral fill, so the mark switches to the disabled text color and stays visible.
  const disabledText = (await tokens(page, ['text-disabled']))['text-disabled'];
  for (const name of ['비활성 선택', '비활성 부분 선택']) {
    const sample = await paint(field(name), 'mark');
    expect(sample.visible).toBe(true);
    expect(rounded(sample.foreground)).toEqual(disabledText);
    expect(contrast(sample), `${theme} ${name}`).toBeGreaterThan(2);
  }

  // Header partial selection and the row check inside a selected DataGrid row.
  const grid = page.getByRole('group', {name:'선택 그리드', exact:true});
  const header = grid.locator('thead input[type="checkbox"]');
  await expect(header).toHaveJSProperty('indeterminate', true);
  await expectMark(header, 'DataGrid header partial selection');
  await expectMark(grid.locator('tbody tr[data-grid-row-id="a"] input[type="checkbox"]'), 'DataGrid row check');

  // Checkboxes inside a selection popup.
  await page.getByRole('combobox', {name:/^참여 팀:/}).click();
  const listbox = page.getByRole('listbox', {name:'참여 팀', exact:true});
  await expect(listbox).toBeVisible();
  await expectMark(listbox.locator('input[type="checkbox"]').first(), 'MultiSelect option');
  await page.keyboard.press('Escape');
  await expect(listbox).toBeHidden();
});

test('Table and DataGrid share selected, selected-hover and hover rows across pinned cells', {tag:'@theme'}, async ({page}, testInfo) => {
  const table = h(C.Table, {interactive:true, scrollLabel:'행 선택'},
    h(C.TableHeader, null, h(C.TableRow, null,
      h(C.TableHeaderCell, null, '프로젝트'), h(C.TableHeaderCell, null, '담당'), h(C.TableHeaderCell, null, '수정일'))),
    h(C.TableBody, null, ...[['디자인 시스템', '김민지', '3일 전', true], ['브랜드 가이드', '이서준', '어제', false]].map(([name, owner, updated, selected]) =>
      h(C.TableRow, {key:name, 'data-selected':selected || undefined},
        h(C.TableCell, null, name),
        h(C.TableCell, null, h('a', {href:'#owner', className:'accent'}, owner)),
        h(C.TableCell, null, h('span', {className:'secondary'}, updated))))));
  const grid = h(C.DataGrid, {
    label:'프로젝트 그리드', className:'app-grid', getRowId:row => row.id, selectable:true, defaultSelectedRowIds:['a'],
    rows:[{id:'a', name:'디자인 시스템', updated:'3일 전'}, {id:'b', name:'브랜드 가이드', updated:'어제'}, {id:'c', name:'웹사이트 개선', updated:'오늘'}],
    columns:[
      {id:'name', header:'이름', accessor:row => row.name, cell:row => h('span', {className:'accent'}, row.name), pinned:'start', width:160},
      {id:'updated', header:'수정일', accessor:row => row.updated, cell:row => h('span', {className:'secondary'}, row.updated), width:160},
    ],
  });
  // An app stripe only at rest. A direct cell background also owns hover unless it
  // excludes that state. Keep selection and focus visible, including on pinned cells.
  const appCss = '.app-grid tbody tr:nth-child(even):where(:not(:hover, [data-selected="true"], :has(:focus-visible))) > td { background:color-mix(in srgb, var(--ids-surface-raised) 92%, var(--ids-text)); }';
  await mount(page, testInfo, renderToStaticMarkup(h(React.Fragment, null, table, grid)), {appCss});
  const theme = testInfo.project.use.colorScheme;
  const hover = !testInfo.project.use.hasTouch;
  const t = await tokens(page, ['surface-selected', 'surface-selected-hover', 'surface-hover', 'surface-raised', 'primary']);

  const region = page.getByRole('region', {name:'행 선택'});
  const selected = region.getByRole('row', {name:/디자인 시스템/});
  const other = region.getByRole('row', {name:/브랜드 가이드/});
  const expectTableRow = async (row, background, state) => {
    await expect.poll(() => surfaceOf(row), `${theme} Table ${state}`).toEqual(background);
    for (const part of [row.getByRole('cell').first(), row.locator('.accent'), row.locator('.secondary')]) {
      await expectReadable(part, `${theme} Table ${state} text`);
    }
  };
  await expectTableRow(selected, t['surface-selected'], 'selected');
  const defaultAccent = await selected.locator('.accent').evaluate(el => getComputedStyle(el).color);
  expect(await boxShadow(selected.getByRole('cell').first())).toContain(rgb(t.primary));
  if (hover) {
    await other.hover();
    await expectTableRow(other, t['surface-hover'], 'hovered');
    await expectTableRow(selected, t['surface-selected'], 'selected next to a hovered row');
    await selected.hover();
    await expectTableRow(selected, t['surface-selected-hover'], 'selected and hovered');
    if (theme === 'dark') await expectReadable(selected.locator('.accent'), 'dark Table link over selected hover', 5);
    else await expect(selected.locator('.accent')).toHaveCSS('color', defaultAccent);
    await expect(other.locator('.accent')).toHaveCSS('color', defaultAccent);
  }

  const gridRoot = page.getByRole('group', {name:'프로젝트 그리드', exact:true});
  const gridRow = id => gridRoot.locator(`tbody tr[data-grid-row-id="${id}"]`);
  const expectGridRow = async (id, background, state) => {
    await expect.poll(() => cellSurfaces(gridRow(id)), `${theme} DataGrid ${state}: selection, pinned and body cells`)
      .toEqual([background, background, background]);
    await expectReadable(gridRow(id).getByText(/^(디자인 시스템|브랜드 가이드|웹사이트 개선)$/), `${theme} DataGrid ${state} text`);
    await expectReadable(gridRow(id).locator('.secondary'), `${theme} DataGrid ${state} secondary text`);
  };
  await page.mouse.move(0, 0);
  await expectGridRow('a', t['surface-selected'], 'selected');
  await expectGridRow('c', t['surface-raised'], 'plain');
  const [stripe] = await cellSurfaces(gridRow('b'));
  expect(stripe, 'the app stripe applies to the second row').not.toEqual(t['surface-raised']);
  await expect.poll(() => cellSurfaces(gridRow('b'))).toEqual([stripe, stripe, stripe]);

  if (hover) {
    await gridRow('b').hover();
    await expectGridRow('b', t['surface-hover'], 'hovered stripe');
    await expectGridRow('a', t['surface-selected'], 'selected next to a hovered row');
    await gridRow('a').hover();
    // Same rule as Table: a hovered selected row takes the selected hover tone.
    await expectGridRow('a', t['surface-selected-hover'], 'selected and hovered');
    if (theme === 'dark') await expectReadable(gridRow('a').locator('.accent'), 'dark pinned link over selected hover', 5);
    await gridRow('c').hover();
    await expectGridRow('c', t['surface-hover'], 'hovered');
    await expect(gridRow('a').locator('.accent')).toHaveCSS('color', defaultAccent);
    await expect(gridRow('c').locator('.accent')).toHaveCSS('color', defaultAccent);
    await page.mouse.move(0, 0);
  }

  // Keyboard focus inside an unselected row paints the whole row like hover.
  await gridRow('b').locator('input[type="checkbox"]').focus();
  await page.keyboard.press('Tab');
  const focused = gridRow('c').locator('input[type="checkbox"]');
  await expect(focused).toBeFocused();
  expect(await focused.evaluate(element => element.matches(':focus-visible'))).toBe(true);
  await expectGridRow('c', t['surface-hover'], 'keyboard focus');
  await expect.poll(() => cellSurfaces(gridRow('b'))).toEqual([stripe, stripe, stripe]);
});

test('app selection colors still reach lists, tables, Segmented and Pagination', {tag:'@theme'}, async ({page}, testInfo) => {
  // Apps set the same selected roles in both themes, as derived Primary colors do.
  const appCss = `
    :root:not([data-theme="dark"]) { --ids-surface-selected:rgb(232, 244, 226); --ids-surface-selected-hover:rgb(214, 234, 206); }
    :root[data-theme="dark"] { --ids-surface-selected:rgb(46, 32, 74); --ids-surface-selected-hover:rgb(64, 44, 104); }
  `;
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(C.SelectableList, {'aria-label':'프로젝트'}, h(C.SelectableListItem, {'aria-current':true}, '현재 프로젝트')),
    h(C.Table, {interactive:true, scrollLabel:'앱 색 표'},
      h(C.TableHeader, null, h(C.TableRow, null, h(C.TableHeaderCell, null, '프로젝트'))),
      h(C.TableBody, null, h(C.TableRow, {'data-selected':true}, h(C.TableCell, null, '선택 행')))),
    h(C.DataGrid, {label:'앱 색 그리드', getRowId:row => row.id, selectable:true, defaultSelectedRowIds:['a'],
      rows:[{id:'a', name:'선택 행'}], columns:[{id:'name', header:'이름', accessor:row => row.name, pinned:'start'}]}),
    h(C.Segmented, {label:'조회 기간', options:[{value:'day', label:'일간'}, {value:'week', label:'주간'}], defaultValue:'week'}),
    h(C.Pagination, {page:2, pageCount:3, onPageChange:() => {}, 'aria-label':'앱 색 페이지'}),
  ));
  await mount(page, testInfo, markup, {appCss});
  const dark = testInfo.project.use.colorScheme === 'dark';
  const app = dark ? {selected:[46, 32, 74], hover:[64, 44, 104]} : {selected:[232, 244, 226], hover:[214, 234, 206]};

  const tableRow = page.getByRole('region', {name:'앱 색 표'}).getByRole('row', {name:'선택 행'});
  const gridRow = page.getByRole('group', {name:'앱 색 그리드', exact:true}).locator('tbody tr[data-grid-row-id="a"]');
  await page.mouse.move(0, 0);
  for (const locator of [
    page.getByRole('button', {name:'현재 프로젝트'}),
    tableRow,
    page.getByRole('group', {name:'조회 기간', exact:true}).getByRole('button', {name:'주간'}),
    page.getByRole('button', {name:'2페이지'}),
  ]) {
    await expect.poll(() => surfaceOf(locator)).toEqual(app.selected);
  }
  await expect.poll(() => cellSurfaces(gridRow)).toEqual([app.selected, app.selected]);
  if (!testInfo.project.use.hasTouch) {
    await tableRow.hover();
    await expect.poll(() => surfaceOf(tableRow)).toEqual(app.hover);
    await gridRow.hover();
    await expect.poll(() => cellSurfaces(gridRow)).toEqual([app.hover, app.hover]);
  }
});

test('Segmented and Pagination keep the current value apart from hover and focus', {tag:['@theme', '@mobile']}, async ({page}, testInfo) => {
  await mount(page, testInfo, '<div id="app" style="display:grid;gap:16px;min-width:0"></div>');
  await render(page, `
    import {createElement as h, Fragment, useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Pagination, Segmented} from './dist/index.js';
    import {ListIcon, PlusIcon} from './dist/icons/index.js';
    const periods = [{value:'day', label:'일간'}, {value:'week', label:'주간'}, {value:'month', label:'월간'}];
    const views = [['list', ListIcon], ['plus', PlusIcon]].map(([name, Glyph]) => ({value:name,
      label:h(Fragment, null, h(Glyph), h('span', {className:'app-hidden'}, name === 'list' ? '목록' : '추가'))}));
    function Pages({label, initial}) {
      const [page, setPage] = useState(initial);
      return h(Pagination, {'aria-label':label, page, pageCount:10, onPageChange:setPage});
    }
    createRoot(document.getElementById('app')).render(h(Fragment, null,
      h('form', {id:'period-form'}, h(Segmented, {label:'조회 기간', name:'period', options:periods, defaultValue:'week'})),
      h(Segmented, {label:'보기 방식', size:'sm', options:views, defaultValue:'list'}),
      h(Segmented, {label:'비활성 기간', options:periods, defaultValue:'week', disabled:true}),
      h('fieldset', {disabled:true, style:{border:0, margin:0, padding:0}}, h(Segmented, {label:'묶음 비활성 기간', options:periods, defaultValue:'week'})),
      h(Segmented, {label:'일부 비활성 기간', options:periods.map(item => ({...item, disabled:item.value !== 'week'})), defaultValue:'week'}),
      h(Pages, {label:'첫 페이지 목록', initial:1}),
      h(Pages, {label:'중간 페이지 목록', initial:5}),
      h(Pages, {label:'마지막 페이지 목록', initial:10}),
    ));
  `);
  const theme = testInfo.project.use.colorScheme;
  const hover = !testInfo.project.use.hasTouch;
  const t = await tokens(page, ['surface-selected', 'control-bg-hover', 'text-accent', 'border-accent', 'text-disabled']);
  const ring = ' 0px 0px 0px 2px inset';

  // Segmented: the selected item keeps its fill and a 1px accent border; hover and focus look different.
  const period = page.getByRole('group', {name:'조회 기간', exact:true});
  const [day, week, month] = ['일간', '주간', '월간'].map(name => period.getByRole('button', {name}));
  await expect(week).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => surfaceOf(week)).toEqual(t['surface-selected']);
  await expect(week).toHaveCSS('color', rgb(t['text-accent']));
  await expectReadable(week, `${theme} selected segment`);
  const accent = rgb(t['border-accent']);
  const edge = locator => locator.evaluate(element => getComputedStyle(element).borderColor);
  expect(await edge(week)).toBe(accent);
  expect(await boxShadow(week)).toBe('none');
  expect(await edge(day)).toBe('rgba(0, 0, 0, 0)');
  if (hover) {
    await day.hover();
    await expect.poll(() => surfaceOf(day)).toEqual(t['control-bg-hover']);
    await expectReadable(day, `${theme} hovered segment`);
    expect(await edge(day)).toBe('rgba(0, 0, 0, 0)');
    expect(await surfaceOf(week)).toEqual(t['surface-selected']);
    expect(await edge(week)).toBe(accent);
    await week.hover();
    await expect.poll(() => surfaceOf(week)).toEqual(t['surface-selected']);
    await page.mouse.move(0, 0);
  }
  await page.locator('body').evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Tab');
  await expect(day).toBeFocused();
  expect(await boxShadow(day)).toContain(ring);
  await page.keyboard.press('Tab');
  await expect(week).toBeFocused();
  // The ring is 2px of focus color, 1px on the border and 1px inside it, then a canvas line.
  expect(await boxShadow(week)).toContain(ring);

  const icons = page.getByRole('group', {name:'보기 방식'});
  expect(await edge(icons.getByRole('button', {name:'목록'}))).toBe(accent);
  const disabledWeek = page.getByRole('group', {name:'비활성 기간', exact:true}).getByRole('button', {name:'주간'});
  await expect(disabledWeek).toBeDisabled();
  await expect.poll(() => surfaceOf(disabledWeek)).toEqual(t['surface-selected']);
  expect(await edge(disabledWeek)).toBe(rgb(t['text-disabled']));
  const disabledGroup = page.getByRole('group', {name:'비활성 기간', exact:true});
  await expect(disabledGroup).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => disabledGroup.evaluate(element => getComputedStyle(element).backgroundColor))
    .toEqual(await disabledGroup.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ids-surface-disabled)';
      element.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }));
  const disabledDay = disabledGroup.getByRole('button', {name:'일간'});
  await expect(disabledDay).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  // A surrounding fieldset disables the options without telling the group, which has to look the same.
  const track = name => page.getByRole('group', {name, exact:true}).evaluate(element => getComputedStyle(element).backgroundColor);
  expect(await track('묶음 비활성 기간')).toBe(await track('비활성 기간'));
  expect(await track('일부 비활성 기간')).toBe(await track('조회 기간'));
  expect(await track('조회 기간')).not.toBe(await track('비활성 기간'));

  // Selecting another value moves the accent border and the submitted value.
  await month.click();
  await expect(month).toHaveAttribute('aria-pressed', 'true');
  expect(await edge(month)).toBe(accent);
  await expect(week).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => new FormData(document.getElementById('period-form')).get('period'))).toBe('month');

  // Pagination: the current page keeps a selected fill at the first, middle and last page.
  // Ten numbers do not fit the mobile width, where a compact control replaces them.
  if (!hover) await page.setViewportSize({width:560, height:844});
  for (const [label, currentName, neighbourName, disabledName, back] of [
    ['첫 페이지 목록', '1페이지', '2페이지', '이전', false],
    ['중간 페이지 목록', '5페이지', '6페이지', null, false],
    ['마지막 페이지 목록', '10페이지', '9페이지', '다음', true],
  ]) {
    const nav = page.getByRole('navigation', {name:label, exact:true});
    const current = nav.getByRole('button', {name:currentName, exact:true});
    const neighbour = nav.getByRole('button', {name:neighbourName, exact:true});
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect.poll(() => surfaceOf(current)).toEqual(t['surface-selected']);
    await expect(current).toHaveCSS('color', rgb(t['text-accent']));
    await expectReadable(current, `${theme} ${label} current page`);
    // Only the current page has a fill, so the other numbers take the background they are on.
    await expect(neighbour).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    if (disabledName) {
      const disabled = nav.getByRole('button', {name:disabledName, exact:true});
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveCSS('color', rgb(t['text-disabled']));
    }
    if (hover) {
      await neighbour.hover();
      await expect.poll(() => surfaceOf(neighbour)).toEqual(t['control-bg-hover']);
      expect(await surfaceOf(current)).toEqual(t['surface-selected']);
      await current.hover();
      await expect.poll(() => surfaceOf(current)).toEqual(t['surface-selected']);
      await page.mouse.move(0, 0);
    }
    await current.focus();
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
    await expect(neighbour).toBeFocused();
    expect(await boxShadow(neighbour)).toContain(ring);
    expect(await boxShadow(current)).toBe('none');
    expect(await surfaceOf(current)).toEqual(t['surface-selected']);
    expect(await nav.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }

  const first = page.getByRole('navigation', {name:'첫 페이지 목록', exact:true});
  await first.getByRole('button', {name:'2페이지', exact:true}).click();
  await expect(first.getByRole('button', {name:'2페이지', exact:true})).toHaveAttribute('aria-current', 'page');
  await expect(first.getByRole('button', {name:'1페이지', exact:true})).not.toHaveAttribute('aria-current', 'page');
  await expect.poll(() => surfaceOf(first.getByRole('button', {name:'2페이지', exact:true}))).toEqual(t['surface-selected']);

  for (const group of [period, icons]) {
    expect(await group.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
