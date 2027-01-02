const {test, expect} = require('@playwright/test');
const {expectIcon} = require('./tests/icon-shapes.cjs');
const {auditAxe} = require('../tests/axe.cjs');

const route = '/index.html#/patterns/project-planning';
const dataKey = 'project-planning:data:v1', viewKey = 'project-planning:view:v1:kim';
const example = page => page.locator('#project-planning-example');
const button = (scope, name) => scope.getByRole('button', {name, exact: true});
const row = (page, name) => example(page).getByRole('row', {name: new RegExp('^' + name)});
const card = (page, name) => example(page).getByRole('listitem').filter({has: button(page, name)});
const column = (page, name) => example(page).getByRole('list', {name: new RegExp(name)});
const show = (page, name) => button(example(page), name).click();
const status = page => example(page).getByRole('status').first();
const work = (page, id) => page.evaluate(([key, id]) => JSON.parse(localStorage.getItem(key))?.tasks.find(task => task.id === id), [dataKey, id]);
const dialog = (page, name) => page.getByRole('dialog', {name});

async function open(page, stored = {}) {
  if (Object.keys(stored).length) {
    await page.goto('/tests/fixtures/blank.html');
    await page.evaluate(values => Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))), stored);
  }
  await page.goto(route);
  await expect(button(example(page), '변경 이력')).toBeEnabled();
}
/** 예제 상황을 고릅니다. 이미 펼쳤으면 그대로 둡니다. */
async function situation(page, action, choice) {
  const group = example(page).locator('details').filter({hasText: '예제 상황 바꾸기'});
  if (await group.getAttribute('open') === null) await group.locator('summary').click();
  if (!choice) return button(example(page), action).click();
  await group.getByRole('combobox', {name: action}).click();
  await page.getByRole('option', {name: choice}).click();
}
async function pull(page, name, part, by, during) {
  const handle = row(page, name).locator(`[data-part="${part}"]`);
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by / 2, y);
  await page.mouse.move(x + by, y, {steps: 3});
  if (during) await during();
  await page.mouse.up();
}
async function moveCard(page, name, choice) {
  await button(example(page), `‘${name}’ 이동 메뉴`).click();
  await page.getByRole('menuitem', {name: choice, exact: typeof choice === 'string'}).click();
}
async function choose(page, scope, label, option) {
  await scope.getByRole('combobox', {name: new RegExp('^' + label + ':')}).click();
  await page.getByRole('option', {name: option, exact: true}).click();
}

test('one change shows in the chart, the board, the list and the saved work, and can be undone', async ({page}) => {
  await open(page);
  // 주 배율에서 하루는 12px입니다.
  await show(page, '주');
  await pull(page, '알림 문구 정리', 'move', 36);
  await expect(status(page)).toHaveText('‘알림 문구 정리’ 저장 · 기간 2026-12-24 ~ 2027-01-02');
  await expect(row(page, '알림 문구 정리')).toContainText('2026년 12월 24일 ~ 2027년 1월 2일');
  await show(page, '보드');
  await expect(card(page, '알림 문구 정리')).toContainText('2026-12-24 ~ 2027-01-02');
  await moveCard(page, '알림 문구 정리', /완료/);
  await expect(status(page)).toContainText('상태와 진행률 완료 100%');
  await expect(column(page, '완료')).toContainText('알림 문구 정리');
  await show(page, '목록');
  await expect(row(page, '알림 문구 정리')).toContainText(/완료.*100%.*2026-12-24.*2027-01-02/);
  await button(example(page), '실행 취소').click();
  await expect(row(page, '알림 문구 정리')).toContainText(/진행 중.*40%.*2026-12-24/);
  await expect(status(page)).toBeFocused();
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({status: 'doing', progress: 40, start: '2026-12-24', end: '2027-01-02'});
  await page.reload();
  await expect(row(page, '알림 문구 정리')).toContainText('40%');
});

test('the chart warns about overlapping dates, and progress and the board keep one state', async ({page}) => {
  await open(page);
  await pull(page, '알림 발송 연동', 'move', -84);
  await expect(row(page, '알림 발송 연동')).toContainText('선행 작업이 끝나기 전에 시작');
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({start: '2026-12-21', end: '2026-12-30'});
  await show(page, '보드');
  await button(example(page), '‘통합 테스트’ 이동 메뉴').click();
  await expect(page.getByRole('menuitem', {name: /완료.*먼저 끝나야 하는 작업/})).toBeDisabled();
  await page.keyboard.press('Escape');
  await moveCard(page, '개편 범위 확정', /진행 중/);
  await expect.poll(() => work(page, 'PLN-02')).toMatchObject({status: 'doing', progress: 90});
});

test('a filter keeps hidden cards in place, the selection, and explains an empty result', async ({page}) => {
  await open(page);
  await show(page, '보드');
  await button(example(page), '주문 화면 개발').click();
  await button(dialog(page, '주문 화면 개발'), '취소').click();
  await expect(button(example(page), '주문 화면 개발')).toBeFocused();
  await choose(page, example(page), '단계', '출시');
  await expect(example(page)).toContainText('지금 조건에서는 보이지 않습니다.');
  await moveCard(page, '운영 배포', '위로 이동');
  await expect(status(page)).toContainText('순서를 바꿨습니다');
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).tasks.filter(task => task.status === 'todo').map(task => task.id).join(), dataKey))
    .toBe('PLN-05,PLN-07,PLN-08,PLN-10,PLN-09,PLN-11');
  await example(page).getByRole('searchbox', {name: '작업 찾기'}).fill('없는 작업');
  await expect(example(page)).toContainText('조건에 맞는 작업이 없습니다');
  await button(example(page), '조건 초기화').click();
  await expect(example(page).getByRole('searchbox', {name: '작업 찾기'})).toBeFocused();
  await expect(example(page)).not.toContainText('지금 조건에서는 보이지 않습니다.');
});

test('a failed save returns the task alone and the same change can be sent again', async ({page}) => {
  await open(page);
  await show(page, '주');
  await situation(page, '다음 응답', '저장 실패');
  await pull(page, '주문 API 변경', 'end', 24);
  const alert = example(page).getByRole('alert').filter({hasText: '이전 값으로 되돌렸습니다'});
  await expect(alert).toContainText('‘주문 API 변경’');
  await expect(row(page, '주문 API 변경')).toContainText('2027년 1월 8일');
  await button(alert, '다시 시도').click();
  await expect(status(page)).toContainText('2026-12-21 ~ 2027-01-10');
  await expect(alert).toHaveCount(0);

  await situation(page, '다음 응답', '조회 실패');
  await situation(page, '다시 조회');
  const failed = example(page).getByRole('alert').filter({hasText: '불러오지 못했습니다'});
  await button(failed, '다시 조회').click();
  await expect(row(page, '주문 API 변경')).toContainText('2027년 1월 10일');
  await situation(page, '빈 프로젝트로 바꾸기');
  await expect(example(page)).toContainText('등록된 작업이 없습니다');
});

test('the detail keeps its input through a failure and asks before it is left', {tag: ['@mobile']}, async ({page}) => {
  await open(page);
  await show(page, '보드');
  await button(example(page), '알림 문구 정리').click();
  const detail = dialog(page, '알림 문구 정리');
  await detail.getByRole('textbox', {name: '메모'}).fill('검토 의견을 반영합니다.');
  await page.keyboard.press('Escape');
  await button(page.getByRole('alertdialog'), '계속 수정').click();
  await detail.getByRole('textbox', {name: '작업 이름'}).fill(' ');
  await button(detail, '저장').click();
  await expect(detail.getByRole('textbox', {name: '작업 이름'})).toBeFocused();
  await expect(detail).toContainText('작업 이름을 입력하세요.');
  await detail.getByRole('textbox', {name: '작업 이름'}).fill('알림 문구 확정');
  await button(detail, '저장').click();
  await expect(detail).toBeHidden();
  await expect(button(example(page), '알림 문구 확정')).toBeFocused();
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({title: '알림 문구 확정', note: '검토 의견을 반영합니다.', version: 2});
});

test('two tabs: the later save keeps the input, compares and merges only the chosen values', async ({context, page}) => {
  const other = await context.newPage();
  await open(page);
  await open(other);
  for (const tab of [page, other]) {
    await show(tab, '보드');
    await button(example(tab), '알림 문구 정리').click();
  }
  const first = dialog(page, '알림 문구 정리'), second = dialog(other, '알림 문구 정리');
  await first.getByRole('textbox', {name: '메모'}).fill('첫 탭의 메모');
  await choose(page, first, '담당자', '박지훈');
  await second.getByRole('textbox', {name: '메모'}).fill('둘째 탭의 메모');
  await second.getByRole('textbox', {name: '작업 이름'}).fill('알림 문구 확정');
  await button(first, '저장').click();
  await expect(first).toBeHidden();
  await expect(second).toContainText('다른 편집자가 이 작업을 바꿨습니다.');
  await button(second, '저장').click();

  const compare = dialog(other, '다른 편집자가 먼저 저장했습니다');
  await expect(compare.getByRole('row', {name: /^메모/})).toContainText(/비어 있음.*둘째 탭의 메모.*첫 탭의 메모/);
  await button(compare, '나중에 결정').click();
  await expect(second.getByRole('textbox', {name: '메모'})).toHaveValue('둘째 탭의 메모');
  await button(second, '저장').click();
  await button(compare, '고른 값 저장').click();
  await expect(compare).toContainText('저장할 값을 고르세요.');
  await expect(compare.getByRole('radio', {name: /내 변경: 둘째 탭의 메모/})).toBeFocused();
  await compare.getByRole('radio', {name: /내 변경: 둘째 탭의 메모/}).press('Space');
  await button(compare, '고른 값 저장').click();
  await expect(compare).toBeHidden();
  await expect(second).toBeHidden();
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({title: '알림 문구 확정', owner: 'park', note: '둘째 탭의 메모', version: 3});
  // 첫 탭은 새로 고치지 않아도 최신 값을 표시합니다.
  await expect(card(page, '알림 문구 확정')).toContainText('박지훈');
  await other.close();
});

test('a chart or board change that lost the race is kept until the user compares it', async ({page}) => {
  await open(page);
  await show(page, '주');
  await situation(page, '다음 응답', '다른 편집자가 먼저 저장');
  await pull(page, '알림 문구 정리', 'end', 24);
  const compare = dialog(page, '다른 편집자가 먼저 저장했습니다');
  await expect(compare).toContainText('기간: 2026-12-21 ~ 2027-01-01 (나만 바꿈)');
  await expect(compare).toContainText('담당자: 박지훈 (다른 편집자만 바꿈)');
  await button(compare, '나중에 결정').click();
  await expect(row(page, '알림 문구 정리')).toContainText('2026년 12월 30일');
  await expect(example(page)).toContainText('‘알림 문구 정리’에 저장하지 않은 내 변경이 있습니다.');
  await button(example(page), '변경 비교').click();
  await button(compare, '고른 값 저장').click();
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({end: '2027-01-01', owner: 'park', progress: 45, version: 3});
});

test('work saved by others while a bar or a cell is edited is never put back', async ({context, page}) => {
  const other = await context.newPage();
  await open(page);
  await open(other);
  const saveInOther = async (name, note) => {
    await show(other, '보드');
    await button(example(other), name).click();
    const detail = dialog(other, name);
    await detail.getByRole('textbox', {name: '메모'}).fill(note);
    await button(detail, '저장').click();
    await expect(detail).toBeHidden();
  };
  // 끄는 동안 다른 탭이 같은 작업의 메모와 다른 작업을 저장합니다.
  await show(page, '주');
  await pull(page, '주문 API 변경', 'end', 24, async () => {
    await saveInOther('주문 API 변경', '다른 탭의 메모');
    await saveInOther('통합 테스트', '환경 준비');
    await expect(status(page)).toContainText('다른 편집자가 ‘통합 테스트’');
  });
  await expect.poll(() => work(page, 'PLN-06')).toMatchObject({end: '2027-01-10', note: '다른 탭의 메모', version: 3});
  expect(await work(page, 'PLN-09')).toMatchObject({note: '환경 준비', version: 2});

  // 칸을 고치는 동안 같은 작업이 바뀌면 입력을 남기고 비교합니다.
  await show(page, '목록');
  await row(page, '주문 화면 시안').getByRole('button', {name: '주문 화면 시안 진행률 편집'}).click();
  const field = example(page).getByRole('spinbutton', {name: '진행률'});
  await field.fill('140');
  await field.press('Enter');
  await expect(example(page).getByRole('alert')).toHaveText('0부터 100까지 정수로 입력하세요.');
  await field.fill('85');
  await saveInOther('주문 화면 시안', '화면 확인');
  await field.press('Enter');
  const compare = dialog(page, '다른 편집자가 먼저 저장했습니다');
  await expect(compare).toContainText('상태와 진행률: 검토 중 85% (나만 바꿈)');
  await button(compare, '고른 값 저장').click();
  await expect.poll(() => work(page, 'PLN-03')).toMatchObject({progress: 85, note: '화면 확인', version: 3});
  await other.close();
});

test('the history restores only the chosen items as a new change', async ({page}) => {
  await open(page);
  await show(page, '보드');
  await button(example(page), '알림 문구 정리').click();
  const detail = dialog(page, '알림 문구 정리');
  await detail.getByRole('textbox', {name: '메모'}).fill('잘못 적은 메모');
  await choose(page, detail, '담당자', '정수빈');
  await button(detail, '저장').click();
  await expect(detail).toBeHidden();
  await button(example(page), '변경 이력').click();
  const history = dialog(page, '변경 이력');
  await expect(history).toContainText(/담당자: 이서연 → 정수빈/);
  await history.getByRole('button', {name: /이전 값으로 복구/}).click();
  const restore = dialog(page, '이전 값으로 복구');
  await restore.getByRole('checkbox', {name: /담당자/}).uncheck();
  await button(restore, '고른 항목 복구').click();
  await expect(history).toBeHidden();
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({owner: 'jung', note: '', version: 3});
  await expect(button(example(page), '변경 이력')).toBeFocused();
  await button(example(page), '변경 이력').click();
  await expect(history.getByRole('listitem').first()).toContainText('복구');
});

test('each role edits only what it may, in every view', async ({page}) => {
  await open(page);
  await situation(page, '로그인한 사용자', /이서연/);
  await expect(row(page, '주문 화면 시안').locator('[data-part]')).toHaveCount(0);
  await expect(button(example(page), '작업 추가')).toHaveCount(0);
  await show(page, '보드');
  await expect(button(example(page), '‘주문 API 변경’ 이동 메뉴')).toHaveCount(0);
  await moveCard(page, '알림 문구 정리', /검토 중/);
  await expect.poll(() => work(page, 'PLN-04')).toMatchObject({status: 'review', progress: 40});
  await button(example(page), '알림 문구 정리').click();
  const detail = dialog(page, '알림 문구 정리');
  await expect(detail.getByRole('textbox', {name: '작업 이름'})).toHaveAttribute('readonly', '');
  await expect(detail.getByRole('textbox', {name: '메모'})).toBeEditable();
  await button(detail, '취소').click();
  await situation(page, '로그인한 사용자', /외부 열람자/);
  await show(page, '목록');
  await expect(example(page).getByRole('row', {name: /^주문 화면 시안/}).getByRole('button')).toHaveCount(1);
  await button(example(page), '주문 화면 시안').click();
  await expect(dialog(page, '주문 화면 시안')).toContainText('읽기만 할 수 있습니다.');
  await expect(button(dialog(page, '주문 화면 시안'), '저장')).toHaveCount(0);
});

test('the view comes back after a reload and its reset leaves the work alone', async ({page}) => {
  await open(page);
  await expect(button(example(page), '전체')).toHaveAttribute('aria-pressed', 'true');
  // The first and last dated tasks are visible without scrolling the time axis.
  const timeline = example(page).locator('.idsGanttChart-scroll');
  await expect.poll(() => timeline.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await button(example(page), '월').click();
  const separator = example(page).getByRole('separator', {name: '작업 이름 칸 너비'});
  await separator.focus();
  await separator.press('ArrowRight');
  const width = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).nameWidth, viewKey);
  expect(width).toBeGreaterThan(96);
  await pull(page, '주문 API 변경', 'end', 24);
  await expect(status(page)).toContainText('저장');
  await show(page, '보드');
  await button(example(page), '‘할 일’ 열 접기').click();
  await choose(page, example(page), '담당자', '박지훈');
  await page.reload();
  await expect(button(example(page), '보드')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(example(page), '운영 배포')).toBeHidden();
  await expect(example(page).getByRole('combobox', {name: /^담당자:/})).toContainText('박지훈');
  await show(page, '간트 차트');
  await expect(button(example(page), '월')).toHaveAttribute('aria-pressed', 'true');
  const before = await work(page, 'PLN-06');
  await expectIcon(button(example(page), '보기 초기화'), 'undo');
  await button(example(page), '보기 초기화').click();
  await expect(button(example(page), '전체')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(key => localStorage.getItem(key), viewKey)).toBeNull();
  expect(await work(page, 'PLN-06')).toEqual(before);
});

test('broken settings, blocked storage and damaged work never stop the screen', async ({page, context}) => {
  await open(page, {[viewKey]: '{'});
  await expect(example(page)).toContainText('저장된 보기 설정을 읽을 수 없어 기본 보기로 열었습니다.');
  await expect(row(page, '주문 API 변경')).toBeVisible();

  const damaged = JSON.stringify({tasks: [{id: 'PLN-01', title: '남은 작업', phase: 'plan', status: 'done', owner: 'kim', start: null, end: null, progress: 100, dependsOn: [], note: '', version: 4}, {id: 'PLN-02'}], history: []});
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [dataKey, damaged]);
  await page.reload();
  const alert = example(page).getByRole('alert').filter({hasText: '1건을 뺐습니다'});
  await expect(alert).toBeVisible();
  await expect(row(page, '남은 작업')).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), dataKey)).toBe(damaged);
  await button(alert, '읽은 작업으로 계속').click();
  await expect(alert).toHaveCount(0);
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)).tasks.length, dataKey)).toBe(1);

  const blocked = await context.newPage();
  await blocked.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('차단', 'QuotaExceededError'); }; });
  await blocked.goto(route);
  await show(blocked, '보드');
  await expect(example(blocked)).toContainText('보기 설정을 저장할 수 없어 이 화면에서만 유지합니다.');
  await moveCard(blocked, '남은 작업', /검토 중/);
  await expect(status(blocked)).toContainText('검토 중 90%');
  await blocked.close();
});

test('the wide view keeps the example, and Escape closes one layer at a time', async ({page}) => {
  await open(page);
  await show(page, '보드');
  await button(example(page), '프로젝트 일정 관리 넓게 보기').click();
  await button(page, '주문 API 변경').click();
  const detail = dialog(page, '주문 API 변경');
  await expect(detail).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(detail).toBeHidden();
  await expect(button(page, '프로젝트 일정 관리 넓게 보기 닫기')).toBeVisible();
  await expect(button(example(page), '주문 API 변경')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(example(page), '프로젝트 일정 관리 넓게 보기')).toBeVisible();
});

test('the keyboard reaches a task, its detail and the board without a pointer', async ({page}) => {
  await open(page);
  await row(page, '고객 인터뷰와 요구 정리').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(row(page, '개편 범위 확정')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('F2');
  await expect(dialog(page, '개편 범위 확정')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page, '개편 범위 확정')).toBeHidden();
  await expect(row(page, '개편 범위 확정')).toBeFocused();
  await button(example(page), '보드').press('Enter');
  await button(example(page), '‘주문 API 변경’ 이동 메뉴').press('Enter');
  await page.getByRole('menuitem', {name: /검토 중/}).press('Enter');
  await expect.poll(() => work(page, 'PLN-06')).toMatchObject({status: 'review'});
  await expect(button(example(page), '‘주문 API 변경’ 이동 메뉴')).toBeFocused();
});

test('every view and dialog fits the screen and passes the accessibility checks', {tag: ['@mobile', '@theme']}, async ({page}) => {
  test.slow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await open(page);
  const check = async name => {
    // 버튼 색이 바뀌는 도중에는 대비가 낮게 측정됩니다.
    await page.evaluate(() => Promise.all(document.getAnimations().filter(item => item.effect?.getComputedTiming().iterations !== Infinity).map(item => item.finished.catch(() => {}))));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBeLessThanOrEqual(0);
    const {unexpected, incomplete} = await auditAxe(page, {include: ['main']});
    expect({unexpected, incomplete}, name).toEqual({unexpected: [], incomplete: []});
  };
  for (const name of ['간트 차트', '보드', '목록']) {
    await show(page, name);
    await check(name);
  }
  await show(page, '보드');
  await situation(page, '다음 응답', '다른 편집자가 먼저 저장');
  await button(example(page), '알림 문구 정리').click();
  const detail = dialog(page, '알림 문구 정리');
  await expect(detail).toBeVisible();
  await check('상세');
  await detail.getByRole('textbox', {name: '메모'}).fill('내 메모');
  await button(detail, '저장').click();
  const compare = dialog(page, '다른 편집자가 먼저 저장했습니다');
  await expect(compare).toBeVisible();
  await check('비교');
  await compare.getByRole('radio', {name: /내 변경/}).check();
  await button(compare, '고른 값 저장').click();
  await expect(detail).toBeHidden();
  await button(example(page), '변경 이력').click();
  await expect(dialog(page, '변경 이력').getByRole('listitem')).toHaveCount(2);
  await check('이력');
  expect(errors).toEqual([]);
});
