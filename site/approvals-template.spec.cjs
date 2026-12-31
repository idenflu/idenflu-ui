const {test, expect} = require('@playwright/test');
const {expectIcon} = require('./tests/icon-shapes.cjs');
const {auditAxe} = require('../tests/axe.cjs');

// The approvals template as a standalone screen (?template=approvals).
const both = {tag: ['@mobile']};
const open = async page => {
  await page.goto('/index.html?template=approvals');
  await expect(page.getByRole('heading', {level: 2, name: '결재 대기 3건'})).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const field = (page, name) => page.getByRole('textbox', {name});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const count = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, label, option) => {
  await page.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const amount = page => page.locator('#apv-field-amount input').first();
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const document = '12월 고객사 방문 교통비';

test('approvals: approve, reject after a failed request, revise and submit again', both, async ({page}) => {
  await open(page);
  // Reading a document and going back continues from the same row.
  await button(page, document).click();
  await expect(title(page, document)).toBeFocused();
  await button(page, '목록으로').click();
  await expect(button(page, document)).toBeFocused();
  await button(page, document).click();
  await button(page, '승인').click();
  const approve = dialog(page, '문서 승인');
  await expect(approve).toContainText('승인하고 윤지호님에게 넘깁니다.');
  await button(approve, '승인').click();
  await expect(count(page, '결재 대기 2건')).toBeFocused();

  await choose(page, /예제 사용자/, /윤지호/);
  await expect(count(page, '결재 대기 2건')).toBeVisible();
  await button(page, document).click();
  await situation(page, '다음 저장 실패');
  await button(page, '반려').click();
  const reject = dialog(page, '문서 반려'), reason = reject.getByRole('textbox');
  await button(reject, '반려').click();
  await expect(reason).toBeFocused();
  await expect(reject.getByText('반려 사유를 입력해주세요.')).toBeVisible();
  await reason.fill('영수증이 없습니다');
  await button(reject, '반려').click();
  await expect(reject.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(reason).toHaveValue('영수증이 없습니다');
  await button(reject, '반려').click();
  await expect(count(page, '결재 대기 1건')).toBeFocused();
  await page.getByText('처리 완료', {exact: true}).click();
  await expect(button(page, document)).toBeVisible();

  await choose(page, /예제 사용자/, /김서연/);
  await menu(page, '내 기안');
  await button(page, document).click();
  await button(page, '수정해서 다시 상신').click();
  await expect(page.getByText('영수증이 없습니다')).toBeVisible();
  await field(page, /제목/).fill('');
  await button(page, '다시 상신').click();
  await expect(field(page, /제목/)).toBeFocused();
  await field(page, /제목/).fill('12월 교통비');
  await amount(page).fill('190000');
  await button(page, '다시 상신').click();
  await expect(title(page, '12월 교통비')).toBeFocused();
  await expect(page.getByText('190,000원')).toBeVisible();
  // The line starts over and the earlier round stays in the history.
  const history = page.getByRole('region', {name: '결재 이력'}).getByRole('listitem');
  await expect(history).toHaveCount(4);
  await expect(history.nth(2)).toContainText('영수증이 없습니다');
  await expect(history.nth(3)).toContainText('김서연 재상신');
  await expect(page.getByRole('region', {name: '결재선'}).getByRole('listitem').first()).toContainText('결재 차례');
  await noOverflow(page);
});

test('approvals: a new document is checked, saved, continued and submitted', both, async ({page}) => {
  await open(page);
  await button(page, '새 기안').click();
  await button(page, '상신').click();
  for (const message of ['제목을 입력해주세요.', '금액을 1원 이상 입력해주세요.', '신청 내용을 입력해주세요.', '결재자를 골라주세요.'])
    await expect(page.getByText(message)).toBeVisible();
  await expect(field(page, /제목/)).toBeFocused();
  await field(page, /제목/).fill('연말 휴가');
  await page.getByRole('radio', {name: '휴가 신청'}).check();
  await button(page, '임시 저장').click();
  await expect(page.getByText('저장됨', {exact: true})).toBeVisible();
  await button(page, '목록으로').click();
  await menu(page, '내 기안');
  await button(page, '연말 휴가').click();
  await field(page, /시작일/).fill('2026-12-30');
  await field(page, /종료일/).fill('2026-12-31');
  await field(page, /신청 내용/).fill('이틀 쉽니다.');
  await choose(page, /1차 결재자/, /정유진/);
  await button(page, '결재자 추가').click();
  await expect(page.getByRole('combobox', {name: /2차 결재자/})).toBeFocused();
  await page.getByRole('combobox', {name: /2차 결재자/}).click();
  await expect(page.getByRole('option', {name: /정유진/})).toBeDisabled();
  await page.keyboard.press('Escape');
  await button(page, '2차 결재자 삭제').click();
  await expect(button(page, '결재자 추가')).toBeFocused();
  await situation(page, '다음 저장 실패');
  await button(page, '상신').click();
  await expect(page.getByRole('alert').filter({hasText: '입력한 내용은 그대로'})).toBeVisible();
  await button(page, '상신').click();
  await expect(title(page, '연말 휴가')).toBeFocused();
  await expect(page.getByText('2026-12-30 ~ 2026-12-31')).toBeVisible();
  await noOverflow(page);
});

const line = page => page.getByRole('region', {name: '결재선'}).getByRole('listitem');
const history = page => page.getByRole('region', {name: '결재 이력'}).getByRole('listitem');
const tool = '보안 점검 도구 도입', room = '플랫폼팀 워크숍 대관료';

test('approvals: parallel approvers decide separately and a delegate acts in the name of the original one', both, async ({page}) => {
  await open(page);
  await choose(page, /예제 사용자/, /윤지호/);
  await button(page, tool).click();
  await expect(line(page).nth(1)).toContainText('병렬 2명 중 0명 승인');
  // Over the limit and beside another reviewer, so the remaining approval cannot be skipped.
  await expect(button(page, '전결')).toHaveCount(0);
  await button(page, '승인').click();
  const approve = dialog(page, '문서 승인');
  await expect(approve).toContainText('정유진님도 승인해야 이 단계가 끝납니다.');
  await approve.getByRole('textbox').fill('예산을 확인했습니다.');
  await button(approve, '승인').click();
  await expect(count(page, '결재 대기 0건')).toBeFocused();
  await page.getByText('처리 완료', {exact: true}).click();
  await expect(page.getByRole('listitem').filter({hasText: tool})).toContainText('정유진 결재 대기');

  // The period of 윤지호's delegation to 김서연 is over; 정유진's to 한서진 is not.
  await choose(page, /예제 사용자/, /김서연/);
  await page.getByText('결재 대기', {exact: true}).click();
  await expect(count(page, '결재 대기 0건')).toBeVisible();
  await choose(page, /예제 사용자/, /한서진/);
  await expect(count(page, '결재 대기 2건')).toBeVisible();
  await expect(page.getByRole('listitem').filter({hasText: tool})).toContainText('대결');
  await button(page, tool).click();
  await expect(page.getByText(/정유진님의 출장 기간에 대신 처리합니다/)).toBeVisible();
  await expect(button(page, '전결')).toHaveCount(0);
  await button(page, '반려').click();
  const reject = dialog(page, '문서 반려');
  await reject.getByRole('textbox').fill('계약 기간을 적어주세요');
  await button(reject, '반려').click();
  await expect(count(page, '결재 대기 1건')).toBeFocused();

  await choose(page, /예제 사용자/, /김서연/);
  await menu(page, '내 기안');
  await button(page, tool).click();
  await expect(line(page).nth(1)).toContainText('한서진님이 대결');
  await expect(history(page).nth(3)).toContainText('한서진 대결 반려');
  await expect(history(page).nth(3)).toContainText('원래 결재권자 정유진');
  await button(page, '수정해서 다시 상신').click();
  await field(page, /신청 내용/).fill('2027년 1월부터 1년 동안 사용합니다.');
  await button(page, '다시 상신').click();
  await expect(title(page, tool)).toBeFocused();
  // The new round starts from the first step and every earlier decision stays.
  await expect(history(page)).toHaveCount(5);
  await expect(history(page).nth(2)).toContainText('예산을 확인했습니다.');
  await expect(history(page).nth(4)).toContainText('2회차');
  await expect(line(page).nth(0)).toContainText('결재 차례');
  await expect(line(page).nth(1)).toContainText('병렬 2명 중 0명 승인');
  await noOverflow(page);
});

test('approvals: a final decision skips the later steps only within the limit', both, async ({page}) => {
  await open(page);
  await button(page, '결산용 모니터 4대 구매').click();
  await expect(button(page, '승인')).toBeVisible();
  await expect(button(page, '전결')).toHaveCount(0);
  await button(page, '목록으로').click();
  await button(page, document).click();
  await expect(page.getByText(/500,000원 이하 문서이므로/)).toBeVisible();
  await button(page, '전결').click();
  const final = dialog(page, '문서 전결');
  await expect(final).toContainText('남은 윤지호님의 결재는 생략합니다.');
  await button(final, '전결').click();
  await expect(count(page, '결재 대기 2건')).toBeFocused();
  await page.getByText('처리 완료', {exact: true}).click();
  await button(page, document).click();
  await expect(line(page).nth(0)).toContainText('전결');
  await expect(line(page).nth(1)).toContainText('전결로 생략');
  await expect(history(page).last()).toContainText('이도현 전결');
  await expect(history(page).last()).toContainText('남은 결재 단계 생략');
});

test('approvals: a recall and an approval that cross keep only the first one', both, async ({page}) => {
  await open(page);
  await menu(page, '내 기안');
  await button(page, room).click();
  await button(page, '결재자가 먼저 승인하게 하기').click();
  await expect(line(page).first()).toContainText('결재 차례');
  await button(page, '회수').click();
  await button(dialog(page, '문서를 회수할까요?'), '회수').click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('정유진님이 먼저 승인했습니다. 회수하지 않고');
  await expect(title(page, room)).toBeFocused();
  await expect(history(page)).toHaveCount(2);
  await expect(page.getByText('결재 완료', {exact: true})).toBeVisible();
  await expect(button(page, '회수')).toHaveCount(0);

  // The other way round: the document leaves the approver's list and says why.
  await menu(page, '결재함');
  await button(page, document).click();
  await button(page, '기안자가 먼저 회수하게 하기').click();
  await button(page, '승인').click();
  await button(dialog(page, '문서 승인'), '승인').click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('김서연님이 먼저 회수했습니다. 승인하지 않고');
  await expect(count(page, '결재 대기 2건')).toBeFocused();
  await expect(button(page, document)).toHaveCount(0);

  await choose(page, /예제 사용자/, /김서연/);
  await menu(page, '내 기안');
  await button(page, document).click();
  await button(page, '수정해서 다시 상신').click();
  await expect(title(page, '회수 문서 수정')).toBeVisible();
  await button(page, '다시 상신').click();
  await expect(history(page)).toHaveCount(3);
  await expect(history(page).nth(1)).toContainText('김서연 회수');
});

test('approvals: recalling after a failed request works with the keyboard', both, async ({page}) => {
  await open(page);
  await menu(page, '내 기안');
  await button(page, room).press('Enter');
  await situation(page, '다음 저장 실패');
  await button(page, '회수').press('Enter');
  const ask = dialog(page, '문서를 회수할까요?');
  await expect(button(ask, '취소')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(ask.getByRole('alert')).toBeVisible();
  await expect(line(page).first()).toContainText('결재 차례');
  await button(ask, '다시 시도').press('Enter');
  await expect(ask).toBeHidden();
  await expect(title(page, room)).toBeFocused();
  await expect(page.getByText('회수한 문서입니다')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(button(page, '목록으로')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, '수정해서 다시 상신')).toBeFocused();
  await noOverflow(page);
});

test('approvals: a parallel step is built and checked in the editor', both, async ({page}) => {
  await open(page);
  await button(page, '새 기안').click();
  await field(page, /제목/).fill('사무실 이전 견적');
  await amount(page).fill('900000');
  await field(page, /신청 내용/).fill('견적서 두 곳을 비교했습니다.');
  await choose(page, /1차 결재자/, /윤지호/);
  await button(page, '1차에 함께 검토할 사람 추가').click();
  const second = page.getByRole('combobox', {name: /1차 병렬 결재자 2/});
  await expect(second).toBeFocused();
  await button(page, '상신').click();
  await expect(page.getByText('결재자를 골라주세요.')).toBeVisible();
  await expect(second).toBeFocused();
  await second.click();
  await expect(page.getByRole('option', {name: /윤지호/})).toBeDisabled();
  await page.getByRole('option', {name: /정유진/}).click();
  await noOverflow(page);
  await button(page, '상신').click();
  await expect(title(page, '사무실 이전 견적')).toBeFocused();
  await expect(line(page).first()).toContainText('병렬 2명 중 0명 승인');
  await expect(page.getByText('윤지호 외 1명 결재 대기')).toBeVisible();
});

test('approvals: unsaved input asks before leaving and the button stays under the pointer', both, async ({page}) => {
  await open(page);
  await menu(page, '내 기안');
  await button(page, '디자인 도구 연간 구독').click();
  await button(page, '수정해서 다시 상신').click();
  await amount(page).fill('3564000');
  // The amount is reported while this button is pressed, so its place must not change.
  await button(page, '수정 취소').click();
  await button(page, '계속 작성').click();
  await expect(amount(page)).toHaveValue('3,564,000');
  await menu(page, '결재함');
  await button(page, '계속 작성').click();
  await button(page, '수정 취소').click();
  await button(page, '버리기').click();
  await expect(title(page, '디자인 도구 연간 구독')).toBeFocused();
  await expect(page.getByText('3,240,000원')).toBeVisible();
  await button(page, '목록으로').click();
  await button(page, '재택근무 장비 구매 삭제').click();
  await button(dialog(page, /삭제할까요/), '삭제').click();
  await expect(button(page, '재택근무 장비 구매')).toHaveCount(0);
  await expect(count(page, '기안 문서 2건')).toBeFocused();
});

test('approvals: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  await button(page, document).click();
  await expect(title(page, document)).toBeVisible();
  await audit();
  await button(page, '목록으로').click();
  await choose(page, /예제 사용자/, /한서진/);
  await button(page, tool).click();
  await expect(line(page).nth(1)).toContainText('병렬');
  await audit();
  await button(page, '목록으로').click();
  await choose(page, /예제 사용자/, /이도현/);
  await menu(page, '내 기안');
  await button(page, '디자인 도구 연간 구독').click();
  await button(page, '수정해서 다시 상신').click();
  await expect(title(page, '반려 문서 수정')).toBeVisible();
  await button(page, '1차에 함께 검토할 사람 추가').click();
  await audit();
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '버리기').click();
  await button(page, '다시 조회').click();
  await expect(count(page, '기안 문서 3건')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('기안한 문서가 없습니다')).toBeVisible();
  await audit();
});

test('approvals: enhanced inbox follows the selected document and returns to it on narrow screens', {tag: ['@mobile', '@theme']}, async ({page, isMobile}) => {
  await page.goto('/index.html?template=approvals&layout=enhanced');
  const list = page.locator('.inbox-pane');
  await expect(list).toBeVisible();
  const purchase = list.locator('.doc-type.purchase').first();
  await expectIcon(purchase, 'shopping-cart');
  await expect(purchase.locator('svg')).toHaveCSS('width', '16px');
  if (isMobile) await expect(page.locator('.sheet')).toHaveCount(0);
  else await expect(page.locator('.sheet h2').first()).toHaveText(document);
  const leave = button(list, /연차 휴가/);
  await leave.click();
  await expect(page.getByRole('heading', {name: '연차 휴가'})).toBeFocused();
  if (isMobile) await expect(list).toBeHidden();
  else await expect(leave).toHaveAttribute('aria-current', 'true');
  await page.locator('.history-open summary').click();
  await expect(page.locator('.apv-history')).toContainText('1회차');
  await noOverflow(page);
  await button(page, '목록으로').click();
  await expect(leave).toBeFocused();
  await button(page, '처리 완료').click();
  await expect(leave).toHaveCount(0);
  await noOverflow(page);
});

test('approvals: changing the enhanced preview width keeps an unfinished decision', async ({page}) => {
  await page.goto('/index.html?template=approvals&layout=enhanced');
  await button(page, '반려').click();
  const reason = dialog(page, '문서 반려').getByRole('textbox');
  await reason.fill('첨부 확인');
  await page.setViewportSize({width: 320, height: 740});
  await expect(page.locator('.inbox-pane')).toBeHidden();
  await expect(reason).toHaveValue('첨부 확인');
  await page.keyboard.press('Escape');
  await expect(dialog(page, '문서 반려')).toBeHidden();
  await expect(button(page, '반려')).toBeFocused();
});
