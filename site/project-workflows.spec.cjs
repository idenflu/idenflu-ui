// Business workflow patterns: project list (#121), detail editing (#122),
// master-detail (#123) and bulk actions (#124).
const { test, expect } = require('@playwright/test');

/** Fails the test on uncaught errors, such as a late response updating a closed screen. */
function collectPageErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  return errors;
}

async function openExample(page, route) {
  await page.goto(`/index.html#/patterns/${route}`);
  const example = page.locator(`#${route}-example`);
  await expect(example).toBeVisible();
  // Light and dark projects load the page in their own theme.
  await expect(page.locator('html')).toHaveAttribute('data-theme', test.info().project.use.colorScheme ?? 'light');
  return example;
}

async function choose(page, combobox, name) {
  await combobox.click();
  await page.getByRole('option', { name, exact: true }).click();
}

async function expectNoPageOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

function projectList(example) {
  const bar = example.getByRole('search', { name: '프로젝트 조회', exact: true });
  const grid = example.getByRole('group', { name: '프로젝트 목록', exact: true });
  return {
    bar, grid,
    keyword: bar.getByRole('searchbox', { name: '검색어', exact: true }),
    team: bar.getByRole('combobox', { name: /^담당 팀/ }),
    applied: bar.getByRole('group', { name: '적용한 조건', exact: true }),
    settings: example.getByText(/^예제 .+ 및 조회 상태$/),
    state: example.getByRole('group', { name: '목록 상태', exact: true }),
    summary: example.getByRole('group', { name: '결과 요약', exact: true }),
    notice: example.getByRole('status').filter({ hasText: '아직 적용하지 않았습니다' }),
    status: grid.getByRole('status').first(),
    outcome: example.getByRole('combobox', { name: /^다음 응답/ }),
    log: example.getByRole('list', { name: '요청 기록', exact: true }).getByRole('listitem'),
  };
}

test('project list keeps the applied query until a new search opens its first page', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'project-list');
  const { grid, keyword, team, applied, state, status, settings, summary, notice } = projectList(example);
  await expect(status).toHaveText('1–5 / 14개 항목');
  await expect(summary).toHaveText('전체 · 기본 순서 · 1페이지');
  await expect(notice).toHaveCount(0);

  // The notice stays on screen while the settings are folded, and goes when the value is restored.
  await expect(state).toBeHidden();
  await keyword.fill('결제');
  await expect(notice).toBeVisible();
  await expect(summary).toHaveText('전체 · 기본 순서 · 1페이지');
  await keyword.fill('');
  await expect(notice).toHaveCount(0);
  await settings.focus();
  await page.keyboard.press('Enter');
  await expect(state).toBeVisible();

  await choose(page, team, '플랫폼 개발');
  await expect(state).toContainText('담당 팀 플랫폼 개발 · 아직 적용하지 않음');
  await expect(status).toHaveText('1–5 / 14개 항목');
  await keyword.press('Enter');
  await expect(status).toHaveText('1–5 / 6개 항목');
  await expect(applied).toContainText('담당 팀 · 플랫폼 개발');
  await expect(summary).toHaveText('담당 팀 플랫폼 개발 · 기본 순서 · 1페이지');

  const pageTwo = grid.getByRole('button', { name: '2페이지', exact: true });
  await pageTwo.focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('6–6 / 6개 항목');

  // Editing a field changes neither the result, the page nor the applied conditions.
  await keyword.fill('결제');
  await expect(state).toContainText('검색어 결제 · 담당 팀 플랫폼 개발 · 아직 적용하지 않음');
  await expect(status).toHaveText('6–6 / 6개 항목');
  await expect(pageTwo).toHaveAttribute('aria-current', 'page');
  await expect(applied).not.toContainText('검색어');
  await expect(summary).toHaveText('담당 팀 플랫폼 개발 · 기본 순서 · 2페이지');
  await expect(notice).toBeVisible();

  // Running the query applies the new conditions on the first page.
  await keyword.press('Enter');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await expect(applied).toContainText('검색어 · 결제');
  await expect(applied).toContainText('담당 팀 · 플랫폼 개발');
  await expect(state).toContainText('1페이지');
  await expect(state).not.toContainText('아직 적용하지 않음');
  await expect(notice).toHaveCount(0);
  await expect(summary).toHaveText('검색어 결제 · 담당 팀 플랫폼 개발 · 기본 순서 · 1페이지');
  await expect(grid.getByRole('row').filter({ hasText: '결제 흐름 개선' })).toHaveCount(1);
  await expectNoPageOverflow(page);
  expect(errors).toEqual([]);
});

test('project list sort and paging keep the filter, and resetting an empty result restores the list and search focus', { tag: '@mobile' }, async ({ page }) => {
  const example = await openExample(page, 'project-list');
  const { bar, grid, keyword, team, applied, status, summary, log } = projectList(example);
  await choose(page, team, '플랫폼 개발');
  await bar.getByRole('button', { name: '조회', exact: true }).click();
  await expect(status).toHaveText('1–5 / 6개 항목');

  const due = grid.getByRole('columnheader', { name: /^마감일/ });
  await grid.getByRole('button', { name: '마감일', exact: true }).click();
  await expect(due).toHaveAttribute('aria-sort', 'ascending');
  await expect(grid.locator('tbody tr').first()).toContainText('API 콘솔');
  await expect(summary).toHaveText('담당 팀 플랫폼 개발 · 마감일 오름차순 · 1페이지');
  await grid.getByRole('button', { name: '다음', exact: true }).click();
  await expect(status).toHaveText('6–6 / 6개 항목');
  await expect(grid.locator('tbody tr').first()).toContainText('운영 대시보드');
  await expect(applied).toContainText('담당 팀 · 플랫폼 개발');

  await keyword.fill('없는 프로젝트');
  await keyword.press('Enter');
  // The one grid of the screen tells no match from no project, although the server filtered the rows.
  await expect(grid).toHaveCount(1);
  await expect(grid).toContainText('검색 결과가 없습니다.');
  await expect(grid).not.toContainText('등록된 프로젝트가 없습니다.');
  await expect(example.getByRole('status').filter({ hasText: '검색 결과가 없습니다.' })).toHaveCount(1);
  // There are no rows to sort or page, so only the conditions are named.
  await expect(summary).toHaveText('검색어 없는 프로젝트 · 담당 팀 플랫폼 개발');
  const requests = await log.count();
  await grid.getByRole('button', { name: '조건 초기화', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(keyword).toBeFocused();
  await expect(keyword).toHaveValue('');
  await expect(log).toHaveCount(requests + 1);
  await expect(team).toHaveAccessibleName(/전체 팀/);
  await expect(status).toHaveText('1–5 / 14개 항목');
  await expect(applied).toHaveCount(0);
  // The sort is a view preference and survives the reset.
  await expect(due).toHaveAttribute('aria-sort', 'ascending');
  await expectNoPageOverflow(page);
});

test('project list retries a failed query with the same conditions and ignores a late earlier response', { tag: '@mobile' }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'project-list');
  const { bar, grid, keyword, applied, status, outcome, log, settings, summary } = projectList(example);

  await expect(outcome).toBeHidden();
  await settings.click();
  await choose(page, outcome, '실패');
  await keyword.fill('포털');
  await keyword.press('Enter');
  await expect(grid).toContainText('프로젝트를 조회하지 못했습니다. 같은 조건으로 다시 시도하세요.');
  await expect(log.first()).toHaveText('요청 1 · 검색어 포털 — 실패');
  await expect(summary).toHaveText('조회 실패 · 검색어 포털');
  await expect(grid).toContainText('이전 조회 14개 항목');
  await expect(applied).toContainText('검색어 · 포털');
  // The example control applies to one request only.
  await expect(outcome).toHaveAccessibleName(/정상/);
  const retry = grid.getByRole('button', { name: '다시 시도', exact: true });
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await expect(summary).toHaveText('검색어 포털 · 기본 순서 · 1페이지');
  await expect(log.first()).toHaveText('요청 2 · 검색어 포털 — 결과에 반영');
  await expect(grid.getByRole('row').filter({ hasText: '파트너 포털' })).toHaveCount(1);
  // The retry button disappeared while loading; focus continues in the table area.
  await expect(grid.getByRole('region', { name: '프로젝트 목록 표', exact: true })).toBeFocused();

  // A slow request followed by a newer one: the newer result stays after the slow one answers.
  await choose(page, outcome, '느린 응답');
  await keyword.fill('결제');
  await keyword.press('Enter');
  await expect(summary).toHaveText('조회 중 · 검색어 결제');
  await expect(grid).toContainText('이전 조회 1개 항목');
  await keyword.fill('접근성');
  await keyword.press('Enter');
  await expect(log.first()).toHaveText('요청 4 · 검색어 접근성 — 결과에 반영');
  await expect(log.nth(1)).toHaveText('요청 3 · 검색어 결제 — 늦게 도착해 무시');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await expect(grid.getByRole('row').filter({ hasText: '접근성 점검' })).toHaveCount(1);
  await expect(grid.getByRole('row').filter({ hasText: '결제 흐름 개선' })).toHaveCount(0);
  await expect(applied).toContainText('검색어 · 접근성');

  // No registered project is told apart from no match and offers its own next step.
  await choose(page, outcome, '등록된 프로젝트 없음');
  await bar.getByRole('button', { name: '초기화', exact: true }).click();
  await expect(grid).toContainText('등록된 프로젝트가 없습니다.');
  await expect(example.getByRole('status').filter({ hasText: '등록된 프로젝트가 없습니다.' })).toHaveCount(1);
  await expect(grid.getByRole('button', { name: '조건 초기화', exact: true })).toHaveCount(0);
  await grid.getByRole('button', { name: '다시 조회', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('1–5 / 14개 항목');
  await expect(grid).toBeFocused();
  expect(errors).toEqual([]);
});

test('project list shows its first page of rows on opening, with the fields and actions on one line', { tag: '@theme' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const example = await openExample(page, 'project-list');
  const { bar, grid, keyword } = projectList(example);
  const rows = grid.locator('tbody tr[data-grid-row-id]');
  await expect(rows).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  const controls = [keyword, bar.getByRole('textbox', { name: /^마감일 끝/ }), bar.getByRole('button', { name: '조회', exact: true })];
  const centers = [];
  for (const control of controls) {
    const box = await control.boundingBox();
    centers.push(box.y + box.height / 2);
  }
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(2);

  const name = rows.first().getByText('디자인 시스템 v2', { exact: true });
  await expect(name).toHaveCSS('font-weight', '500');
  await expect(rows.first().getByText('PRJ-001', { exact: true })).toHaveCSS('font-size', '12px');
});

test('project list stacks its fields, folds the guide and still shows the first row at 390px', { tag: '@theme' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const example = await openExample(page, 'project-list');
  const { bar, grid, keyword, team, notice, settings, summary, state } = projectList(example);
  const search = bar.getByRole('button', { name: '조회', exact: true });
  const guide = example.getByText(/^담당 팀에서 플랫폼 개발을 조회한 뒤/);
  await expect(guide).toBeHidden();
  await page.evaluate(() => document.fonts.ready);
  // The columns scroll sideways, so the row is measured by height and only its first cell in full.
  const firstRow = grid.locator('tbody tr[data-grid-row-id]').first();
  await expect(firstRow.locator('td').first()).toBeInViewport({ ratio: 1 });
  const rowBox = await firstRow.boundingBox();
  expect(rowBox.y).toBeGreaterThanOrEqual(0);
  expect(rowBox.y + rowBox.height).toBeLessThanOrEqual(844);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // The default summary shares the line of the list title.
  const [title, line] = [await grid.getByText('프로젝트 목록', { exact: true }).first().boundingBox(), await summary.boundingBox()];
  expect(Math.abs(title.y + title.height / 2 - line.y - line.height / 2)).toBeLessThanOrEqual(4);
  // One fold holds the guide, the settings and the state.
  await expect(example.locator('summary')).toHaveCount(1);
  await settings.click();
  await expect(guide).toBeVisible();
  await expect(state).toBeVisible();

  const boxes = [];
  for (const control of [keyword, team, bar.getByRole('textbox', { name: /^마감일 시작/ }), search]) boxes.push(await control.boundingBox());
  for (let index = 1; index < boxes.length; index++) expect(boxes[index].y).toBeGreaterThanOrEqual(boxes[index - 1].y + boxes[index - 1].height);
  await keyword.fill('결제');
  await expect(notice).toBeVisible();
  await expectNoPageOverflow(page);
});

function projectDetail(page, example) {
  const grid = example.getByRole('group', { name: '프로젝트 검색 결과', exact: true });
  return {
    grid,
    opener: name => grid.getByRole('button', { name, exact: true }),
    row: name => grid.getByRole('row').filter({ hasText: name }),
    drawer: name => page.getByRole('dialog', { name, exact: true }),
  };
}

test('cancelling a detail edit keeps saved values and returns to the opened row with the list state', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'project-detail');
  const { grid, opener, row, drawer: dialog } = projectDetail(page, example);
  const due = grid.getByRole('columnheader', { name: /^마감일/ });
  const pageTwo = grid.getByRole('button', { name: '2페이지', exact: true });
  await grid.getByRole('button', { name: '마감일', exact: true }).click();
  await expect(due).toHaveAttribute('aria-sort', 'ascending');
  await pageTwo.click();
  await expect(pageTwo).toHaveAttribute('aria-current', 'page');

  const partner = opener('파트너 포털');
  await partner.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  await partner.focus();
  await page.keyboard.press('Enter');
  const drawer = dialog('파트너 포털');
  await expect(drawer).toBeVisible();
  const edit = drawer.getByRole('button', { name: '수정', exact: true });
  await expect(edit).toBeFocused();
  await page.keyboard.press('Enter');
  const owner = drawer.getByRole('textbox', { name: /^담당자/ });
  await expect(owner).toBeFocused();
  await expect(owner).toBeEditable();
  await owner.fill('김하늘');
  await drawer.getByRole('button', { name: '취소', exact: true }).click();
  await expect(drawer.getByText('박지훈', { exact: true })).toBeVisible();
  await expect(edit).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(partner).toBeFocused();
  await expect(pageTwo).toHaveAttribute('aria-current', 'page');
  await expect(due).toHaveAttribute('aria-sort', 'ascending');
  await expect(row('파트너 포털')).toContainText('박지훈');
  await expect(grid.getByText('김하늘')).toHaveCount(0);
  expect(Math.abs(await page.evaluate(() => window.scrollY) - scrollY)).toBeLessThanOrEqual(1);
  await expectNoPageOverflow(page);
  expect(errors).toEqual([]);
});

test('the owner search opens empty on request, recovers from no result and saves the chosen member', async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'project-detail');
  const { opener, row, drawer: dialog } = projectDetail(page, example);
  await opener('파트너 포털').click();
  const drawer = dialog('파트너 포털');
  await drawer.getByRole('button', { name: '수정', exact: true }).click();
  const owner = drawer.getByRole('textbox', { name: /^담당자/ });
  const find = drawer.getByRole('button', { name: '사내 담당자 찾기', exact: true });
  const search = drawer.getByRole('combobox', { name: '사내 담당자 검색', exact: true });
  await expect(search).toHaveCount(0);
  await find.focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');

  // No result leaves the draft alone. Escape closes the list only.
  await search.fill('없는 사람');
  await expect(page.getByRole('status').filter({ hasText: '검색 결과가 없습니다.' })).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  await expect(drawer).toBeVisible();
  await expect(owner).toHaveValue('박지훈');
  await drawer.getByRole('button', { name: '선택 없이 닫기', exact: true }).click();
  await expect(search).toHaveCount(0);
  await expect(find).toBeFocused();

  // A team name narrows the members, and the keyboard chooses one.
  await find.click();
  await search.fill('플랫폼');
  await expect(page.getByRole('option')).toHaveCount(3);
  await search.fill('한도윤');
  await page.keyboard.press('Enter');
  await expect(search).toHaveCount(0);
  await expect(owner).toHaveValue('한도윤');
  await expect(owner).toBeFocused();
  await expect(row('파트너 포털')).toContainText('박지훈');

  // Cancelling drops the chosen member.
  await drawer.getByRole('button', { name: '취소', exact: true }).click();
  await expect(drawer.getByText('박지훈', { exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: '수정', exact: true }).click();
  await expect(owner).toHaveValue('박지훈');

  // Search text left in the open search is not saved as the owner.
  await find.click();
  await search.fill('한도');
  await drawer.getByRole('button', { name: '저장', exact: true }).click();
  await expect(drawer).toBeHidden();
  await expect(row('파트너 포털')).toContainText('박지훈');

  await opener('파트너 포털').click();
  await drawer.getByRole('button', { name: '수정', exact: true }).click();
  await find.click();
  await search.fill('한도윤');
  await page.getByRole('option', { name: '한도윤 · 플랫폼 개발', exact: true }).click();
  await drawer.getByRole('button', { name: '저장', exact: true }).click();
  await expect(drawer).toBeHidden();
  await expect(opener('파트너 포털')).toBeFocused();
  await expect(row('파트너 포털')).toContainText('한도윤');
  expect(errors).toEqual([]);
});

test('a failed detail save keeps the draft and a retry updates only that row', { tag: '@mobile' }, async ({ page }) => {
  const example = await openExample(page, 'project-detail');
  const { grid, opener, row, drawer: dialog } = projectDetail(page, example);
  const failNext = example.getByRole('checkbox', { name: '다음 저장 1회 실패', exact: true });
  await failNext.check();

  await opener('디자인 시스템 v2').click();
  const drawer = dialog('디자인 시스템 v2');
  await drawer.getByRole('button', { name: '수정', exact: true }).click();
  const owner = drawer.getByRole('textbox', { name: /^담당자/ });
  await owner.fill('김하늘');
  await drawer.getByRole('button', { name: '저장', exact: true }).click();
  await expect(drawer.getByRole('alert')).toContainText('저장하지 못했습니다.');
  await expect(owner).toHaveValue('김하늘');
  await expect(row('디자인 시스템 v2')).toContainText('김민수');

  const retry = drawer.getByRole('button', { name: '다시 저장', exact: true });
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeHidden();
  await expect(opener('디자인 시스템 v2')).toBeFocused();
  await expect(example.getByText('디자인 시스템 v2의 변경 내용을 저장했습니다.', { exact: true })).toBeVisible();
  await expect(row('디자인 시스템 v2')).toContainText('김하늘');
  await expect(grid.getByRole('row').filter({ hasText: '김하늘' })).toHaveCount(1);
  await expect(row('모바일 앱 온보딩')).toContainText('이서연');
  await expect(failNext).not.toBeChecked();
});

test('a saved row that leaves the filter is announced and focus moves to the next row or the list heading', { tag: '@mobile' }, async ({ page }) => {
  const example = await openExample(page, 'project-detail');
  const { grid, opener, row, drawer: dialog } = projectDetail(page, example);
  const filter = grid.getByRole('combobox', { name: /^상태 필터/ });
  await choose(page, filter, '진행 중');
  await expect(opener('파트너 포털')).toBeVisible();

  const saveStatus = async (name, status) => {
    await opener(name).click();
    const drawer = dialog(name);
    await drawer.getByRole('button', { name: '수정', exact: true }).click();
    await choose(page, drawer.getByRole('combobox', { name: /^상태/ }), status);
    await drawer.getByRole('button', { name: '저장', exact: true }).click();
    await expect(drawer).toBeHidden();
  };

  await saveStatus('파트너 포털', '완료');
  await expect(example.getByText('파트너 포털의 변경 내용을 저장했습니다. 현재 조건에 맞지 않아 목록에서 제외했습니다.', { exact: true })).toBeVisible();
  await expect(opener('파트너 포털')).toHaveCount(0);
  await expect(opener('파일 공유 개선')).toBeFocused();

  // The only remaining row leaves the result: focus goes to the list heading.
  await grid.getByRole('searchbox', { name: '프로젝트 검색', exact: true }).fill('운영');
  await saveStatus('운영 대시보드', '검토 중');
  await expect(example.getByRole('heading', { name: '프로젝트 목록', exact: true })).toBeFocused();
  await expect(example.getByText('운영 대시보드의 변경 내용을 저장했습니다. 현재 조건에 맞지 않아 목록에서 제외했습니다.', { exact: true })).toBeVisible();

  // The saved values stay on their own rows.
  await grid.getByRole('searchbox', { name: '프로젝트 검색', exact: true }).fill('');
  await choose(page, filter, '전체 상태');
  await expect(row('파트너 포털')).toContainText('완료');
  await choose(page, filter, '검토 중');
  await expect(row('운영 대시보드')).toBeVisible();
});

function masterDetail(example) {
  const list = example.getByRole('group', { name: '프로젝트 목록', exact: true });
  const detail = example.getByRole('region', { name: '프로젝트 상세', exact: true });
  return {
    list, detail,
    item: (name, id) => list.getByRole('button', { name: `${name} ${id}` }),
    title: detail.getByRole('heading', { level: 3 }),
    outcome: example.getByRole('combobox', { name: /^다음 상세 응답/ }),
    layout: example.getByRole('group', { name: '배치', exact: true }),
    handle: example.getByRole('separator', { name: '목록 너비', exact: true }),
    log: example.getByRole('list', { name: '상세 요청 기록', exact: true }).getByRole('listitem'),
  };
}

test('master-detail keeps the latest selection when an earlier detail answers late', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'master-detail');
  const { detail, item, title, outcome, log } = masterDetail(example);
  await expect(detail).toContainText('목록에서 프로젝트를 선택하면 상세 정보가 여기에 표시됩니다.');
  await expect(title).toHaveCount(0);

  const first = item('디자인 시스템 v2', 'PRJ-001');
  const second = item('파트너 포털', 'PRJ-003');
  await choose(page, outcome, '느린 응답');
  await first.click();
  await expect(first).toHaveAttribute('aria-current', 'true');
  await expect(title).toHaveText('디자인 시스템 v2');
  await second.focus();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-current', 'true');
  await expect(first).toHaveAttribute('aria-current', 'false');
  await expect(title).toHaveText('파트너 포털');
  await expect(detail).toContainText('파트너가 계약과 요청을 한곳에서 확인하고');
  await expect(log.first()).toHaveText('요청 2 · 파트너 포털 — 상세에 반영');
  await expect(log.nth(1)).toHaveText('요청 1 · 디자인 시스템 v2 — 늦게 도착해 무시');
  await expect(title).toHaveText('파트너 포털');
  await expect(detail).not.toContainText('공통 컴포넌트의 사용 규칙');
  await expectNoPageOverflow(page);
  expect(errors).toEqual([]);
});

test('master-detail recovers a failed detail by retrying it or choosing another row, and filtering clears a hidden selection', { tag: '@mobile' }, async ({ page }) => {
  const example = await openExample(page, 'master-detail');
  const { detail, item, title, outcome } = masterDetail(example);

  await choose(page, outcome, '실패');
  await item('모바일 앱 온보딩', 'PRJ-002').click();
  await expect(detail).toContainText('모바일 앱 온보딩 상세 정보를 불러오지 못했습니다.');
  await expect(title).toHaveText('모바일 앱 온보딩');
  const retry = detail.getByRole('button', { name: '다시 시도', exact: true });
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(detail).toContainText('새 사용자가 주요 기능을 이해하고');
  await expect(title).toBeFocused();

  await choose(page, outcome, '실패');
  await item('접근성 점검', 'PRJ-007').click();
  await expect(detail.getByRole('button', { name: '다시 시도', exact: true })).toBeVisible();
  await item('파일 공유 개선', 'PRJ-006').click();
  await expect(title).toHaveText('파일 공유 개선');
  await expect(detail).toContainText('파일을 공유하고 변경 이력을');
  await expect(detail.getByRole('button', { name: '다시 시도', exact: true })).toHaveCount(0);

  const search = example.getByRole('searchbox', { name: '프로젝트 검색', exact: true });
  await search.fill('브랜드');
  await expect(item('파일 공유 개선', 'PRJ-006')).toHaveCount(0);
  await expect(title).toHaveCount(0);
  await expect(detail).toContainText('목록에서 프로젝트를 선택하면 상세 정보가 여기에 표시됩니다.');
  await search.fill('');
  await expect(item('파일 공유 개선', 'PRJ-006')).toHaveAttribute('aria-current', 'false');
});

test('master-detail switches layouts without losing the selection and resizes the split by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const example = await openExample(page, 'master-detail');
  const { list, detail, item, title, layout, handle } = masterDetail(example);
  const split = layout.getByRole('button', { name: '좌우 분할', exact: true });
  const stacked = layout.getByRole('button', { name: '상하 배치', exact: true });
  await expect(split).toHaveAttribute('aria-pressed', 'true');
  await item('파트너 포털', 'PRJ-003').click();
  await expect(detail).toContainText('파트너가 계약과 요청을');

  const listBox = await list.boundingBox(), detailBox = await detail.boundingBox();
  expect(listBox.x + listBox.width).toBeLessThanOrEqual(detailBox.x);
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '45');
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '65');
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '25');
  await page.keyboard.press('Enter');
  await expect(handle).toHaveAttribute('aria-valuenow', '40');
  await page.keyboard.press('ArrowRight');

  await stacked.click();
  await expect(stacked).toHaveAttribute('aria-pressed', 'true');
  await expect(handle).toHaveCount(0);
  await expect(item('파트너 포털', 'PRJ-003')).toHaveAttribute('aria-current', 'true');
  await expect(title).toHaveText('파트너 포털');
  const top = await list.boundingBox(), bottom = await detail.boundingBox();
  expect(top.y + top.height).toBeLessThanOrEqual(bottom.y);
  // The list comes first in the document, so Tab reaches it before the detail.
  expect(await list.evaluate((node, other) => Boolean(node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING), await detail.elementHandle())).toBe(true);

  await split.click();
  await expect(handle).toHaveAttribute('aria-valuenow', '45');
  await expect(item('파트너 포털', 'PRJ-003')).toHaveAttribute('aria-current', 'true');

  // Below 600px the area stacks and returns to the chosen split when it is wide again.
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(stacked).toHaveAttribute('aria-pressed', 'true');
  await expect(split).toBeDisabled();
  await expect(handle).toHaveCount(0);
  await expect(title).toHaveText('파트너 포털');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(split).toHaveAttribute('aria-pressed', 'true');
  await expect(handle).toBeVisible();
});

test('master-detail starts stacked on a narrow screen with no resize handle', { tag: '@mobile' }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const example = await openExample(page, 'master-detail');
  const { list, detail, item, title, layout, handle } = masterDetail(example);
  await expect(layout).toBeVisible();
  await expect(layout.getByRole('button', { name: '상하 배치', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(layout.getByRole('button', { name: '좌우 분할', exact: true })).toBeDisabled();
  await expect(handle).toHaveCount(0);

  const partner = item('파트너 포털', 'PRJ-003');
  // Items keep a readable width instead of wrapping one character per line.
  expect((await partner.boundingBox()).width).toBeGreaterThanOrEqual(200);
  await partner.focus();
  await page.keyboard.press('Enter');
  await expect(partner).toHaveAttribute('aria-current', 'true');
  await expect(title).toHaveText('파트너 포털');
  await expect(detail).toContainText('파트너가 계약과 요청을');
  const top = await list.boundingBox(), bottom = await detail.boundingBox();
  expect(top.y + top.height).toBeLessThanOrEqual(bottom.y);
  await expectNoPageOverflow(page);
});

function bulkActions(page, example) {
  const grid = example.getByRole('group', { name: '프로젝트 목록', exact: true });
  return {
    grid,
    check: name => grid.getByRole('checkbox', { name: `${name} 선택`, exact: true }),
    row: name => grid.getByRole('row').filter({ hasText: name }),
    search: grid.getByRole('searchbox', { name: '프로젝트 검색', exact: true }),
    openConfirm: () => grid.getByRole('button', { name: '상태 변경', exact: true }).click(),
    dialog: page.getByRole('dialog', { name: '상태 일괄 변경', exact: true }),
  };
}

test('bulk change confirms the selection across pages and searches, and cancelling changes nothing', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'bulk-actions');
  const { grid, check, row, search, openConfirm, dialog } = bulkActions(page, example);
  await check('디자인 시스템 v2').check();
  await check('파트너 포털').check();
  await grid.getByRole('button', { name: '2페이지', exact: true }).click();
  await check('파일 공유 개선').check();
  // The search hides every selected row; they stay selected and are still the targets.
  await search.fill('운영');
  await expect(grid).toContainText('3개 선택됨');

  await openConfirm();
  await expect(dialog).toBeVisible();
  const targets = dialog.getByRole('list', { name: '처리 대상', exact: true }).getByRole('listitem');
  await expect(dialog).toContainText('선택한 3건 중 3건을 ‘완료’(으)로 변경합니다.');
  await expect(targets).toHaveText([/^디자인 시스템 v2 \(PRJ-001\)/, /^파트너 포털 \(PRJ-003\)/, /^파일 공유 개선 \(PRJ-006\)/]);
  await choose(page, dialog.getByRole('combobox', { name: /^변경할 상태/ }), '진행 중');
  await expect(dialog).toContainText('선택한 3건 중 0건을 ‘진행 중’(으)로 변경합니다.');
  await expect(dialog.getByRole('list', { name: '제외 대상', exact: true }).getByRole('listitem')).toHaveCount(3);
  await expect(dialog.getByRole('button', { name: '0건 변경', exact: true })).toBeDisabled();
  await choose(page, dialog.getByRole('combobox', { name: /^변경할 상태/ }), '완료');
  await expect(dialog.getByRole('button', { name: '3건 변경', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: '취소', exact: true }).click();
  await expect(dialog).toBeHidden();

  await search.fill('');
  await expect(grid).toContainText('3개 선택됨');
  await grid.getByRole('button', { name: '1페이지', exact: true }).click();
  await expect(row('디자인 시스템 v2')).toContainText('진행 중');
  await expect(row('파트너 포털')).toContainText('진행 중');

  // The header checkbox covers the page; the scope action covers the whole result.
  await grid.getByRole('button', { name: '선택 해제', exact: true }).click();
  await grid.getByRole('checkbox', { name: '현재 페이지 전체 선택', exact: true }).check();
  await expect(grid).toContainText('현재 페이지 5건 선택됨');
  await grid.getByRole('button', { name: '검색 결과 전체 12건 선택', exact: true }).click();
  await expect(grid).toContainText('검색 결과 전체 12건 선택됨');
  await openConfirm();
  await expect(dialog).toContainText('선택한 12건 중 11건을 ‘완료’(으)로 변경합니다.');
  await expect(dialog.getByRole('list', { name: '제외 대상', exact: true }).getByRole('listitem')).toHaveText([/^고객 피드백 분석 \(PRJ-005\)/]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expectNoPageOverflow(page);
  expect(errors).toEqual([]);
});

test('bulk change keeps partial successes and retries only the failed item', { tag: '@mobile' }, async ({ page }) => {
  const errors = collectPageErrors(page);
  const example = await openExample(page, 'bulk-actions');
  const { grid, check, row, openConfirm, dialog } = bulkActions(page, example);
  await example.getByRole('checkbox', { name: '다음 처리에서 첫 대상 1건 실패', exact: true }).check();
  for (const name of ['디자인 시스템 v2', '모바일 앱 온보딩', '파트너 포털']) await check(name).check();
  await openConfirm();
  await expect(dialog).toContainText('선택한 3건 중 3건을 ‘완료’(으)로 변경합니다.');
  const confirm = dialog.getByRole('button', { name: '3건 변경', exact: true });
  await confirm.focus();
  await page.keyboard.press('Enter');
  // A running change cannot be sent twice or dismissed.
  await expect(confirm).toBeDisabled();
  await expect(dialog.getByRole('button', { name: '취소', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeHidden();

  const result = example.getByRole('region', { name: '처리 결과', exact: true });
  await expect(result.getByRole('heading', { name: '처리 결과', exact: true })).toBeFocused();
  await expect(result).toContainText('성공 2건 · 실패 1건');
  await expect(result).toContainText('남은 선택 1건');
  await expect(result).toContainText('요청 1에 보낸 항목: PRJ-001, PRJ-002, PRJ-003');
  await expect(result.getByRole('region', { name: '실패한 항목', exact: true })).toContainText('디자인 시스템 v2 (PRJ-001)');
  await expect(result.getByRole('region', { name: '실패한 항목', exact: true })).toContainText('다른 사용자가 먼저 수정했습니다.');
  await expect(example.getByText('처리를 마쳤습니다. 성공 2건, 실패 1건. 남은 선택 1건.', { exact: true })).toBeAttached();
  await expect(row('모바일 앱 온보딩')).toContainText('완료');
  await expect(row('파트너 포털')).toContainText('완료');
  await expect(row('디자인 시스템 v2')).toContainText('진행 중');
  await expect(check('디자인 시스템 v2')).toBeChecked();
  await expect(check('모바일 앱 온보딩')).not.toBeChecked();
  await expect(grid).toContainText('1개 선택됨');

  const retry = result.getByRole('button', { name: '실패한 1건 다시 처리', exact: true });
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(result).toContainText('요청 2에 보낸 항목: PRJ-001');
  await expect(result).toContainText('성공 1건 · 실패 0건');
  await expect(result).toContainText('남은 선택 0건');
  await expect(result.getByRole('heading', { name: '처리 결과', exact: true })).toBeFocused();
  await expect(example.getByText('처리를 마쳤습니다. 성공 1건, 실패 0건. 남은 선택 0건.', { exact: true })).toBeAttached();
  await expect(row('디자인 시스템 v2')).toContainText('완료');
  await expect(row('모바일 앱 온보딩')).toContainText('완료');

  await result.getByRole('button', { name: '선택 해제하고 목록으로', exact: true }).click();
  await expect(result).toHaveCount(0);
  await expect(grid).toBeFocused();
  expect(errors).toEqual([]);
});
