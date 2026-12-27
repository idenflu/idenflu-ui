const {test, expect} = require('@playwright/test');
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
  await expect(count(page, '결재 대기 0건')).toBeFocused();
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
  await menu(page, '내 기안');
  await button(page, '디자인 도구 연간 구독').click();
  await button(page, '수정해서 다시 상신').click();
  await expect(title(page, '반려 문서 수정')).toBeVisible();
  await audit();
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(count(page, '기안 문서 3건')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('기안한 문서가 없습니다')).toBeVisible();
  await audit();
});
