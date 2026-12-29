const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #179: number, date and time fields line up with TextField when their labels are on the left.
const fields = [
  ['TextField', "'컨베이어 3호기'"],
  ['NumberField', "'12500'"],
  ['DatePicker', "'2026-11-02'"],
  ['DateRangePicker', "['2026-11-02', '2026-11-06']"],
  ['TimePicker', "'09:30'"],
  ['DateTimePicker', "'2026-11-02T09:30'"],
  ['DateTimeRangePicker', "['2026-11-02T09:30', '2026-11-06T18:30']"],
];
const mount = (page, { props = '', width = '640px', formStyle = '' } = {}) => mountPackage(page, `
  export default function () {
    return <div style={{display: 'grid', gap: 16, ${formStyle}}}>
      ${fields.map(([name, value]) => `<div data-case="${name}"><ui.${name} label="${name}" labelPosition="left" defaultValue={${value}}
        helperText="도움말입니다." error="오류 문구입니다." ${props} /></div>`).join('\n')}
    </div>;
  }
`, { width });

/** Edges of the label, the bordered control and the messages, measured from the field's start. */
const measure = page => page.locator('[data-case]').evaluateAll(cases => Object.fromEntries(cases.map(root => {
  const rtl = getComputedStyle(root).direction === 'rtl', outer = root.getBoundingClientRect();
  const box = element => {
    const rect = element.getBoundingClientRect();
    return {
      start: Math.round(rtl ? outer.right - rect.right : rect.left - outer.left), width: Math.round(rect.width),
      top: Math.round((rect.top - outer.top) * 10) / 10, bottom: Math.round((rect.bottom - outer.top) * 10) / 10,
    };
  };
  const label = root.querySelector('.idsField-label');
  const range = document.createRange();
  range.selectNodeContents(label);
  const [firstLine] = range.getClientRects();
  const input = root.querySelector('.idsField-input').getBoundingClientRect();
  return [root.dataset.case, {
    label: box(label),
    control: box(root.querySelector('.idsField-group') ?? root.querySelector('.idsField-input')),
    messages: [...root.querySelectorAll('.idsField-helper:not([hidden])')].map(box),
    // Distance between the middle of the first label line and of the first input row.
    offset: Math.round(firstLine.top + firstLine.height / 2 - input.top - input.height / 2),
    height: outer.height,
  }];
})));

for (const size of [undefined, 'sm', 'lg']) {
  test(`left labels share one label and input column at size ${size ?? 'default'}`, async ({ page }) => {
    const errors = await mount(page, { props: size ? `size="${size}"` : '' });
    const { TextField: expected, ...others } = await measure(page);
    expect(expected.control.start).toBe(136);
    for (const [name, field] of Object.entries(others)) {
      expect(field.label, name).toMatchObject({ start: 0, top: expected.label.top });
      expect(field.label.width, name).toBeLessThanOrEqual(120);
      expect(field.control, name).toMatchObject({ start: 136, width: expected.control.width, top: 0 });
      expect(field.messages.map(({ start, width }) => ({ start, width })), name).toEqual(expected.messages.map(({ start, width }) => ({ start, width })));
      expect(field.messages[0].top, name).toBeGreaterThanOrEqual(field.control.bottom);
      expect(field.messages[1].top, name).toBeGreaterThanOrEqual(field.messages[0].bottom);
      expect(Math.abs(field.offset), `${name} label is centered on the first row`).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}

test('RTL mirrors the columns and hideLabel removes the label column', async ({ page }) => {
  await mount(page, { formStyle: "direction: 'rtl'" });
  for (const [name, { label, control, messages }] of Object.entries(await measure(page))) {
    expect(label.start, name).toBe(0);
    expect(control.start, name).toBe(136);
    expect(messages.map(message => message.start), name).toEqual([136, 136]);
  }
  await mount(page, { props: 'hideLabel' });
  for (const [name, { control, messages }] of Object.entries(await measure(page))) {
    expect(control, name).toMatchObject({ start: 0, width: 640 });
    expect(messages.map(message => message.start), name).toEqual([0, 0]);
  }
});

test('long required labels wrap beside the field without covering it', async ({ page }) => {
  await mount(page, { props: 'required label="점검 결과를 전달받을 담당 부서와 협력 업체에서 확인할 일정"' });
  for (const [name, { label, control }] of Object.entries(await measure(page))) {
    expect(label.width, name).toBe(120);
    expect(label.bottom, name).toBeGreaterThan(50);
    expect(control.start, name).toBe(136);
  }
});

test('ranges stack in a narrow column while their label stays on the first row', async ({ page }) => {
  await mount(page, { width: '380px' });
  const result = await measure(page);
  for (const name of ['DateRangePicker', 'DateTimeRangePicker']) {
    expect(result[name].control.bottom, name).toBeGreaterThan(60);
    expect(Math.abs(result[name].offset), name).toBeLessThanOrEqual(1);
    expect(result[name].messages[0].top, name).toBeGreaterThanOrEqual(result[name].control.bottom);
  }
});

test('screens up to 600px keep the label above the field', async ({ page }) => {
  for (const [viewport, left] of [[600, false], [601, true], [320, false]]) {
    await page.setViewportSize({ width: viewport, height: 1000 });
    await mount(page, { width: 'auto' });
    for (const [name, { label, control, messages }] of Object.entries(await measure(page))) {
      expect(control.start, `${name} at ${viewport}px`).toBe(left ? 136 : 0);
      if (left) continue;
      expect(control.top, name).toBeGreaterThanOrEqual(label.bottom);
      expect(messages.map(message => message.start), name).toEqual([0, 0]);
    }
  }
});

test('panels open below the input, not below its messages', async ({ page }) => {
  await mount(page);
  for (const name of ['DatePicker', 'DateRangePicker', 'TimePicker', 'DateTimePicker', 'DateTimeRangePicker']) {
    const field = page.locator(`[data-case="${name}"]`);
    await field.locator('.idsField-action').click();
    const group = await field.locator('.idsField-group').boundingBox(), panel = await field.getByRole('dialog').boundingBox();
    if (panel.y > group.y) expect(Math.round(panel.y - group.y - group.height), name).toBe(6);
    expect(Math.round(panel.x), name).toBe(Math.round(group.x));
    await page.keyboard.press('Escape');
  }
});
