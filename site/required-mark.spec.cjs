const { test, expect } = require('@playwright/test');

test('a hidden required mark still blocks submission, and the group keeps its spoken hint', {tag:['@theme', '@mobile']}, async ({ page }) => {
  await page.goto('/index.html#/patterns/form/basic?section=form-required-mark');
  const example = page.locator('#form-required-mark');
  const field = name => example.getByRole('textbox', { name, exact: true });
  const submit = example.getByRole('button', { name: '점검 요청' });
  const group = example.getByRole('group', { name: '안내 방법', exact: true });
  const result = example.getByRole('status');
  await expect(example.locator('.idsField-required')).toHaveText(['*', '(필수)', '', '*']);
  await expect(group).toHaveAccessibleDescription('필수');
  await field('요청 제목').fill('장비 점검');
  await field('작업 위치').fill('서울');
  await field('방문 날짜').fill('2026-12-24');
  await submit.click();
  await expect(field('담당 부서')).toBeFocused();
  await expect(result).toBeEmpty();

  await field('담당 부서').fill('시설팀');
  await submit.click();
  await expect(group).toHaveAccessibleDescription('필수 안내 방법을 하나 이상 선택해주세요.');
  await group.getByRole('checkbox', { name: '문자 메시지' }).check();
  await expect(group).toHaveAccessibleDescription('필수');
  await submit.click();
  await expect(result).toHaveText('필수 항목을 모두 입력했습니다.');
  await field('담당 부서').clear();
  await expect(result).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});
