const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// Reconciling the ledger with deposits and closing a month (?template=settlement).
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const detail = page => page.getByRole('dialog', {name: /^거래 S-/});
const title = page => page.locator('#stl-title');
const total = (page, name) => page.locator('.stl-totals > div').filter({has: page.locator('dt', {hasText: new RegExp(`^${name}`)})}).locator('dd');
const line = page => page.locator('main').getByRole('status').filter({hasText: '= 잔여 차액'});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const show = async (page, name) => {
  await expect(title(page)).toBeVisible();
  const select = page.getByRole('combobox', {name: /^대사 결과/});
  // Changing the period reloads the book. Both controls are absent while it loads.
  const group = page.getByRole('group', {name: '대사 결과', exact: true});
  await expect(select.or(group)).toBeVisible();
  if (await select.count()) await choose(page, page, /^대사 결과/, new RegExp(`^${name} \\d`));
  else await button(group, new RegExp(`^${name} \\d`)).click();
  await expect(title(page)).toContainText(`${name} 거래`);
};
const openMatch = async (page, reference) => {
  await button(page.locator('main'), reference).click();
  await expect(detail(page)).toBeVisible();
};
const open = async page => {
  await page.goto('/index.html?template=settlement');
  await expect(title(page)).toHaveText('전체 거래 25건');
};
const audit = async page => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations()
      .filter(animation => animation.effect?.getComputedTiming().endTime < Infinity)
      .map(animation => animation.finished));
  });
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};

test('settlement: a difference is adjusted once after an error and every total follows', all, async ({page}) => {
  await open(page);
  await expect(total(page, '원장 합계')).toHaveText('17,485,000원');
  await expect(total(page, '입금 합계')).toHaveText('17,088,000원');
  await expect(total(page, '잔여 차액')).toHaveText('377,000원');
  await openMatch(page, 'S-2611-001');
  const drawer = detail(page), amount = drawer.getByRole('spinbutton', {name: /조정 금액/}), save = button(drawer, '조정 저장');
  await expect(drawer).toContainText('100,000원 − 90,000원 = 10,000원');
  await expect(drawer.getByText('조정한 기록이 없습니다.')).toBeVisible();
  await amount.fill('12000');
  await save.click();
  await expect(drawer.getByText('남은 차액 10,000원보다 많이 조정할 수 없습니다.')).toBeVisible();
  await expect(drawer.getByText('조정 사유를 골라주세요.')).toBeVisible();
  await expect(amount).toBeFocused();
  await audit(page);
  await amount.fill('4000');
  await page.keyboard.press('Tab');
  await expect(drawer.getByText('저장하면 잔여 차액 6,000원 부족, 이 기간의 미해결 7건이 됩니다.')).toBeVisible();
  await amount.fill('10000');
  await page.keyboard.press('Tab');
  await expect(drawer.getByText('저장하면 잔여 차액 없음, 이 기간의 미해결 6건이 됩니다.')).toBeVisible();
  await choose(page, drawer, /조정 사유/, '기타');
  await save.click();
  await expect(drawer.getByRole('textbox', {name: /메모/})).toBeFocused();
  await drawer.getByRole('textbox', {name: /메모/}).fill('현장 할인 반영');
  // Closing asks first, and the input survives.
  await page.keyboard.press('Escape');
  await button(page, '계속 입력').click();
  await button(drawer, '닫기').click();
  await button(page, '계속 입력').click();
  await expect(drawer.getByRole('textbox', {name: /메모/})).toHaveValue('현장 할인 반영');
  await button(drawer, '닫기').click();
  await button(page, '버리기').click();
  await expect(drawer).toBeHidden();

  await situation(page, '다음 저장 실패');
  await openMatch(page, 'S-2611-001');
  await choose(page, drawer, /조정 사유/, '결제 수수료');
  await drawer.getByRole('textbox', {name: /메모/}).fill('11월 수수료');
  await save.click();
  await expect(drawer.getByRole('alert')).toContainText('입력한 금액과 사유는 그대로');
  await expect(amount).toHaveValue('10,000');
  await expect(drawer.getByRole('textbox', {name: /메모/})).toHaveValue('11월 수수료');
  await expect(total(page, '미해결')).toHaveText('7건');
  await audit(page);
  await save.click();
  await expect(drawer.getByRole('heading', {name: '잔여 차액 없음'})).toBeFocused();
  // One adjustment only, next to the untouched originals.
  await expect(button(drawer, /조정 취소$/)).toHaveCount(1);
  await expect(drawer).toContainText('100,000원 − 90,000원 = 10,000원');
  await expect(save).toHaveCount(0);
  await audit(page);
  await button(drawer, '닫기').click();
  await expect(button(page.locator('main'), 'S-2611-001')).toBeFocused();
  await expect(total(page, '원장 합계')).toHaveText('17,485,000원');
  await expect(total(page, '입금 합계')).toHaveText('17,088,000원');
  await expect(total(page, '조정 합계')).toHaveText('30,000원');
  await expect(total(page, '잔여 차액')).toHaveText('367,000원');
  await expect(total(page, '미해결')).toHaveText('6건');
});

test('settlement: results are written out and the parts add up to the same totals', both, async ({page}) => {
  await open(page);
  const parts = {ledger: 0, deposit: 0, count: 0};
  for (const name of ['일치', '금액 차이', '입금 누락', '원장 누락', '중복 후보']) {
    await show(page, name);
    const [, ledger, deposit] = (await line(page).textContent()).match(/원장 ([\d,]+)원 − 입금 ([\d,]+)원/);
    parts.ledger += Number(ledger.replaceAll(',', ''));
    parts.deposit += Number(deposit.replaceAll(',', ''));
    parts.count += Number((await title(page).textContent()).match(/(\d+)건/)[1]);
    // The totals above the list do not depend on the filter.
    await expect(total(page, '원장 합계')).toHaveText('17,485,000원');
  }
  expect(parts).toEqual({ledger: 17485000, deposit: 17088000, count: 25});
  await openMatch(page, 'S-2611-009');
  await expect(detail(page)).toContainText('같은 거래번호와 금액으로 두 번 이상');
  await expect(detail(page)).toContainText('재전송 입금');
  await page.keyboard.press('Escape');
  await show(page, '원장 누락');
  await openMatch(page, 'S-2611-017');
  await expect(detail(page)).toContainText('원장에 없는 거래입니다.');
  await page.keyboard.press('Escape');
  await show(page, '입금 누락');
  await openMatch(page, 'S-2611-015');
  await expect(detail(page)).toContainText('들어온 입금이 없습니다.');
  await page.keyboard.press('Escape');
  // Two deposits that add up to the ledger are not a difference.
  await show(page, '일치');
  await openMatch(page, 'S-2611-007');
  await expect(detail(page)).toContainText('입금 2건의 합계가 원장과 같습니다.');
  await page.keyboard.press('Escape');
  await choose(page, page, /^거래처/, '온담페이');
  await expect(total(page, '미해결')).toHaveText('2건');
});

test('settlement: a month closes only when nothing is open and is read only afterwards', all, async ({page}) => {
  await open(page);
  await expect(button(page, '기간 마감')).toHaveCount(0);
  await button(page, '미해결 7건 확인').click();
  const blocked = page.getByRole('dialog', {name: '2026년 11월은 아직 마감할 수 없습니다'});
  await expect(blocked.getByRole('listitem')).toHaveCount(7);
  await expect(blocked.getByRole('listitem').first()).toContainText('온담페이 · 금액 차이');
  await audit(page);
  await button(blocked, 'S-2611-024').click();
  await expect(blocked).toBeHidden();
  await expect(detail(page)).toContainText('거래 S-2611-024');
  await page.keyboard.press('Escape');
  await expect(detail(page)).toBeHidden();

  await choose(page, page, /^기간/, '2026년 10월');
  await expect(title(page)).toHaveText('전체 거래 8건');
  await expect(button(page, '미해결 1건 확인')).toBeVisible();
  await openMatch(page, 'S-2610-001');
  await choose(page, detail(page), /조정 사유/, '결제 수수료');
  await button(detail(page), '조정 저장').click();
  await expect(detail(page).getByRole('heading', {name: '잔여 차액 없음'})).toBeFocused();
  await button(detail(page), '닫기').click();
  await expect(total(page, '미해결')).toHaveText('0건');
  await expect(button(page, /미해결 \d+건 확인/)).toHaveCount(0);
  await situation(page, '다음 저장 실패');
  await button(page, '기간 마감').click();
  const confirm = page.getByRole('dialog', {name: '2026년 10월을 마감할까요?'});
  await button(confirm, '마감').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await audit(page);
  await button(confirm, '다시 시도').click();
  await expect(confirm).toBeHidden();
  await expect(title(page)).toBeFocused();
  await expect(button(page, '기간 마감')).toHaveCount(0);
  await openMatch(page, 'S-2610-001');
  await expect(detail(page)).toContainText('2026년 10월은 마감해 조정을 더하거나 취소할 수 없습니다.');
  await expect(button(detail(page), /조정 (저장|취소)$/)).toHaveCount(0);
  await expect(detail(page)).toContainText('결제 수수료');
  await page.keyboard.press('Escape');

  await button(page.getByRole('navigation', {name: '주요 메뉴'}), '월별 마감').click();
  await expect(page.getByText('마감', {exact: true}).locator('visible=true')).toHaveCount(2);
  await audit(page);
  await button(page, '2026년 9월').click();
  await expect(title(page)).toHaveText('전체 거래 6건');
  await expect(page.getByText(/윤지호 마감$/)).toBeVisible();
});

for (const layout of ['basic', 'enhanced']) {
  test(`settlement: the ${layout} main action counts every partner until all are resolved`, both, async ({page}) => {
    await page.goto(`/index.html?template=settlement${layout === 'enhanced' ? '&layout=enhanced' : ''}`);
    await expect(button(page, '미해결 7건 확인')).toBeVisible();
    await expect(button(page, '기간 마감')).toHaveCount(0);
    // The totals follow the chosen partner. The main action still counts the whole month and says so.
    await choose(page, page, /^거래처/, '온담페이');
    if (layout === 'enhanced') await expect(button(page, '미해결 2건')).toBeVisible();
    else await expect(total(page, '미해결')).toHaveText('2건');
    const check = button(page, '전체 미해결 7건 확인');
    await check.focus();
    await page.keyboard.press('Enter');
    const blocked = page.getByRole('dialog', {name: '2026년 11월은 아직 마감할 수 없습니다'});
    await expect(blocked.getByRole('listitem')).toHaveCount(7);
    await page.keyboard.press('Escape');
    await expect(blocked).toBeHidden();
    await expect(check).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    // October has one open transaction, and it belongs to another partner than the chosen one.
    await choose(page, page, /^기간/, '2026년 10월');
    await expect(button(page, '전체 미해결 1건 확인')).toBeVisible();
    await choose(page, page, /^거래처/, '한빛몰');
    await button(page, '전체 미해결 1건 확인').click();
    await button(page.getByRole('dialog', {name: '2026년 10월은 아직 마감할 수 없습니다'}), 'S-2610-001').click();
    await choose(page, detail(page), /조정 사유/, '결제 수수료');
    await button(detail(page), '조정 저장').click();
    await expect(detail(page).getByRole('heading', {name: '잔여 차액 없음'})).toBeFocused();
    await button(detail(page), '닫기').click();
    await expect(detail(page)).toBeHidden();
    await expect(button(page, /미해결 \d+건 확인/)).toHaveCount(0);
    await button(page, '기간 마감').click();
    await expect(page.getByRole('dialog', {name: '2026년 10월을 마감할까요?'})).toContainText('모든 거래처의 거래 8건');
  });
}

test('settlement: the keyboard alone cancels an adjustment and the record stays', both, async ({page}) => {
  await open(page);
  await show(page, '금액 차이');
  const reference = button(page.locator('main'), 'S-2611-011');
  await reference.focus();
  await page.keyboard.press('Enter');
  const drawer = detail(page);
  await expect(drawer.getByRole('heading', {name: '잔여 차액 없음'})).toBeVisible();
  const cancel = button(drawer, '결제 수수료 20,000원 조정 취소');
  for (let count = 0; count < 5 && !await cancel.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const confirm = page.getByRole('dialog', {name: '조정을 취소할까요?'});
  await expect(button(confirm, '돌아가기')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(confirm).toBeHidden();
  await expect(drawer.getByRole('heading', {name: '잔여 차액 20,000원 부족'})).toBeFocused();
  await expect(drawer).toContainText('윤지호 취소 · 합계에서 제외');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(reference).toBeFocused();
  await expect(total(page, '조정 합계')).toHaveText('0원');
  await expect(total(page, '미해결')).toHaveText('8건');
});

test('settlement: a failed month is asked for again under the same conditions', both, async ({page}) => {
  await open(page);
  await choose(page, page, /^기간/, '2026년 10월');
  await choose(page, page, /^거래처/, '한빛몰');
  await show(page, '일치');
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('2026년 10월 정산 내역을 불러오지 못했습니다');
  await button(page, '다시 조회').click();
  await expect(title(page)).toHaveText('일치 거래 2건');
  await situation(page, '처음 데이터로 되돌리기');
  await expect(title(page)).toHaveText('전체 거래 25건');
});

test('settlement: enhanced progress opens only unresolved transactions and keeps the overall totals', all, async ({page}) => {
  await page.goto('/index.html?template=settlement&layout=enhanced');
  const progress = page.getByRole('progressbar', {name: '대사 진행률'});
  await expect(progress).toHaveAttribute('aria-valuenow', '18');
  await expect(progress).toHaveAttribute('aria-valuemax', '25');
  await button(page, '미해결 7건').click();
  await expect(title(page)).toBeFocused();
  await expect(line(page)).toContainText('미해결 7건');
  await expect(progress).toHaveAttribute('aria-valuenow', '18');
  await expect(button(page, /^S-2611-002$/)).toHaveCount(0);
  await openMatch(page, 'S-2611-001');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
