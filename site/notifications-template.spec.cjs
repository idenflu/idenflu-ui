const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// ?template=notifications. The path under test is notification → related work → the same notification.
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const navigation = page => page.getByRole('navigation', {name: '주요 메뉴'});
const menu = (page, name) => button(navigation(page), name).click();
const heading = (page, level, name) => page.getByRole('heading', {level, name});
const row = (page, name) => page.getByRole('listitem').filter({has: button(page, name)});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const showKind = async (page, name) => {
  if (!narrow(page)) return page.getByText(new RegExp(`^${name} \\d+$`)).click();
  await page.getByRole('combobox', {name: '알림 유형'}).click();
  await page.getByRole('option', {name: new RegExp(`^${name} \\d+$`)}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test.beforeEach(async ({page}) => {
  await page.goto('/index.html?template=notifications');
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 5건')).toBeVisible();
});

test('a notification opens its work and returning keeps the filter and the place', both, async ({page}) => {
  await expect(button(navigation(page), '알림 5')).toBeVisible();
  await showKind(page, '언급');
  await page.getByRole('switch', {name: '읽지 않은 알림만'}).check();
  await expect(heading(page, 2, '언급 알림 1건 · 읽지 않음 1건')).toBeVisible();
  const notice = button(page, '신제품 상세 페이지 문구 검토');
  await notice.click();
  await expect(heading(page, 1, '신제품 상세 페이지 문구 검토')).toBeFocused();
  await expect(page).toHaveURL(/#work\/W-317$/);
  await expect(button(navigation(page), '알림 4')).toBeVisible();

  const comment = page.getByRole('textbox', {name: '댓글'}), send = button(page, '댓글 등록');
  await send.click();
  await expect(page.getByText('댓글 내용을 입력해주세요.')).toBeVisible();
  await expect(comment).toBeFocused();
  await comment.fill('시험 조건을 함께 적어주세요.');
  // An unsent comment waits while the reader looks at something else.
  await menu(page, '업무');
  await button(page, '신제품 상세 페이지 문구 검토').click();
  await expect(comment).toHaveValue('시험 조건을 함께 적어주세요.');
  await situation(page, '다음 저장 실패');
  await send.click();
  await expect(page.getByRole('alert')).toContainText('입력한 댓글은 그대로');
  await expect(comment).toHaveValue('시험 조건을 함께 적어주세요.');
  await send.click();
  await expect(heading(page, 2, '댓글 3개')).toBeVisible();
  await expect(comment).toHaveValue('');

  // Read while only unread ones are listed, it stays until the filter changes.
  await menu(page, '알림 4');
  await expect(heading(page, 2, '언급 알림 1건 · 읽지 않음 0건')).toBeVisible();
  await notice.click();
  await button(page, '알림으로 돌아가기').click();
  await expect(notice).toBeFocused();
  await notice.click();
  await expect(heading(page, 1, '신제품 상세 페이지 문구 검토')).toBeFocused();
  await page.goBack();
  await expect(notice).toBeFocused();
  await showKind(page, '전체');
  await expect(heading(page, 2, '알림 4건 · 읽지 않음 4건')).toBeVisible();
  await noOverflow(page);
});

test('an approval shows in its notification, and reading all can be undone', both, async ({page}) => {
  const name = '1월 온라인 광고비 집행';
  await button(page, name).click();
  await expect(button(navigation(page), '알림 4')).toBeVisible();
  await situation(page, '다음 저장 실패');
  await button(page, '승인').click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await button(page, '승인').click();
  await expect(button(page, '승인')).toHaveCount(0);
  await expect(heading(page, 1, name)).toBeFocused();
  await button(page, '알림으로 돌아가기').click();
  await expect(button(page, name)).toBeFocused();
  await expect(row(page, name)).toContainText('처리 완료');

  await page.clock.install();
  await button(page, '4건 모두 읽음').click();
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 0건')).toBeFocused();
  await expect(button(navigation(page), '알림')).toBeVisible();
  // Undo is the only way to restore this set at once, so the toast outlives the default 5 seconds.
  await expect(button(page, '실행 취소')).toBeVisible();
  await page.clock.runFor(60000);
  await button(page, '실행 취소').click();
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 4건')).toBeVisible();
});

test('a read state that was not saved can be tried again', both, async ({page}) => {
  await situation(page, '다음 저장 실패');
  await button(page, '물류센터 야간 작업 인력 충원 결재 알림, 읽음으로 표시').click();
  await expect(page.getByText('읽음 상태를 저장하지 못했습니다.')).toBeVisible();
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 5건')).toBeVisible();
  await button(page, '다시 시도').click();
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 4건')).toBeVisible();
  await button(page, '물류센터 야간 작업 인력 충원 결재 알림, 읽지 않음으로 표시').click();
  await expect(heading(page, 2, '알림 10건 · 읽지 않음 5건')).toBeVisible();
});

test('a deleted work explains itself and leads back', both, async ({page}) => {
  const notice = button(page, '봄 기획전 일정 조율');
  await notice.click();
  await expect(heading(page, 1, '업무를 찾을 수 없습니다')).toBeVisible();
  await expect(page.getByText(/^W-306 업무가 삭제되었거나/)).toBeVisible();
  await button(page, '알림으로 돌아가기').click();
  await expect(notice).toBeFocused();
});

test('the work list keeps its search and a work reopens from its address', both, async ({page}) => {
  await menu(page, '업무');
  const search = page.getByRole('searchbox').or(page.getByRole('textbox', {name: /업무 이름이나 번호 검색/})).first();
  await search.fill('단가표');
  const work = button(page, '거래처 단가표 갱신');
  await expect(button(page, '사무실 정수기 교체')).toHaveCount(0);
  await work.click();
  await button(page, '업무 목록으로').click();
  await expect(work).toBeFocused();
  await expect(search).toHaveValue('단가표');
  await work.click();
  await expect(heading(page, 1, '거래처 단가표 갱신')).toBeFocused();
  await page.reload();
  await expect(heading(page, 1, '거래처 단가표 갱신')).toBeVisible();
  await expect(button(page, '업무 목록으로')).toBeVisible();
});

test('the inbox, a work and the empty screens pass axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await audit();
  await button(page, '1월 온라인 광고비 집행').click();
  await expect(heading(page, 2, '댓글 1개')).toBeVisible();
  await audit();
  await menu(page, '업무');
  await expect(button(page, '사무실 정수기 교체')).toBeVisible();
  await audit();
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(button(page, '사무실 정수기 교체')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  // The grid also announces the message in its status line; this is the one on screen.
  await expect(page.getByText('맡은 업무가 없습니다.').and(page.locator(':not([role="status"])'))).toBeVisible();
  await audit();
  await menu(page, '알림');
  await expect(page.getByText('받은 알림이 없습니다')).toBeVisible();
  await audit();
});
