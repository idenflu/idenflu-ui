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

test('a disabled employee stays excluded until the server confirms recovery', {
  tag: ['@mobile', '@theme'],
}, async ({ page }) => {
  await page.goto('/index.html#/components/select?section=select-server-search');
  const demo = page.locator('#select-server-search');
  const field = demo.getByRole('combobox', { name: '담당자 · 서버 검색' });
  const inactive = demo.getByRole('checkbox', { name: '정민준 퇴사 처리' });
  const warning = demo.getByText('제출에서 제외된 항목(정민준)', { exact: true });
  const submit = async owner => {
    await demo.getByRole('button', { name: '제출값 확인' }).click();
    await expect(demo.locator('form .component-helper[role="status"]')).toContainText(
      '담당자 "' + owner + '" · 참여자 ["E1021"]'
    );
    await expect(field).toHaveValue('정민준');
  };
  await submit('E1025');
  await inactive.check();
  // Open the search input first so typing starts in the query, not the saved label.
  await field.click();
  await field.fill('운영');
  await expect(field).toHaveValue('운영');
  await expect(demo.getByRole('option', { name: /정민준/ })).toHaveAttribute('aria-disabled', 'true');
  await field.fill('개발');
  await expect(demo.getByRole('option')).toHaveCount(3);
  await field.press('Escape');
  await expect(warning).toBeVisible();
  await submit('');
  await inactive.uncheck();
  await field.click();
  await field.fill('운영');
  await expect(demo.getByRole('option', { name: /정민준/ })).toBeVisible();
  await field.press('Escape');
  await expect(warning).toHaveCount(0);
  await submit('E1025');
});
