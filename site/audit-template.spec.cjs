const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// Reading who changed what, field by field and between two moments (?template=audit). Nothing can be edited here.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const title = page => page.locator('#aud-title');
const heading = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const field = (page, name) => (narrow(page) ? page.getByRole('listitem') : page.getByRole('row')).filter({hasText: name}).filter({hasText: /새로 생김|지움|바뀜/});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, label, option) => {
  await page.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const open = async page => {
  await page.goto('/index.html?template=audit');
  await expect(title(page)).toHaveText('조회 결과 25건');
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

test('audit: every edit of a target keeps its own values and person, also new and removed ones', all, async ({page}) => {
  await open(page);
  await button(page, '한빛유통 AL-041').click();
  await expect(heading(page, '한빛유통 수정 기록')).toBeFocused();
  await expect(page.getByRole('heading', {name: '같은 대상의 기록 5건'})).toBeVisible();
  await expect(field(page, '외상 한도')).toContainText('8,000,000원');
  await expect(field(page, '외상 한도')).toContainText('12,000,000원');
  await audit(page);
  await button(page, '한빛유통 AL-035 수정').click();
  await expect(page.getByRole('heading', {name: '필드별 변경 2개'})).toBeVisible();
  await expect(page.locator('main dl').first()).toContainText('한지민');
  await expect(field(page, '메모')).toContainText('지움');
  await expect(field(page, '메모')).toContainText('분기마다 한도 재검토');
  await expect(field(page, '메모')).toContainText('값 없음');
  await button(page, '한빛유통 AL-027 수정').click();
  await expect(page.locator('main dl').first()).toContainText('전서윤');
  await expect(field(page, '메모')).toContainText('새로 생김');
  await expect(field(page, '외상 한도')).toContainText('10,000,000원');
  // The state after two records, in the order of time even when the later one is chosen.
  await choose(page, /비교할 시점/, '2026-12-22 11:02 오태윤');
  await expect(page.getByRole('heading', {name: '두 시점의 차이 3개'})).toBeVisible();
  await expect(page.getByText('2026-12-10 09:12 전서윤님이 처리한 뒤의 값과 2026-12-22 11:02 오태윤님이 처리한 뒤의 값을 비교합니다.')).toBeVisible();
  await expect(field(page, '담당자')).toContainText(/이도현[\s\S]*서민재/);
  await expect(field(page, '외상 한도')).toContainText(/8,000,000원[\s\S]*12,000,000원/);
  await audit(page);
});

test('audit: following related records and returning keeps the conditions, order, page and row', both, async ({page}) => {
  await open(page);
  await choose(page, '작업', '수정');
  await expect(title(page)).toHaveText('조회 결과 24건');
  if (narrow(page)) await choose(page, /^정렬 기준/, '대상');
  else await page.getByRole('columnheader', {name: /^대상/}).getByRole('button').first().click();
  await expect(page.locator('[data-log]').first()).toHaveText('거래 한도 정책');
  await button(page, '2페이지').click();
  const rows = page.locator('[data-log]'), first = await rows.allTextContents();
  const opened = rows.nth(3), id = await opened.getAttribute('data-log');
  await opened.click();
  await expect(page.getByRole('heading', {level: 1, name: /기록$/})).toBeFocused();
  await expect(page.getByText('지금 보는 기록')).toBeVisible();
  const before = await page.getByRole('heading', {level: 1}).textContent();
  await page.locator('.aud-records button').first().click();
  await expect(button(page, '이전에 보던 기록으로')).toBeVisible();
  await expect(page.getByText('지금 보는 기록')).toBeVisible();
  await button(page, '이전에 보던 기록으로').click();
  await expect(page.getByRole('heading', {level: 1})).toHaveText(before);
  await expect(button(page, '이전에 보던 기록으로')).toHaveCount(0);
  await page.locator('.aud-records button').first().click();
  await expect(button(page, '이전에 보던 기록으로')).toBeVisible();
  await button(page, '목록으로').click();
  await expect(page.locator(`[data-log="${id}"]`)).toBeFocused();
  expect(await rows.allTextContents()).toEqual(first);
  await expect(button(page, '2페이지')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('combobox', {name: '작업'})).toContainText('수정');
  await expect(title(page)).toHaveText('조회 결과 24건');
});

test('audit: records of one request lead to the other targets', both, async ({page}) => {
  await open(page);
  await button(page, '한빛유통 AL-041').click();
  await expect(page.getByRole('heading', {name: '함께 바뀐 대상 2건'})).toBeVisible();
  await button(page, '거래 한도 정책 수정 AL-043').click();
  await expect(heading(page, '거래 한도 정책 수정 기록')).toBeFocused();
  await expect(field(page, '알림 받을 곳')).toContainText('새로 생김');
  await button(page, '목록으로').click();
  await page.getByRole('searchbox').or(page.getByRole('textbox', {name: /검색/})).first().fill('새봄물산');
  await button(page, /^새봄물산/).click();
  await expect(page.getByRole('heading', {name: '필드별 변경 5개'})).toBeVisible();
  await expect(field(page, '거래처 이름')).toContainText('지움');
  // The record is evidence: there is nothing to edit or delete.
  await expect(button(page, /저장|편집|기록 삭제/)).toHaveCount(0);
});

test('audit: a failed list or record is asked for again with the same conditions', all, async ({page}) => {
  await open(page);
  await choose(page, '처리자', '오태윤');
  await expect(title(page)).toHaveText('조회 결과 4건');
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('감사 기록을 불러오지 못했습니다');
  await audit(page);
  await button(page, '다시 조회').click();
  await expect(title(page)).toHaveText('조회 결과 4건');
  await expect(title(page)).toBeFocused();
  await button(page, '한빛유통 AL-021').click();
  await expect(page.getByRole('heading', {name: '필드별 변경 2개'})).toBeVisible();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('이 기록을 불러오지 못했습니다');
  await audit(page);
  await button(page, '다시 조회').click();
  await expect(heading(page, '한빛유통 수정 기록')).toBeFocused();
  await expect(page.getByRole('heading', {name: '필드별 변경 2개'})).toBeVisible();
  await button(page, '목록으로').click();
  await expect(title(page)).toHaveText('조회 결과 4건');
});

test('audit: a reversed period keeps the last result, and the keyboard alone reads a record', both, async ({page}) => {
  await open(page);
  const to = page.getByRole('textbox', {name: /종료일/});
  await to.fill('2026-11-30');
  await page.keyboard.press('Tab');
  await expect(page.getByText('종료일은 시작일과 같거나 그 뒤여야 합니다.')).toBeVisible();
  await expect(title(page)).toHaveText('조회 결과 25건');
  await page.getByRole('textbox', {name: /시작일/}).fill('2026-11-10');
  await page.keyboard.press('Tab');
  await expect(title(page)).toHaveText('조회 결과 19건');
  await button(page, '조건 초기화').click();
  await expect(title(page)).toHaveText('조회 결과 25건');
  await expect(title(page)).toBeFocused();
  const record = button(page, '보온 텀블러 AL-044');
  for (let count = 0; count < 20 && !await record.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(heading(page, '보온 텀블러 수정 기록')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(button(page, '목록으로')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(record).toBeFocused();
});
