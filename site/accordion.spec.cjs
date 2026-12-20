const { test, expect } = require('@playwright/test');

test('Accordion arrow follows the native open state and keeps a focus ring in forced colors', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/accordion');
  await expect(page.getByRole('heading', {level:1, name:'Accordion'})).toBeVisible();

  const item = page.locator('.idsAccordion-item').first();
  const header = item.locator('.idsAccordion-header');
  const icon = header.locator('.idsAccordion-icon');
  await expect(icon).toHaveCount(1);
  await expect(item).not.toHaveAttribute('open', '');
  await expect(icon).toHaveCSS('rotate', 'none');

  await header.click();
  await expect(item).toHaveAttribute('open', '');
  await expect(icon).toHaveCSS('rotate', '180deg');
  await header.click();
  await expect(item).not.toHaveAttribute('open', '');
  await expect(icon).toHaveCSS('rotate', 'none');

  // Keyboard focus draws a box-shadow ring; the transparent outline is what survives forced colors.
  await header.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(header).toBeFocused();
  await expect(header).toHaveCSS('outline-style', 'solid');
  await expect(header).toHaveCSS('outline-width', '2px');
  expect(await header.evaluate(element => getComputedStyle(element).boxShadow)).toContain('2px inset');

  await page.emulateMedia({forcedColors:'active'});
  await expect.poll(() => header.evaluate(element => getComputedStyle(element).outlineColor)).not.toBe('rgba(0, 0, 0, 0)');
});
