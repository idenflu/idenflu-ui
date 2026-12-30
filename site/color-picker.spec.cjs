const { test, expect } = require('@playwright/test');
const url = '/index.html#/components/color-picker';

test('the color examples keep recent colors, submit the committed value and theme a preview', { tag: ['@theme', '@mobile'] }, async ({ page }) => {
  await page.goto(url);
  await expect(page.locator('.idenflu-ui-section').nth(1)).toHaveAttribute('id', 'color-picker-usage-guide');

  const basic = page.locator('#color-picker-basic');
  await basic.getByRole('button', { name: '분류 색 색상 목록 열기' }).click();
  await basic.getByRole('button', { name: '청록 #0f766e' }).click();
  await expect(basic.getByRole('status').filter({ hasText: '확정값' })).toHaveText('확정값: #0f766e');

  // The app stores recent colors, so they survive a reload.
  const recent = page.locator('#color-picker-recent');
  const series = recent.getByRole('textbox', { name: '차트 계열 색' });
  await series.fill('#345678');
  await series.press('Enter');
  await page.reload();
  await recent.getByRole('button', { name: '차트 계열 색 색상 목록 열기' }).click();
  const group = recent.getByRole('group', { name: '최근 사용 색' });
  await expect(group.getByRole('button', { name: '#345678' })).toBeVisible();
  await page.keyboard.press('Escape');
  await recent.getByRole('button', { name: '최근 색 비우기' }).click();
  await recent.getByRole('button', { name: '차트 계열 색 색상 목록 열기' }).click();
  await expect(group).toHaveCount(0);
  await page.keyboard.press('Escape');

  const form = page.getByRole('form', { name: '라벨 색 저장' });
  const label = form.getByRole('textbox', { name: '라벨 색' });
  await label.fill('#ABC');
  await form.getByRole('button', { name: '저장' }).click();
  await expect(form.getByRole('status')).toHaveText('제출값: #aabbcc');
  await form.getByRole('button', { name: '초기화' }).click();
  await expect(label).toHaveValue('#b45309');
  await label.fill('파랑');
  await form.getByRole('button', { name: '저장' }).click();
  await expect(label).toHaveAttribute('aria-invalid', 'true');
  await expect(form.getByRole('status')).toHaveText('');

  // The opaque value themes a preview through createThemeCss.
  const theme = page.locator('#color-picker-theme');
  const brand = theme.getByRole('textbox', { name: '브랜드 색' });
  await brand.fill('#8b1d5c');
  await brand.press('Enter');
  const preview = theme.locator('[data-brand="color-picker-sample"]').getByRole('button', { name: '보조 동작' });
  await expect.poll(() => preview.evaluate(element => getComputedStyle(element).getPropertyValue('--ids-primary').trim())).toBe('#8b1d5c');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
