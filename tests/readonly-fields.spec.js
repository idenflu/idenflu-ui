const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

const luminance = rgb => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

// Each row names the box that draws the field surface. Read-only text reads like body text, and
// the box tells the field apart: its own background and a lighter border than an editable field.
for (const [route, label, container] of [
  ['text-fields', '읽기 전용', '.idsField-input'],
  ['number-fields', '읽기 전용', '.idsField-group'],
  ['date-picker', '읽기 전용 날짜', '.idsField-pickerGroup'],
  ['time-picker', '읽기 전용 시간', '.idsField-pickerGroup'],
  ['datetime-picker', '읽기 전용 일시', '.idsField-pickerGroup'],
  ['select', '읽기 전용 검색 선택', '.idsSelect-searchControl'],
]) {
  test(`read-only ${route} keeps body text on its own background @mobile @theme`, async ({ page }) => {
    await page.goto(`/index.html#/components/${route}`);
    const field = page.getByRole(route === 'select' ? 'combobox' : route === 'number-fields' ? 'spinbutton' : 'textbox', { name: label, exact: true });
    await field.scrollIntoViewIfNeeded();
    await expect(field).toHaveAttribute('readonly', '');
    const actual = await field.evaluate((el, selector) => {
      const box = el.closest(selector);
      if (!box) throw new Error(`${selector} does not contain the read-only field`);
      const probe = document.createElement('span');
      probe.style.color = 'var(--ids-text-readonly)';
      probe.style.backgroundColor = 'var(--ids-surface-readonly)';
      probe.style.outlineColor = 'var(--ids-border)';
      (box === el ? box.parentElement : box).appendChild(probe);
      const result = { color: getComputedStyle(el).color, background: getComputedStyle(box).backgroundColor, border: getComputedStyle(box).borderTopColor, expectedColor: getComputedStyle(probe).color, expectedBackground: getComputedStyle(probe).backgroundColor, expectedBorder: getComputedStyle(probe).outlineColor };
      probe.style.color = 'var(--ids-text)';
      result.bodyColor = getComputedStyle(probe).color;
      probe.style.color = 'var(--ids-surface-raised)';
      result.editableBackground = getComputedStyle(probe).color;
      probe.style.color = 'var(--ids-text-disabled)';
      result.disabledColor = getComputedStyle(probe).color;
      probe.remove();
      return result;
    }, container);
    expect(actual.color).toBe(actual.expectedColor);
    expect(actual.color, 'read-only text matches body text').toBe(actual.bodyColor);
    expect(actual.background).toBe(actual.expectedBackground);
    expect(actual.background, 'read-only background is distinct from an editable field').not.toBe(actual.editableBackground);
    expect(actual.border).toBe(actual.expectedBorder);
    expect(actual.color, 'read-only text is distinct from disabled text').not.toBe(actual.disabledColor);
    expect(contrast(actual.color, actual.background)).toBeGreaterThanOrEqual(4.5);
    await field.focus();
    await expect(field).toBeFocused();
  });
}

// #75: read-only fields do not draw the icons that change a value. Start-aligned values take
// the icon space back; end- and center-aligned values keep it so they line up with editable
// fields in the same column. Disabled fields, one-sided bounds and app actions keep their buttons.
const variants = ['default', 'fill'];

// Horizontal geometry only, so scrolling between two measurements cannot change the result.
const geometry = locator => locator.evaluate(node => {
  const { left, right, width } = node.getBoundingClientRect();
  return { left, right, width };
});
function expectSameBox(actual, expected, message) {
  for (const key of Object.keys(expected)) expect(actual[key], `${message} ${key}`).toBeCloseTo(expected[key], 1);
}
const selectedText = input => input.evaluate(node => node.value.slice(node.selectionStart, node.selectionEnd));

test('docs NumberField hides the read-only stepper without moving the unit @mobile @theme', async ({ page }) => {
  await page.goto('/index.html#/components/number-fields');
  for (const suffix of ['기본', '채움']) {
    const parts = name => {
      const input = page.getByRole('spinbutton', { name: `${name} · ${suffix}`, exact: true });
      const group = input.locator('xpath=..');
      return {
        input, group,
        stepper: group.locator('.idsNumberField-stepper'),
        steps: group.locator('.idsNumberField-step'),
        unit: group.locator('.idsNumberField-unit'),
      };
    };
    const editable = parts('재고'), readOnly = parts('배송비'), bounded = parts('좌석'), disabled = parts('적립률');
    await readOnly.input.scrollIntoViewIfNeeded();
    await expect(readOnly.input).toHaveAttribute('readonly', '');
    await expect(readOnly.stepper, `${suffix} 읽기 전용 증감`).toBeHidden();
    await expect(readOnly.steps).toHaveCount(2);
    for (const step of await readOnly.steps.all()) await expect(step).toBeDisabled();
    await expect(page.getByRole('button', { name: new RegExp(`^배송비 · ${suffix} (증가|감소)$`) })).toHaveCount(0);
    // The empty stepper keeps its width, so the unit and the end-aligned value match the editable field.
    expectSameBox(await geometry(readOnly.group), await geometry(editable.group), `${suffix} 필드`);
    expectSameBox(await geometry(readOnly.stepper), await geometry(editable.stepper), `${suffix} 증감 자리`);
    expect((await geometry(readOnly.unit)).right, `${suffix} 단위 끝`).toBeCloseTo((await geometry(editable.unit)).right, 1);
    // A field at its maximum disables one direction only, and a disabled field keeps its dimmed stepper.
    await expect(bounded.stepper).toBeVisible();
    await expect(page.getByRole('button', { name: `좌석 · ${suffix} 증가`, exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: `좌석 · ${suffix} 감소`, exact: true })).toBeEnabled();
    await expect(disabled.stepper).toBeVisible();
    for (const step of await disabled.steps.all()) {
      await expect(step).toBeVisible();
      await expect(step).toBeDisabled();
    }
    // The value stays focusable and selectable for copying, and arrow keys leave it unchanged.
    await readOnly.input.selectText();
    await expect(readOnly.input).toBeFocused();
    expect(await selectedText(readOnly.input), `${suffix} 값 선택`).toBe('3,000');
    await page.keyboard.press('ArrowUp');
    await expect(readOnly.input).toHaveValue('3,000');
  }
});

// Single fields are paired with a disabled field; ranges with an editable range in the same column.
const docsPickers = [
  {
    route: 'date-picker',
    singles: [['읽기 전용 날짜', '비활성 날짜']],
    ranges: suffix => [
      [`계약 시작일 · ${suffix}`, `계약 종료일 · ${suffix}`],
      [`조회 시작일 · ${suffix}`, `조회 종료일 · ${suffix}`],
    ],
  },
  {
    route: 'time-picker',
    singles: [['정산 시간 · 기본', '점검 시간 · 기본'], ['정산 시간 · 채움', '점검 시간 · 채움']],
  },
  {
    route: 'datetime-picker',
    singles: [['읽기 전용 일시', '마감 일시 · 기본']],
    ranges: suffix => [
      [`행사 시작 일시 · ${suffix}`, `행사 종료 일시 · ${suffix}`],
      [`점검 시작 일시 · ${suffix}`, `점검 종료 일시 · ${suffix}`],
    ],
  },
];
const room = input => input.evaluate(node => {
  const group = node.parentElement;
  const action = group.querySelector(':scope > .idsField-action');
  return { input: node.getBoundingClientRect().width, inner: group.clientWidth, action: action.getBoundingClientRect().width };
});
for (const { route, singles, ranges } of docsPickers) {
  test(`docs ${route} hides the read-only open button and keeps range values in place @mobile @theme`, async ({ page }) => {
    await page.goto(`/index.html#/components/${route}`);
    for (const [readOnlyName, disabledName] of singles) {
      const readOnly = page.getByRole('textbox', { name: readOnlyName, exact: true });
      const disabled = page.getByRole('textbox', { name: disabledName, exact: true });
      await readOnly.scrollIntoViewIfNeeded();
      await expect(readOnly).toHaveAttribute('readonly', '');
      const readOnlyAction = readOnly.locator('xpath=..').locator('.idsField-action');
      await expect(readOnlyAction, `${readOnlyName} 열기 버튼`).toBeHidden();
      await expect(readOnlyAction).toBeDisabled();
      const readOnlyRoom = await room(readOnly);
      expect(readOnlyRoom.action, `${readOnlyName} 버튼 자리`).toBe(0);
      expect(readOnlyRoom.input, `${readOnlyName} 입력 너비`).toBeCloseTo(readOnlyRoom.inner, 1);
      const disabledAction = disabled.locator('xpath=..').locator('.idsField-action');
      await expect(disabledAction, `${disabledName} 열기 버튼`).toBeVisible();
      await expect(disabledAction).toBeDisabled();
      const disabledRoom = await room(disabled);
      expect(disabledRoom.input, `${disabledName} 입력 너비`).toBeCloseTo(disabledRoom.inner - disabledRoom.action, 1);
      await readOnly.selectText();
      await expect(readOnly).toBeFocused();
      expect(await selectedText(readOnly), `${readOnlyName} 값 선택`).toBe(await readOnly.inputValue());
    }
    if (!ranges) return;
    for (const suffix of ['기본', '채움']) {
      const [readOnly, editable] = ranges(suffix).map(names => names.map(name => page.getByRole('textbox', { name, exact: true })));
      const action = fields => fields[0].locator('xpath=..').locator('.idsField-action');
      await readOnly[0].scrollIntoViewIfNeeded();
      await expect(action(readOnly), `${suffix} 읽기 전용 기간 버튼`).toBeHidden();
      await expect(action(readOnly)).toBeDisabled();
      await expect(action(editable)).toBeVisible();
      // The centered values keep the button column, so they stay where the editable range draws them.
      expectSameBox(await geometry(action(readOnly)), await geometry(action(editable)), `${suffix} 버튼 열`);
      for (const [index, field] of readOnly.entries()) {
        await expect(field).toHaveAttribute('readonly', '');
        expectSameBox(await geometry(field), await geometry(editable[index]), `${suffix} 입력 ${index + 1}`);
      }
    }
  });
}

// Package-only fixture: the public styles.css and the built package, without the docs site.
// `render` is the source of a function that returns the fields of one variant column.
async function mountPackage(page, testInfo, render) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      body { margin:0; font:18px/1.6 Georgia,serif; background:var(--ids-canvas); color:var(--ids-text); }
      #cases { display:grid; gap:32px; padding:16px; }
      .column { display:grid; grid-template-columns:minmax(0, 1fr); gap:12px; width:min(300px, calc(100vw - 32px)); }
    </style></head><body><button type="button" id="start">시작</button><form id="cases" onsubmit="return false"></form></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  // Assert settled states rather than border and background transitions.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  const bundle = buildSync({
    stdin: {
      resolveDir: resolve(__dirname, '../packages/react'),
      contents: `
        import {createElement as h, Fragment} from 'react';
        import {createRoot} from 'react-dom/client';
        import * as C from './dist/index.js';
        const render = ${render};
        createRoot(document.getElementById('cases')).render(h(Fragment, null,
          ...${JSON.stringify(variants)}.map(variant =>
            h('section', {key: variant, className: 'column', 'data-variant': variant}, ...render(variant)))));
      `,
    },
    bundle: true, write: false,
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.locator('[data-variant="fill"] .idsField-label').first().waitFor();
  // Inline tags measure themselves after the fonts load.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
}

test('package NumberField hides the read-only stepper and keeps end and center values aligned @theme @mobile', async ({ page }, testInfo) => {
  await mountPackage(page, testInfo, `variant => ['end', 'center', 'start'].flatMap(alignment =>
    [false, true].map(readOnly => h(C.NumberField, {
      label: alignment + (readOnly ? ' 읽기 전용 ' : ' 편집 ') + variant, variant, alignment, readOnly,
      defaultValue: '1234567.5', decimals: 1, grouping: true, unit: '개',
    })))`);
  for (const variant of variants) {
    const parts = name => {
      const input = page.getByRole('spinbutton', { name: `${name} ${variant}`, exact: true });
      const group = input.locator('xpath=..');
      return { input, group, stepper: group.locator('.idsNumberField-stepper'), unit: group.locator('.idsNumberField-unit') };
    };
    for (const alignment of ['end', 'center']) {
      const editable = parts(`${alignment} 편집`), readOnly = parts(`${alignment} 읽기 전용`);
      const label = `${variant} ${alignment}`;
      await expect(editable.stepper, `${label} 편집 증감`).toBeVisible();
      await expect(readOnly.stepper, `${label} 읽기 전용 증감`).toBeHidden();
      await expect(readOnly.input).toHaveCSS('text-align', alignment);
      for (const part of ['group', 'input', 'unit', 'stepper'])
        expectSameBox(await geometry(readOnly[part]), await geometry(editable[part]), `${label} ${part}`);
      // On touch screens the two empty step squares must not clip the value either.
      expect(await readOnly.input.evaluate(node => node.scrollWidth <= node.clientWidth), `${label} 값 잘림`).toBe(true);
    }
    // A start-aligned value begins at the same point, so the stepper space joins the input.
    const editable = parts('start 편집'), readOnly = parts('start 읽기 전용');
    const stepper = await geometry(editable.stepper);
    await expect(readOnly.stepper, `${variant} start 증감`).toHaveCSS('display', 'none');
    const [before, after] = [await geometry(editable.input), await geometry(readOnly.input)];
    expect(after.left, `${variant} start 값 시작`).toBeCloseTo(before.left, 1);
    expect(after.width, `${variant} start 입력 너비`).toBeCloseTo(before.width + stepper.width, 1);
    expect((await geometry(readOnly.unit)).right, `${variant} start 단위 끝`).toBeCloseTo(stepper.right, 1);
  }
});

test('package Select and single pickers give the read-only icon space to the start-aligned value @theme @mobile', async ({ page }, testInfo) => {
  await mountPackage(page, testInfo, `variant => {
    const options = [
      {value: 'long', label: '디자인 시스템 운영과 접근성 검토, 문서 번역을 함께 맡는 협업 팀'},
      {value: 'short', label: '개발'},
    ];
    return [false, true].flatMap(readOnly => {
      const label = kind => kind + (readOnly ? ' 읽기 전용 ' : ' 편집 ') + variant;
      return [
        h(C.Select, {label: label('선택'), variant, readOnly, options, defaultValue: 'long'}),
        h(C.MultiSelect, {label: label('복수'), variant, readOnly, options, defaultValue: ['long', 'short'], clearable: true}),
        h(C.DatePicker, {label: label('날짜'), variant, readOnly, defaultValue: '2026-11-12'}),
        h(C.TimePicker, {label: label('시간'), variant, readOnly, defaultValue: '09:30'}),
        h(C.DateTimePicker, {label: label('일시'), variant, readOnly, defaultValue: '2026-11-12T14:30'}),
      ];
    });
  }`);
  // The long value is cut off, so it fills whatever room the trigger leaves it.
  const valueRoom = trigger => trigger.evaluate(node => {
    const style = getComputedStyle(node), box = node.getBoundingClientRect();
    const value = node.querySelector('.idsSelect-valueContent').getBoundingClientRect();
    const icon = node.querySelector('.idsSelect-chevron').getBoundingClientRect();
    return {
      start: value.left - box.left,
      end: box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight) - value.right,
      width: value.width,
      icon: icon.width ? icon.width + parseFloat(style.columnGap) : 0,
    };
  });
  for (const variant of variants) {
    for (const kind of ['선택', '복수']) {
      const trigger = mode => page.getByRole('combobox', { name: new RegExp(`^${kind} ${mode} ${variant}:`) });
      const editable = trigger('편집'), readOnly = trigger('읽기 전용');
      const label = `${variant} ${kind}`;
      await expect(editable.locator('.idsSelect-chevron'), `${label} 편집 화살표`).toBeVisible();
      await expect(readOnly.locator('.idsSelect-chevron'), `${label} 읽기 전용 화살표`).toBeHidden();
      const [before, after] = [await valueRoom(editable), await valueRoom(readOnly)];
      expect(before.icon, `${label} 화살표 자리`).toBeGreaterThan(0);
      expect(before.end, `${label} 편집 값 끝`).toBeCloseTo(before.icon, 1);
      expect(after.icon, `${label} 읽기 전용 화살표 자리`).toBe(0);
      expect(after.end, `${label} 읽기 전용 값 끝`).toBeCloseTo(0, 1);
      expect(after.start, `${label} 값 시작`).toBeCloseTo(before.start, 1);
      expect(after.width, `${label} 값 너비`).toBeCloseTo(before.width + before.icon, 1);
    }
    // The list MultiSelect keeps its text clear button disabled; only icons disappear.
    const clearText = page.getByRole('combobox', { name: new RegExp(`^복수 읽기 전용 ${variant}:`) })
      .locator('xpath=..').getByRole('button', { name: '모두 지우기', exact: true });
    await expect(clearText).toBeVisible();
    await expect(clearText).toBeDisabled();
    for (const kind of ['날짜', '시간', '일시']) {
      const field = mode => page.getByRole('textbox', { name: `${kind} ${mode} ${variant}`, exact: true });
      const action = mode => field(mode).locator('xpath=..').locator('.idsField-action');
      const label = `${variant} ${kind}`;
      await expect(action('편집'), `${label} 편집 버튼`).toBeVisible();
      await expect(action('읽기 전용'), `${label} 읽기 전용 버튼`).toBeHidden();
      await expect(action('읽기 전용')).toBeDisabled();
      const button = await geometry(action('편집'));
      const [before, after] = [await geometry(field('편집')), await geometry(field('읽기 전용'))];
      expect(after.left, `${label} 값 시작`).toBeCloseTo(before.left, 1);
      expect(after.width, `${label} 입력 너비`).toBeCloseTo(before.width + button.width, 1);
      expect(after.right, `${label} 입력 끝`).toBeCloseTo(button.right, 1);
    }
  }
});

test('package range pickers and inline tags hide read-only buttons without moving the values @theme @mobile', async ({ page }, testInfo) => {
  await mountPackage(page, testInfo, `variant => {
    const options = [{value: 'one', label: '디자인'}, {value: 'two', label: '개발'}];
    return [false, true].flatMap(readOnly => {
      const label = kind => kind + (readOnly ? ' 읽기 전용 ' : ' 편집 ') + variant;
      const range = kind => ({label: label(kind), startLabel: label(kind) + ' 시작', endLabel: label(kind) + ' 종료', variant, readOnly});
      return [
        h(C.DateRangePicker, {...range('기간'), defaultValue: ['2026-11-02', '2026-11-06']}),
        h(C.DateTimeRangePicker, {...range('일시 기간'), defaultValue: ['2026-11-12T09:00', '2026-11-14T18:00']}),
        h(C.MultiSelect, {label: label('태그'), variant, readOnly, options, defaultValue: ['one', 'two'], presentation: 'inline', clearable: true}),
      ];
    });
  }`);
  for (const variant of variants) {
    // The 300px column keeps dates on one row and stacks the date and time range.
    for (const kind of ['기간', '일시 기간']) {
      const field = (mode, end) => page.getByRole('textbox', { name: `${kind} ${mode} ${variant} ${end}`, exact: true });
      const action = mode => field(mode, '시작').locator('xpath=..').locator('.idsField-action');
      const label = `${variant} ${kind}`;
      await expect(action('편집'), `${label} 편집 버튼`).toBeVisible();
      await expect(action('읽기 전용'), `${label} 읽기 전용 버튼`).toBeHidden();
      await expect(action('읽기 전용')).toBeDisabled();
      // The hidden button keeps the last grid column, so the centered values stay in place.
      expectSameBox(await geometry(action('읽기 전용')), await geometry(action('편집')), `${label} 버튼 열`);
      for (const end of ['시작', '종료']) {
        await expect(field('읽기 전용', end)).toHaveCSS('text-align', 'center');
        expectSameBox(await geometry(field('읽기 전용', end)), await geometry(field('편집', end)), `${label} ${end}`);
      }
    }
    const trigger = mode => page.getByRole('combobox', { name: new RegExp(`^태그 ${mode} ${variant}:`) });
    const control = mode => trigger(mode).locator('xpath=..');
    const label = `${variant} 태그`;
    await expect(control('편집').getByRole('button', { name: `태그 편집 ${variant} 모두 지우기`, exact: true })).toBeVisible();
    const clear = control('읽기 전용').locator('.idsSelect-inlineClear');
    await expect(clear, `${label} 지우기`).toBeHidden();
    await expect(clear).toBeDisabled();
    await expect(control('읽기 전용').getByRole('button', { name: `태그 읽기 전용 ${variant} 모두 지우기` })).toHaveCount(0);
    // The open button keeps its box for the label and focus; only its chevron is hidden.
    await expect(trigger('읽기 전용')).toBeVisible();
    await expect(trigger('읽기 전용').locator('.idsSelect-chevron'), `${label} 화살표`).toBeHidden();
    await expect(trigger('편집').locator('.idsSelect-chevron')).toBeVisible();
    expectSameBox(await geometry(trigger('읽기 전용')), await geometry(trigger('편집')), `${label} 열기 버튼`);
    // The clear slot joins the tag area instead.
    const clearWidth = (await geometry(control('편집').locator('.idsSelect-inlineClear'))).width;
    const [before, after] = [
      await geometry(control('편집').locator('.idsSelect-tags')),
      await geometry(control('읽기 전용').locator('.idsSelect-tags')),
    ];
    expect(clearWidth, `${label} 지우기 자리`).toBeGreaterThan(0);
    expect(after.left, `${label} 태그 시작`).toBeCloseTo(before.left, 1);
    expect(after.width, `${label} 태그 영역`).toBeCloseTo(before.width + clearWidth, 1);
  }
});

test('package read-only fields skip unusable buttons and keep focus, copying, submission and app actions @theme @mobile', async ({ page }, testInfo) => {
  await mountPackage(page, testInfo, `variant => {
    const options = [{value: 'one', label: '디자인'}, {value: 'two', label: '개발'}];
    const label = text => text + ' ' + variant;
    const name = key => key + '-' + variant;
    const common = {variant, readOnly: true};
    return [
      h(C.NumberField, {...common, label: label('수량'), name: name('amount'), defaultValue: '12.5', decimals: 1, unit: '개'}),
      h(C.Select, {...common, label: label('공개 범위'), name: name('scope'), options, defaultValue: 'one'}),
      h(C.MultiSelect, {...common, label: label('협업 팀'), name: name('teams'), options, defaultValue: ['one', 'two'], clearable: true}),
      h(C.MultiSelect, {...common, label: label('태그'), name: name('tags'), options, defaultValue: ['one', 'two'], presentation: 'inline', clearable: true}),
      h(C.DatePicker, {...common, label: label('등록일'), name: name('date'), defaultValue: '2026-11-12'}),
      h(C.TimePicker, {...common, label: label('시작 시간'), name: name('time'), defaultValue: '09:30'}),
      h(C.DateTimePicker, {...common, label: label('게시 일시'), name: name('datetime'), defaultValue: '2026-11-12T14:30'}),
      h(C.DateRangePicker, {...common, label: label('계약 기간'), name: name('period'),
        startLabel: label('계약 시작일'), endLabel: label('계약 종료일'), defaultValue: ['2026-11-02', '2026-11-06']}),
      // An app action and the password toggle still work on read-only values.
      h(C.TextField, {...common, label: label('공유 링크'), defaultValue: 'https://idenflu.io/p/1024',
        action: h('button', {type: 'button', className: 'idsField-action', 'aria-label': label('링크 복사')}, '복사')}),
      h(C.TextField, {...common, label: label('비밀번호'), type: 'password', defaultValue: 'secret'}),
      h(C.NumberField, {...common, disabled: true, label: label('잠긴 수량'), name: name('locked'), defaultValue: '3'}),
    ];
  }`);

  // Tab reaches every value and usable button once; hidden steps, open and clear buttons are skipped.
  const expected = variants.flatMap(v => [
    `수량 ${v}`, `공개 범위 ${v}: 디자인`, `협업 팀 ${v}: 디자인, 개발`, `태그 ${v}: 디자인, 개발`,
    `등록일 ${v}`, `시작 시간 ${v}`, `게시 일시 ${v}`, `계약 시작일 ${v}`, `계약 종료일 ${v}`,
    `공유 링크 ${v}`, `링크 복사 ${v}`, `비밀번호 ${v}`, `비밀번호 ${v} 표시`,
  ]);
  await page.locator('#start').focus();
  const visited = [];
  for (let step = 0; step < expected.length; step++) {
    await page.keyboard.press('Tab');
    visited.push(await page.evaluate(() => {
      const element = document.activeElement;
      const label = element.id ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`) : null;
      return element.getAttribute('aria-label') || label?.textContent.trim() || element.textContent.trim();
    }));
  }
  expect(visited).toEqual(expected);

  for (const variant of variants) {
    const amount = page.getByRole('spinbutton', { name: `수량 ${variant}`, exact: true });
    await amount.selectText();
    expect(await selectedText(amount), `${variant} 수량 선택`).toBe('12.5');
    await page.keyboard.press('ArrowUp');
    await expect(amount).toHaveValue('12.5');
    for (const name of ['등록일', '시작 시간', '게시 일시', '계약 시작일', '계약 종료일', '공유 링크']) {
      const input = page.getByRole('textbox', { name: `${name} ${variant}`, exact: true });
      await input.selectText();
      await expect(input).toBeFocused();
      expect(await selectedText(input), `${variant} ${name} 선택`).toBe(await input.inputValue());
    }
    // The Select value stays selectable text inside its trigger button.
    await expect(page.getByRole('combobox', { name: `공개 범위 ${variant}: 디자인`, exact: true }).locator('.idsSelect-valueText'))
      .toHaveCSS('user-select', 'text');
    await expect(page.getByRole('button', { name: `링크 복사 ${variant}`, exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: `비밀번호 ${variant} 표시`, exact: true })).toBeEnabled();
  }

  // Read-only values are still submitted; the disabled field is not.
  const entries = await page.locator('#cases').evaluate(form => [...new FormData(form)]);
  expect(entries).toEqual(variants.flatMap(v => [
    [`amount-${v}`, '12.5'], [`scope-${v}`, 'one'], [`teams-${v}`, 'one'], [`teams-${v}`, 'two'],
    [`tags-${v}`, 'one'], [`tags-${v}`, 'two'], [`date-${v}`, '2026-11-12'], [`time-${v}`, '09:30'],
    [`datetime-${v}`, '2026-11-12T14:30'], [`period-${v}-start`, '2026-11-02'], [`period-${v}-end`, '2026-11-06'],
  ]));
});

test('package disabled read-only fields keep their disabled buttons, and a bound disables one step only @theme @mobile', async ({ page }, testInfo) => {
  await mountPackage(page, testInfo, `variant => {
    const options = [{value: 'one', label: '디자인'}, {value: 'two', label: '개발'}];
    const locked = {variant, readOnly: true, disabled: true};
    const label = text => text + ' ' + variant;
    return [
      h(C.NumberField, {...locked, label: label('잠긴 수량'), defaultValue: '3', unit: '개'}),
      h(C.NumberField, {variant, label: label('최댓값'), defaultValue: '5', min: '0', max: '5', unit: '개'}),
      h(C.NumberField, {variant, label: label('최솟값'), defaultValue: '0', min: '0', max: '5', unit: '개'}),
      h(C.Select, {...locked, label: label('잠긴 선택'), options, defaultValue: 'one'}),
      h(C.MultiSelect, {...locked, label: label('잠긴 태그'), options, defaultValue: ['one'], presentation: 'inline', clearable: true}),
      h(C.DatePicker, {...locked, label: label('잠긴 날짜'), defaultValue: '2026-11-12'}),
      h(C.TimePicker, {...locked, label: label('잠긴 시간'), defaultValue: '09:30'}),
      h(C.DateTimePicker, {...locked, label: label('잠긴 일시'), defaultValue: '2026-11-12T14:30'}),
      h(C.DateRangePicker, {...locked, label: label('잠긴 기간'), startLabel: label('잠긴 시작일'), endLabel: label('잠긴 종료일'),
        defaultValue: ['2026-11-02', '2026-11-06']}),
    ];
  }`);
  const disabledColor = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-text-disabled)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  const iconColor = button => button.locator('svg.idsIcon-root').evaluate(node => getComputedStyle(node).stroke);
  for (const variant of variants) {
    const step = (name, direction) => page.getByRole('button', { name: `${name} ${variant} ${direction}`, exact: true });
    // Disabled wins over read-only: the stepper stays visible in the disabled color.
    const lockedAmount = page.getByRole('spinbutton', { name: `잠긴 수량 ${variant}`, exact: true });
    await expect(lockedAmount).toBeDisabled();
    await expect(lockedAmount.locator('xpath=..').locator('.idsNumberField-stepper')).toBeVisible();
    for (const direction of ['증가', '감소']) {
      await expect(step('잠긴 수량', direction)).toBeVisible();
      await expect(step('잠긴 수량', direction)).toBeDisabled();
      expect(await iconColor(step('잠긴 수량', direction)), `${variant} 잠긴 수량 ${direction}`).toBe(disabledColor);
    }
    // A bound disables one direction of an editable field; the other step keeps its active color.
    for (const [name, off, on] of [['최댓값', '증가', '감소'], ['최솟값', '감소', '증가']]) {
      await expect(page.getByRole('spinbutton', { name: `${name} ${variant}`, exact: true })).toBeEnabled();
      await expect(step(name, off)).toBeVisible();
      await expect(step(name, off)).toBeDisabled();
      await expect(step(name, on)).toBeEnabled();
      expect(await iconColor(step(name, off)), `${variant} ${name} ${off}`).toBe(disabledColor);
      expect(await iconColor(step(name, on)), `${variant} ${name} ${on}`).not.toBe(disabledColor);
    }
    const lockedSelect = page.getByRole('combobox', { name: new RegExp(`^잠긴 선택 ${variant}:`) });
    await expect(lockedSelect).toBeDisabled();
    await expect(lockedSelect.locator('.idsSelect-chevron')).toBeVisible();
    const lockedTags = page.getByRole('combobox', { name: new RegExp(`^잠긴 태그 ${variant}:`) });
    await expect(lockedTags).toBeDisabled();
    await expect(lockedTags.locator('.idsSelect-chevron')).toBeVisible();
    const lockedClear = lockedTags.locator('xpath=..').getByRole('button', { name: `잠긴 태그 ${variant} 모두 지우기`, exact: true });
    await expect(lockedClear).toBeVisible();
    await expect(lockedClear).toBeDisabled();
    for (const name of ['잠긴 날짜', '잠긴 시간', '잠긴 일시', '잠긴 시작일']) {
      const input = page.getByRole('textbox', { name: `${name} ${variant}`, exact: true });
      await expect(input).toBeDisabled();
      const action = input.locator('xpath=..').locator('.idsField-action');
      await expect(action, `${variant} ${name} 버튼`).toBeVisible();
      await expect(action).toBeDisabled();
    }
  }
});
