const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// The docs example is also the code readers copy, so it runs here with the package alone.
const example = readFileSync(resolve(__dirname, '../site/pages/components/dialog/delete-request.example.tsx'), 'utf8')
  .replace(/^import \* as React from "react";\n/, '')
  .replace(/import \{([^}]+)\} from "@idenflu\/idf-ui-react";/, 'const {$1} = ui;')
  .replace('export function', 'function');
const source = `${example}\nexport default DeleteProjectsExample;`;
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** Counts the requests, which are the only 1500 ms timers of the example. */
const countRequests = page => page.addInitScript(() => {
  const original = window.setTimeout;
  window.requests = 0;
  window.setTimeout = (callback, delay, ...rest) => {
    if (delay === 1500) window.requests += 1;
    return original(callback, delay === 1500 ? 600 : delay, ...rest);
  };
});

test('deleting keeps the dialog while requesting, offers a retry and ends on the result', async ({ page }) => {
  await countRequests(page);
  const errors = await mountPackage(page, source, { strict: true });
  await button(page, '선택한 프로젝트 삭제').press('Enter');
  const dialog = page.getByRole('dialog', { name: '프로젝트 3건을 삭제할까요?', exact: true });
  await expect(dialog).toHaveAccessibleDescription('연결된 일정과 첨부 파일도 함께 삭제되며 되돌릴 수 없습니다.');
  await expect(button(page, '취소')).toBeFocused();

  // Neither Escape, pressed twice, nor the backdrop or a second click interrupts the request.
  await button(page, '삭제').dblclick();
  await expect(button(page, '삭제')).toHaveAttribute('aria-busy', 'true');
  await expect(button(page, '취소')).toBeDisabled();
  await expect(dialog.getByRole('status')).toHaveText('삭제하고 있습니다.');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.mouse.click(4, 4);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('다시 시도해주세요');
  await expect(dialog.getByRole('status')).toHaveText('');
  expect(await page.evaluate(() => window.requests)).toBe(1);

  // The retry button took the place and the focus of the delete button.
  await button(page, '다시 시도').press('Enter');
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await expect(dialog).toBeHidden();
  const result = page.getByText('프로젝트 3건을 삭제했습니다. 1건이 남아 있습니다.');
  await expect(result).toBeFocused();
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  expect(await page.evaluate(() => window.requests)).toBe(2);
  expect(errors).toEqual([]);
});

test('cancelling and deleting a single project work from the keyboard and never leave focus on the body', async ({ page, browserName }) => {
  await countRequests(page);
  await mountPackage(page, source);
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.getByRole('switch').press('Space');
  for (const name of ['모바일 앱 개편', '분기 보고서']) await page.getByRole('checkbox', { name }).press('Space');
  const trigger = button(page, '선택한 프로젝트 삭제');
  const dialog = page.getByRole('dialog', { name: '‘물류 센터 개선’ 프로젝트를 삭제할까요?', exact: true });
  for (const key of ['Escape', 'Enter']) {
    await trigger.press('Enter');
    await expect(button(page, '취소')).toBeFocused();
    await page.keyboard.press(key);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(button(page, '취소')).toBeFocused();
  await page.keyboard.press(tab);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByText('프로젝트 1건을 삭제했습니다. 3건이 남아 있습니다.')).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.getByRole('checkbox', { name: '모바일 앱 개편' })).toBeFocused();
  await button(page, '예시 되돌리기').press('Enter');
  await expect(page.getByText('프로젝트를 모두 다시 추가했습니다.')).toBeFocused();
  await expect(page.getByRole('checkbox')).toHaveCount(4);
  expect(await page.evaluate(() => window.requests)).toBe(1);
});
