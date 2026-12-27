const { test, expect } = require('@playwright/test');

const route = '/index.html#/components/gantt-chart';
const chart = (page, name) => page.getByRole('grid', { name });
// Rows also name the tasks before them, so the row header decides.
const row = (grid, name) => grid.getByRole('row').filter({ has: grid.page().getByRole('rowheader', { name }) });

test('the document introduces the experiment and its charts fit the page', { tag: ['@mobile', '@theme'] }, async ({ page }, testInfo) => {
  await page.goto(route);
  await expect(page.getByText('실험 단계의 간트 차트', { exact: true })).toBeVisible();
  for (const [section, name] of [['project', '재고 조회 시스템 구축 일정'], ['selection', '3호기 정비 일정'], ['range', '5월 운송 업무 일정'], ['dates', '문서 시스템 전환 일정']]) {
    const example = page.locator(`#gantt-chart-${section}`);
    const today = example.locator('.idsGanttChart-todayLine'), grid = chart(page, name);
    await grid.scrollIntoViewIfNeeded();
    await expect(today).toBeInViewport();
    await testInfo.attach(section, { body: await example.screenshot(), contentType: 'image/png' });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('a selected task is finished from the app and keeps its selection', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-selection'), grid = chart(page, '3호기 정비 일정'), status = demo.getByRole('status').first();
  await expect(status).toHaveText('부품 입고 확인: 진행률 40%');
  await row(grid, '컨베이어 벨트 교체').click();
  await expect(status).toHaveText('컨베이어 벨트 교체: 진행률 0%');
  await demo.getByRole('button', { name: '완료 처리' }).click();
  await expect(row(grid, '컨베이어 벨트 교체')).toContainText('진행률 100%');
  await expect(row(grid, '컨베이어 벨트 교체')).toHaveAttribute('aria-selected', 'true');
  await expect(demo.getByRole('button', { name: '완료 처리' })).toBeDisabled();
  await row(grid, '컨베이어 벨트 교체').press('Enter');
  await expect(status).toHaveText('작업을 선택하세요.');
});

test('the chosen month cuts bars and names the tasks outside it', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-range');
  await expect(row(chart(page, '5월 운송 업무 일정'), '거래처 설문')).toContainText('표시 기간 이전 작업');
  await demo.getByRole('group', { name: '조회 월' }).getByText('6월').click();
  const june = chart(page, '6월 운송 업무 일정');
  await expect(row(june, '운송 계약 갱신')).toContainText('표시 기간 이전 작업');
  await expect(row(june, '배송 노선 개편').locator('[data-cut-start="true"]')).toHaveCount(1);
  await expect(demo.getByRole('button', { name: '오늘' })).toHaveCount(0);
});

test('incomplete dates explain themselves and an empty chart is filled with the keyboard', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const grid = chart(page, '문서 시스템 전환 일정');
  for (const [name, text] of [['시범 부서 운영', '종료일 미정'], ['기존 문서 이전', '시작일 미정'], ['사용자 교육', '일정 미정'], ['권한 점검', '종료일이 시작일보다 빠릅니다.'], ['백업 확인', '날짜 형식을 확인하세요.']])
    await expect(row(grid, name)).toContainText(text);
  const demo = page.locator('#gantt-chart-empty');
  await demo.getByRole('button', { name: '기본 일정 추가' }).press('Enter');
  await expect(chart(page, '새 프로젝트 일정').getByRole('row')).toHaveCount(3);
  // The pressed button is gone, so the example hands the focus to the chart.
  await expect(demo.locator('.idsGanttChart-root')).toBeFocused();
});
