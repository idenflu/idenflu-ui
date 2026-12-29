const { test, expect } = require('@playwright/test');

const sample = '/index.html?layout=sidebar';
const activePanel = page => page.locator('.layout-workspace-panel:not([hidden])');

test('project results keep their applied conditions while the next query is edited', async ({ page }) => {
  await page.goto(sample);
  const panel = activePanel(page);
  const filters = panel.getByRole('search', { name: '프로젝트 필터 검색' });
  const keyword = filters.getByRole('searchbox', { name: '프로젝트명 / ID' });
  const submit = filters.getByRole('button', { name: '검색', exact: true });
  const rows = panel.locator('tbody tr[data-grid-row-id]');
  await keyword.fill('PRJ-00');
  const team = filters.getByRole('combobox', { name: /^담당 팀/ });
  await team.click();
  await team.press('ArrowDown');
  await team.press('Enter');
  await expect(team).toHaveAccessibleName(/프로덕트 디자인/);
  await expect(submit).toBeEnabled();
  await filters.getByRole('combobox', { name: /^프로젝트 상태/ }).click();
  await filters.getByRole('option', { name: '진행 중', exact: true }).click();
  await page.keyboard.press('Escape');
  await keyword.press('Enter');
  await expect(submit).toBeDisabled();
  await expect(submit).toBeEnabled();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('data-grid-row-id', 'PRJ-001');

  // Editing a field must not replace either the results or their applied conditions.
  await team.click();
  await filters.getByRole('option', { name: '플랫폼 개발' }).click();
  const applied = filters.getByRole('group', { name: '적용된 조건' });
  const appliedTeam = applied.getByRole('button', { name: /프로덕트 디자인/ });
  await expect(appliedTeam).toBeVisible();
  await expect(rows.first()).toHaveAttribute('data-grid-row-id', 'PRJ-001');
  await applied.getByRole('button', { name: /진행 중/ }).press('Enter');
  await expect(panel.locator('tr[data-grid-row-id="PRJ-002"]')).toBeVisible();
  await expect(panel.locator('tr[data-grid-row-id="PRJ-003"]')).toHaveCount(0);
  await expect(appliedTeam).toBeVisible();
  await expect(team).toHaveAccessibleName(/플랫폼 개발/);
  await expect(keyword).toHaveValue('PRJ-00');
  await filters.getByRole('button', { name: '초기화', exact: true }).click();
  await expect(keyword).toHaveValue('');
  await expect(appliedTeam).toHaveCount(0);
  await expect(rows).toHaveCount(0);
});

test('member search applies immediately and the last condition can be removed by keyboard', async ({ page }) => {
  await page.goto(sample);
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem', { name: '멤버 관리', exact: true }).click();
  const panel = activePanel(page);
  const keyword = panel.getByRole('searchbox', { name: '멤버 검색' });
  const rows = panel.locator('tbody tr');
  await keyword.fill('minsu@example.com');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('김민수');
  const remove = panel.getByRole('button', { name: /minsu@example\.com/ });
  await remove.press('Enter');
  await expect(keyword).toHaveValue('');
  await expect(rows.nth(1)).toBeVisible();
  await expect(panel.locator('.layout-member-filters:focus-within')).toHaveCount(1);
});

const pendingText = '변경한 조건이 아직 적용되지 않았습니다.';
// The query takes one to three seconds; a paused clock decides when it answers.
const openWithClock = async page => {
  await page.clock.install({ time: new Date('2026-11-04T00:00:00Z') });
  await page.goto(sample);
  await expect(activePanel(page).locator('tr[data-grid-row-id="PRJ-001"]')).toBeVisible();
  await page.clock.pauseAt(new Date('2026-11-04T00:05:00Z'));
};
const projectFilters = page => {
  const panel = activePanel(page);
  const filters = panel.getByRole('search', { name: '프로젝트 필터 검색' });
  const status = filters.getByRole('combobox', { name: /^프로젝트 상태/ });
  return {
    panel, filters, status,
    keyword: filters.getByRole('searchbox', { name: '프로젝트명 / ID' }),
    team: filters.getByRole('combobox', { name: /^담당 팀/ }),
    submit: filters.getByRole('button', { name: '검색', exact: true }),
    reset: filters.getByRole('button', { name: '초기화', exact: true }),
    note: panel.locator('.layout-filter-pending'),
    rows: panel.locator('tbody tr[data-grid-row-id]'),
    applied: filters.getByRole('group', { name: '적용된 조건' }).getByRole('listitem'),
    remove: name => filters.getByRole('button', { name, exact: true }),
    chooseTeam: async (name) => {
      await filters.getByRole('combobox', { name: /^담당 팀/ }).click();
      await filters.getByRole('option', { name, exact: true }).click();
    },
    chooseStatuses: async (...names) => {
      await status.click();
      for (const name of names) await filters.getByRole('option', { name, exact: true }).click();
      await status.press('Escape');
    },
  };
};

for (const input of ['pointer', 'keyboard']) {
  test(`applied conditions removed one after another add up, ${input}`, { tag: '@mobile' }, async ({ page, isMobile }) => {
    await openWithClock(page);
    const { keyword, submit, note, rows, applied, remove, chooseTeam, chooseStatuses } = projectFilters(page);
    const press = target => input === 'keyboard' ? target.press('Enter') : isMobile ? target.tap() : target.click();
    await keyword.fill('PRJ-00');
    await chooseTeam('프로덕트 디자인');
    await chooseStatuses('진행 중');
    await press(submit);
    await page.clock.runFor(3100);
    await expect(applied).toHaveCount(3);
    await expect(rows).toHaveCount(1);
    await keyword.fill('PRJ-003');
    await press(remove('검색어 필터 해제: PRJ-00'));
    await page.clock.runFor(500);
    await press(remove('담당 팀 필터 해제: 프로덕트 디자인'));
    await page.clock.runFor(3100);
    await expect(applied).toHaveCount(1);
    await expect(applied).toContainText('진행 중');
    await expect(keyword).toHaveValue('PRJ-003');
    await expect(note).toHaveText(pendingText);
    await expect.poll(() => rows.evaluateAll(items => items.length > 1 && items.every(row => row.children[2]?.textContent === '진행 중'))).toBe(true);
    const last = remove('프로젝트 상태 필터 해제: 진행 중');
    await expect(last).toBeFocused();
    await press(last);
    await page.clock.runFor(3100);
    await expect(applied).toHaveCount(0);
    await expect(keyword).toBeFocused();
    await expect(rows).toHaveCount(120);
  });
}

test('a reset during a query leaves no condition to come back', async ({ page }) => {
  await openWithClock(page);
  const { keyword, submit, reset, note, rows, applied, remove } = projectFilters(page);
  await keyword.fill('PRJ-00');
  await submit.press('Enter');
  await expect(submit).toBeDisabled();
  await page.clock.runFor(3100);
  await expect(submit).toBeFocused();
  await expect(applied).toHaveCount(1);
  await remove('검색어 필터 해제: PRJ-00').click();
  await reset.click();
  await page.clock.runFor(3100);
  await expect(applied).toHaveCount(0);
  await expect(rows).toHaveCount(0);
  await expect(keyword).toHaveValue('');
  await expect(note).toHaveText('');
});

test('the note appears only while the fields differ from the applied conditions', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await openWithClock(page);
  const { keyword, submit, reset, note, chooseTeam, chooseStatuses } = projectFilters(page);
  await expect(note).toHaveAttribute('role', 'status');
  await expect(note).toHaveText('');
  expect(await note.evaluate(node => node.getBoundingClientRect().height)).toBe(0);
  await keyword.fill('  ');
  await expect(note).toHaveText('');
  await keyword.fill('포털');
  await expect(note).toHaveText(pendingText);
  await keyword.fill('');
  await expect(note).toHaveText('');
  await chooseTeam('플랫폼 개발');
  await expect(note).toHaveText(pendingText);
  await chooseTeam('전체 팀');
  await expect(note).toHaveText('');
  await chooseStatuses('진행 중', '완료');
  await expect(note).toHaveText(pendingText);
  await submit.click();
  await expect(note).toHaveText('');
  // An edit made while the query runs is still unapplied when it answers.
  await keyword.fill('포털');
  await expect(note).toHaveText(pendingText);
  await page.clock.runFor(3100);
  await expect(note).toHaveText(pendingText);
  await keyword.fill('');
  await expect(note).toHaveText('');
  // The same statuses in another order are the same condition.
  await chooseStatuses('진행 중', '진행 중');
  await expect(note).toHaveText('');
  await keyword.fill('포털');
  await reset.click();
  await expect(note).toHaveText('');
});

test('narrow project filters show the selected status by name', { tag: '@mobile' }, async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(sample);
    await page.evaluate(() => document.fonts.ready);
    const { filters, status, team, chooseStatuses } = projectFilters(page);
    const box = locator => locator.evaluate(node => { const { top, height } = node.getBoundingClientRect(); return { top, height }; });
    const tag = filters.getByRole('group', { name: '프로젝트 상태 선택 항목' }).locator(':scope > .idsSelect-tag');
    const label = tag.locator('.idsSelect-tagLabel');
    const fits = () => label.evaluate(node => node.scrollWidth <= node.clientWidth);
    await chooseStatuses('진행 중');
    await expect(tag).toHaveText('진행 중');
    await expect(label).toBeVisible();
    expect(await fits(), `${width}px name`).toBe(true);
    await expect(filters.getByRole('button', { name: /더 보기$/ })).toHaveCount(0);
    await chooseStatuses('검토 중', '완료');
    await expect(tag).toHaveText('진행 중');
    await expect(filters.getByRole('button', { name: /더 보기$/ })).toHaveText('+2개');
    if (width === 390) expect(await fits(), '390px name beside the count').toBe(true);
    await expect(status).toHaveAccessibleName('프로젝트 상태: 진행 중, 검토 중, 완료');
    // Same line and height as the team field.
    const [first, second] = [await box(team), await box(status.locator('..'))];
    expect(Math.abs(first.top - second.top)).toBeLessThanOrEqual(1);
    expect(Math.abs(first.height - second.height)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await filters.getByRole('button', { name: '프로젝트 상태 모두 지우기', exact: true }).click();
    await expect(tag).toHaveCount(0);
  }
});
