const { test, expect } = require('@playwright/test');

// 자동 검사는 상태 영역의 개수와 포커스·접근 가능한 이름을 확인합니다.
// 실제 음성은 보조기기로 검색 → 조건 초기화 → 페이지 이동마다 건수를 한 번만 읽는지 확인합니다.
test('replaced grid regions preserve focus, keyboard order and result announcements @mobile @theme', async ({ page }) => {
  await page.goto('/index.html#/components/data-grid');
  const example = page.locator('#data-grid-slots');
  const grid = example.getByRole('group', { name: '교체한 작업 목록', exact: true });
  const action = name => grid.getByRole('button', { name, exact: true });
  const search = grid.getByRole('searchbox');
  await expect(example.getByRole('group', { name: '기본 작업 목록', exact: true })).toBeAttached();
  await action('다음').click();
  await expect(grid.getByText('반품 접수', { exact: true })).toBeVisible();
  await search.fill('보류');
  await expect(action('CSV 내보내기')).toBeDisabled();
  await action('조건 초기화').click();
  await expect(search).toBeFocused();
  await expect(grid.getByRole('status')).toHaveCount(1);
  await grid.getByRole('checkbox', { name: '입고 수량 확인 선택' }).press('Space');
  for (const button of await grid.getByRole('button').all()) await expect(button).toHaveAccessibleName(/\S/);
  await action('선택 완료').focus();
  for (const control of [search, action('선택한 행 내보내기'), action('선택 해제'), action('CSV 내보내기')]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
    const box = await control.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  }
  for (const label of ['툴바', '빈 화면', '페이지 이동', '세 영역']) {
    await example.getByRole('button', { name: label, exact: true }).click();
    await expect(action('선택 완료')).toBeEnabled();
    await expect(grid.getByRole('status')).toHaveCount(1);
  }
});
