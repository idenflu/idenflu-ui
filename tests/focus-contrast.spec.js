const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #26: keyboard focus stays visible in each theme with only the public stylesheet.
// Rings and the colors under them are read from the rendered page, not from token values.

async function mount(page, testInfo, markup) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    *, *::before, *::after { transition:none !important; animation:none !important; }
    #cases { display:grid; justify-items:start; gap:12px; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
  </style></head><body><main id="cases">${markup}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  const theme = testInfo.project.use.colorScheme;
  await page.locator('html').evaluate((element, value) => { element.dataset.theme = value; }, theme);
  return theme;
}

// Runs in the page. Returns the visible focus bands from the outside in, the fill they enclose
// and the surface around the control, each composited to opaque sRGB.
function focusPaint(element, kind) {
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
  // Later inset shadows paint under earlier ones, so a wider one shows as a line inside the ring.
  const shadows = value => [...value.matchAll(/(rgba?\([^)]*\)|color\([^)]*\)) 0px 0px 0px \d+px inset/g)].map(match => parse(match[1]));
  const target = kind === 'group' ? element.closest('.idsField-group') : kind === 'indicator' ? element.nextElementSibling : element;
  const style = getComputedStyle(target);
  // A transparent outline is the forced-colors fallback of a box-shadow ring, not a visible band.
  const outline = style.outlineStyle === 'none' ? null : parse(style.outlineColor);
  const rings = kind === 'group'
    ? shadows(getComputedStyle(target, '::after').boxShadow)
    : [...(outline && outline[3] > 0 ? [outline] : []), ...shadows(style.boxShadow)];
  const outside = surface(target.parentElement);
  // The Checkbox outline is offset outward onto its surroundings; every other ring is drawn inside the control.
  const fill = kind === 'indicator' ? outside : surface(target);
  return {rings:rings.map(ring => over(ring, fill)), fill, outside};
}

function resolveColors(page, names) {
  return page.evaluate(names => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const colors = Object.fromEntries(names.map(name => {
      probe.style.color = `var(--ids-${name})`;
      return [name, getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number)];
    }));
    probe.remove();
    return colors;
  }, names);
}

const luminance = channels => channels.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (first, second) => {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  // Compare the exact ratio so a value just under 3:1 cannot round up to a pass.
  return (high + 0.05) / (low + 0.05);
};
const rounded = color => color.map(Math.round);

// The ring needs 3:1 against the surroundings and must stand apart from the fill it encloses,
// either by itself or through an inner line that contrasts with both the ring and the fill.
function focusLog() {
  const results = [];
  return {
    record(label, {rings:[ring, line], fill, outside}, expected) {
      if (!ring) return results.push({label, missing:true});
      const separated = line ? Math.min(contrast(line, fill), contrast(line, ring)) : 0;
      results.push({label, color:rounded(ring), expected, around:contrast(ring, outside), enclosed:Math.max(contrast(ring, fill), separated)});
    },
    failures: () => results.filter(({missing, color, expected, around, enclosed}) =>
      missing || String(color) !== String(expected) || around < 3 || enclosed < 3),
    count: () => results.length,
  };
}

const buttonColors = ['primary', 'secondary', 'danger'];
const buttonVariants = ['default', 'soft', 'outline', 'ghost'];
const chipColors = ['neutral', 'primary', 'secondary', 'success', 'warning', 'danger'];

test('TextField, Button, pressed Chip, Checkbox and Tabs keep a visible keyboard focus ring', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo, renderToStaticMarkup(h(React.Fragment, null,
    h(C.TextField, {label:'프로젝트 이름', defaultValue:'Idenflu UI'}),
    h(C.TextField, {label:'주소', prefix:'https://', defaultValue:'idenflu.io'}),
    h(C.TextField, {label:'담당자', error:'담당자를 입력하세요.'}),
    ...buttonColors.flatMap(color => buttonVariants.map(variant =>
      h(C.Button, {key:`${color}-${variant}`, color, variant}, `${color} ${variant}`))),
    ...chipColors.map(color => h(C.Chip, {key:color, color, 'aria-pressed':true}, `${color} 필터`)),
    h(C.Checkbox, {label:'설명 표시'}),
    h(C.Checkbox, {label:'상태 표시', defaultChecked:true}),
    h(C.Tabs, {label:'상세 탭', items:[{value:'info', label:'기본', content:'기본 정보'}, {value:'history', label:'기록', content:'변경 기록'}]}),
  )));
  const tokens = await resolveColors(page, ['focus', 'border-danger', 'primary']);
  const steps = [
    ['TextField', page.getByRole('textbox', {name:'프로젝트 이름', exact:true}), 'control', 'focus'],
    ['TextField with prefix', page.getByRole('textbox', {name:'주소', exact:true}), 'group', 'focus'],
    // An invalid field keeps its danger ring while focused.
    ['invalid TextField', page.getByRole('textbox', {name:'담당자', exact:true}), 'control', 'border-danger'],
    ...buttonColors.flatMap(color => buttonVariants.map(variant =>
      [`${color} ${variant} Button`, page.getByRole('button', {name:`${color} ${variant}`, exact:true}), 'control', 'focus'])),
    ...chipColors.map(color => [`pressed ${color} Chip`, page.getByRole('button', {name:`${color} 필터`, exact:true}), 'control', 'focus']),
    ['Checkbox', page.getByRole('checkbox', {name:'설명 표시', exact:true}), 'indicator', 'focus'],
    ['checked Checkbox', page.getByRole('checkbox', {name:'상태 표시', exact:true}), 'indicator', 'focus'],
    ['selected Tab', page.getByRole('tab', {name:'기본', exact:true}), 'control', 'focus'],
    ['Tab panel', page.getByRole('tabpanel', {name:'기본', exact:true}), 'control', 'focus'],
  ];
  // The pressed primary Chip shares its fill with the ring, which is the case the inner line covers.
  await expect(page.getByRole('button', {name:'primary 필터', exact:true})).toHaveCSS('background-color', `rgb(${tokens.primary.join(', ')})`);

  const log = focusLog();
  const [[, first]] = steps;
  await first.focus();
  for (const [index, [label, locator, kind, token]] of steps.entries()) {
    if (index) await page.keyboard.press('Tab');
    await expect(locator, label).toBeFocused();
    log.record(label, await locator.evaluate(focusPaint, kind), tokens[token]);
  }
  expect(log.count()).toBe(steps.length);
  expect(log.failures(), `${theme} focus rings without 3:1 separation`).toEqual([]);

  // Forced colors keep the pressed Chip's system fill and outline instead of the themed rings.
  await page.emulateMedia({forcedColors:'active'});
  const chip = page.getByRole('button', {name:'primary 필터', exact:true});
  await chip.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(chip).toBeFocused();
  await expect(chip).toHaveCSS('box-shadow', 'none');
  await expect(chip).toHaveCSS('outline-style', 'solid');

  // The Tab ring is a box-shadow; its transparent outline is what remains in forced colors.
  const tab = page.getByRole('tab', {name:'기본', exact:true});
  await tab.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(tab).toBeFocused();
  await expect(tab).toHaveCSS('box-shadow', 'none');
  await expect(tab).toHaveCSS('outline-style', 'solid');
  await expect(tab).toHaveCSS('outline-width', '2px');
  await expect(tab).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
});

test('the selected calendar day keeps a visible keyboard focus ring', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo, '<div id="calendar"></div>');
  const bundle = buildSync({
    stdin:{contents:`import * as React from 'react';
      import {createRoot} from 'react-dom/client';
      import {DatePicker} from '@idenflu/idf-ui-react';
      createRoot(document.getElementById('calendar')).render(React.createElement(DatePicker, {label:'시작일', defaultValue:'2026-11-12'}));`,
    resolveDir:resolve(__dirname, '..'), loader:'js'},
    bundle:true, write:false, platform:'browser', format:'iife', logLevel:'silent',
    // Resolve one React copy even when the repository root also installs React.
    alias:{
      '@idenflu/idf-ui-react':resolve(__dirname, '../packages/react/dist/index.js'),
      react:resolve(__dirname, '../packages/react/node_modules/react'),
      'react-dom':resolve(__dirname, '../packages/react/node_modules/react-dom'),
    },
    nodePaths:[resolve(__dirname, '../packages/react/node_modules')],
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const tokens = await resolveColors(page, ['focus', 'primary']);

  const trigger = page.getByRole('button', {name:'달력 열기', exact:true});
  await trigger.focus();
  await page.keyboard.press('Enter');
  const selected = page.getByRole('button', {name:'2026년 11월 12일', exact:true});
  await expect(selected).toBeFocused();
  // Step away and back with the keyboard so the selected day is focused as a keyboard user reaches it.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', {name:'2026년 11월 13일', exact:true})).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  await expect(selected).toHaveCSS('background-color', `rgb(${tokens.primary.join(', ')})`);
  await expect(selected).toHaveCSS('outline-style', 'solid');

  const log = focusLog();
  log.record('selected day', await selected.evaluate(focusPaint, 'control'), tokens.focus);
  expect(log.failures(), `${theme} selected day focus`).toEqual([]);
});
