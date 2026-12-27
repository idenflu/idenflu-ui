const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// ?template=support. The path under test is a customer's question → answer → another agent taking over.
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const field = (scope, name) => scope.getByRole('textbox', {name, exact: true});
const heading = (page, level, name) => page.getByRole('heading', {level, name, exact: true});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const state = page => page.getByRole('region', {name: '처리 상태'});
const history = page => page.getByRole('region', {name: '상담 내역'}).getByRole('listitem');
const row = (page, name) => page.getByRole('listitem').filter({has: button(page, name)});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const order = '주문 내역 연동이 중간에 멈춥니다', invoice = '12월 세금계산서를 다시 받고 싶어요', invite = '직원 초대 메일이 오지 않아요';

test.beforeEach(async ({page}) => {
  await page.goto('/index.html?template=support');
  await expect(heading(page, 2, '상담 4건')).toBeVisible();
});

test('support: search and status stay after reading a ticket and the customer’s other tickets', both, async ({page}) => {
  const search = page.getByRole('searchbox', {name: '상담 검색'});
  await search.fill('010 2345');
  await expect(heading(page, 2, '상담 2건')).toBeVisible();
  await page.getByText('처리 중', {exact: true}).first().click();
  await expect(heading(page, 2, '처리 중 상담 1건')).toBeVisible();
  await button(page, order).click();
  await expect(heading(page, 1, order)).toBeFocused();
  await expect(page.getByRole('region', {name: '고객 정보'})).toContainText('010-2345-6701');
  await button(page.getByRole('region', {name: /다른 상담 2건/}), '카드 결제가 두 번 되었습니다').click();
  await expect(heading(page, 1, '카드 결제가 두 번 되었습니다')).toBeFocused();
  // Another agent finished this one, so only a memo can be added.
  await expect(button(page, '답변 보내기')).toHaveCount(0);
  await expect(state(page).getByRole('button')).toHaveCount(0);
  await button(page.getByRole('region', {name: /다른 상담 2건/}), order).click();
  await button(page, '목록으로').click();
  await expect(button(page, order)).toBeFocused();
  await expect(search).toHaveValue('010 2345');
  await search.fill('없는 고객');
  await expect(page.getByText('조건에 맞는 상담이 없습니다')).toBeVisible();
  await button(page, '조건 지우기').click();
  await expect(search).toBeFocused();
  await expect(heading(page, 2, '상담 4건')).toBeVisible();
  await noOverflow(page);
});

test('support: an answer and a memo keep their own text through a failed request', both, async ({page}) => {
  await button(page, order).click();
  const reply = field(page, '고객 답변'), memo = field(page, '내부 메모');
  await button(page, '답변 보내기').click();
  await expect(page.getByText('답변 내용을 입력해주세요.')).toBeVisible();
  await expect(reply).toBeFocused();
  await reply.fill('연동을 다시 시작했습니다.');
  await page.getByText('내부 메모', {exact: true}).first().click();
  await expect(memo).toHaveValue('');
  await memo.fill('E-407 재시작으로 해결');
  // A conclusion would strand the unsent answer, so it is shown instead.
  await button(page, '상담 완료').click();
  await expect(reply).toBeFocused();
  await expect(page.getByText('작성 중인 답변을 먼저 보내거나 지워주세요.')).toBeVisible();
  await expect(reply).toHaveValue('연동을 다시 시작했습니다.');

  await button(page, '목록으로').click();
  await expect(row(page, order)).toContainText('작성 중');
  await button(page, order).click();
  await situation(page, '다음 저장 실패');
  await button(page, '답변 보내기').click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(reply).toHaveValue('연동을 다시 시작했습니다.');
  await expect(state(page)).toContainText('처리 중');
  await expect(history(page)).toHaveCount(4);
  await button(page, '답변 보내기').click();
  await expect(history(page)).toHaveCount(5);
  await expect(history(page).last()).toContainText('김서연 답변');
  await expect(state(page)).toContainText('회신 대기');
  await expect(reply).toHaveValue('');
  await page.getByText('내부 메모', {exact: true}).first().click();
  await expect(memo).toHaveValue('E-407 재시작으로 해결');
  await button(page, '메모 남기기').click();
  await expect(history(page).last()).toContainText('김서연 내부 메모');
  await expect(state(page)).toContainText('회신 대기');

  await situation(page, '다음 저장 실패');
  await button(page, '상담 완료').click();
  await expect(state(page).getByRole('alert')).toBeVisible();
  await expect(state(page)).toContainText('회신 대기');
  await button(page, '상담 완료').click();
  await expect(button(page, '다시 열기')).toBeVisible();
  await expect(button(page, '답변 보내기')).toHaveCount(0);
  await button(page, '다시 열기').click();
  await expect(state(page)).toContainText('처리 중');
  await expect(history(page).last()).toContainText('다시 엶');
  await noOverflow(page);
});

test('support: a transfer needs a reason, survives an error and arrives with its history', both, async ({page}) => {
  await button(page, invoice).click();
  await button(state(page), '이관').click();
  const dialog = page.getByRole('dialog', {name: '상담 이관'}), submit = button(dialog, '이관');
  await submit.click();
  await expect(dialog.getByText('받을 담당자를 골라주세요.')).toBeVisible();
  await expect(dialog.getByRole('combobox', {name: /받을 담당자/})).toBeFocused();
  await dialog.getByRole('combobox', {name: /받을 담당자/}).click();
  await expect(page.getByRole('option', {name: /최다은/})).toBeDisabled();
  await page.getByRole('option', {name: /이수민/}).click();
  await choose(page, dialog, /이관 사유/, '기타');
  await submit.click();
  await expect(dialog.getByRole('textbox')).toBeFocused();
  await expect(dialog.getByText('이관하는 이유를 적어주세요.')).toBeVisible();
  await choose(page, dialog, /이관 사유/, '결제·정산 확인 필요');
  await expect(dialog.getByText('이관하는 이유를 적어주세요.')).toHaveCount(0);
  await dialog.getByRole('textbox').fill('새 사업자등록증은 확인했습니다.');
  // The situation menu is behind the dialog, so the failure is set before opening it again.
  await button(dialog, '취소').click();
  await expect(button(state(page), '이관')).toBeFocused();
  await situation(page, '다음 저장 실패');
  await button(state(page), '이관').click();
  await choose(page, dialog, /받을 담당자/, /이수민/);
  await choose(page, dialog, /이관 사유/, '결제·정산 확인 필요');
  await dialog.getByRole('textbox').fill('새 사업자등록증은 확인했습니다.');
  await submit.click();
  await expect(dialog.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(dialog.getByRole('textbox')).toHaveValue('새 사업자등록증은 확인했습니다.');
  await submit.click();
  await expect(dialog).toBeHidden();
  await expect(heading(page, 1, invoice)).toBeFocused();
  await expect(state(page)).toContainText('담당 이수민');
  await expect(button(state(page), '이관')).toHaveCount(0);
  await expect(history(page).last()).toContainText('이수민님에게 이관 · 결제·정산 확인 필요');
  await button(page, '목록으로').click();
  await expect(heading(page, 2, '상담 3건')).toBeFocused();
  await expect(button(page, invoice)).toHaveCount(0);

  await choose(page, page, /예제 사용자/, /이수민/);
  await button(page, invoice).click();
  await expect(history(page).last()).toContainText('새 사업자등록증은 확인했습니다.');
  await expect(button(page, '답변 보내기')).toBeVisible();
  await noOverflow(page);
});

test('support: an unassigned ticket is taken with the keyboard', both, async ({page}) => {
  await menu(page, '전체 상담');
  await expect(row(page, invite)).toContainText('담당자 없음');
  await button(page, invite).press('Enter');
  await expect(heading(page, 1, invite)).toBeFocused();
  await expect(page.getByText('상담을 맡으면 고객에게 답할 수 있습니다.')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(button(page, '목록으로')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button(page, '상담 맡기')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(state(page)).toContainText('담당 김서연');
  await expect(heading(page, 1, invite)).toBeFocused();
  await field(page, '고객 답변').fill('초대를 다시 보냈습니다.');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(history(page).last()).toContainText('초대를 다시 보냈습니다.');
  await menu(page, '내 상담');
  await expect(row(page, invite)).toContainText('회신 대기');
});

test('support: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await audit();
  await button(page, invoice).click();
  await field(page, '고객 답변').fill('다시 발행하겠습니다.');
  await audit();
  // A failed load keeps the open ticket and the unsent answer.
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(field(page, '고객 답변')).toHaveValue('다시 발행하겠습니다.');
  await field(page, '고객 답변').fill('');
  await button(state(page), '이관').click();
  const dialog = page.getByRole('dialog', {name: '상담 이관'});
  await button(dialog, '이관').click();
  await expect(dialog.getByText('이관 사유를 골라주세요.')).toBeVisible();
  await expect.poll(() => dialog.evaluate(node => node.getAnimations({subtree: true}).filter(item => item.playState === 'running').length)).toBe(0);
  await audit();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('맡은 상담이 없습니다')).toBeVisible();
  await audit();
  await menu(page, '전체 상담');
  await expect(page.getByText('들어온 상담이 없습니다')).toBeVisible();
  await audit();
});
