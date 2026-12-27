const { test, expect } = require('@playwright/test');

test('saved attachments recover after a cancelled edit and a rejected delete by keyboard', {tag:['@mobile','@theme']}, async ({page}) => {
  await page.goto('/index.html#/components/file-upload');
  const section = page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading', {name:'저장된 첨부와 새 파일'})});
  const list = section.getByRole('list', {name:'첨부 목록'});
  const rows = list.getByRole('listitem');
  const remove = list.getByRole('button', {name:'저장된 계약서.pdf 삭제', exact:true});
  const input = section.locator('input[type="file"]');
  await expect(rows).toHaveCount(3);
  await input.setInputFiles({name:'계약서.pdf', mimeType:'application/pdf', buffer:Buffer.from('new')});
  await expect(rows.nth(3)).toContainText('새 파일');
  if (page.viewportSize().width <= 600) {
    // A narrow screen puts the list under the picker at full width.
    const [picker, result] = await Promise.all([input.boundingBox(), list.boundingBox()]);
    expect(result.y).toBeGreaterThanOrEqual(picker.y + picker.height);
    expect(result.width).toBeGreaterThan(200);
    await expect(section.locator('.idsFileUpload-divider')).toBeHidden();
  }

  // Two saved files share a name; only the pressed one leaves.
  await remove.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(3);
  await expect(list).toContainText('11월 3일 올림');
  await expect(list).not.toContainText('11월 5일 올림');
  await expect(input).toBeFocused();
  await section.getByRole('button', {name:'변경 취소', exact:true}).press('Enter');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('11월 5일 올림');
  await expect(remove.nth(1)).toBeFocused();

  await page.keyboard.press('Enter');
  await section.getByRole('button', {name:'저장', exact:true}).press('Enter');
  await expect(section.getByRole('alert')).toContainText('삭제를 거부해');
  await expect(rows.nth(1)).toContainText('11월 5일 올림');
  await expect(remove.nth(1)).toBeFocused();
  expect(await input.evaluate(element => element.files.length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
