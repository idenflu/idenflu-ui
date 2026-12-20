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

test('category Tree names each group by its label without exposing headings inside the tree', async ({page}) => {
  const { runAxe } = require('../tests/axe.cjs');
  await page.goto('/index.html#/components/tree');
  const tree = page.getByRole('tree', {name:'카테고리 메뉴', exact:true});
  await expect(tree).toBeVisible();
  const result = await runAxe(page, {include:'[role="tree"][aria-label="카테고리 메뉴"]'});
  expect(result.violations).toEqual([]);
  expect(result.incomplete.filter(rule => rule.id.startsWith('aria-'))).toEqual([]);

  // Category names announce on entering a group; items keep their levels under it.
  await expect(tree).toMatchAriaSnapshot(`
    - tree "카테고리 메뉴":
      - group "업무 공간":
        - treeitem "디자인" [expanded] [level=1]:
          - group:
            - treeitem "디자인 시스템" [level=2]
            - treeitem "브랜드 가이드" [level=2]
      - group "환경 설정":
        - treeitem "프로필" [level=1]
        - treeitem "알림 설정" [level=1]
      - treeitem "도움말" [level=1]
  `);
  await expect(tree.getByRole('heading')).toHaveCount(0);

  const item = name => tree.getByRole('treeitem', {name, exact:true});
  await item('디자인 시스템').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(item('프로필')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(item('디자인')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(item('디자인')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await expect(item('프로필')).toBeFocused();
  await page.keyboard.press('End');
  await expect(item('도움말')).toBeFocused();
});
