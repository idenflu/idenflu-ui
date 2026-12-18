const { test, expect } = require('@playwright/test');

test('Tree document example follows the ARIA tree keyboard model', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/tree');
  const tree = page.getByRole('tree', {name:'프로젝트 파일', exact:true});
  const item = name => tree.getByRole('treeitem', {name, exact:true});
  // One tab stop: the current item.
  await expect(tree.locator('[tabindex="0"]')).toHaveCount(1);
  await expect(item('디자인 시스템')).toHaveAttribute('tabindex', '0');
  await item('디자인 시스템').focus();

  await page.keyboard.press('ArrowDown');
  await expect(item('브랜드 가이드')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(item('브랜드 가이드')).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('status').filter({hasText:'선택:'})).toHaveText('선택: 브랜드 가이드');

  await page.keyboard.press('ArrowLeft');
  await expect(item('디자인')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(item('디자인')).toHaveAttribute('aria-expanded', 'false');
  await expect(item('브랜드 가이드')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(item('디자인')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Home');
  await expect(item('프로젝트')).toBeFocused();
  await page.keyboard.press('End');
  await expect(item('보관된 파일')).toBeFocused();
  await expect(item('보관된 파일')).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(item('프로젝트 소개')).toBeFocused();

  // Tab leaves the tree and Shift+Tab returns to the last focused item.
  await page.keyboard.press('Tab');
  await expect(item('프로젝트 소개')).not.toBeFocused();
  await expect(tree.locator('[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press('Shift+Tab');
  await expect(item('프로젝트 소개')).toBeFocused();

  const keyboard = page.getByRole('table', {name:'Tree 키보드'});
  await expect(keyboard.getByRole('rowheader', {name:'Enter / Space', exact:true})).toBeVisible();
});
