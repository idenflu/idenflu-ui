const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #178: a visit to a field with a popup is one onFocus and one onBlur, whatever is used inside.
const initial = {
  DatePicker: "'2026-01-05'",
  DateRangePicker: "['2026-01-05', '2026-01-09']",
  TimePicker: "'09:30'",
  DateTimePicker: "'2026-01-05T09:30'",
  DateTimeRangePicker: "['2026-01-05T09:30', '2026-01-09T09:30']",
};
const mount = (page, name) => mountPackage(page, `
  window.events = [];
  export default function () {
    return <div style={{width: 360, display: 'grid', gap: 16}}>
      <input aria-label="앞 항목" />
      <ui.${name} label="작업일" id="work" data-testid="work" defaultValue={${initial[name]}}
        onFocus={() => window.events.push('focus')} onBlur={() => window.events.push('blur')} />
      <input aria-label="다음 항목" />
    </div>;
  }
`);
const events = page => page.evaluate(() => window.events);

for (const name of Object.keys(initial)) {
  test(`${name} reports one visit while its panel is used`, async ({ page }) => {
    const errors = await mount(page, name);
    const range = name.includes('Range');
    const input = page.getByTestId('work');
    await expect(input).toHaveCount(1);
    await expect(input).toHaveAttribute('id', range ? 'work-start' : 'work');
    await expect(input).toHaveAccessibleName(range ? /시작/ : '작업일');

    await page.getByRole('textbox', { name: '앞 항목' }).focus();
    await page.keyboard.press('Tab');
    await expect(input).toBeFocused();
    const trigger = page.locator('#work-start, #work').locator('xpath=ancestor::*[contains(@class, "idsField-group")]').getByRole('button').last();
    await trigger.click();
    const panel = page.getByRole('dialog');
    await expect(panel).toBeVisible();
    await page.keyboard.press('ArrowDown');
    if (name.startsWith('Date')) {
      await panel.getByRole('button', { name: /다음 달/ }).click();
      await panel.getByRole('button', { name: '2026년' , exact: false }).first().click();
      await panel.getByRole('gridcell', { name: '2027년' }).getByRole('button').click();
      await panel.getByRole('button', { name: '2027년 3월', exact: true }).click();
    }
    // The panel background takes focus instead of the page.
    const box = await panel.boundingBox();
    await page.mouse.click(box.x + 3, box.y + 3);
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await events(page)).toEqual(['focus']);

    await trigger.click();
    await expect(panel).toBeVisible();
    for (let step = 0; step < 14 && !(await page.getByRole('textbox', { name: '다음 항목' }).evaluate(input => input === document.activeElement)); step++)
      await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: '다음 항목' })).toBeFocused();
    await expect(panel).toHaveCount(0);
    expect(await events(page)).toEqual(['focus', 'blur']);
    expect(errors).toEqual([]);
  });
}

test('NumberField reports one visit while its step buttons reach the limit', async ({ page }) => {
  await mountPackage(page, `
    window.events = [];
    export default function () {
      return <div style={{width: 280}}>
        <input aria-label="앞 항목" />
        <ui.NumberField label="좌석" data-testid="seats" defaultValue="1" max="2"
          onFocus={() => window.events.push('focus')} onBlur={() => window.events.push('blur')} />
        <input aria-label="다음 항목" />
      </div>;
    }
  `);
  await page.getByTestId('seats').focus();
  await page.getByRole('button', { name: '좌석 증가' }).focus();
  // The button disables itself at the limit and the field moves focus back to its input.
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('seats')).toBeFocused();
  expect(await events(page)).toEqual(['focus']);
  await page.keyboard.press('Shift+Tab');
  expect(await events(page)).toEqual(['focus', 'blur']);
});
