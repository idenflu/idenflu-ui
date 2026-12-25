// Timeline on its documentation page: order, what assistive technology reads, narrow layout and themes.
const { test, expect } = require('@playwright/test');

async function open(page) {
  await page.goto('/dist/index.html#/components/timeline');
  await expect(page.locator('[data-route="components/timeline"]')).toBeVisible();
}
const approval = page => page.getByRole('list', { name:'지급 승인 내역', exact:true });

test('the approval history reads in order with its status in words', { tag:'@theme' }, async ({ page }) => {
  await open(page);
  const items = approval(page).getByRole('listitem');
  await expect(items).toHaveCount(4);
  await expect(items.locator('.idsTimeline-title')).toHaveText(['승인 요청', '반려', '재요청', '승인']);
  await expect(items.nth(1)).toContainText('반려');
  await expect(items.nth(1).locator('time')).toHaveAttribute('datetime', '2026-11-09T15:20:00+09:00');
  const connector = item => item.evaluate(element => getComputedStyle(element, '::before').content);
  expect(await connector(items.first())).toBe('""');
  expect(await connector(items.last())).toBe('none');
  const snapshot = await approval(page).ariaSnapshot();
  expect(snapshot).not.toContain('img');
});

test('Tab stops only on the actions of the records', async ({ page }) => {
  await open(page);
  const link = approval(page).getByRole('link', { name:'첨부 내역 보기' });
  await expect(approval(page).locator('a[href], button, [tabindex]')).toHaveCount(1);
  await link.focus();
  await expect(link).toBeFocused();
  const history = page.getByRole('list', { name:'프로젝트 작업 이력', exact:true });
  await history.getByRole('button', { name:'상세 보기' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('첫 작업 상세를 열었습니다.')).toBeVisible();
});

test('long Korean text stays clear of the marker in a narrow panel', { tag:'@mobile' }, async ({ page }) => {
  await page.setViewportSize({ width:320, height:740 });
  await open(page);
  const list = approval(page);
  await list.evaluate(element => {
    element.querySelector('.idsTimeline-title').textContent = '지급승인요청서에첨부한증빙자료의누락여부를다시확인해주시기바랍니다'.repeat(2);
    element.style.width = '220px';
  });
  const overlap = await list.evaluate(element => [...element.querySelectorAll('li')].filter(item => {
    const marker = item.querySelector('.idsTimeline-marker').getBoundingClientRect();
    const content = item.querySelector('.idsTimeline-content');
    return content.getBoundingClientRect().left < marker.right || content.scrollWidth > content.clientWidth + 1;
  }).length);
  expect(overlap).toBe(0);
});

test('forced colors keep the connector and the status text', async ({ page }) => {
  await page.emulateMedia({ forcedColors:'active' });
  await open(page);
  const first = approval(page).getByRole('listitem').first();
  expect(await first.evaluate(element => getComputedStyle(element, '::before').backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await expect(first).toContainText('요청');
});
