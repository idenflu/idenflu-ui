const { test, expect } = require('@playwright/test');
const url = '/index.html#/components/split-button';

test('the save form runs one action at a time and keeps focus where the user needs it @mobile', { tag: ['@mobile'] }, async ({ page }) => {
  await page.goto(url);
  const form = page.getByRole('form', { name: '프로젝트 등록' });
  const name = form.getByRole('textbox', { name: '프로젝트 이름' });
  const save = form.getByRole('button', { name: '저장', exact: true });
  const more = form.getByRole('button', { name: '저장 추가 작업' });
  const status = form.getByRole('status');
  const menu = form.getByRole('menu');

  // The second section tells when to use the component.
  await expect(page.locator('.idenflu-ui-section').nth(1)).toHaveAttribute('id', 'split-button-usage-guide');

  // Opening and closing the menu submits nothing, even with an empty required field.
  await more.click();
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: '템플릿으로 저장' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(more).toBeFocused();
  await expect(status).toHaveText('');

  // A menu action validates the form and leaves focus on the field to fix.
  await more.press('Enter');
  await page.keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(status).toHaveText('');
  await expect(save).toBeEnabled();

  // Enter in the field runs the primary action, and both buttons wait for it.
  await name.fill('가 프로젝트');
  await name.press('Enter');
  await expect(save).toBeDisabled();
  await expect(more).toBeDisabled();
  await expect(status).toHaveText('‘가 프로젝트’을 저장했습니다.');
  await expect(more).toBeEnabled();

  // A failed request can be tried again from the same button.
  const fail = form.getByRole('checkbox', { name: '저장 실패 흉내 내기' });
  await fail.check();
  await save.click();
  await expect(status).toHaveText('저장하지 못했습니다. 다시 시도하세요.');
  await expect(save).toBeFocused();
  await fail.uncheck();
  await save.click();
  await expect(status).toHaveText('‘가 프로젝트’을 저장했습니다.');

  // The chosen menu action runs once and does not become the primary one.
  await more.click();
  await menu.getByRole('menuitem', { name: '사본으로 저장' }).click();
  await expect(status).toHaveText('‘가 프로젝트’의 사본을 저장했습니다.');
  await expect(more).toBeFocused();
  await save.click();
  await expect(status).toHaveText('‘가 프로젝트’을 저장했습니다.');

  await more.click();
  await menu.getByRole('menuitem', { name: '저장 후 계속 등록' }).click();
  await expect(status).toHaveText('‘가 프로젝트’을 저장했습니다. 다음 항목을 입력하세요.');
  await expect(name).toHaveValue('');
  await expect(name).toBeFocused();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
