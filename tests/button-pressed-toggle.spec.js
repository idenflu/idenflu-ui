const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// #218: aria-pressed alone shows a toggle as on in every variant and color, and a pressed
// SelectableList item no longer looks like one under the pointer. Only the public package
// and styles.css are loaded.
const variants = ['default', 'soft', 'outline', 'ghost'];
const colors = ['primary', 'secondary', 'danger'];
const fixture = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {Button, ButtonGroup, DataGrid, SelectableList, SelectableListItem} from './dist/index.js';
      const variants = ${JSON.stringify(variants)}, colors = ${JSON.stringify(colors)};
      const row = {display:'flex', gap:12, flexWrap:'wrap'};
      const pair = (name, props) => [false, true].map(on =>
        h(Button, {key:name + on, ...props, 'aria-pressed':on, 'aria-label':name + (on ? ' 켜짐' : ' 꺼짐')}, '알림'));
      function App() {
        return h('main', {style:{display:'grid', gap:12, padding:16}},
          ...colors.map(color => h('div', {key:color, style:row}, ...variants.flatMap(variant =>
            pair(variant + ' ' + color, {variant, color})))),
          h('div', {style:row}, ...variants.flatMap(variant => pair('비활성 ' + variant, {variant, disabled:true}))),
          h(ButtonGroup, {'aria-label':'묶음', style:{'--ids-control-radius':'8px'}},
            ...['처음', '가운데', '끝'].map(name => h(Button, {key:name, color:'secondary', 'aria-pressed':name !== '가운데'}, name))),
          h('div', {style:row},
            h('span', {style:{'--ids-button-bg':'rgb(20, 100, 60)'}}, pair('채움만', {})),
            h('span', {style:{'--ids-button-bg':'rgb(20, 100, 60)', '--ids-button-bg-pressed':'rgb(10, 60, 30)', '--ids-button-text':'rgb(255, 250, 200)'}}, pair('채움 단계', {})),
            h('span', {style:{'--ids-button-tint-pressed':'rgb(230, 250, 235)', '--ids-button-text-pressed':'rgb(10, 80, 40)', '--ids-button-border':'rgb(20, 120, 60)'}}, pair('외곽선', {variant:'outline'})),
            h(Button, {className:'appToggle', variant:'outline', 'aria-pressed':true}, '앱 클래스'),
            h(Button, {className:'appBase', variant:'outline', 'aria-pressed':true}, '앱 기본색')),
          h(SelectableList, {'aria-label':'항목'},
            h(SelectableListItem, {'aria-pressed':true}, '고른 항목'),
            h(SelectableListItem, {'aria-pressed':false}, '일반 항목'),
            h(SelectableListItem, {'aria-current':true}, '현재 항목')),
          h(DataGrid, {label:'점검', rows:[{id:'1', name:'펌프'}], getRowId:row => row.id, showColumnFilterToggle:true, showDensityToggle:true,
            columns:[{id:'name', header:'설비', accessor:row => row.name, filter:'text'}], defaultDensity:'compact'}));
      }
      createRoot(document.getElementById('fixture')).render(h(App));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
});

async function mount(page, theme) {
  await page.goto('/scripts/fixtures/package-smoke.html');
  await page.evaluate(theme => {
    document.documentElement.dataset.theme = theme;
    document.body.innerHTML = '<div id="fixture"></div>';
  }, theme);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addStyleTag({content:'body{background:var(--ids-canvas);color:var(--ids-text)} .appBase,.appToggle[aria-pressed="true"]{background:rgb(1, 2, 3);color:rgb(250, 250, 250)}'});
  await page.addScriptTag({content:fixture.outputFiles[0].text});
  await expect(page.getByRole('group', {name:'묶음'})).toBeVisible();
}

const settled = button => button.evaluate(async element => {
  await Promise.all(element.getAnimations().map(animation => animation.finished));
  const {color, backgroundColor:background, boxShadow:shadow} = getComputedStyle(element);
  const {width, height} = element.getBoundingClientRect();
  return {color, background, shadow, size:`${Math.round(width)}x${Math.round(height)}`};
});
const tokens = (page, names) => page.evaluate(names => {
  const probe = document.createElement('span');
  document.body.append(probe);
  const result = Object.fromEntries(names.map(name => [name, (probe.style.color = `var(--ids-${name})`, getComputedStyle(probe).color)]));
  probe.remove();
  return result;
}, names);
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
const edge = (color, width) => `${color} 0px 0px 0px ${width}px inset`;

test('aria-pressed shows every Button variant and color as on without changing its size', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['canvas', 'surface-selected', 'surface-selected-hover', 'primary-lighter', 'border-accent', 'text-accent']);
  // The tint is close to the canvas, so the edge has to be readable on both sides of it.
  expect(contrast(color['border-accent'], color.canvas)).toBeGreaterThanOrEqual(3);
  expect(contrast(color['border-accent'], color['surface-selected'])).toBeGreaterThanOrEqual(3);

  for (const variant of variants) for (const tone of colors) {
    const name = `${variant} ${tone}`;
    const on = page.getByRole('button', {name:`${name} 켜짐`, exact:true});
    const off = await settled(page.getByRole('button', {name:`${name} 꺼짐`, exact:true}));
    await page.mouse.move(0, 0);
    const rest = await settled(on);
    expect(rest, name).toEqual({color:color['text-accent'], background:color['surface-selected'],
      shadow:edge(color['border-accent'], tone === 'secondary' ? 1 : 2), size:off.size});
    expect(rest.shadow, name).not.toBe(off.shadow);

    await on.hover();
    const hover = await settled(on);
    expect(hover.background, name).toBe(color['surface-selected-hover']);
    await page.mouse.down();
    const pressed = await settled(on);
    expect(pressed.background, name).toBe(color['primary-lighter']);
    await page.mouse.up();
    for (const [state, style] of Object.entries({rest, hover, pressed})) {
      expect(style.shadow, `${name} ${state}`).toBe(rest.shadow);
      expect(contrast(style.color, style.background), `${name} ${state}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('focus and disabled keep the pressed look apart', {tag:'@theme'}, async ({page, browserName}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['canvas', 'focus', 'surface-selected', 'border-accent', 'text-disabled']);
  const on = page.getByRole('button', {name:'outline secondary 켜짐', exact:true});
  await page.getByRole('button', {name:'outline secondary 꺼짐', exact:true}).focus();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(on).toBeFocused();
  expect((await settled(on)).shadow).toBe([edge(color.focus, 2), edge(color.canvas, 3), edge(color['border-accent'], 4)].join(', '));

  for (const variant of variants) {
    const off = await settled(page.getByRole('button', {name:`비활성 ${variant} 꺼짐`, exact:true}));
    expect(await settled(page.getByRole('button', {name:`비활성 ${variant} 켜짐`, exact:true})), variant).toEqual({
      color:color['text-disabled'], background:color['surface-selected'], shadow:edge(color['text-disabled'], 1), size:off.size});
    expect(off.background, variant).not.toBe(color['surface-selected']);
  }
});

test('app tokens and state selectors override the pressed look while a plain class preserves selection', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['text-on-color']);
  const look = async name => settled(page.getByRole('button', {name, exact:true}));
  // A fill without a label color keeps the on-color label that belongs to it.
  expect(await look('채움만 켜짐')).toMatchObject({background:'rgb(20, 100, 60)'});
  expect(channels((await look('채움만 켜짐')).color).map(value => Math.round(value * 255))).toEqual(channels(color['text-on-color']).map(value => Math.round(value * 255)));
  expect(await look('채움 단계 켜짐')).toMatchObject({background:'rgb(10, 60, 30)', color:'rgb(255, 250, 200)'});
  expect(await look('외곽선 켜짐')).toMatchObject({background:'rgb(230, 250, 235)', color:'rgb(10, 80, 40)', shadow:edge('rgb(20, 120, 60)', 2)});
  const selected = await tokens(page, ['surface-selected', 'text-accent']);
  expect(await look('앱 기본색')).toMatchObject({background:selected['surface-selected'], color:selected['text-accent']});
  expect(await look('앱 클래스')).toMatchObject({background:'rgb(1, 2, 3)', color:'rgb(250, 250, 250)'});
});

test('ButtonGroup shows the whole edge of a pressed button', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['surface-selected', 'surface-selected-hover', 'border-accent', 'surface-raised']);
  const group = page.getByRole('group', {name:'묶음', exact:true});
  for (const name of ['처음', '끝']) {
    const button = group.getByRole('button', {name, exact:true});
    await page.mouse.move(0, 0);
    expect(await settled(button), name).toMatchObject({background:color['surface-selected'], shadow:edge(color['border-accent'], 1)});
    // The edge is drawn inside the padding box, which has to stay within the clipping group.
    const [inner, outer] = await button.evaluate(element => {
      const box = element.getBoundingClientRect(), group = element.parentElement.getBoundingClientRect(), css = getComputedStyle(element);
      return [[box.left + parseFloat(css.borderLeftWidth), box.top + parseFloat(css.borderTopWidth), box.right, box.bottom],
        [group.left + 1, group.top + 1, group.right - 1, group.bottom - 1]];
    });
    expect(inner[0], name).toBeGreaterThanOrEqual(outer[0]);
    expect(inner[1], name).toBeGreaterThanOrEqual(outer[1]);
    expect(inner[2], name).toBeLessThanOrEqual(outer[2]);
    expect(inner[3], name).toBeLessThanOrEqual(outer[3]);
    await button.hover();
    expect(await settled(button), name).toMatchObject({background:color['surface-selected-hover'], shadow:edge(color['border-accent'], 1)});
  }
  expect(await settled(group.getByRole('button', {name:'가운데', exact:true}))).toMatchObject({background:color['surface-raised'], shadow:'none'});
});

test('a pressed list item looks like the current one, not like one under the pointer', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['surface-selected-hover', 'surface-pressed', 'primary']);
  const item = name => page.getByRole('button', {name, exact:true});
  const chosen = await settled(item('고른 항목'));
  expect(chosen).toEqual(await settled(item('현재 항목')));
  expect(contrast(color.primary, chosen.background)).toBeGreaterThanOrEqual(3);
  await item('일반 항목').hover();
  await page.mouse.down();
  expect((await settled(item('일반 항목'))).background).toBe(color['surface-pressed']);
  expect(chosen.background).not.toBe(color['surface-pressed']);
  await page.mouse.up();
  await item('고른 항목').hover();
  expect(await settled(item('고른 항목'))).toMatchObject({background:color['surface-selected-hover'], shadow:chosen.shadow});
});

test('DataGrid tools use the common pressed tint and accent edge', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo.project.use.colorScheme);
  const color = await tokens(page, ['surface-selected', 'surface-selected-hover', 'text-accent', 'border-accent']);
  const density = page.getByRole('button', {name:'촘촘한 행 간격', exact:true});
  await expect(density).toBeVisible();
  expect(await settled(density)).toMatchObject({background:color['surface-selected'], color:color['text-accent'], shadow:edge(color['border-accent'], 1)});
  await density.hover();
  expect(await settled(density)).toMatchObject({background:color['surface-selected-hover'], shadow:edge(color['border-accent'], 1)});
});
