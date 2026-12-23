const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #167: an open calendar must not cover the field that Tab moved to.
const mount = (page, name) => mountPackage(page, `
  export default function () {
    return <div style={{width: 360, display: 'grid', gap: 16}}>
      <ui.TextField label="앞 항목" />
      <ui.${name} label="작업일" defaultValue={${name === 'DateRangePicker' ? "['2026-01-05', '2026-01-09']" : "'2026-01-05'"}} />
      <ui.TextField label="담당자" />
    </div>;
  }
`);
const calendar = page => page.getByRole('dialog');
const trigger = page => page.getByRole('button', { name: '달력 열기' });
const inside = page => page.evaluate(() => Boolean(document.activeElement.closest('[role=dialog]')));

for (const name of ['DatePicker', 'DateRangePicker']) {
  test(`${name} closes its calendar when Tab or Shift+Tab leaves the field`, async ({ page }) => {
    const errors = await mount(page, name);
    await trigger(page).click();
    // Moving through the calendar keeps it open.
    let steps = 0;
    while (await inside(page)) {
      await expect(calendar(page)).toBeVisible();
      await page.keyboard.press('Tab');
      expect(++steps).toBeLessThan(10);
    }
    expect(steps).toBeGreaterThan(0);
    await expect(page.getByRole('textbox', { name: '담당자' })).toBeFocused();
    await expect(calendar(page)).toHaveCount(0);
    await page.keyboard.type('김민수');
    await expect(page.getByRole('textbox', { name: '담당자' })).toHaveValue('김민수');

    await trigger(page).click();
    const previous = page.getByRole('textbox', { name: '앞 항목' });
    for (steps = 0; !(await previous.evaluate(input => input === document.activeElement)); steps++) {
      await expect(calendar(page), 'the inputs and the calendar button belong to the field').toBeVisible();
      expect(steps).toBeLessThan(10);
      await page.keyboard.press('Shift+Tab');
    }
    await expect(calendar(page)).toHaveCount(0);
    await expect(previous).toBeFocused();
    expect(errors).toEqual([]);
  });

  test(`${name} keeps its calendar while browsing and when the window loses focus`, async ({ page }) => {
    await mount(page, name);
    await trigger(page).click();
    const box = await calendar(page).boundingBox();
    for (const button of ['다음 달', '이전 달']) {
      await page.getByRole('button', { name: button }).click();
      await expect(calendar(page)).toBeVisible();
    }
    // Disabled days and the panel background take no focus of their own.
    await page.mouse.click(box.x + 4, box.y + 4);
    await expect(calendar(page)).toBeVisible();
    await page.getByRole('button', { name: /^연도 선택|^2026년/ }).first().click();
    await page.getByRole('gridcell', { name: '2026년' }).getByRole('button').click();
    await page.getByRole('button', { name: '2026년 1월', exact: true }).click();
    await expect(calendar(page)).toBeVisible();

    // Another window takes focus without naming a next element.
    await page.evaluate(() => {
      const active = document.activeElement;
      for (const type of ['blur', 'focusout']) active.dispatchEvent(new FocusEvent(type, { bubbles: type === 'focusout' }));
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(50);
    await expect(calendar(page)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(calendar(page)).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    await trigger(page).click();
    await page.getByRole('button', { name: '2026년 1월 12일' }).click();
    if (name === 'DateRangePicker') await page.getByRole('button', { name: '2026년 1월 14일' }).click();
    await expect(calendar(page)).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
  });
}
