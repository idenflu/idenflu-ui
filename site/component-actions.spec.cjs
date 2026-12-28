const { test, expect } = require('@playwright/test');

const views = { tag: ['@theme', '@mobile'] };
const button = (root, name) => root.getByRole('button', {name, exact:true});
const press = (node, touch) => touch ? node.tap() : node.click();

test('Table, DataGrid and Slides keep keyboard focus at both ends', views, async ({page,isMobile}) => {
  for (const [route, name] of [['table', '페이지 탐색'], ['data-grid', '프로젝트 데이터그리드 페이지 탐색']]) {
    await page.goto('/index.html#/components/' + route);
    const nav = page.getByRole('navigation', {name, exact:true});
    if (isMobile && route === 'data-grid') {
      const current = nav.locator('[aria-current="page"]');
      await expect(current).toHaveText('1 / 24');
      await button(nav, '다음').press('Enter');
      await expect(current).toHaveText('2 / 24');
      await button(nav, '이전').press('Space');
      await expect(current).toBeFocused();
      await expect(current).toHaveText('1 / 24');
      await page.keyboard.press('Tab');
      await expect(button(nav, '다음')).toBeFocused();
      await current.press('Enter');
      await nav.getByRole('textbox').fill('23');
      await page.keyboard.press('Enter');
      await expect(current).toHaveText('23 / 24');
      await button(nav, '다음').press('Enter');
      await expect(current).toHaveText('24 / 24');
      await expect(current).toBeFocused();
      continue;
    }
    const numbers = nav.locator('button[aria-label$="페이지"]');
    await button(nav, '2페이지').press('Enter');
    await button(nav, '이전').press('Space');
    await expect(button(nav, '1페이지')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button(nav, '2페이지')).toBeFocused();

    const last = Number(await numbers.last().textContent());
    await numbers.last().press('Enter');
    await button(nav, (last - 1) + '페이지').press('Space');
    await button(nav, '다음').press('Enter');
    await expect(button(nav, last + '페이지')).toBeFocused();
  }

  await page.goto('/index.html#/components/slider');
  const slides = page.getByRole('region', {name:'프로젝트 안내'});
  const next = button(slides, '다음');
  const previous = button(slides, '이전');
  await next.press('Space');
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(previous).toBeFocused();
  await previous.press('Space');
  await previous.press('Enter');
  await expect(next).toBeFocused();
});

test('The preset follows both date fields through edits, clearing and reset', views, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/date-picker');
  const demo = page.locator('#date-range-presets');
  const start = demo.getByLabel('조회 시작일', {exact:true});
  const end = demo.getByLabel('조회 종료일', {exact:true});
  const week = button(demo, '최근 7일');
  const previous = button(demo, '지난달');
  await press(week, isMobile);
  await expect(start).toHaveValue('2026-02-23');
  await expect(end).toHaveValue('2026-03-01');
  await expect(week).toHaveAttribute('aria-pressed', 'true');
  await start.fill('2026-02-22');
  await start.blur();
  await expect(week).toHaveAttribute('aria-pressed', 'false');
  await press(previous, isMobile);
  await expect(end).toHaveValue('2026-02-28');
  await end.fill('');
  await end.blur();
  await expect(previous).toHaveAttribute('aria-pressed', 'false');
  await press(button(demo, '이번 달'), isMobile);
  await press(button(demo, '기간 초기화'), isMobile);
  await expect(start).toHaveValue('');
  await expect(end).toHaveValue('');
  await expect(demo.locator('button[aria-pressed="true"]')).toHaveCount(0);
  const base = demo.getByLabel('예제 기준일', {exact:true});
  await base.fill('2024-01-10');
  await base.blur();
  await expect(previous).toBeDisabled();
  await expect(demo.getByText(/지난달.*조회 가능 기간.*선택할 수 없습니다/)).toBeVisible();
});

test('Page jumps and the all-tabs list reveal and focus the requested item', views, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/table');
  const nav = page.getByRole('navigation', {name:'검색 결과 페이지'});
  await press(nav.getByRole('button', {name:/바로 이동/}), isMobile);
  const input = nav.getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('57');
  if (isMobile) await button(nav, '이동').tap();
  else await input.press('Enter');
  // The narrow row shows the current page with the total.
  await expect(nav.locator('[aria-current="page"]')).toHaveText(isMobile ? '57 / 100' : '57');
  await expect(nav.locator('[aria-current="page"]')).toBeFocused();
  await expect(page.locator('#pagination-jump .component-helper')).toContainText('561–570');

  await page.goto('/index.html#/components/tabs');
  const demo = page.locator('.site-tabs-overflow');
  const all = button(demo, '전체 탭');
  await all.press('Enter');
  await page.keyboard.press('Escape');
  await expect(all).toBeFocused();
  await press(all, isMobile);
  await press(button(demo, '활동 기록'), isMobile);
  const tab = demo.getByRole('tab', {selected:true});
  await expect(tab).toHaveText('활동 기록');
  await expect(tab).toBeFocused();
  await expect(tab).toBeInViewport({ratio:0.98});
  await expect(demo.getByRole('tabpanel')).toContainText('활동 기록');
});

test('Clearing selects returns focus and bulk selection keeps a filtered list open', views, async ({page}) => {
  await page.goto('/index.html#/components/select');
  const singles = page.locator('#select-clearable');
  for (const [index, name] of ['담당 팀', '검토 팀'].entries()) {
    const input = singles.getByRole('combobox').nth(index);
    await button(singles, '필터 · ' + name + ' 선택 지우기').press('Enter');
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(singles.locator('.component-helper')).toContainText(name + ' ""');
  }
  const demo = page.locator('#select-search-results');
  for (const field of ['여러 팀', '참여 팀']) {
    const label = '일괄 선택 · ' + field;
    const trigger = demo.getByRole('combobox', {name:new RegExp('^' + label + ':')});
    await trigger.press('Enter');
    const input = demo.getByRole('combobox', {name:label + ' 검색', exact:true});
    await input.fill('영');
    await input.press('Tab');
    await page.keyboard.press('Tab');
    await expect(button(demo, '검색 결과 2개 선택')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(input).toHaveValue('영');
    await expect(demo.locator('[role="option"][aria-selected="true"]:visible')).toHaveCount(2);
    await expect(button(demo, '검색 결과 2개 해제')).toBeFocused();
    await input.focus();
    await button(demo, '검색 결과 2개 해제').click();
    await expect(input).toBeFocused();
    await expect(trigger).toHaveAccessibleName(label + ': 개발');
    await input.press('Escape');
    const clear = demo.getByRole('button', {name:/모두 지우기/}).nth(field === '여러 팀' ? 0 : 1);
    await clear.press('Space');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }
});

test('TreeSelect displays the chosen path and keeps a five-level tree within the field popup', views, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/tree-select');
  const demo = page.locator('#tree-select-search');
  await press(demo.getByRole('combobox'), isMobile);
  await demo.getByRole('searchbox').fill('운영팀');
  const matches = demo.getByRole('treeitem', {name:/운영팀/});
  await expect(matches).toHaveCount(2);
  await press(matches.last(), isMobile);
  await expect(demo.getByRole('status').filter({ hasText: '선택한 값' })).toContainText(/branch-ops.*지사.*운영팀.*1회/);
  const narrow = page.locator('#tree-select-long-path').getByRole('combobox', {name:/^좁은 필드/});
  await press(narrow, isMobile);
  const tree = page.locator('#tree-select-long-path .idsTreeSelect-tree:visible');
  await expect(tree.getByText('서비스운영자동화및품질관리팀')).toBeVisible();
  expect(await tree.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(narrow).toBeFocused();
});

test('FileUpload shows the exact limit, rejects excess bytes or count and clears usage on reset', views, async ({page}) => {
  await page.goto('/index.html#/components/file-upload');
  const demo = page.locator('#file-upload-limits');
  const pick = (name, size) => demo.locator('input[type=file]').setInputFiles({
    name, mimeType:'text/plain', buffer:Buffer.alloc(size),
  });
  const usage = demo.locator('.idsFileUpload-usage');
  await pick('A.txt', 400);
  await pick('B.txt', 500);
  await pick('C.txt', 101);
  await expect(demo.getByRole('alert')).toContainText('합계');
  await expect(usage).toContainText('2/3개 · 900 B/1,000 B');
  await pick('C.txt', 100);
  await expect(usage).toContainText('3/3개 · 1,000 B/1,000 B');
  await pick('D.txt', 1);
  await expect(demo.getByRole('alert')).toContainText('개수');
  await expect(usage).toContainText('3/3개 · 1,000 B/1,000 B');
  await button(demo, '폼 초기화').click();
  await expect(usage).toContainText('0/3개 · 0 B/1,000 B');
});

test('a closed booking day stays unselected on a pointer or touch, and the server can close a new day', views, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/date-picker');
  const demo = page.locator('#date-unavailable');
  const status = demo.getByRole('status', {name:'휴무일 예제 확정값'});
  const calendar = button(demo, '달력 열기');
  const day = n => button(demo, '2026년 12월 ' + n + '일');
  await calendar.scrollIntoViewIfNeeded();
  await press(calendar, isMobile);
  for (const n of [24, 31]) {
    await expect(day(n)).toBeDisabled();
    // Send actual input despite aria-disabled to exercise the handler guard.
    if (isMobile) await day(n).tap({force:true});
    else await day(n).click({force:true});
    await expect(day(n)).toBeVisible();
    await expect(status).toContainText('확정값 2026-12-22');
  }
  await press(day(23), isMobile);
  await expect(status).toContainText('확정값 2026-12-23');
  await press(calendar, isMobile);
  await press(day(30), isMobile);
  await button(demo, '예약 요청').click();
  await expect(demo.locator('input[name="meetingDate"]')).toHaveAttribute('aria-invalid','true');
  await press(calendar, isMobile);
  await expect(day(30)).toBeDisabled();
});
