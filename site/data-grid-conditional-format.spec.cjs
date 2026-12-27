const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

test('stock thresholds update the table and cards, including equality, zero and missing data',
  {tag:['@mobile','@theme']}, async ({page}) => {
    await page.goto('/index.html#/components/data-grid?section=data-grid-conditional-format');
    const section = page.locator('#data-grid-conditional-format');
    const slider = section.getByRole('slider', {name:'안전 재고'});
    await expect(section.getByText('9개 · 충분', {exact:true})).toBeVisible();
    await expect(section.getByText('2개 · 부족', {exact:true})).toBeVisible();
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', '9개');
    await expect(section.getByText('9개 · 충분', {exact:true})).toBeVisible();
    await slider.press('ArrowRight');
    await expect(section.getByText('9개 · 부족', {exact:true})).toBeVisible();
    await slider.press('Home');
    await expect(section.getByText('2개 · 충분', {exact:true})).toBeVisible();
    await expect(section.getByText('0개 · 품절', {exact:true})).toBeVisible();
    await expect(section.getByText('미집계', {exact:true})).toBeVisible();
    expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await auditAxe(page, {include:'#data-grid-conditional-format'})).unexpected).toEqual([]);
  });
