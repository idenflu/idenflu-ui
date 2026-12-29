const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// ?template=jobs. The example server works out what it has sent from the clock, so a fixed time
// stops the jobs and pass() moves them on by an exact number of customers (400ms each).
const start = Date.parse('2026-12-27T09:12:00');
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const title = (page, name) => page.getByRole('heading', {name});
const row = (page, id) => page.getByRole('listitem').filter({hasText: id});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const pass = (page, seconds) => page.clock.setFixedTime(start + seconds * 1000);
const choose = async (page, scope, option) => {
  await scope.getByRole('combobox', {name: /보낼 안내/}).click();
  await page.getByRole('option', {name: option}).click();
};

test.beforeEach(async ({page}) => {
  await pass(page, 0);
  await page.goto('/index.html?template=jobs');
  await expect(title(page, '모든 작업 5건')).toBeVisible();
});

test('a job goes on in another menu and only its failures are sent again', both, async ({page}) => {
  await situation(page, '데이터 없이 시작');
  await button(page, '거래처 고르기').click();
  for (const name of ['가온식품', '마루커피', '차오름식자재']) await page.getByRole('checkbox', {name: new RegExp(name)}).check();
  await situation(page, '다음 저장 실패');
  await button(page, '3곳에 보내기').click();
  const send = dialog(page, '안내 보내기'), submit = button(send, '보내기 시작');
  await submit.click();
  await expect(send.getByRole('combobox')).toBeFocused();
  await choose(page, send, '거래명세서 발송');
  await submit.click();
  await expect(send.getByRole('alert')).toContainText('선택한 거래처는 그대로');
  await submit.click();
  await expect(send).toBeHidden();
  await expect(title(page, '거래처 36곳')).toBeFocused();
  await expect(page.getByRole('region', {name: '처리 중인 작업'})).toContainText('3곳 중 0곳 처리');
  await pass(page, 2);
  await expect(page.getByText('거래명세서 발송을 마쳤습니다. 2곳에 보내지 못했습니다.')).toBeVisible();
  await button(page, '작업 보기').click();

  const heading = page.getByRole('heading', {level: 1, name: '거래명세서 발송'});
  await expect(heading).toBeFocused();
  await expect(page.getByText('1곳은 이메일을 고쳐야 합니다.')).toBeVisible();
  const edit = button(page, '마루커피 이메일 수정');
  await edit.click();
  const form = dialog(page, '마루커피 이메일 수정'), email = form.getByRole('textbox', {name: /이메일/});
  await button(form, '저장').click();
  await expect(form.getByText('지금 등록된 주소와 같습니다.')).toBeVisible();
  await expect(email).toBeFocused();
  await email.fill('billing@maru.example');
  await button(form, '저장').click();
  await expect(form).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(page.getByText('주소를 고쳤습니다. 다시 시도하세요')).toBeVisible();

  await button(page, /실패한 2곳 다시 시도$/).click();
  await expect(heading).toBeFocused();
  await expect(page.getByText('3곳 중 1곳 처리')).toBeVisible();
  await pass(page, 4);
  await expect(page.getByText('완료 3', {exact: true})).toBeVisible();
  // The customer that already got the mail is not sent another one.
  await expect(page.getByText('2번째 시도에서 보냈습니다')).toHaveCount(2);
  await expect(page.getByText('보냈습니다', {exact: true})).toHaveCount(1);
  await noOverflow(page);
  await button(page, '작업 목록').click();
  await expect(button(page, /거래명세서 발송 .+ 상세$/)).toBeFocused();
});

test('cancelling keeps what was sent, and a job that ended first is left alone', both, async ({page}) => {
  await expect(row(page, 'J-2404')).toContainText('30곳 중 8곳 처리');
  await expect(row(page, 'J-2405')).toContainText('앞선 작업 1개');
  await pass(page, 4);
  await expect(row(page, 'J-2404')).toContainText('30곳 중 18곳 처리');
  const ask = dialog(page, '작업을 취소할까요?');
  await button(page, /J-2404 작업 취소$/).click();
  await expect(ask).toContainText('이미 처리한 18곳은 되돌릴 수 없습니다. 남은 12곳에는 보내지 않습니다.');
  await button(ask, '작업 취소').click();
  await expect(ask).toBeHidden();
  await expect(title(page, '모든 작업 5건')).toBeFocused();
  await expect(row(page, 'J-2404')).toContainText('완료 16 · 실패 2 · 보내지 않음 12');
  // The next job in line takes over.
  await pass(page, 5);
  await expect(row(page, 'J-2405')).toContainText('10곳 중 2곳 처리');
  await button(page, /J-2405 작업 취소$/).click();
  await pass(page, 20);
  await expect(ask).toContainText('취소할 곳이 없습니다');
  await button(ask, '작업 취소').click();
  await expect(ask).toBeHidden();
  await expect(page.getByText('취소하기 전에 모두 처리했습니다.')).toBeVisible();
  await expect(row(page, 'J-2405')).toContainText('완료 8 · 실패 2');
  await noOverflow(page);
});

const pending = page => page.getByRole('region', {name: '확인이 필요한 요청'});
/** Starts one job for two customers with the chosen answer of the example server. */
const startWith = async (page, outcome) => {
  await page.getByRole('combobox', {name: '다음 시작 응답'}).click();
  await page.getByRole('option', {name: outcome}).click();
  for (const name of ['가온식품', '마루커피']) await page.getByRole('checkbox', {name: new RegExp(name)}).check();
  await button(page, '2곳에 보내기').click();
  const send = dialog(page, '안내 보내기');
  await choose(page, send, '거래명세서 발송');
  await button(send, '보내기 시작').click();
  return send;
};

test('a refused start stays in the dialog and is sent once when repeated', both, async ({page}) => {
  await situation(page, '데이터 없이 시작');
  await menu(page, '거래처');
  const send = await startWith(page, '접수 전 실패');
  await expect(send.getByRole('alert')).toContainText('보낸 안내는 없으므로 다시 시작해도 됩니다');
  await expect(pending(page)).toHaveCount(0);
  await button(send, '보내기 시작').click();
  await expect(send).toBeHidden();
  await menu(page, '작업 현황');
  await expect(title(page, '모든 작업 1건')).toBeVisible();
});

test('a start whose answer was lost is linked to the job that was accepted', both, async ({page}) => {
  await situation(page, '데이터 없이 시작');
  await menu(page, '거래처');
  const send = await startWith(page, '응답 유실과 첫 확인 실패');
  await expect(send).toBeHidden();
  await expect(pending(page)).toBeFocused();
  await expect(pending(page)).toContainText('거래명세서 발송 2곳: 접수 여부를 모릅니다');
  // Nothing new can start until the answer is known, and the choice of customers is kept.
  await expect(button(page, '2곳에 보내기')).toBeDisabled();
  await pass(page, 2);
  const check = button(page, '처리 여부 확인');
  await check.press('Enter');
  await expect(pending(page)).toContainText('처리 여부도 확인하지 못했습니다');
  await expect(check).toBeFocused();
  // The request waits in every menu.
  await menu(page, '작업 현황');
  await expect(pending(page)).toBeVisible();
  await noOverflow(page);
  await check.click();
  await expect(page.getByText(/이미 접수된 작업입니다. 다시 보내지 않고 J-2406에 연결했습니다/)).toBeVisible();
  await expect(pending(page)).toHaveCount(0);
  await expect(title(page, '모든 작업 1건')).toBeFocused();
  await button(page, /J-2406 상세$/).click();
  await button(page, '전체 2').click();
  // The accepted request ran once: a repeated check adds no second attempt.
  await expect(page.getByText('보냈습니다', {exact: true})).toHaveCount(1);
  await expect(page.getByText(/번째 시도에서/)).toHaveCount(0);
  await button(page, '마루커피 이메일 수정').click();
  const form = dialog(page, '마루커피 이메일 수정');
  await form.getByRole('textbox', {name: /이메일/}).fill('billing@maru.example');
  await button(form, '저장').click();
  await expect(form).toBeHidden();
  await button(page, /실패한 1곳 다시 시도$/).click();
  // The clock moves on only after the server has taken the retry.
  await expect(page.getByText('2곳 중 1곳 처리')).toBeVisible();
  await pass(page, 4);
  await expect(page.getByText('완료 2', {exact: true})).toBeVisible();
  await expect(page.getByText('2번째 시도에서 보냈습니다')).toHaveCount(1);
  await expect(page.getByText('보냈습니다', {exact: true})).toHaveCount(1);
});

test('a start that never arrived is sent again only after that is confirmed', both, async ({page}) => {
  await situation(page, '데이터 없이 시작');
  await menu(page, '거래처');
  await startWith(page, '요청이 도착하지 않음');
  await expect(pending(page)).toBeFocused();
  await expect(button(page, '다시 보내기')).toHaveCount(0);
  await button(page, '처리 여부 확인').click();
  await expect(pending(page)).toContainText('접수되지 않았습니다');
  await expect(pending(page)).toBeFocused();
  await situation(page, '다음 저장 실패');
  await button(page, '다시 보내기').click();
  await expect(pending(page)).toContainText('이번에도 접수하지 못했습니다');
  await button(page, '다시 보내기').click();
  await expect(pending(page)).toHaveCount(0);
  await expect(page.getByText('2곳에 보내기 시작했습니다.')).toBeVisible();
  await expect(title(page, '거래처 36곳')).toBeFocused();
  await menu(page, '작업 현황');
  await expect(title(page, '모든 작업 1건')).toBeVisible();
});

test('an unanswered start survives a failed load and is linked when the list is back', both, async ({page}) => {
  await menu(page, '거래처');
  await startWith(page, '접수 후 응답 유실');
  await expect(pending(page)).toBeFocused();
  await situation(page, '조회 실패로 다시 열기');
  await expect(pending(page)).toBeVisible();
  await button(page, '다시 조회').click();
  await expect(page.getByText(/J-2406에 연결했습니다/)).toBeVisible();
  await expect(pending(page)).toHaveCount(0);
  await menu(page, '작업 현황');
  await expect(title(page, '모든 작업 6건')).toBeVisible();
});

test('a failed retry can be repeated and a job that leaves the filter hands focus to the list', both, async ({page}) => {
  await page.getByText('실패 있음 1', {exact: true}).click();
  await expect(title(page, '실패 있음 1건')).toBeVisible();
  await situation(page, '다음 저장 실패');
  const retry = button(page, /J-2403 실패한 3곳 다시 시도$/);
  await retry.click();
  await expect(row(page, 'J-2403').getByRole('alert')).toBeVisible();
  await expect(retry).toBeFocused();
  await retry.click();
  await expect(title(page, '실패 있음 0건')).toBeFocused();
  await button(page, '모든 작업 보기').click();
  await expect(row(page, 'J-2403')).toContainText('24곳 중 21곳 처리 · 앞선 작업 2개');
});

test('customers in the same running job are left out', async ({page}) => {
  await menu(page, '거래처');
  await page.getByRole('checkbox', {name: /아람제과/}).check();
  await button(page, '1곳에 보내기').click();
  const send = dialog(page, '안내 보내기');
  await choose(page, send, '거래명세서 발송');
  await button(send, '보내기 시작').click();
  await expect(send).toContainText('모두 이 작업을 처리 중입니다');
  await button(send, '취소').click();
  await page.getByRole('checkbox', {name: /가온식품/}).check();
  await button(page, '2곳에 보내기').click();
  await choose(page, send, '거래명세서 발송');
  await expect(send).toContainText('1곳은 빼고 1곳에 보냅니다');
  await button(send, '보내기 시작').click();
  await expect(send).toBeHidden();
  await button(page.getByRole('status'), '작업 보기').click();
  await expect(page.getByText('1곳 중 0곳 처리 · 앞선 작업 2개')).toBeVisible();
});

test('a lost connection keeps the last progress until it is back', both, async ({page}) => {
  await page.evaluate(() => {
    const clone = window.structuredClone;
    window.structuredClone = () => {
      window.structuredClone = clone;
      throw new Error('offline');
    };
  });
  const alert = page.getByRole('alert').filter({hasText: '진행 상황을 갱신하지 못했습니다'});
  await expect(alert).toBeVisible();
  await expect(row(page, 'J-2404')).toContainText('30곳 중 8곳 처리');
  await pass(page, 4);
  await button(alert, '다시 연결').click();
  await expect(alert).toHaveCount(0);
  await expect(title(page, '모든 작업 5건')).toBeFocused();
  await expect(row(page, 'J-2404')).toContainText('30곳 중 18곳 처리');
});

test('the list, a result and the customers pass axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await audit();
  await button(page, /J-2403 상세$/).click();
  await expect(page.getByText('3곳에 보내지 못했습니다', {exact: true})).toBeVisible();
  await audit();
  await button(page, '마루커피 이메일 수정').click();
  const form = dialog(page, '마루커피 이메일 수정');
  await expect(form.getByRole('textbox', {name: /이메일/})).toBeFocused();
  // While the dialog fades in, axe would measure its colors mixed with the page behind it.
  await form.evaluate(element => Promise.allSettled(element.getAnimations({subtree: true}).map(animation => animation.finished)));
  await expect(form).toHaveCSS('opacity', '1');
  await audit();
  await page.keyboard.press('Escape');
  await menu(page, '거래처');
  await expect(title(page, '거래처 36곳')).toBeVisible();
  await audit();
  await startWith(page, '요청이 도착하지 않음');
  await expect(pending(page)).toBeFocused();
  await expect(dialog(page, '안내 보내기')).toHaveCount(0);
  await audit();
  await button(page, '처리 여부 확인').click();
  await expect(pending(page)).toContainText('접수되지 않았습니다');
  await audit();
  await button(page, '보내지 않기').click();
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(title(page, '거래처 36곳')).toBeVisible();
});
