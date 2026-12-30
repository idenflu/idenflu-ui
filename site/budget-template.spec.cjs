const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// Sharing a budget between teams and registering what they spend (?template=budget).
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 1080;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const grid = page => page.getByRole('treegrid', {name: '조직별 예산과 집행'});
const row = (page, name) => grid(page).getByRole('row').filter({has: button(page, name)});
const total = (page, name) => page.locator('.bud-totals > div').filter({has: page.locator('dt', {hasText: new RegExp(`^${name}`)})}).locator('dd');
// The chosen organization is beside the tree, or in a drawer on a narrow screen.
const detail = page => (narrow(page) ? page.getByRole('dialog', {name: / 예산$/}) : page.getByRole('complementary', {name: '선택한 조직'}));
const value = (page, name) => detail(page).locator('.bud-lines > div').filter({has: page.locator('dt', {hasText: new RegExp(`^${name}$`)})}).locator('dd');
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const open = async page => {
  await page.goto('/index.html?template=budget');
  await expect(total(page, '집행액')).toHaveText('62,150,000원');
};
const pick = async (page, name) => {
  await button(grid(page), name).click();
  await expect(detail(page).getByRole('heading', {level: 2, name, exact: true}).first()).toBeVisible();
};
const leave = async page => {
  if (!narrow(page)) return;
  await page.keyboard.press('Escape');
  await expect(detail(page)).toBeHidden();
};
const show = async (page, name) => {
  const select = page.getByRole('combobox', {name: /^표시할 팀/});
  if (await select.count()) {
    await select.click();
    await page.getByRole('option', {name}).click();
  } else await button(page.getByRole('group', {name: '표시할 팀'}), name).click();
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

test('budget: high rates carry a readable threshold even without the meter', all, async ({page}) => {
  await open(page);
  const mark = page.getByRole('img', {name: '집행률 85% 이상'});
  await expect(row(page, '디자인팀').filter({has: mark})).toBeVisible();
  await expect(row(page, '개발팀').filter({has: mark})).toHaveCount(0);
  await expect(row(page, '신사업팀')).toContainText('예산 없음');
  await expect(row(page, '신사업팀').filter({has: mark})).toHaveCount(0);
});

test('budget: going over the limit names the amount and the teams, and corrected amounts survive an error', all, async ({page}) => {
  await open(page);
  await pick(page, '마케팅본부');
  await expect(detail(page)).toContainText('전사 / 마케팅본부');
  await expect(value(page, '배정액')).toHaveText('10,000,000원');
  await audit(page);
  await button(detail(page), '하위 예산 배분').click();
  const drawer = page.getByRole('dialog', {name: '마케팅본부 예산 배분'}), save = button(drawer, '배분 저장');
  const brand = drawer.getByRole('spinbutton', {name: /브랜드팀/}), performance = drawer.getByRole('spinbutton', {name: /퍼포먼스팀/});
  await save.click();
  await expect(drawer.getByRole('alert')).toHaveText('바꾼 금액이 없습니다.');
  await brand.fill('6000000');
  await performance.fill('5000000');
  await save.click();
  await expect(drawer.getByRole('alert')).toContainText('한도를 1,000,000원 넘었습니다');
  await expect(drawer.getByRole('alert')).toContainText('브랜드팀 +2,000,000원, 퍼포먼스팀 +1,000,000원');
  await expect(brand).toBeFocused();
  await expect(drawer.getByText('다른 조직을 그대로 두면 5,000,000원까지 배정할 수 있습니다.')).toBeVisible();
  await expect(drawer.getByText('다른 조직을 그대로 두면 4,000,000원까지 배정할 수 있습니다.')).toBeVisible();
  await audit(page);
  // A team keeps at least what it has spent.
  await performance.fill('3000000');
  await save.click();
  await expect(drawer.getByText('이미 집행한 3,400,000원보다 적게 배정할 수 없습니다.')).toBeVisible();
  await expect(performance).toBeFocused();
  await performance.fill('4000000');
  await drawer.getByRole('textbox', {name: '변경 사유'}).fill('연말 캠페인');
  await expect(drawer.getByRole('alert')).toHaveCount(0);
  await button(drawer, '취소').click();
  await button(page, '계속 입력').click();
  await expect(brand).toHaveValue('6,000,000');
  await button(drawer, '취소').click();
  await button(page, '버리기').click();
  await expect(drawer).toBeHidden();

  await situation(page, '다음 저장 실패');
  if (narrow(page)) await pick(page, '마케팅본부');
  await button(detail(page), '하위 예산 배분').click();
  await expect(brand).toHaveValue('4,000,000');
  await brand.fill('6000000');
  await save.click();
  await expect(drawer.getByRole('alert')).toContainText('입력한 금액은 그대로');
  await expect(drawer).toContainText('전사 / 마케팅본부');
  await expect(brand).toHaveValue('6,000,000');
  await audit(page);
  await save.click();
  await expect(drawer).toBeHidden();
  if (narrow(page)) {
    await expect(button(grid(page), '마케팅본부')).toBeFocused();
    await pick(page, '마케팅본부');
  } else await expect(button(detail(page), '하위 예산 배분')).toBeFocused();
  await expect(value(page, '미배분')).toHaveText('0원');
  await expect(detail(page)).toContainText('브랜드팀 · 예산 배분 4,000,000원 → 6,000,000원');
});

test('budget: an expense is counted once in the team and above it, folded or filtered', all, async ({page}) => {
  await open(page);
  await situation(page, '다음 저장 실패');
  await pick(page, '품질팀');
  await button(detail(page), '집행 등록').click();
  const dialog = page.getByRole('dialog', {name: '품질팀 집행 등록'}), save = button(dialog, '집행 등록');
  const amount = dialog.getByRole('spinbutton', {name: /집행 금액/}), date = dialog.getByRole('textbox', {name: /집행일/}), note = dialog.getByRole('textbox', {name: /집행 내용/});
  await amount.fill('6000000');
  await save.click();
  await expect(dialog.getByText('남은 예산 5,800,000원보다 200,000원 많습니다.')).toBeVisible();
  await expect(amount).toBeFocused();
  await audit(page);
  await amount.fill('1000000');
  await date.fill('2026-12-28');
  await note.fill('시험 장비 구매');
  await expect(dialog.getByText('등록하면 품질팀 잔액은 4,800,000원(집행률 52.0%), 제품본부 잔액은 22,300,000원이 됩니다.')).toBeVisible();
  await save.click();
  await expect(dialog.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(amount).toHaveValue('1,000,000');
  await expect(note).toHaveValue('시험 장비 구매');
  await expect(total(page, '집행액')).toHaveText('62,150,000원');
  await save.click();
  await expect(dialog).toBeHidden();
  await expect(total(page, '집행액')).toHaveText('63,150,000원');
  await expect(total(page, '잔액')).toHaveText('56,850,000원');
  if (narrow(page)) await pick(page, '품질팀');
  await expect(value(page, '집행액')).toHaveText('5,200,000원');
  await leave(page);
  await pick(page, '제품본부');
  await expect(value(page, '집행액')).toHaveText('37,700,000원');
  await leave(page);
  // Folding and filtering hide teams, not their amounts.
  const left = narrow(page) ? '2,230만원' : '22,300,000원';
  await button(page, '본부까지 접기').click();
  await expect(button(grid(page), '품질팀')).toHaveCount(0);
  await expect(row(page, '제품본부')).toContainText(left);
  await show(page, /^집행률 85% 이상/);
  await expect(button(grid(page), '디자인팀')).toBeVisible();
  await expect(button(grid(page), '품질팀')).toHaveCount(0);
  await expect(row(page, '제품본부')).toContainText(left);
  await expect(page.getByText('3개 팀을 표시합니다. 상위 조직의 금액에는 숨긴 팀도 들어 있습니다.')).toBeVisible();
  await expect(total(page, '집행액')).toHaveText('63,150,000원');
  await audit(page);
  await button(page.getByRole('navigation', {name: '주요 메뉴'}), '변경 이력').click();
  await expect(page.getByText('시험 장비 구매').locator('visible=true')).toHaveCount(1);
});

test('budget: a team without a budget is written out and cannot spend', both, async ({page}) => {
  await open(page);
  await show(page, /^예산 없음/);
  await expect(row(page, '신사업팀')).toContainText('예산 없음');
  await expect(row(page, '신사업팀')).toContainText('0원');
  await expect(row(page, '신사업팀')).not.toContainText('NaN');
  await pick(page, '신사업팀');
  await expect(button(detail(page), '집행 등록')).toBeDisabled();
  await expect(detail(page)).toContainText('배정한 예산이 없습니다. 상위 조직에서 예산을 나눠 준 뒤');
  await expect(value(page, '집행률')).toHaveText('예산 없음');
  // The path and the limits of the parent stay available on a narrow screen.
  await expect(detail(page)).toContainText('전사 / 제품본부 / 신사업팀');
  await expect(value(page, '상위 조직 한도')).toHaveText('60,000,000원');
  await expect(value(page, '상위 조직 미배분')).toHaveText('8,000,000원');
  await leave(page);
  await button(page.getByRole('navigation', {name: '주요 메뉴'}), '변경 이력').click();
  await button(page.getByRole('navigation', {name: '주요 메뉴'}), '예산 현황').click();
  await expect(button(grid(page), '신사업팀')).toBeVisible();
  await expect(button(grid(page), '개발팀')).toHaveCount(0);
});

test('budget: the keyboard folds the tree, opens an organization and shares its budget', both, async ({page}) => {
  await open(page);
  await button(page, '본부까지 접기').focus();
  await page.keyboard.press('Tab');
  // The sortable headings come first, then one cell of the tree.
  for (let count = 0; count < 6 && !await grid(page).getByRole('gridcell').or(grid(page).getByRole('rowheader')).first().evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect(row(page, '제품본부')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(button(grid(page), '마케팅본부')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(row(page, '마케팅본부')).toHaveAttribute('aria-expanded', 'true');
  const allocate = button(detail(page), '하위 예산 배분');
  await expect(allocate).toBeVisible();
  await allocate.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', {name: '마케팅본부 예산 배분'}), brand = drawer.getByRole('spinbutton', {name: /브랜드팀/});
  await expect(button(drawer, '예산 배분 닫기')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(brand).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(brand).toHaveValue(/^4,?100,?000$/);
  const save = button(drawer, '배분 저장');
  for (let count = 0; count < 12 && !await save.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeHidden();
  await expect(total(page, '본부에 배정')).toHaveText('100,000,000원');
  if (narrow(page)) await pick(page, '마케팅본부');
  await expect(value(page, '미배분')).toHaveText('1,900,000원');
});
