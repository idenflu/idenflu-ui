const { test, expect } = require('@playwright/test');

const route = '/index.html#/components/gantt-chart';
// Charts with parents are a treegrid.
const chart = (page, name) => page.locator(`:is([role="grid"], [role="treegrid"])[aria-label="${name}"]`);
// Rows also name other tasks in their issues, so the title decides.
const row = (grid, name) => grid.getByRole('row').filter({ has: grid.page().locator('.idsGanttChart-title', { hasText: name }) });

test('the document introduces the experiment and its charts fit the page', { tag: ['@mobile', '@theme'] }, async ({ page }, testInfo) => {
  await page.goto(route);
  await expect(page.getByText('실험 단계의 간트 차트', { exact: true })).toBeVisible();
  for (const [section, name] of [['project', '재고 조회 시스템 구축 일정'], ['editing', '배관 교체 일정'], ['issues', '포장 교체 일정'], ['hierarchy', '채용 설명회 준비 일정'], ['status', '창고 정비 일정'], ['name-width', '상반기 교육 일정'], ['baseline', '포장 설비 교체 일정'], ['calendar', '정기 감사 일정'], ['virtual', '소방 점검 일정'], ['selection', '3호기 정비 일정'], ['range', '5월 운송 업무 일정'], ['dates', '문서 시스템 전환 일정']]) {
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

test('the first example shows its conflict in one view and dragging the bar settles it', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto(route);
  const demo = page.locator('#gantt-chart-project'), grid = chart(page, '재고 조회 시스템 구축 일정'), design = row(grid, '재고 조회 화면 설계');
  const scroller = demo.locator('.idsGanttChart-scroll');
  await expect(design).toContainText('선행 작업이 끝나기 전에 시작(3일 빠름): 입고·출고 업무 흐름 정리');
  expect(await scroller.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await design.scrollIntoViewIfNeeded();
  const handle = design.locator('[data-part="move"]'), box = await handle.boundingBox();
  const days = await demo.locator('.idsGanttChart-tick').first().evaluate(node => node.getBoundingClientRect().width / 7);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 3 * days, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(design).toContainText('1월 16일 ~ 1월 24일');
  await expect(design).not.toContainText('끝나기 전에 시작');
  // The next task now starts too early instead.
  await expect(row(grid, '재고 조회 화면 개발')).toContainText('선행 작업이 끝나기 전에 시작(3일 빠름)');
});

test('the editing example refuses early dates and takes back the last change', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-editing'), grid = chart(page, '배관 교체 일정'), removal = row(grid, '기존 배관 철거');
  await expect(row(grid, '공사 계약').getByRole('button')).toHaveCount(0);
  await removal.focus();
  await removal.press('F2');
  const dialog = page.getByRole('dialog', { name: '일정 수정' });
  const start = dialog.getByRole('textbox', { name: '시작일' });
  await start.fill('2027-05-06');
  await start.press('Enter');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog.getByRole('alert')).toContainText('5월 10일부터');
  await start.fill('2027-05-11');
  await start.press('Enter');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(removal).toContainText('5월 11일 ~ 5월 14일');
  await demo.getByRole('button', { name: '마지막 변경 되돌리기' }).click();
  await expect(removal).toContainText('5월 10일 ~ 5월 14일');
});

test('an open conflict keeps the plan from being confirmed', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-issues'), confirm = demo.getByRole('button', { name: '일정 확정' });
  await expect(confirm).toBeDisabled();
  await demo.getByRole('button', { name: '확인할 작업 2건' }).click();
  const approve = row(chart(page, '포장 교체 일정'), '표시 문구 승인');
  await expect(approve).toBeFocused();
  await page.keyboard.press('F2');
  const dialog = page.getByRole('dialog', { name: '일정 수정' });
  for (const [name, value] of [['종료일', '2027-08-17'], ['시작일', '2027-08-16']]) {
    await dialog.getByRole('textbox', { name }).fill(value);
    await dialog.getByRole('textbox', { name }).press('Enter');
  }
  await dialog.getByRole('button', { name: '저장' }).click();
  await confirm.click();
  await expect(demo.getByText('일정을 확정했습니다.', { exact: true })).toBeVisible();
});

test('working days skip the holidays of the example', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-calendar');
  // Four days off lie between: a weekend, March 1 and March 5.
  await expect(demo.getByText('종료일 2027-03-08, 영업일 6일')).toBeVisible();
  const days = demo.getByRole('spinbutton', { name: '현장 점검에 필요한 영업일' });
  await days.fill('2');
  await days.press('Enter');
  await expect(demo.getByText('종료일 2027-02-26, 영업일 2일')).toBeVisible();
  await expect(row(chart(page, '정기 감사 일정'), '보고서 작성')).toContainText('3월 2일 ~ 3월 4일');
});

test('the baseline is hidden in the playground until it is turned on, and its example shows it', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-playground'), grid = chart(page, '예약 화면 개편 일정'), lines = grid.locator('.idsGanttChart-baseline');
  const toggle = demo.getByRole('switch', { name: '기준 일정' }), code = demo.locator('pre').first();
  await expect(row(grid, '화면 설계')).toBeVisible();
  // The first round checks the default, so nothing is clicked before it.
  for (const [at, shown] of [false, true, false].entries()) {
    if (at) await toggle.click();
    await expect(toggle).toBeChecked({ checked: shown });
    // The parent draws the dates of its children.
    await expect(lines).toHaveCount(shown ? 4 : 0);
    await expect(row(grid, '화면 설계').getByText('기준보다 2일 늦게 종료')).toHaveCount(shown ? 1 : 0);
    if (shown) await expect(code).toContainText('showBaseline');
    else await expect(code).not.toContainText('showBaseline');
    await expect(code).toContainText('baselineStart');
  }
  const example = page.locator('#gantt-chart-baseline'), shown = chart(page, '포장 설비 교체 일정').locator('.idsGanttChart-baseline');
  await expect(shown).toHaveCount(5);
  await example.getByRole('switch', { name: '기준 일정' }).click();
  await expect(shown).toHaveCount(0);
});

const columnNames = ['담당자', '시작일', '종료일', '기간', '진행률'];
/** The columns that the documented example starts with, beside the task IDs. */
const firstColumns = ['담당자', '종료일'];
const taskColumns = grid => grid.getByRole('columnheader').filter({ hasText: new RegExp(`^(${columnNames.join('|')})$`) });

/** Turns on the columns that the example leaves out, and keeps the settings open. */
async function showEveryColumn(page, demo, grid) {
  await expect(taskColumns(grid)).toHaveText(firstColumns);
  await demo.getByRole('button', { name: /열 설정/ }).click();
  const popup = page.getByRole('dialog', { name: '열 설정' });
  for (const name of ['작업 ID', ...columnNames]) await expect(popup.getByRole('checkbox', { name, exact: true })).toBeChecked({ checked: ['작업 ID', ...firstColumns].includes(name) });
  for (const name of columnNames.filter(column => !firstColumns.includes(column))) await popup.getByRole('checkbox', { name, exact: true }).press('Space');
  // Each one returns to its usual place, not to the end.
  await expect(taskColumns(grid)).toHaveText(columnNames);
}

test('the task columns are chosen in the chart and fold into the names when it is narrow', { tag: '@theme' }, async ({ page }, testInfo) => {
  await page.goto(route);
  const name = '도서관 홈페이지 개편 일정', demo = page.locator('#gantt-chart-columns'), grid = chart(page, name);
  await demo.getByRole('button', { name: `${name} 넓게 보기`, exact: true }).click();
  await showEveryColumn(page, demo, grid);
  const research = row(grid, '이용자 인터뷰');
  for (const text of ['김서윤', '100%']) await expect(research).toContainText(text);
  // October 4 to 8, both included.
  await expect(research.getByText(/^5일?$/)).toBeVisible();
  await testInfo.attach('columns', { body: await demo.screenshot(), contentType: 'image/png' });
  const choice = page.getByRole('menuitemcheckbox', { name: '시작일', exact: true }).or(page.getByRole('checkbox', { name: '시작일', exact: true }));
  await expect(choice).toBeChecked();
  await choice.press('Space');
  const rest = columnNames.filter(column => column !== '시작일');
  await expect(taskColumns(grid)).toHaveText(rest);
  // A narrow chart keeps the choice for the next time it is wide.
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(taskColumns(grid)).toHaveCount(0);
  await expect(research).toContainText('진행률 100%');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(taskColumns(grid)).toHaveText(rest);
});

test('task IDs stand before the names, change their format, are copied and find a predecessor', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // The chart is as wide as the page of a common laptop. The IDs may stand beside the names there, but no other column goes away.
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto(route);
  const demo = page.locator('#gantt-chart-columns'), grid = chart(page, '도서관 홈페이지 개편 일정');
  const number = (name, value) => row(grid, name).getByText(value, { exact: true });
  await showEveryColumn(page, demo, grid);
  await page.keyboard.press('Escape');
  for (const [name, value] of [['기획과 준비', '1'], ['이용자 인터뷰', '1.1'], ['개편 범위 확정', '1.2'], ['화면 디자인', '2.1'], ['이용자 안내', '3']]) await expect(number(name, value)).toBeVisible();
  // A closed parent does not renumber the tasks after it.
  await demo.getByRole('button', { name: '모두 접기' }).click();
  await expect(row(grid, '이용자 인터뷰')).toHaveCount(0);
  await expect(number('제작', '2')).toBeVisible();
  await expect(number('이용자 안내', '3')).toBeVisible();
  await demo.getByRole('button', { name: '모두 펼치기' }).click();

  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await row(grid, '화면 디자인').getByRole('button', { name: '작업 ID 2.1 복사', exact: true }).click();
  await expect.poll(copied).toBe('2.1');
  await row(grid, '개편 범위 확정').press('ControlOrMeta+c');
  await expect.poll(copied).toBe('1.2');
  await expect(demo.getByRole('status').filter({ hasText: '작업 ID를 복사했습니다: 1.2' })).toHaveCount(1);
  for (const [format, value] of [['자동 순번', '5'], ['실제 ID', 'WEB-210'], ['계층 번호', '2.1']]) {
    await demo.getByRole('button', { name: /열 설정/ }).click();
    const popup = page.getByRole('dialog', { name: '열 설정' });
    const choice = popup.getByRole('radio', { name: format }).or(popup.getByRole('button', { name: format }));
    await choice.click();
    await page.keyboard.press('Escape');
    await number('화면 디자인', value).click();
    await expect.poll(copied).toBe(value);
  }

  await row(grid, '이용자 안내').focus();
  await demo.getByRole('button', { name: /작업 연결$/ }).click();
  const dialog = page.locator('dialog[open]');
  await dialog.getByRole('button', { name: '선행 작업 추가' }).click();
  await dialog.getByRole('combobox', { name: /선행 작업/ }).first().click();
  await page.keyboard.type('2.1');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.getByRole('option', { name: /2\.1.*화면 디자인/ }).click();
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(row(grid, '이용자 안내')).toContainText('화면 디자인');
});

test('the playground adds the task IDs and writes the format only when it is fixed', { tag: '@mobile' }, async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto(route);
  const demo = page.locator('#gantt-chart-playground'), code = demo.locator('pre').first(), grid = chart(page, '예약 화면 개편 일정');
  const toggle = name => demo.getByRole('switch', { name, exact: true }), format = demo.getByRole('group', { name: '작업 ID 형식', exact: true });
  const number = value => row(grid, '범위 확정').getByText(value, { exact: true });
  await toggle('작업 정보 열').click();
  await expect(toggle('작업 ID 열')).not.toBeChecked();
  await expect(format).toHaveCount(0);
  await expect(number('1.2')).toHaveCount(0);
  await toggle('작업 ID 열').click();
  await expect(code).toContainText('defaultColumns={["id","assignee","start","end","duration","progress"]}');
  await expect(code).not.toContainText('taskIdMode');
  await expect(number('1.2')).toBeVisible();
  await expect(taskColumns(grid)).toHaveText(isMobile ? [] : columnNames);
  for (const [name, mode, value] of [['자동 순번', 'sequence', '3'], ['실제 ID', 'id', 'scope'], ['계층 번호', 'wbs', '1.2']]) {
    await format.getByRole('button', { name, exact: true }).click();
    await expect(code).toContainText(`taskIdMode="${mode}"`);
    await expect(number(value)).toBeVisible();
  }
  await toggle('작업 정보 열').click();
  await expect(code).not.toContainText(/defaultColumns|taskIdMode/);
  await expect(number('1.2')).toHaveCount(0);
});

test('the playground passes the chosen task columns to the chart and the code', { tag: '@mobile' }, async ({ page, isMobile }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-playground'), code = demo.locator('pre').first(), grid = chart(page, '예약 화면 개편 일정');
  const toggle = name => demo.getByRole('switch', { name, exact: true }), settings = demo.locator('.idsGanttChart-root').getByRole('button', { name: /열 설정/ });
  await expect(toggle('작업 정보 열')).not.toBeChecked();
  await expect(code).not.toContainText('defaultColumns');
  await expect(settings).toHaveCount(0);
  await expect(toggle('담당자 열')).toHaveCount(0);
  await toggle('작업 정보 열').click();
  await expect(code).toContainText('defaultColumns={["assignee","start","end","duration","progress"]}');
  await expect(settings).toBeVisible();
  // The preview is as wide as the page, so a desktop shows every column. A phone keeps the summary.
  await expect(taskColumns(grid)).toHaveText(isMobile ? [] : columnNames);
  if (!isMobile) {
    // A common laptop shows them too, also after a narrow window folded them.
    for (const [width, names] of [[1280, columnNames], [500, []], [1280, columnNames]]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect(taskColumns(grid), `${width}px`).toHaveText(names);
    }
  }
  await toggle('시작일 열').click();
  await expect(code).toContainText('defaultColumns={["assignee","end","duration","progress"]}');
  // Without a column the chart goes back to the summary and can still turn one on.
  for (const name of ['담당자 열', '종료일 열', '기간 열', '진행률 열']) await toggle(name).click();
  await expect(code).toContainText('defaultColumns={[]}');
  await expect(taskColumns(grid)).toHaveCount(0);
  await expect(row(grid, '화면 설계')).toContainText('진행률 10%');
  await expect(settings).toBeVisible();
});

test('the playground changes the chart and writes code for the same settings', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#gantt-chart-playground'), grid = chart(page, '예약 화면 개편 일정');
  await expect(row(grid, '화면 설계')).toContainText('선행 작업이 끝나기 전에 시작');
  await demo.getByRole('switch', { name: '이름 칸 손잡이' }).click();
  await expect(demo.getByRole('separator', { name: '작업 이름 칸 너비' })).toHaveAttribute('aria-valuenow', /1\d\d|200/);
  await demo.getByRole('switch', { name: '일정 수정' }).click();
  await expect(grid.getByRole('button', { name: /일정 수정$/ })).toHaveCount(0);
  const code = demo.locator('pre').first();
  await expect(code).toContainText('defaultNameWidth={200}');
  await expect(code).toContainText('export function GanttChartExample()');
  await expect(code).not.toContainText('onTasksChange');
  await expect(demo.getByRole('switch', { name: '요일 표시' })).toHaveCount(0);
});
