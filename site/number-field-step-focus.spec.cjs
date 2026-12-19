const { test, expect } = require('@playwright/test');

// #59: the seat examples stop at 5. A focused increase button that reaches the maximum
// disables itself, and keyboard focus moves to the same input instead of the body.
// tests/number-field-step-focus.spec.js checks the same contract with only the public package.
const route = '/index.html#/components/number-fields?section=number-field-variant-title';

for (const [variant, key] of [['기본', 'Space'], ['채움', 'Enter']]) {
  test(`${variant} seat field keeps keyboard focus in the field after ${key} reaches the maximum`, async ({page}) => {
    await page.goto(route);
    const name = `좌석 · ${variant}`;
    const input = page.getByRole('spinbutton', {name, exact:true});
    const increase = page.getByRole('button', {name:`${name} 증가`, exact:true});
    const decrease = page.getByRole('button', {name:`${name} 감소`, exact:true});
    await input.fill('4');
    await page.keyboard.press('Tab');
    await expect(increase).toBeFocused();
    await expect(input).toHaveValue('4');
    await page.keyboard.press(key);
    await expect(input).toHaveValue('5');
    await expect(increase).toBeDisabled();
    await expect(input).toBeFocused();
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    await expect.poll(() => input.locator('xpath=..').evaluate(group => getComputedStyle(group, '::after').boxShadow)).not.toBe('none');

    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveValue('4');
    await expect(input).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('5');
    // Tab skips the disabled increase button and reaches decrease.
    await page.keyboard.press('Tab');
    await expect(decrease).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(input).toBeFocused();
  });
}

test('a pointer step at the maximum leaves focus where it was', async ({page}) => {
  await page.goto(route);
  const input = page.getByRole('spinbutton', {name:'좌석 · 기본', exact:true});
  const increase = page.getByRole('button', {name:'좌석 · 기본 증가', exact:true});
  await input.fill('4');
  await increase.click();
  await expect(input).toHaveValue('5');
  await expect(increase).toBeDisabled();
  await expect(input).toBeFocused();
});
