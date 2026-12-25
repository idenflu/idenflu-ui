const { test, expect } = require('@playwright/test');

const sample = '/index.html?layout=sidebar';
const tabList = page => page.getByRole('tablist', { name: '열린 업무 화면', exact: true });
const scrollLeft = list => list.evaluate(element => element.scrollLeft);

// The list glides to the next page, and the buttons follow the scroll event and a React render.
// Wait until the list rests and both buttons reflect the actual position before reading their state.
async function settledScroll(list, moved = () => true) {
  let state;
  await expect.poll(async () => {
    state = await list.evaluate(async element => {
      for (let last = NaN, still = 0; still < 6; await new Promise(requestAnimationFrame)) {
        still = element.scrollLeft === last ? still + 1 : 0;
        last = element.scrollLeft;
      }
      const button = label => element.ownerDocument.querySelector(`button[aria-label="${label}"]`);
      const previous = button('이전 탭 보기'), next = button('다음 탭 보기');
      const left = element.scrollLeft;
      return {
        left,
        previous: !!previous && previous.ariaDisabled !== 'true',
        next: !!next && next.ariaDisabled !== 'true',
        canPrevious: left > 1,
        canNext: left + element.clientWidth < element.scrollWidth - 1,
        rendered: !!previous && !!next,
      };
    });
    return state.rendered && state.previous === state.canPrevious && state.next === state.canNext && moved(state.left);
  }).toBe(true);
  return state;
}

async function expectSelectedTabInView(list) {
  await expect.poll(() => list.evaluate(element => {
    const selected = element.querySelector('[role="tab"][aria-selected="true"]');
    if (!selected) return false;
    const outer = element.getBoundingClientRect(), inner = selected.getBoundingClientRect();
    return inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
  })).toBe(true);
}

test('workspace overflow controls scroll tabs without changing the selection', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 950, height: 900 });
  await page.goto(sample);
  const menu = page.locator('.layout-tree-navigation:visible');
  for (const label of ['진행 중 프로젝트', '검토 요청', '완료된 프로젝트', '마스터-디테일', '멤버 관리', '워크스페이스 설정', '알림 설정', '버티컬 탭 설정']) {
    await menu.getByRole('treeitem', { name: label, exact: true }).click();
  }
  const list = tabList(page);
  const previous = page.getByRole('button', { name: '이전 탭 보기', exact: true });
  const next = page.getByRole('button', { name: '다음 탭 보기', exact: true });
  await expect(previous).toBeVisible();
  await expect(next).toBeVisible();
  await expect(page.getByRole('tab', { name: '버티컬 탭 설정', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expectSelectedTabInView(list);

  let state = await settledScroll(list);
  for (let i = 0; i < 10 && state.previous; i++) {
    const before = state.left;
    await previous.click();
    state = await settledScroll(list, left => left < before);
  }
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  expect(await scrollLeft(list)).toBeLessThanOrEqual(1);
  const selectedOutside = await list.evaluate(element => {
    const selected = element.querySelector('[role="tab"][aria-selected="true"]').getBoundingClientRect();
    return selected.left >= element.getBoundingClientRect().right;
  });
  expect(selectedOutside).toBe(true);

  await page.getByRole('button', { name: /업무 알림/ }).click();
  await expect.poll(() => scrollLeft(list)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect.poll(() => scrollLeft(list)).toBeLessThanOrEqual(1);
  const content = page.locator('.layout-workspace-panel:not([hidden])');
  await content.getByRole('textbox', { name: '워크스페이스 이름', exact: true }).fill('스크롤 유지 검증');
  await content.getByRole('button', { name: '변경사항 저장', exact: true }).click();
  await expect(content.getByRole('status')).toHaveText('변경사항을 저장했습니다.');
  await expect.poll(() => scrollLeft(list)).toBeLessThanOrEqual(1);
  const before = await scrollLeft(list);
  await next.click();
  state = await settledScroll(list, left => left > before);
  await expect(page.getByRole('tab', { name: '버티컬 탭 설정', exact: true })).toHaveAttribute('aria-selected', 'true');
  for (let i = 0; i < 10 && state.next; i++) {
    const beforeNext = state.left;
    await next.click();
    state = await settledScroll(list, left => left > beforeNext);
  }
  await expect(next).toBeDisabled();
  await expect(previous).toBeEnabled();

  await page.getByRole('button', { name: '전체 탭', exact: true }).click();
  await page.getByRole('dialog', { name: '전체 탭', exact: true }).getByRole('button', { name: '진행 중 프로젝트', exact: true }).click();
  await expect(page.getByRole('tab', { name: '진행 중 프로젝트', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expectSelectedTabInView(list);
  await page.getByRole('tab', { name: '진행 중 프로젝트', exact: true }).focus();
  await page.keyboard.press('End');
  const last = page.getByRole('tab', { name: '버티컬 탭 설정', exact: true });
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(last).toBeFocused();
  await expectSelectedTabInView(list);

  await page.setViewportSize({ width: 2200, height: 900 });
  await expect(previous).toBeHidden();
  await expect(next).toBeHidden();
  await page.setViewportSize({ width: 950, height: 900 });
  await expect(previous).toBeVisible();
  await expect(next).toBeVisible();
  await expectSelectedTabInView(list);
});

// Issue #225: the toolbar shares the tabs' height, so one line runs under both.
const line = page => page.evaluate(() => {
  const box = selector => { const rect = document.querySelector(selector)?.getBoundingClientRect(); return rect?.width ? [Math.round(rect.top), Math.round(rect.height)] : null; };
  return { list: box('.layout-workspace-list'), toolbar: box('.idsTabs-allTabs'), previous: box('.layout-workspace-scroll[aria-label="이전 탭 보기"]'), next: box('.layout-workspace-scroll[aria-label="다음 탭 보기"]'), menu: Math.round(document.querySelector('.layout-workspace-all')?.getBoundingClientRect().height ?? 0) };
});

test('workspace tabs, scroll buttons and the open tabs button share one height', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 950, height: 900 });
  await page.goto(sample);
  for (const [control, height] of [[null, 44], [48, 54]]) {
    if (control) await page.evaluate(value => document.documentElement.style.setProperty('--ids-control-base-height', `${value}px`), control);
    await expect.poll(() => line(page)).toMatchObject({ list: [expect.any(Number), height], toolbar: [expect.any(Number), height], menu: height - 1 });
    const { list, toolbar } = await line(page);
    expect(toolbar).toEqual(list);
  }
  await page.evaluate(() => document.documentElement.style.removeProperty('--ids-control-base-height'));
  const menu = page.locator('.layout-tree-navigation:visible');
  for (const label of ['진행 중 프로젝트', '검토 요청', '완료된 프로젝트', '마스터-디테일', '멤버 관리', '워크스페이스 설정', '알림 설정', '버티컬 탭 설정']) {
    await menu.getByRole('treeitem', { name: label, exact: true }).click();
  }
  await expect(page.getByRole('button', { name: '이전 탭 보기', exact: true })).toBeVisible();
  const wide = await line(page);
  const button = [wide.list[0], wide.menu];
  expect([wide.toolbar, wide.previous, wide.next]).toEqual([wide.list, button, button]);
  // One button per end, with the open tabs button after them.
  const edges = await page.evaluate(() => ['.layout-workspace-scroll[aria-label="이전 탭 보기"]', '.layout-workspace-list', '.layout-workspace-scroll[aria-label="다음 탭 보기"]', '.idsTabs-allTabs'].map(selector => { const rect = document.querySelector(selector).getBoundingClientRect(); return [rect.left, rect.right]; }));
  for (let i = 1; i < edges.length; i++) expect(Math.abs(edges[i][0] - edges[i - 1][1])).toBeLessThan(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: '이전 탭 보기', exact: true })).toBeHidden();
  const narrow = await line(page);
  expect(narrow).toMatchObject({ list: [expect.any(Number), 44], toolbar: narrow.list, menu: 43 });
  // The selected tab and the menu should fill the row, without space for hidden arrows.
  await expect.poll(() => tabList(page).evaluate(node => node.clientWidth)).toBe(390 - 44);
  await page.setViewportSize({ width: 950, height: 900 });
  await expect(page.getByRole('button', { name: '이전 탭 보기', exact: true })).toBeVisible();
  await expectSelectedTabInView(tabList(page));
});

test('the all tabs list is the only tab menu and marks the current tab', { tag: '@theme' }, async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 950, height: 900 });
  await page.goto(sample);
  const trigger = page.getByRole('button', { name: '전체 탭', exact: true });
  await expect(trigger).toHaveCount(1);
  await trigger.click();
  const list = page.getByRole('dialog', { name: '전체 탭', exact: true });
  const current = list.locator('button[aria-current="true"]');
  await expect(current).toHaveText('전체 프로젝트');
  await expect(current.locator('svg')).toBeVisible();
  // Only the pinned home and the current tab are open, so there is no other tab to close.
  await expect(list.getByRole('button', { name: '다른 탭 닫기', exact: true })).toBeDisabled();
  await expect(list.getByRole('button', { name: '모두 닫기', exact: true })).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await list.getByRole('button', { name: '대시보드 (고정)', exact: true }).click();
  await expect(page).toHaveURL(/#\/dashboard$/);
  await trigger.click();
  await expect(current).toHaveText('대시보드 (고정)');
});

// Issue #263: closing several tabs keeps the pinned home and survives Back and reload.
test('closing other and all tabs keeps home, the focus and the restored tabs', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto(`${sample}#/projects`);
  if (isMobile) await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem', { name: '멤버 관리', exact: true }).click();
  if (isMobile) await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem', { name: '전체 프로젝트', exact: true }).click();
  const all = page.getByRole('button', { name: '전체 탭', exact: true });
  const list = page.getByRole('dialog', { name: '전체 탭', exact: true });
  const tabs = tabList(page).getByRole('tab', { includeHidden: true });
  const selected = tabList(page).getByRole('tab', { selected: true });
  await all.click();
  await list.getByRole('button', { name: '다른 탭 닫기', exact: true }).click();
  await expect(tabs).toHaveText(['대시보드 (고정)', '전체 프로젝트']);
  await expect(selected).toBeFocused();
  await page.reload();
  await expect(tabs).toHaveText(['대시보드 (고정)', '전체 프로젝트']);
  await all.click();
  await list.getByRole('button', { name: '모두 닫기', exact: true }).click();
  await expect(tabs).toHaveText(['대시보드 (고정)']);
  await expect(selected).toBeFocused();
  await expect(page).toHaveURL(/#\/dashboard$/);
  await page.reload();
  await expect(tabs).toHaveText(['대시보드 (고정)']);
  await expect(all).toHaveCount(1);
});

test('a layout with work tabs turned off has no tab menu', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/index.html?layout=top-menu#/projects');
  await expect(page.locator('.layout-sample-app')).toHaveAttribute('data-work-tabs', 'off');
  await expect(page.getByRole('button', { name: '전체 탭', exact: true })).toHaveCount(0);
});

test('workspace tabs do not show scroll controls when they fit', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(sample);
  await expect(page.getByRole('button', { name: '이전 탭 보기', exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: '다음 탭 보기', exact: true })).toBeHidden();
  await expectSelectedTabInView(tabList(page));
});
