const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// #43: CheckboxGroup and RadioGroup with only the public package and styles.css. The app
// validates the groups like a form would: each shows its error until something is chosen.
const script = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), contents: `
    import {createElement as h, useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Button, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch} from './dist/index.js';
    function App() {
      const [cycle, setCycle] = useState(null);
      const [channels, setChannels] = useState([]);
      return h('main', null, h('h1', null, '선택 묶음'), h('form', {id:'groups'},
        h(Button, {type:'button', variant:'outline'}, '이전'),
        h(RadioGroup, {label:'점검 주기', name:'cycle', required:true, value:cycle, onValueChange:setCycle,
          helperText:'설비 점검 간격입니다.', error:cycle ? undefined : '주기를 선택하세요.'},
          h(Radio, {label:'매일', value:'daily'}),
          h(Radio, {label:'매주', value:'weekly', disabled:true}),
          h(Radio, {label:'매월', value:'monthly'}),
          h(Radio, {label:'분기', value:'quarterly'})),
        h(Button, {type:'button', variant:'outline'}, '다음'),
        h(CheckboxGroup, {label:'알림 채널', name:'channels', required:true, orientation:'horizontal', value:channels, onValueChange:setChannels,
          error:channels.length ? undefined : '알림 채널을 하나 이상 선택하세요.'},
          h(Checkbox, {label:'이메일', value:'email'}),
          h(Checkbox, {label:'문자 메시지', value:'sms'}),
          h(Checkbox, {label:'푸시 알림', value:'push'}),
          h(Switch, {label:'업무 메신저 알림', value:'chat'})),
        h(CheckboxGroup, {label:'잠긴 설정', name:'locked', disabled:true},
          h(Checkbox, {label:'관리자만 변경', value:'admin', defaultChecked:true}))));
    }
    createRoot(document.getElementById('root')).render(h(App));
  ` },
  bundle: true, write: false, logLevel: 'silent',
}).outputFiles[0].text;

async function mount(page, testInfo) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>선택 묶음</title><style>
    *, *::before, *::after { transition:none !important; }
    body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
    form { display:grid; gap:24px; max-width:640px; }
    form > button { justify-self:start; }
  </style></head><body><div id="root"></div></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('radiogroup', { name: '점검 주기', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return {
    cycle: page.getByRole('radiogroup', { name: '점검 주기', exact: true }),
    channels: page.getByRole('group', { name: '알림 채널', exact: true }),
    locked: page.getByRole('group', { name: '잠긴 설정', exact: true }),
  };
}

const luminance = color => color.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
// The indicator outline, the composited face inside it and the surface around the item.
const outline = input => input.evaluate(element => {
  const parse = value => {
    const numbers = value.match(/-?\d*\.?\d+/g).map(Number);
    const scale = value.startsWith('color(') ? 255 : 1;
    return [...numbers.slice(0, 3).map(channel => channel * scale), numbers[3] ?? 1];
  };
  const paint = node => {
    const layers = [];
    for (; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor));
    return layers.reduce((base, [r, g, b, a]) => [r, g, b].map((channel, index) => channel * a + base[index] * (1 - a)), [255, 255, 255]);
  };
  const probe = document.createElement('span');
  probe.style.borderColor = 'var(--ids-border-danger)';
  element.closest('fieldset').append(probe);
  const danger = getComputedStyle(probe).borderTopColor;
  probe.remove();
  const indicator = element.nextElementSibling;
  const raw = getComputedStyle(indicator).borderTopColor;
  return { raw, danger, border: parse(raw).slice(0, 3), face: paint(indicator), around: paint(element.closest('.idsSelection-root')) };
});

test('groups take their legend as the name and describe required, help and error with no axe violations', {tag:['@theme', '@mobile']}, async ({ page }, testInfo) => {
  const { cycle, channels, locked } = await mount(page, testInfo);
  // The visible 필수 mark stays out of the name. The radiogroup states it with aria-required,
  // and the checkbox group, whose role does not take aria-required, describes it with a hidden text.
  await expect(cycle).toHaveAttribute('aria-required', 'true');
  await expect(cycle).toHaveAttribute('aria-invalid', 'true');
  await expect(cycle).toHaveAccessibleDescription('설비 점검 간격입니다. 주기를 선택하세요.');
  await expect(channels).toHaveAttribute('aria-invalid', 'true');
  await expect(channels).toHaveAccessibleDescription('필수 알림 채널을 하나 이상 선택하세요.');
  await expect(page.locator('.idsField-required')).toHaveText(['필수', '필수']);
  for (const radio of await cycle.getByRole('radio').all()) {
    await expect(radio).toHaveJSProperty('required', true);
    await expect(radio).toHaveAccessibleDescription('');
  }
  await expect(channels.getByRole('switch', { name: '업무 메신저 알림', exact: true })).toBeVisible();
  await expect(locked.getByRole('checkbox', { name: '관리자만 변경', exact: true })).toBeDisabled();

  const audit = async state => {
    const result = await auditAxe(page);
    expect(result.unexpected, state).toEqual([]);
    expect(result.incomplete, state).toEqual([]);
  };
  await audit('오류 표시');

  await cycle.getByRole('radio', { name: '매월', exact: true }).check();
  await channels.getByRole('checkbox', { name: '문자 메시지', exact: true }).check();
  await expect(cycle).not.toHaveAttribute('aria-invalid');
  await expect(cycle).toHaveAccessibleDescription('설비 점검 간격입니다.');
  await expect(channels).not.toHaveAttribute('aria-invalid');
  await expect(channels).toHaveAccessibleDescription('필수');
  await audit('선택 완료');

  // Chosen values submit under each group name; the disabled group stays out.
  expect(await page.locator('#groups').evaluate(form => {
    const data = new FormData(form);
    return { cycle: data.getAll('cycle'), channels: data.getAll('channels'), locked: data.getAll('locked') };
  })).toEqual({ cycle: ['monthly'], channels: ['sms'], locked: [] });
});

test('RadioGroup moves with arrow keys, skips disabled radios and leaves with one Tab', async ({ page }, testInfo) => {
  const { cycle } = await mount(page, testInfo);
  const radio = name => cycle.getByRole('radio', { name, exact: true });
  await page.getByRole('button', { name: '이전', exact: true }).focus();
  // Nothing is chosen yet, so Tab enters on the first enabled radio.
  await page.keyboard.press('Tab');
  await expect(radio('매일')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(radio('매월')).toBeFocused();
  await expect(radio('매월')).toBeChecked();
  await expect(radio('매주')).not.toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(radio('분기')).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(radio('매일')).toBeChecked();
  await page.keyboard.press('ArrowUp');
  await expect(radio('분기')).toBeChecked();
  await expect(cycle).not.toHaveAttribute('aria-invalid');
  // One Tab leaves the group, and Shift+Tab returns to the chosen radio.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '다음', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(radio('분기')).toBeFocused();
  await expect(radio('분기').locator('xpath=following-sibling::*[1]')).toHaveCSS('outline-style', 'solid');
});

test('an invalid group outlines unchecked items with the danger border at 3:1, also on hover', {tag:'@theme'}, async ({ page }, testInfo) => {
  const { cycle, channels } = await mount(page, testInfo);
  const items = [
    [channels.getByRole('checkbox', { name: '이메일', exact: true }), 'Checkbox'],
    [cycle.getByRole('radio', { name: '매일', exact: true }), 'Radio'],
  ];
  for (const [input, label] of items) {
    await page.mouse.move(0, 0);
    const rest = await outline(input);
    expect(rest.raw, `${label}: the invalid outline uses --ids-border-danger`).toBe(rest.danger);
    expect(contrast(rest.border, rest.face), `${label}: outline on its face`).toBeGreaterThanOrEqual(3);
    expect(contrast(rest.border, rest.around), `${label}: outline on the surface around it`).toBeGreaterThanOrEqual(3);
    await input.locator('xpath=ancestor::label[1]').hover();
    expect((await outline(input)).raw, `${label}: hover keeps the danger outline`).toBe(rest.danger);
  }
  // The disabled radio keeps the disabled outline inside the invalid group.
  const disabled = await outline(cycle.getByRole('radio', { name: '매주', exact: true }));
  expect(disabled.raw).not.toBe(disabled.danger);

  // Choosing an item clears the error, and the remaining unchecked items return to the normal outline.
  await page.mouse.move(0, 0);
  await channels.getByRole('checkbox', { name: '푸시 알림', exact: true }).check();
  await cycle.getByRole('radio', { name: '분기', exact: true }).check();
  for (const [input, label] of items) {
    const cleared = await outline(input);
    expect(cleared.raw, `${label}: valid groups use the selection outline`).not.toBe(cleared.danger);
    expect(contrast(cleared.border, cleared.face), `${label}: valid outline on its face`).toBeGreaterThanOrEqual(3);
  }
});

test('horizontal items share a row and wrap on a narrow screen without overflow', {tag:'@mobile'}, async ({ page }, testInfo) => {
  const { channels, cycle } = await mount(page, testInfo);
  const boxes = await channels.locator('.idsSelection-root').evaluateAll(items => items.map(item => {
    const { top, left, right } = item.getBoundingClientRect();
    return { top, left, right };
  }));
  const group = await channels.boundingBox();
  expect(boxes).toHaveLength(4);
  for (const box of boxes) expect(box.right).toBeLessThanOrEqual(group.x + group.width + 0.5);
  const rows = new Set(boxes.map(box => Math.round(box.top)));
  if (testInfo.project.use.isMobile) expect(rows.size, 'items wrap onto more lines at 320px').toBeGreaterThan(1);
  else expect(rows.size, 'items share one line on a wide screen').toBe(1);
  // Vertical groups stack their items.
  const radios = await cycle.locator('.idsSelection-root').evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().left)));
  expect(new Set(radios).size).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});
