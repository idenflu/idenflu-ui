const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// Issue #28: variant="fill" for DatePicker, DateRangePicker, TimePicker, DateTimePicker and DateTimeRangePicker.
// Only the public styles.css is loaded so the contract does not depend on docs site CSS.
const variants = [['default', '기본'], ['fill', '채움']];
const kinds = [
  {name:'날짜', component:'DatePicker', value:'2026-11-12', popup:'.idsField-pickerPopup'},
  {name:'기간', component:'DateRangePicker', range:true, value:['2026-11-02', '2026-11-06'], popup:'.idsField-pickerPopup'},
  {name:'시간', component:'TimePicker', value:'10:30', popup:'.idsTimePicker-popup'},
  {name:'일시', component:'DateTimePicker', value:'2026-11-12T14:30', popup:'.idsDateTimePicker-popup'},
  {name:'일시 기간', component:'DateTimeRangePicker', range:true, value:['2026-11-12T09:00', '2026-11-12T17:30'], popup:'.idsDateTimePicker-popup'},
];
const states = {
  '기본': {},
  '값': {filled:true},
  '오류': {filled:true, error:'입력값을 확인해주세요.'},
  '비활성': {disabled:true},
  '읽기 전용': {filled:true, readOnly:true},
};
const label = (kind, state, variant) => `${kind.name} ${state} ${variants.find(([value]) => value === variant)[1]}`;
// Range pickers name each input; the visible label names their group.
const pickerProps = (kind, name, {filled, ...props}) => ({
  ...props, label:name, defaultValue:filled ? kind.value : undefined,
  ...(kind.range ? {startLabel:`${name} 시작`, endLabel:`${name} 종료`} : {}),
});
// A grouped fill TextField is the existing fill field the picker states must match.
const referenceName = state => `기준 ${state}`;

function staticMarkup() {
  return renderToStaticMarkup(h(React.Fragment, null,
    ...kinds.flatMap(kind => Object.entries(states).flatMap(([state, props]) => variants.map(([variant]) => {
      const name = label(kind, state, variant);
      return h('div', {key:name, 'data-case':''}, h(C[kind.component], {...pickerProps(kind, name, props), variant}));
    }))),
    ...Object.entries(states).map(([state, {filled, ...props}]) => h('div', {key:state, 'data-case':''},
      h(C.TextField, {...props, label:referenceName(state), variant:'fill', suffix:'.app',
        placeholder:filled ? undefined : '입력 전', defaultValue:filled ? 'IDN-1024' : undefined}))),
  ));
}

async function mount(page, testInfo, content) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    body { margin:0; padding:16px; font:18px/1.6 Georgia,serif; background:var(--ids-canvas); }
    #cases { display:grid; grid-template-columns:repeat(2, 440px); gap:16px; }
  </style></head><body><main id="cases">${content}</main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  // Assert the settled state of each interaction rather than a 120ms border transition.
  await page.addStyleTag({content:'*, *::before, *::after { transition: none !important; }'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.evaluate(() => document.fonts.ready);
}

function inputs(page, kind, state, variant) {
  const name = label(kind, state, variant);
  return kind.range
    ? [page.getByRole('textbox', {name:`${name} 시작`, exact:true}), page.getByRole('textbox', {name:`${name} 종료`, exact:true})]
    : [page.getByRole('textbox', {name, exact:true})];
}
const reference = (page, state) => page.getByRole('textbox', {name:referenceName(state), exact:true});
const group = field => field.locator('xpath=..');

// Resolves package tokens to computed colors in the current theme.
function tokens(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const color = value => { probe.style.color = value; return getComputedStyle(probe).color; };
    const result = Object.fromEntries(['canvas', 'surface', 'surface-raised', '_field-border', '_field-border-on-surface', '_field-border-hover', 'focus', 'border-danger', 'border', 'surface-readonly', 'text-muted', 'text-disabled']
      .map(name => [name, color(`var(--${name.startsWith('_') ? '_ids-' + name.slice(1) : 'ids-' + name})`)]));
    result.fill = document.documentElement.dataset.theme === 'dark' ? result['surface-raised'] : result.surface;
    probe.remove();
    return result;
  });
}

function paint(element) {
  return element.evaluate(node => {
    const style = getComputedStyle(node), after = getComputedStyle(node, '::after');
    const box = node.getBoundingClientRect();
    return {
      background:style.backgroundColor, border:style.borderTopColor, line:style.borderBottomColor, borderWidth:style.borderTopWidth,
      afterShadow:after.content === 'none' ? 'none' : after.boxShadow,
      width:box.width, height:box.height,
    };
  });
}
const surface = state => [state.background, state.border, state.line, state.borderWidth, state.afterShadow];
const offset = element => element.evaluate(node => {
  const own = node.getBoundingClientRect(), root = node.closest('[data-case]').getBoundingClientRect();
  const style = getComputedStyle(node);
  return [own.left - root.left, own.top - root.top, own.width, own.height, style.paddingLeft, style.paddingTop];
});

async function hover(page, element) {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}
const transparent = 'rgba(0, 0, 0, 0)';
const luminance = rgb => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
    const channel = rgb.startsWith('color(srgb ') ? value : value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Captures the resting, hover and focus surfaces of a field group, focusing each input in turn.
async function interaction(page, fields) {
  const box = group(fields[0]);
  await page.mouse.move(0, 0);
  const resting = await paint(box);
  await hover(page, box);
  const hovered = await paint(box);
  await page.mouse.move(0, 0);
  const focused = [];
  for (const [index, field] of fields.entries()) {
    // Range inputs move focus from the start to the end input with Tab.
    if (index === 0) await field.focus(); else await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    focused.push({...await paint(box), inputShadow:await field.evaluate(node => getComputedStyle(node).boxShadow)});
  }
  await hover(page, box);
  const focusedHover = await paint(box);
  await page.mouse.move(0, 0);
  await fields.at(-1).blur();
  return {resting, hovered, focused, focusedHover};
}

test('picker fill keeps the default geometry and the default variant keeps its bordered surface', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo, staticMarkup());
  const color = await tokens(page);
  for (const kind of kinds) {
    for (const state of Object.keys(states)) {
      const defaults = inputs(page, kind, state, 'default'), fills = inputs(page, kind, state, 'fill');
      const before = await paint(group(defaults[0])), after = await paint(group(fills[0]));
      expect([after.width, after.height, after.borderWidth], `${kind.name} ${state}`).toEqual([before.width, before.height, before.borderWidth]);
      // Inputs, the range separator and the popup button keep their place inside the field.
      for (const [index, field] of fills.entries()) {
        expect(await offset(field), `${kind.name} ${state} input ${index + 1}`).toEqual(await offset(defaults[index]));
      }
      const buttons = [group(fills[0]).locator('.idsField-action'), group(defaults[0]).locator('.idsField-action')];
      if (state === '읽기 전용' && !kind.range) {
        // #75: a single read-only picker takes the button out of the layout in both styles.
        for (const button of buttons) await expect(button, `${kind.name} ${state} button`).toHaveCSS('display', 'none');
      } else {
        expect(await offset(buttons[0]), `${kind.name} ${state} button`).toEqual(await offset(buttons[1]));
      }
      if (kind.range) {
        expect(await offset(group(fills[0]).locator('.idsField-pickerRangeSeparator')), `${kind.name} ${state} separator`)
          .toEqual(await offset(group(defaults[0]).locator('.idsField-pickerRangeSeparator')));
      }
    }
    const base = await paint(group(inputs(page, kind, '기본', 'default')[0]));
    expect([base.background, base.border], `${kind.name} default surface`).toEqual([color['surface-raised'], color['_field-border']]);
    await expect(page.locator('.idsField-fill').filter({has:inputs(page, kind, '기본', 'default')[0]})).toHaveCount(0);
  }
});

test('picker fill matches the fill field on hover and focus, with one ring around the whole group', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo, staticMarkup());
  const color = await tokens(page);
  const focusRing = `${color.focus} 0px 0px 0px 2px inset`;
  const expected = {};
  for (const state of ['기본', '값']) expected[state] = await interaction(page, [reference(page, state)]);
  for (const kind of kinds) {
    for (const state of ['기본', '값']) {
      const name = `${kind.name} ${state}`;
      const actual = await interaction(page, inputs(page, kind, state, 'fill'));
      expect(surface(actual.resting), `${name} resting`).toEqual([color.fill, transparent, color['_field-border-on-surface'], '1px', 'none']);
      expect([actual.hovered.background, actual.hovered.border], `${name} hover keeps the background`).toEqual([color.fill, color['_field-border-hover']]);
      for (const [index, focused] of actual.focused.entries()) {
        expect([focused.background, focused.afterShadow], `${name} input ${index + 1} focus`).toEqual([color['surface-raised'], focusRing]);
        expect(focused.inputShadow, `${name} input ${index + 1} draws no ring of its own`).toBe('none');
        expect([focused.width, focused.height]).toEqual([actual.resting.width, actual.resting.height]);
        expect(surface(focused), `${name} input ${index + 1} focus matches the fill field`).toEqual(surface(expected[state].focused[0]));
      }
      expect(surface(actual.resting), `${name} resting matches the fill field`).toEqual(surface(expected[state].resting));
      expect(surface(actual.hovered), `${name} hover matches the fill field`).toEqual(surface(expected[state].hovered));
      expect(actual.focusedHover.afterShadow, `${name} hover does not cover the focus ring`).toBe(focusRing);
    }

    const invalid = inputs(page, kind, '오류', 'fill'), invalidBox = group(invalid[0]);
    for (const field of invalid) await expect(field).toHaveAttribute('aria-invalid', 'true');
    const message = invalid[0].locator('xpath=ancestor::div[@data-case]').locator('.idsField-error');
    await expect(message).toBeVisible();
    const messageColor = await message.evaluate(node => getComputedStyle(node).color);
    const [light, dark] = [luminance(messageColor), luminance(color.canvas)].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), `${kind.name} error text on canvas`).toBeGreaterThanOrEqual(4.5);
    expect(messageColor, `${kind.name} error text matches the fill field`)
      .toBe(await reference(page, '오류').locator('xpath=ancestor::div[@data-case]').locator('.idsField-error').evaluate(node => getComputedStyle(node).color));
    const errorState = await interaction(page, invalid), errorReference = await interaction(page, [reference(page, '오류')]);
    expect(errorState.resting.border, `${kind.name} error border`).toBe(color['border-danger']);
    expect(errorState.hovered.border, `${kind.name} hover keeps the error border`).toBe(color['border-danger']);
    for (const [index, focused] of errorState.focused.entries()) {
      // The group's error ring covers the 1px border, so the ring appears once.
      expect(focused.afterShadow, `${kind.name} error input ${index + 1} focus ring`).toBe(`${color['border-danger']} 0px 0px 0px 2px inset`);
      expect(focused.inputShadow, `${kind.name} error input ${index + 1} draws no ring of its own`).toBe('none');
      expect(surface(focused), `${kind.name} error focus matches the fill field`).toEqual(surface(errorReference.focused[0]));
    }
    expect(surface(errorState.resting), `${kind.name} error matches the fill field`).toEqual(surface(errorReference.resting));
  }
});

test('the picker popup button keeps its own focus ring without a second ring on the fill group', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo, staticMarkup());
  const color = await tokens(page);
  for (const kind of kinds) {
    for (const variant of ['default', 'fill']) {
      const fields = inputs(page, kind, '값', variant), box = group(fields[0]), trigger = box.locator('.idsField-action');
      await fields[0].focus();
      for (const field of fields.slice(1)) { await page.keyboard.press('Tab'); await expect(field).toBeFocused(); }
      await page.keyboard.press('Tab');
      await expect(trigger).toBeFocused();
      expect(await trigger.evaluate(node => getComputedStyle(node).boxShadow), `${kind.name} ${variant} button ring`).toBe(`${color.focus} 0px 0px 0px 2px inset`);
      const state = await paint(box);
      expect(state.afterShadow, `${kind.name} ${variant} group has no second ring`).toBe('none');
      if (variant === 'fill') {
        expect([state.background, state.border, state.line], `${kind.name} fill keeps its resting surface`).toEqual([color.fill, transparent, color['_field-border-on-surface']]);
      }
      await trigger.blur();
    }
  }
});

test('disabled and read-only picker fills follow the fill field and ignore hover', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo, staticMarkup());
  const color = await tokens(page);
  const disabledReference = reference(page, '비활성'), readOnlyReference = reference(page, '읽기 전용');
  const disabledSurface = surface(await paint(group(disabledReference)));
  const disabledText = await disabledReference.evaluate(node => getComputedStyle(node).color);
  const disabledPlaceholder = await disabledReference.evaluate(node => getComputedStyle(node, '::placeholder').color);
  const readOnlyState = await interaction(page, [readOnlyReference]);
  const readOnlyText = await readOnlyReference.evaluate(node => getComputedStyle(node).color);
  expect(disabledSurface[0], 'the disabled fill surface differs from the fill background').not.toBe(color.fill);

  for (const kind of kinds) {
    const disabled = inputs(page, kind, '비활성', 'fill'), disabledBox = group(disabled[0]);
    for (const field of disabled) await expect(field).toBeDisabled();
    await expect(disabledBox.locator('.idsField-action')).toBeDisabled();
    const resting = await paint(disabledBox);
    expect(surface(resting), `${kind.name} disabled matches the fill field`).toEqual(disabledSurface);
    expect(resting.border, `${kind.name} disabled border`).toBe(transparent);
    await hover(page, disabledBox);
    expect(surface(await paint(disabledBox)), `${kind.name} disabled ignores hover`).toEqual(surface(resting));
    await page.mouse.move(0, 0);
    for (const field of disabled) {
      expect(await field.evaluate(node => getComputedStyle(node).color), `${kind.name} disabled text`).toBe(disabledText);
      expect(await field.evaluate(node => getComputedStyle(node, '::placeholder').color), `${kind.name} disabled placeholder`).toBe(disabledPlaceholder);
    }
    expect(disabledPlaceholder).toBe(color['text-muted']);
    const icons = await disabledBox.locator('svg.idsIcon-root').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).stroke));
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) expect(icon, `${kind.name} disabled icon`).toBe(color['text-disabled']);

    const readOnly = inputs(page, kind, '읽기 전용', 'fill');
    await expect(group(readOnly[0]).locator('.idsField-action')).toBeDisabled();
    const state = await interaction(page, readOnly);
    expect(surface(state.resting), `${kind.name} read-only uses the shared surface`).toEqual([color['surface-readonly'], color.border, color.border, '1px', 'none']);
    expect(surface(state.resting), `${kind.name} read-only matches the fill field`).toEqual(surface(readOnlyState.resting));
    expect(state.hovered.border, `${kind.name} read-only ignores hover`).toBe(color.border);
    for (const [index, focused] of state.focused.entries()) {
      expect(focused.background, `${kind.name} read-only input ${index + 1} keeps the read-only background`).toBe(color['surface-readonly']);
      expect(focused.afterShadow, `${kind.name} read-only input ${index + 1} focus ring`).not.toBe('none');
      expect(surface(focused), `${kind.name} read-only focus matches the fill field`).toEqual(surface(readOnlyState.focused[0]));
    }
    for (const field of readOnly) {
      expect(await field.evaluate(node => getComputedStyle(node).color), `${kind.name} read-only text`).toBe(readOnlyText);
    }
  }
});

test('picker popups keep their style and keyboard behavior when the field is filled', {tag:['@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo, '<div id="picker-fixture"></div>');
  const pickers = kinds.map(({name, component, range, value}) => ({name, component, range:Boolean(range), value}));
  const bundle = buildSync({
    stdin: {
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import {DatePicker, DateRangePicker, TimePicker, DateTimePicker, DateTimeRangePicker} from './dist/index.js';
        const components = {DatePicker, DateRangePicker, TimePicker, DateTimePicker, DateTimeRangePicker};
        const pickers = ${JSON.stringify(pickers)};
        createRoot(document.getElementById('picker-fixture')).render(h(Fragment, null,
          ...pickers.flatMap(picker => ['default', 'fill'].map(variant => {
            const label = picker.name + ' 팝업 ' + variant;
            return h('div', {key:label, 'data-case':''}, h(components[picker.component], {
              label, variant, defaultValue:picker.value,
              ...(picker.range ? {startLabel:label + ' 시작', endLabel:label + ' 종료'} : {}),
            }));
          })),
        ));
      `,
      resolveDir: resolve(__dirname, '../packages/react'),
    },
    bundle: true,
    write: false,
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});

  const popupStyle = popup => popup.evaluate(node => {
    const style = getComputedStyle(node), box = node.getBoundingClientRect();
    const item = node.querySelector('.idsDatePicker-day:not(:disabled), .idsTimePicker-option:not(:disabled)');
    const itemStyle = getComputedStyle(item);
    return {
      surface:[style.backgroundColor, style.borderTopColor, style.borderTopWidth, style.borderTopLeftRadius, style.boxShadow, Math.round(box.width)],
      item:[itemStyle.backgroundColor, itemStyle.color, itemStyle.borderTopWidth, Math.round(item.getBoundingClientRect().height)],
      // The popup is outside the filled group and carries no fill class of its own.
      filled:Boolean(node.closest('.idsField-group') || node.matches('.idsField-fill') || node.querySelector('.idsField-fill')),
    };
  });
  for (const kind of kinds) {
    const styles = {};
    for (const variant of ['default', 'fill']) {
      const name = `${kind.name} 팝업 ${variant}`;
      const field = page.getByRole('textbox', {name:kind.range ? `${name} 시작` : name, exact:true});
      const root = field.locator('xpath=ancestor::div[@data-case]'), trigger = root.locator('.idsField-action');
      if (variant === 'fill') await expect(root.locator('.idsField-root')).toHaveClass(/\bidsField-fill\b/);
      else await expect(root.locator('.idsField-root')).not.toHaveClass(/\bidsField-fill\b/);
      await trigger.focus();
      await page.keyboard.press('Enter');
      const popup = root.locator(kind.popup);
      await expect(popup).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect.poll(() => popup.evaluate(node => node.contains(document.activeElement)), {message:`${name} moves focus into the popup`}).toBe(true);
      styles[variant] = await popupStyle(popup);
      expect(styles[variant].filled, `${name} popup`).toBe(false);
      await page.keyboard.press('Escape');
      await expect(popup).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }
    expect(styles.fill, `${kind.name} popup keeps the default style`).toEqual(styles.default);
  }
});
