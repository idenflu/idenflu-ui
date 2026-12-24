const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #46–#49: selected, range, hover and keyboard focus states of the date and time pickers and DropdownMenu.
// Colors are read from the rendered page, first with only the public styles.css as a consumer app loads it
// and then in the docs site. Each step follows the order a user acts in: keyboard focus first, then the pointer.

const TODAY = new Date(2026, 10, 10, 12);
const transparent = 'rgba(0, 0, 0, 0)';
const noTransitions = '*, *::before, *::after { transition:none !important; animation:none !important; }';
const TOKENS = [
  'canvas', 'text', 'text-on-color', 'text-disabled', 'text-danger', 'primary', 'primary-hover',
  'surface-raised', 'surface-hover', 'surface-selected', 'surface-selected-hover', 'control-border', 'focus',
];

// The fixture mirrors the docs site examples named in the issues. Ids match the docs site so one set of locators serves both.
const calendars = [
  {name:'DatePicker', label:'범위 제한 날짜', open:'달력 열기', dialog:'날짜 선택 달력', ends:[2], plain:3},
  {name:'DateRangePicker', label:'선택된 기간', open:'달력 열기', dialog:'기간 선택 달력', ends:[2, 6], interior:[3, 4, 5], plain:9},
  {name:'DateTimePicker', label:'날짜 및 시간', open:'날짜 및 시간 선택 열기', dialog:'날짜 및 시간 선택', ends:[12], plain:13},
  {name:'DateTimeRangePicker', label:'여러 날에 걸친 일정', open:'기간 및 시간 선택 열기', dialog:'기간 및 시간 선택', ends:[12, 16], interior:[13, 14, 15], plain:18, endTab:'일정 종료 일시'},
];
// The package fixture fixes today to November 10 and sets min so November 1 is disabled in both range pickers.
const packageCalendars = calendars.map(spec => ({...spec, today:10, disabled:spec.interior ? 1 : undefined}));
const timePanels = [
  {name:'TimePicker', input:'#time-basic', open:'시작 시간 선택 열기', dialog:'시작 시간 선택', hour:'09', minute:'30', other:'45', cancel:'00', confirmed:'09:45'},
  {name:'DateTimePicker', input:'#datetime-basic', open:'날짜 및 시간 선택 열기', dialog:'날짜 및 시간 선택', hour:'14', minute:'30', other:'45', cancel:'00', confirmed:'2026-11-12 14:45'},
  {name:'DateTimeRangePicker', input:'#datetime-multiday-start', open:'기간 및 시간 선택 열기', dialog:'기간 및 시간 선택', hour:'14', minute:'30', other:'45', cancel:'00', confirmed:'2026-11-12 14:45', next:true},
];
// Seconds-enabled panels: each column's selected value and its neighbour under the pointer.
// These keep the 1-minute step of the docs site examples, so the neighbours sit next to the centered selection.
const secondPanels = [
  {name:'TimePicker seconds', input:'#time-seconds', open:'초 단위 시간 선택 열기', dialog:'초 단위 시간 선택',
    selected:{시:'09', 분:'30', 초:'15'}, other:{시:'10', 분:'31', 초:'20'}},
  {name:'DateTimePicker seconds', input:'#datetime-seconds', open:'날짜 및 시간 선택 열기', dialog:'날짜 및 시간 선택',
    selected:{시:'14', 분:'30', 초:'15'}, other:{시:'15', 분:'31', 초:'20'}},
  {name:'DateTimeRangePicker seconds', input:'#datetime-range-seconds-start', open:'기간 및 시간 선택 열기', dialog:'기간 및 시간 선택',
    selected:{시:'14', 분:'30', 초:'15'}, other:{시:'15', 분:'31', 초:'20'}},
];

let fixtureScript;
function fixture() {
  fixtureScript ??= buildSync({
    stdin:{
      contents:`
        import {createElement as h, Fragment, useState} from 'react';
        import {createRoot} from 'react-dom/client';
        import {Button, DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker, DropdownMenu, DropdownMenuDivider, DropdownMenuItem, TimePicker} from './dist/index.js';
        import {CopyIcon, LinkIcon, SettingsIcon, TrashIcon} from './dist/icons/index.js';
        function Menu() {
          const [action, setAction] = useState('');
          return h('section', {id:'menu-demo'},
            h(DropdownMenu, {trigger:h(Button, null, '더보기'), label:'작업 메뉴', onSelect:setAction},
              h(DropdownMenuItem, {value:'수정', icon:h(SettingsIcon)}, '수정'),
              h(DropdownMenuItem, {value:'복사', icon:h(CopyIcon)}, '복사'),
              h(DropdownMenuItem, {value:'공유', disabled:true, icon:h(LinkIcon)}, '공유'),
              h(DropdownMenuDivider),
              h(DropdownMenuItem, {value:'삭제', color:'danger', icon:h(TrashIcon)}, '삭제'),
            ),
            h('p', {role:'status'}, action ? action + ' 동작을 선택했습니다.' : ''),
          );
        }
        createRoot(document.getElementById('fixture')).render(h(Fragment, null,
          h(DatePicker, {label:'범위 제한 날짜', min:'2026-11-01', max:'2026-11-30', defaultValue:'2026-11-02'}),
          h(DateRangePicker, {label:'선택된 기간', min:'2026-11-02', defaultValue:['2026-11-02', '2026-11-06']}),
          h(DateTimePicker, {id:'datetime-basic', label:'날짜 및 시간', defaultValue:'2026-11-12T14:30', minuteStep:15}),
          h(DateTimeRangePicker, {id:'datetime-multiday', label:'여러 날에 걸친 일정', startLabel:'일정 시작 일시', endLabel:'일정 종료 일시',
            min:'2026-11-02T00:00', defaultValue:['2026-11-12T14:30', '2026-11-16T18:00'], minuteStep:15}),
          h(TimePicker, {id:'time-basic', label:'시작 시간', defaultValue:'09:30', minuteStep:15}),
          h(Menu),
          // Seconds-enabled pickers follow the menu so the fields above keep their positions.
          h(TimePicker, {id:'time-seconds', label:'초 단위 시간', showSeconds:true, secondStep:5, defaultValue:'09:30:15', min:'09:00:10', max:'18:00:50'}),
          h(DateTimePicker, {id:'datetime-seconds', label:'초 단위 일시', showSeconds:true, secondStep:5, defaultValue:'2026-11-12T14:30:15'}),
          h(DateTimeRangePicker, {id:'datetime-range-seconds', label:'초 단위 기간', startLabel:'초 단위 시작 일시', endLabel:'초 단위 종료 일시',
            showSeconds:true, secondStep:5, defaultValue:['2026-11-12T14:30:15', '2026-11-16T18:00:00']}),
        ));
      `,
      resolveDir:resolve(__dirname, '../packages/react'),
    },
    bundle:true,
    write:false,
  }).outputFiles[0].text;
  return fixtureScript;
}

// A consumer app as the guide describes it: styles.css only, data-theme on <html>, the body painted with
// --ids-canvas and --ids-text, and color-scheme left to the app. The app also has a plain button of its own.
async function mountPackage(page, testInfo, colorScheme = 'normal') {
  await page.clock.setFixedTime(TODAY);
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    ${noTransitions}
    html { color-scheme:${colorScheme}; }
    body { margin:0; padding:12px; background:var(--ids-canvas); color:var(--ids-text); }
    #fixture { display:grid; gap:16px; max-width:560px; }
  </style></head><body><button type="button" id="app-button">앱 버튼</button><main id="fixture"></main></body></html>`);
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({content:fixture()});
  await page.evaluate(() => document.fonts.ready);
}

async function openSite(page, route) {
  await page.goto(`/index.html#/components/${route}`);
  await page.addStyleTag({content:noTransitions});
}

function resolveTokens(page) {
  return page.evaluate(names => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const colors = Object.fromEntries(names.map(name => {
      probe.style.color = `var(--ids-${name})`;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return colors;
  }, TOKENS);
}

const paint = locator => locator.evaluate(node => {
  const style = getComputedStyle(node);
  return {
    background:style.backgroundColor, color:style.color, shadow:style.boxShadow,
    outlineStyle:style.outlineStyle, outlineWidth:style.outlineWidth, outlineColor:style.outlineColor,
  };
});
const background = locator => locator.evaluate(node => getComputedStyle(node).backgroundColor);

// Computed colors arrive as rgb()/rgba() with 0–255 channels or, for color-mix() tokens, as
// color(srgb r g b [/ a]) with 0–1 channels. Anything else, or a translucent color whose contrast would
// depend on what lies under it, throws instead of passing silently.
const channels = color => {
  const match = /^rgba?\(([^()]+)\)$/.exec(color) ?? /^color\(srgb ([^()]+)\)$/.exec(color);
  const values = match?.[1].trim().split(/\s*[\s,/]\s*/).map(Number);
  if (!values || values.length < 3 || values.length > 4 || values.some(value => !Number.isFinite(value)))
    throw new Error(`Unsupported color: ${color}`);
  const scale = color.startsWith('color(') ? 255 : 1;
  return [...values.slice(0, 3).map(value => value * scale), values[3] ?? 1];
};
const luminance = color => {
  const [red, green, blue, alpha] = channels(color);
  if (alpha !== 1) throw new Error(`Contrast needs an opaque color: ${color}`);
  return [red, green, blue].map(value => value / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
};
// Compare exact ratios so a value just under the threshold cannot round up to a pass.
const contrast = (first, second) => {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

const fieldRoot = (page, label) => page.locator('.idsField-root').filter({has:page.getByText(label, {exact:true})});

// #46: selected days and range ends keep a filled, 4.5:1 number before and during hover, the hovered range
// interior stays inside a continuous fill, and plain hover, today, disabled days and keyboard focus stay distinct.
async function checkCalendar(page, spec, {isMobile = false} = {}) {
  const trigger = fieldRoot(page, spec.label).getByRole('button', {name:spec.open, exact:true});
  const dialog = page.getByRole('dialog', {name:spec.dialog, exact:true});
  const day = number => dialog.getByRole('button', {name:`2026년 11월 ${number}일`, exact:true});
  const [start, end = start] = spec.ends;
  const label = (number, state) => `${spec.name} 11월 ${number}일 ${state}`;

  // Reach the selected start with the keyboard so its ring is the one a keyboard user sees.
  await page.mouse.move(0, 0);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(day(start)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(day(start + 1)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(day(start)).toBeFocused();

  const t = await resolveTokens(page);
  const panel = await background(dialog);
  expect(panel, `${spec.name} calendar surface`).toBe(t['surface-raised']);
  const expectSelected = async (number, fill, state) => {
    const result = await paint(day(number));
    expect(result.background, label(number, `${state} 채움`)).toBe(fill);
    expect(result.color, label(number, `${state} 글자`)).toBe(t['text-on-color']);
    expect(contrast(result.color, result.background), label(number, `${state} 대비`)).toBeGreaterThanOrEqual(4.5);
    return result;
  };

  const focused = await expectSelected(start, t.primary, '키보드 포커스');
  expect([focused.outlineStyle, focused.outlineColor], label(start, '포커스 링')).toEqual(['solid', t.focus]);
  expect(focused.shadow, label(start, '링 안쪽 선')).toBe(`${t.canvas} 0px 0px 0px 3px inset`);
  if (end !== start) await expectSelected(end, t.primary, '종료일');
  // Every day must fill its column, including in the wider date and time panel.
  const fillsColumn = await dialog.locator('.idsDatePicker-day').evaluateAll(days => days.every(day => {
    const cell = day.closest('[role="gridcell"]').getBoundingClientRect();
    const button = day.getBoundingClientRect();
    return Math.abs(button.left - cell.left) < 0.1 && Math.abs(button.right - cell.right) < 0.1;
  }));
  expect(fillsColumn, `${spec.name} 날짜 버튼이 요일 칸을 채움`).toBe(true);
  for (const number of spec.interior ?? []) {
    const result = await paint(day(number));
    expect(result.background, label(number, '기간 채움')).toBe(t['surface-selected']);
    expect(contrast(result.color, result.background), label(number, '기간 대비')).toBeGreaterThanOrEqual(4.5);
  }

  if (isMobile) {
    // At 320px the selected day stays inside the viewport with the same fill.
    const box = await day(start).boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box.x, label(start, '왼쪽 경계')).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, label(start, '오른쪽 경계')).toBeLessThanOrEqual(width);
  } else {
    // The pointer over the focused selected day darkens the fill but keeps the number, ring and inner line.
    await day(start).hover();
    const hoveredStart = await expectSelected(start, t['primary-hover'], '포커스 중 호버');
    expect([hoveredStart.outlineStyle, hoveredStart.outlineColor, hoveredStart.shadow], label(start, '호버 중 포커스'))
      .toEqual(['solid', t.focus, focused.shadow]);
    if (end !== start) {
      await day(end).hover();
      await expectSelected(end, t['primary-hover'], '종료일 호버');
    }
    if (spec.interior) {
      const [before, middle, after] = spec.interior;
      await day(middle).hover();
      const hovered = await paint(day(middle));
      expect(hovered.background, label(middle, '기간 호버 채움')).toBe(t['surface-selected-hover']);
      expect(contrast(hovered.color, hovered.background), label(middle, '기간 호버 대비')).toBeGreaterThanOrEqual(4.5);
      // Neighbours and both ends keep their fills, so the range stays one span with distinct ends.
      for (const number of [before, after]) expect(await background(day(number)), label(number, '이웃 기간 채움')).toBe(t['surface-selected']);
      for (const number of [start, end]) expect(await background(day(number)), label(number, '끝 채움')).toBe(t.primary);
    }
    await day(spec.plain).hover();
    const plain = await paint(day(spec.plain));
    expect(plain.background, label(spec.plain, '일반 호버')).toBe(t['surface-hover']);
    expect(plain.background, label(spec.plain, '일반 호버와 패널')).not.toBe(panel);
    expect(contrast(plain.color, plain.background), label(spec.plain, '일반 호버 대비')).toBeGreaterThanOrEqual(4.5);
    // Keyboard focus never followed the pointer.
    await expect(day(start)).toBeFocused();
    const restored = await paint(day(start));
    expect([restored.background, restored.outlineStyle, restored.shadow], label(start, '포인터가 떠난 뒤'))
      .toEqual([t.primary, 'solid', focused.shadow]);

    if (spec.today) {
      const today = day(spec.today);
      await expect(today).toHaveAttribute('aria-current', 'date');
      await today.hover();
      const result = await paint(today);
      expect([result.background, result.shadow], label(spec.today, '오늘 호버'))
        .toEqual([t['surface-hover'], `${t['control-border']} 0px 0px 0px 1px inset`]);
    }
    if (spec.disabled) {
      const disabled = day(spec.disabled);
      await expect(disabled).toBeDisabled();
      await disabled.hover({force:true});
      const result = await paint(disabled);
      expect([result.background, result.color], label(spec.disabled, '비활성 호버')).toEqual([panel, t['text-disabled']]);
    }
    if (spec.endTab) {
      // While the end is chosen the pointer previews a new end. Selected ends keep their fill even when
      // previewed, and a previewed end inside the range keeps its outline and a 4.5:1 number.
      const tab = dialog.getByRole('button', {name:spec.endTab, exact:true});
      await tab.click();
      await expect(tab).toHaveAttribute('aria-pressed', 'true');
      for (const number of [end, start]) {
        await day(number).hover();
        await expect(day(number)).toHaveAttribute('data-preview-end', 'true');
        await expectSelected(number, t['primary-hover'], '종료 선택 중 호버');
      }
      const [before, middle, after] = spec.interior;
      await day(middle).hover();
      await expect(day(middle)).toHaveAttribute('data-preview-end', 'true');
      const preview = await paint(day(middle));
      expect([preview.background, preview.color], label(middle, '미리보기 끝')).toEqual([t['surface-selected'], t.primary]);
      expect(contrast(preview.color, preview.background), label(middle, '미리보기 끝 대비')).toBeGreaterThanOrEqual(4.5);
      for (const number of [before, after]) expect(await background(day(number)), label(number, '미리보기 중 기간 채움')).toBe(t['surface-selected']);
      for (const number of [start, end]) expect(await background(day(number)), label(number, '미리보기 중 끝 채움')).toBe(t.primary);
    }
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
}

// #47: month buttons paint the package text color, so their arrows do not fall back to black ButtonText.
async function checkMonthButtons(page, spec, t, context) {
  const trigger = fieldRoot(page, spec.label).getByRole('button', {name:spec.open, exact:true});
  const dialog = page.getByRole('dialog', {name:spec.dialog, exact:true});
  await trigger.click();
  await expect(dialog).toBeVisible();
  for (const name of ['이전 달', '다음 달']) {
    const button = dialog.getByRole('button', {name, exact:true});
    const label = `${context} ${spec.name} ${name}`;
    await page.mouse.move(0, 0);
    const idle = await paint(button);
    const icon = await button.locator('svg[aria-hidden="true"]').evaluate(node => getComputedStyle(node).stroke);
    if (spec.name === 'DatePicker') await expect(button).toBeDisabled();
    if (spec.name === 'DateTimePicker') await expect(button).toBeEnabled();
    if (await button.isDisabled()) {
      expect([idle.color, icon], `${label} 비활성 글자와 아이콘`).toEqual([t['text-disabled'], t['text-disabled']]);
      await button.hover();
      expect(await paint(button), `${label} 비활성 호버`).toEqual(idle);
      continue;
    }
    expect([idle.color, icon], `${label} 글자와 아이콘`).toEqual([t.text, t.text]);
    expect(contrast(icon, idle.background), `${label} 아이콘 대비`).toBeGreaterThanOrEqual(3);
    await button.hover();
    const hovered = await paint(button);
    expect(hovered.background, `${label} 호버`).toBe(t['surface-hover']);
    expect(hovered.background, `${label} 호버와 패널`).not.toBe(idle.background);
    expect(contrast(hovered.color, hovered.background), `${label} 호버 대비`).toBeGreaterThanOrEqual(3);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
}

// #48: with keyboard focus on the selected hour, the selected minute keeps its fill under the pointer,
// an unselected minute shows a hover distinct from the panel, and Escape, cancel and confirm still work.
async function checkTimePanel(page, spec) {
  const input = page.locator(spec.input);
  const trigger = page.locator('.idsField-root').filter({has:input}).getByRole('button', {name:spec.open, exact:true});
  const dialog = page.getByRole('dialog', {name:spec.dialog, exact:true});
  const option = (column, value) => dialog.getByRole('listbox', {name:column, exact:true}).getByRole('option', {name:value, exact:true});
  const hour = option('시', spec.hour), minute = option('분', spec.minute), other = option('분', spec.other);
  const committed = await input.inputValue();

  await page.mouse.move(0, 0);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  // TimePicker focuses the selected hour; the datetime panels reach it from the calendar with Tab.
  if (spec.name !== 'TimePicker') {
    await expect(dialog.locator('.idsDatePicker-day[tabindex="0"]')).toBeFocused();
    await page.keyboard.press('Tab');
  }
  await expect(hour).toBeFocused();
  await expect(hour).toHaveAttribute('aria-selected', 'true');
  await expect(minute).toHaveAttribute('aria-selected', 'true');

  const t = await resolveTokens(page);
  const panel = await background(dialog);
  const focused = await paint(hour);
  expect([focused.background, focused.shadow], `${spec.name} focused hour`).toEqual([t['surface-selected'], `${t.focus} 0px 0px 0px 2px inset`]);
  expect(await background(minute), `${spec.name} selected minute`).toBe(t['surface-selected']);

  await minute.hover();
  const selected = await paint(minute);
  expect(selected.background, `${spec.name} selected minute under the pointer`).toBe(t['surface-selected-hover']);
  expect(selected.background, `${spec.name} selected minute against the panel`).not.toBe(panel);
  expect(contrast(selected.color, selected.background), `${spec.name} selected minute contrast`).toBeGreaterThanOrEqual(4.5);
  await expect(hour).toBeFocused();
  expect(await paint(hour), `${spec.name} focused hour while a minute is hovered`).toEqual(focused);

  await other.hover();
  const plain = await paint(other);
  expect(plain.background, `${spec.name} unselected minute under the pointer`).toBe(t['surface-hover']);
  expect(plain.background, `${spec.name} hover against the panel`).not.toBe(panel);
  expect(contrast(plain.color, plain.background), `${spec.name} hover contrast`).toBeGreaterThanOrEqual(4.5);
  expect(await background(minute), `${spec.name} selected minute after the pointer leaves`).toBe(t['surface-selected']);
  expect(await paint(hour), `${spec.name} focused hour after hover`).toEqual(focused);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue(committed);

  await trigger.click();
  await option('분', spec.cancel).click();
  await dialog.getByRole('button', {name:'취소', exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue(committed);

  await trigger.click();
  await option('분', spec.other).click();
  if (spec.next) await dialog.getByRole('button', {name:'다음', exact:true}).click();
  await dialog.getByRole('button', {name:'확인', exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(input).toHaveValue(spec.confirmed);
}

// #48 for hours, minutes and seconds: in every column the selected value keeps the selected tone under the
// pointer and an unselected value shows a hover distinct from the panel. Escape leaves the value unchanged.
async function checkTimeColumns(page, spec) {
  const input = page.locator(spec.input);
  const trigger = page.locator('.idsField-root').filter({has:input}).getByRole('button', {name:spec.open, exact:true});
  const dialog = page.getByRole('dialog', {name:spec.dialog, exact:true});
  const option = (column, value) => dialog.getByRole('listbox', {name:column, exact:true}).getByRole('option', {name:value, exact:true});
  const committed = await input.inputValue();

  await page.mouse.move(0, 0);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  const t = await resolveTokens(page);
  const panel = await background(dialog);
  for (const column of ['시', '분', '초']) {
    const selected = option(column, spec.selected[column]), other = option(column, spec.other[column]);
    const label = `${spec.name} ${column}`;
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await selected.hover();
    const hovered = await paint(selected);
    expect(hovered.background, `${label} selected under the pointer`).toBe(t['surface-selected-hover']);
    expect(contrast(hovered.color, hovered.background), `${label} selected contrast`).toBeGreaterThanOrEqual(4.5);
    await other.hover();
    const plain = await paint(other);
    expect(plain.background, `${label} unselected under the pointer`).toBe(t['surface-hover']);
    expect(plain.background, `${label} hover against the panel`).not.toBe(panel);
    expect(contrast(plain.color, plain.background), `${label} hover contrast`).toBeGreaterThanOrEqual(4.5);
    expect(await background(selected), `${label} selected after the pointer leaves`).toBe(t['surface-selected']);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue(committed);
}

// #49: the keyboard-focused row draws its own ring while the pointer rests on another row.
async function checkMenu(page, scope, status) {
  const trigger = scope.getByRole('button', {name:'더보기', exact:true});
  const menu = scope.getByRole('menu', {name:'작업 메뉴', exact:true});
  const item = name => menu.getByRole('menuitem', {name, exact:true});

  await page.mouse.move(0, 0);
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu).toBeVisible();
  await expect(item('수정')).toBeFocused();
  const t = await resolveTokens(page);
  const popup = await background(menu);

  await item('수정').hover();
  await page.keyboard.press('ArrowDown');
  await expect(item('복사')).toBeFocused();
  const hovered = await paint(item('수정')), focused = await paint(item('복사'));
  expect(hovered.background, 'hovered row').toBe(t['surface-hover']);
  expect(hovered.outlineStyle, 'hovered row has no focus ring').toBe('none');
  expect([focused.outlineStyle, focused.outlineWidth, focused.outlineColor], 'focused row ring').toEqual(['solid', '2px', t.focus]);
  expect(focused.background, 'focused row background').not.toBe(transparent);
  expect(contrast(focused.outlineColor, focused.background), 'ring against the row').toBeGreaterThanOrEqual(3);
  expect(contrast(focused.outlineColor, popup), 'ring against the popup').toBeGreaterThanOrEqual(3);
  for (const [name, state] of [['hovered', hovered], ['focused', focused]])
    expect(contrast(state.color, state.background), `${name} row text`).toBeGreaterThanOrEqual(4.5);

  // ArrowDown skips the disabled row; the danger row keeps its color with the ring.
  await page.keyboard.press('ArrowDown');
  await expect(item('삭제')).toBeFocused();
  const danger = await paint(item('삭제'));
  expect([danger.color, danger.outlineStyle], 'focused danger row').toEqual([t['text-danger'], 'solid']);
  expect(contrast(danger.color, danger.background), 'focused danger text').toBeGreaterThanOrEqual(4.5);
  expect((await paint(item('수정'))).outlineStyle, 'hovered row after focus moves on').toBe('none');
  await expect(item('공유')).toBeDisabled();
  await item('공유').hover({force:true});
  expect(await paint(item('공유')), 'hovered disabled row').toMatchObject({background:transparent, color:t['text-disabled']});

  await page.keyboard.press('Home');
  await expect(item('수정')).toBeFocused();
  await page.keyboard.press('End');
  await expect(item('삭제')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(item('복사')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(status).toHaveText('복사 동작을 선택했습니다.');

  await page.keyboard.press('ArrowUp');
  await expect(item('삭제')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
}

test('#46 selected days and range ends keep their fill and number under the pointer', {tag:['@theme', '@mobile']}, async ({page, isMobile}, testInfo) => {
  await mountPackage(page, testInfo);
  for (const spec of packageCalendars) await checkCalendar(page, spec, {isMobile});
});

test('Enlarged date and time grids fit a narrow viewport throughout a touch or pointer jump', {tag:['@theme','@mobile']}, async ({page, isMobile}, testInfo) => {
  await page.setViewportSize({width:320, height:740});
  await mountPackage(page, testInfo);
  await page.addStyleTag({content:':root{--ids-font-size-base:18px;--ids-space-unit:6px;--ids-control-base-height:48px}'});
  const press = target => isMobile ? target.tap() : target.click();
  for (const spec of calendars) {
    await press(fieldRoot(page, spec.label).getByRole('button', {name:spec.open, exact:true}));
    const dialog = page.getByRole('dialog', {name:spec.dialog, exact:true});
    const fits = async () => {
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate(panel => {
        const rect = panel.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth &&
          [panel, ...panel.querySelectorAll('.idsDatePicker-titleButton span, .idsDatePicker-grid, .idsTimePicker-panel')]
            .every(node => node.scrollWidth <= node.clientWidth + 1);
      }), spec.name).toBe(true);
    };
    await fits();
    await press(dialog.getByRole('button', {name:/연도 선택/}));
    await fits();
    const unrestricted = spec.name === 'DateTimePicker';
    await press(dialog.getByRole('button', {name:unrestricted ? '2022년' : '2026년', exact:true}));
    await fits();
    await press(dialog.getByRole('button', {name:unrestricted ? '2022년 9월' : '2026년 11월', exact:true}));
    await fits();
    if (unrestricted) {
      await press(dialog.locator('.idsDatePicker-day').filter({hasText:/^21$/}));
      await expect(dialog.locator('.idsDateTimePicker-summary')).toContainText('2022.09.21');
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('#47 calendar month buttons use the package text color with or without color-scheme', {tag:'@theme'}, async ({page}, testInfo) => {
  for (const colorScheme of ['normal', testInfo.project.use.colorScheme]) {
    await mountPackage(page, testInfo, colorScheme);
    const t = await resolveTokens(page);
    // Only component buttons take the package color; the app's own button keeps the browser default.
    const app = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'ButtonText';
      document.body.append(probe);
      const result = {button:getComputedStyle(document.getElementById('app-button')).color, buttonText:getComputedStyle(probe).color};
      probe.remove();
      return result;
    });
    expect(app.button, `color-scheme ${colorScheme} app button`).toBe(app.buttonText);
    for (const spec of calendars) await checkMonthButtons(page, spec, t, `color-scheme ${colorScheme}`);
  }
});

test('#48 selected times keep their fill under the pointer while another column has keyboard focus', {tag:'@theme'}, async ({page}, testInfo) => {
  await mountPackage(page, testInfo);
  for (const spec of timePanels) await checkTimePanel(page, spec);
  for (const spec of secondPanels) await checkTimeColumns(page, spec);
});

test('#49 DropdownMenu keyboard focus stays distinct from the hovered row', {tag:'@theme'}, async ({page}, testInfo) => {
  await mountPackage(page, testInfo);
  const scope = page.locator('#menu-demo');
  await checkMenu(page, scope, scope.getByRole('status'));
});

test('Docs site date and datetime calendars keep selected, range and month button colors', {tag:'@theme'}, async ({page}) => {
  for (const [route, specs] of [['date-picker', calendars.slice(0, 2)], ['datetime-picker', calendars.slice(2)]]) {
    await openSite(page, route);
    const t = await resolveTokens(page);
    for (const spec of specs) {
      await checkCalendar(page, spec);
      await checkMonthButtons(page, spec, t, 'Docs site');
    }
  }
});

test('Docs site time panels keep the selected time under the pointer', {tag:'@theme'}, async ({page}) => {
  await openSite(page, 'time-picker');
  await checkTimePanel(page, timePanels[0]);
  await checkTimeColumns(page, secondPanels[0]);
  await openSite(page, 'datetime-picker');
  for (const spec of timePanels.slice(1)) await checkTimePanel(page, spec);
  await checkTimeColumns(page, secondPanels[1]);
});

test('Docs site DropdownMenu keyboard focus stays distinct from the hovered row', {tag:'@theme'}, async ({page}) => {
  await openSite(page, 'dropdown-menu');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {level:2, name:'작업 메뉴', exact:true})});
  await checkMenu(page, section, section.getByRole('status').and(page.locator(':not(.idsCodeBlock-root [role="status"])')));
});
