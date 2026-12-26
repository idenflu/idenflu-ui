const {test, expect} = require('@playwright/test');
const {editor, noOverflow, open, views} = require('./tests/playground.cjs');

// The editors of TreeGrid, FilterBar, NumberField and Tabs: what their previews do, in the
// document and on the playground page. site/tests/props-playground.test.mjs compares the copied code.
const routes = {TreeGrid: 'tree-grid', FilterBar: 'filter-bar', NumberField: 'number-fields', Tabs: 'tabs'};

test('TreeGrid loads rows when they open, retries a failed branch and keeps the selection while its look changes', views, async ({page, context}) => {
  const playground = await open(page, context, routes.TreeGrid, 'TreeGrid');
  const {preview} = playground;
  const row = name => preview.getByRole('row', {name: new RegExp(`^${name}`)});
  await expect(row('개발팀')).toBeVisible();
  await playground.choose('하위 행', '펼칠 때 요청');
  await expect(row('개발팀')).toHaveCount(0);
  await row('부산지사').getByRole('button').click();
  await preview.getByRole('button', {name: '부산지사 다시 시도', exact: true}).click();
  await expect(row('영업팀')).toBeVisible();
  await expect(preview.getByRole('button', {name: '부산지사 다시 시도', exact: true})).toHaveCount(0);

  await playground.choose('하위 행', '함께 전달');
  await playground.choose('selectionMode', 'multiple');
  await row('개발팀').getByRole('checkbox').check();
  await expect(preview.getByRole('status')).toHaveText('선택한 조직 1개');
  await playground.choose('size', 'sm');
  await playground.toggle('showColumnDividers');
  await expect(row('개발팀')).toHaveAttribute('aria-selected', 'true');
  await playground.toggle('열 정렬 허용');
  await preview.getByRole('columnheader', {name: /미처리/}).getByRole('button').first().click();
  await expect(preview.getByRole('columnheader', {name: /미처리/})).toHaveAttribute('aria-sort', /ascending|descending/);
  await playground.copy();
  await playground.choose('하위 행', '빈 목록');
  await expect(row('본사')).toHaveCount(0);
  await playground.resize('Home');
  expect(await noOverflow(page)).toBe(true);
  await playground.reset();
  await expect(row('개발팀')).toBeVisible();
  await expect(preview.getByRole('checkbox')).toHaveCount(0);
});

test('FilterBar applies with its button or at once, removes conditions and keeps the last result after a failure', views, async ({page, context}) => {
  const playground = await open(page, context, routes.FilterBar, 'FilterBar');
  const {preview} = playground;
  const name = preview.getByRole('searchbox', {name: '프로젝트명', exact: true});
  const status = preview.getByRole('status').filter({hasText: /결과|검색/});
  // The document has other searches, so the landmark of this one, also in the copied code, has its own name.
  await expect(page.getByRole('search', {name: '진행 프로젝트 검색', exact: true})).toHaveCount(1);
  await expect(playground.code).toContainText('label="진행 프로젝트 검색"');
  await expect(status).toHaveText('결과 2건');
  await name.fill('포털');
  await expect(status).toHaveText('결과 2건');
  await name.press('Enter');
  await expect(status).toHaveText('결과 1건');
  await preview.getByRole('listitem').filter({hasText: '플랫폼팀'}).getByRole('button').click();
  await expect(status).toHaveText('결과 1건');

  await playground.choose('적용 시점', '입력 즉시');
  // The result of a request is offered only where there is one.
  await expect(playground.root.getByRole('group', {name: '검색 결과', exact: true})).toHaveCount(0);
  await expect(preview.getByRole('button', {name: '검색', exact: true})).toHaveCount(0);
  await name.fill('결제');
  await expect(status).toHaveText('결과 1건');
  await playground.toggle('해제할 수 없는 조건');
  await playground.toggle('전체 해제 버튼');
  await expect(preview.getByRole('listitem').filter({hasText: '내 프로젝트'}).getByRole('button')).toHaveCount(0);
  await playground.copy();

  await playground.reset();
  await playground.choose('검색 결과', '실패');
  await name.fill('포털');
  await name.press('Enter');
  await expect(preview.getByText('검색하지 못해 이전 결과를 표시합니다. 다시 검색해 주세요.')).toBeVisible();
  await expect(status).toHaveText('결과 2건');
  await playground.resize('Home');
  expect(await noOverflow(page)).toBe(true);
});

test('NumberField confirms a value, keeps it while props change and refuses one out of range', views, async ({page, context}) => {
  const playground = await open(page, context, routes.NumberField, 'NumberField');
  const {preview} = playground;
  const field = preview.getByRole('textbox', {name: /신청 금액/}).or(preview.getByRole('spinbutton', {name: /신청 금액/}));
  const status = preview.getByRole('status').filter({hasText: /값/});
  await expect(status).toHaveText('확정한 값: 12500');
  await playground.choose('step', '1000');
  await playground.toggle('grouping');
  await playground.toggle('unit');
  await expect(field).toHaveValue('12,500');
  await field.fill('20000');
  await field.press('Enter');
  await expect(status).toHaveText('확정한 값: 20000');
  await field.press('ArrowUp');
  await expect(status).toHaveText('확정한 값: 21000');
  await playground.toggle('범위 제한(min · max)');
  await field.fill('60000');
  await field.press('Enter');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(status).toHaveText('확정한 값: 21000');
  await field.fill('');
  await field.press('Enter');
  await expect(status).toHaveText('입력한 값이 없습니다.');
  await playground.copy();
  await playground.toggle('disabled');
  await expect(field).toBeDisabled();
  await playground.reset();
  await expect(status).toHaveText('확정한 값: 12500');
  expect(await noOverflow(page)).toBe(true);
});

test('Tabs keeps what each panel holds, scrolls many tabs and closes and restores them', views, async ({page, context}) => {
  const playground = await open(page, context, routes.Tabs, 'Tabs');
  const {preview} = playground;
  const tab = name => preview.getByRole('tab', {name, exact: true});
  await preview.getByRole('textbox', {name: '주문 목록 메모', exact: true}).fill('확인할 주문');
  await tab('홈').press('Enter');
  await expect(preview.getByRole('textbox', {name: '홈 메모', exact: true})).toBeVisible();
  await tab('홈').press('ArrowRight');
  await expect(tab('주문 목록')).toHaveAttribute('aria-selected', 'true');
  await expect(preview.getByRole('textbox', {name: '주문 목록 메모', exact: true})).toHaveValue('확인할 주문');
  await playground.toggle('비활성 탭');
  await expect(tab('재고 현황')).toBeDisabled();

  await playground.choose('탭 수', '8개(가로 넘침)');
  await playground.toggle('탭 닫기');
  await playground.toggle('전체 탭 메뉴에 작업 추가');
  await playground.resize('Home');
  expect(await noOverflow(page)).toBe(true);
  await tab('주문 목록').press('Delete');
  await expect(tab('주문 목록')).toHaveCount(0);
  await expect(tab('홈')).toHaveAttribute('aria-selected', 'true');
  await preview.getByRole('button', {name: '닫은 탭 다시 열기', exact: true}).click();
  await expect(tab('주문 목록')).toHaveCount(1);
  await playground.copy();
  await playground.choose('orientation', 'vertical');
  await expect(playground.root.getByRole('switch', {name: 'showScrollButtons', exact: true})).toHaveCount(0);
  await expect(preview.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
});

test('a shared link opens the same choices in the document and on the playground page, and search finds each editor', {tag: ['@mobile']}, async ({page, context}) => {
  const choices = {
    TreeGrid: ['selectionMode', 'single', '트리'], FilterBar: ['적용 시점', '입력 즉시', '필터'],
    NumberField: ['size', 'lg', '숫자'], Tabs: ['size', 'sm', '탭'],
  };
  for (const [name, [control, value, word]] of Object.entries(choices)) {
    const documented = await open(page, context, routes[name], name);
    await documented.choose(control, value);
    const link = await documented.link(), code = await documented.code.textContent();
    await page.goto('about:blank');
    await page.goto(link.replace(`#/components/${routes[name]}?`, '#/playground?'));
    const shown = editor(page, name);
    await expect(shown.option(control, value)).toHaveAttribute('aria-pressed', 'true');
    expect(await shown.code.textContent()).toBe(code);
    const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
    const toggle = picker.getByRole('button', {name: /^컴포넌트 선택 · /});
    if (await toggle.isVisible()) await toggle.click();
    await picker.getByRole('searchbox').fill(word);
    await expect(picker.getByRole('link', {name, exact: true})).toBeVisible();
    await page.goto('about:blank');
    await page.goto(link);
    await expect(editor(page, name).option(control, value)).toHaveAttribute('aria-pressed', 'true');
  }
});
