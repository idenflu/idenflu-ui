const { test, expect } = require('@playwright/test');

test('the latest server query wins and a failed employee lookup retries with its original query', {
  tag: ['@mobile', '@theme'],
}, async ({ page }) => {
  await page.goto('/index.html#/components/select');
  const demo = page.locator('#select-server-search');
  const field = demo.getByRole('combobox', { name: '담당자 · 서버 검색' });
  const options = demo.getByRole('option');
  await field.fill('개');
  await field.fill('개발');
  await expect(options).toHaveCount(3);
  await expect(demo.getByText('늦은 응답 무시', { exact: true })).toBeVisible();
  await expect(options).toHaveCount(3);
  await expect(options.filter({ hasText: '개인정보보호팀' })).toHaveCount(0);
  await field.press('Escape');
  await demo.getByRole('checkbox', { name: '다음 응답 실패' }).check();
  await field.fill('E1022');
  const retry = demo.getByRole('button', { name: '다시 시도' });
  await expect(retry).toBeVisible();
  await expect(options).toHaveCount(0);
  await field.press('Tab');
  const clear = demo.getByRole('button', { name: '담당자 · 서버 검색 선택 지우기' });
  await expect(clear).toBeFocused();
  await clear.press('Tab');
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('E1022');
  await expect(options).toHaveCount(1);
  await field.press('Enter');
  await expect(field).toHaveValue('이도윤');
  await expect(demo.locator('.component-helper').filter({ hasText: 'value:' })).toContainText('E1022');
});
