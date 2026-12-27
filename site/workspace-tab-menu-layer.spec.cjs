const { test, expect } = require('@playwright/test');

const sample = '/index.html?layout=sidebar';

for (const scrollGrid of [false, true]) {
  test(`open tabs menu stays above grid headers${scrollGrid ? ' after scrolling' : ''}`, async ({ page, isMobile }) => {
    test.skip(isMobile);
    await page.setViewportSize({ width: 950, height: 900 });
    await page.goto(sample);
    const navigation = page.locator('.layout-tree-navigation:visible');
    for (const label of ['진행 중 프로젝트', '검토 요청', '완료된 프로젝트', '마스터-디테일', '멤버 관리', '워크스페이스 설정', '알림 설정', '버티컬 탭 설정']) {
      await navigation.getByRole('treeitem', { name: label, exact: true }).click();
    }
    await navigation.getByRole('treeitem', { name: '전체 프로젝트', exact: true }).click();
    const panel = page.locator('.layout-workspace-panel:not([hidden])');
    const grid = panel.locator('.layout-project-scroll');
    if (scrollGrid) {
      await grid.evaluate(element => { element.scrollTop = 100; element.scrollLeft = element.scrollWidth; });
      await expect.poll(() => grid.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
      await expect.poll(() => grid.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
      await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBe(0);
    }
    await page.getByRole('button', { name: '전체 탭', exact: true }).click();
    const menu = page.getByRole('dialog', { name: '전체 탭', exact: true });
    await expect(menu).toBeVisible();

    // Use a point where an actual grid header intersects the popup, in its list or its actions.
    // A bounding-box-only check misses a header painted above the popup.
    const target = await menu.evaluate(popup => {
      const headers = [...document.querySelectorAll('.layout-workspace-panel:not([hidden]) .layout-project-table thead th')];
      const bounds = popup.getBoundingClientRect();
      for (const header of headers) {
        const h = header.getBoundingClientRect();
        const left = Math.max(bounds.left, h.left), right = Math.min(bounds.right, h.right);
        const top = Math.max(bounds.top, h.top), bottom = Math.min(bounds.bottom, h.bottom);
        if (right - left < 8 || bottom - top < 8) continue;
        return { hit: popup.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2)) };
      }
      return null;
    });
    expect(target, 'test requires the popup to overlap a grid header').not.toBeNull();
    expect(target.hit, 'menu must receive pointer events above the grid header').toBe(true);
    await menu.getByRole('button', { name: '진행 중 프로젝트', exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator('.layout-workspace-list [role="tab"][aria-selected="true"]')).toContainText('진행 중 프로젝트');
  });
}
