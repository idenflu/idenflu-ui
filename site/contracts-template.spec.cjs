const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// Saving drafts while writing and version conflicts in the contracts template (?template=contracts). The steps are covered by templates.spec.cjs.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const text = (scope, name) => scope.getByRole('textbox', {name});
const status = page => page.locator('.app-page-head .app-note');
const compare = page => page.getByRole('dialog', {name: '변경 내용 비교'});
const field = (page, name) => compare(page).getByRole('group', {name: new RegExp(`^${name}`)}).or(compare(page).getByRole('radiogroup', {name: new RegExp(`^${name}`)}));
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const open = async page => {
  await page.goto('/index.html?template=contracts');
  await expect(page.getByRole('heading', {name: '등록한 계약 3건'})).toBeVisible();
};
const openDraft = async page => {
  await open(page);
  await menu(page, '작성 중');
  await button(page, '사옥 정기 청소').click();
  await expect(status(page)).toContainText('저장됨');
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

test('contracts: writing makes one draft and a late response keeps the newest text', both, async ({page}) => {
  await open(page);
  await button(page, '새 계약').click();
  await expect(status(page)).toContainText('입력을 시작하면 자동으로 저장합니다');
  const name = text(page, /계약 이름/);
  await name.fill('사내 교육');
  await expect(status(page)).toContainText('입력을 멈추면 자동 저장');
  await expect(status(page)).toContainText('저장 중');
  // Typed while the first request is on its way. Its response must not bring the earlier text back.
  await name.fill('사내 교육 운영');
  await expect(status(page)).toContainText('C-2026-020');
  await expect(name).toHaveValue('사내 교육 운영');
  await expect(status(page)).toContainText('· 저장됨');
  await expect(name).toHaveValue('사내 교육 운영');
  // Leaving right after a change saves it first and asks nothing.
  await name.fill('사내 교육 운영 2027');
  await menu(page, '작성 중');
  await expect(page.getByRole('heading', {name: '초안 2건'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(page, '사내 교육 운영 2027').click();
  await expect(name).toHaveValue('사내 교육 운영 2027');
  await expect(status(page)).toContainText('C-2026-020');
});

test('contracts: a failed draft keeps the text, is saved again and becomes one contract', all, async ({page}) => {
  await openDraft(page);
  await situation(page, '다음 저장 실패');
  await text(page, /종료일/).fill('2027-12-31');
  await page.keyboard.press('Tab');
  await text(page, /검수 기준/).fill('월말 점검표로 확인');
  const alert = page.getByRole('alert').filter({hasText: '초안을 저장하지 못했습니다'});
  await expect(alert).toContainText('입력한 내용은 그대로');
  await expect(status(page)).toContainText('저장하지 못함');
  await expect(text(page, /검수 기준/)).toHaveValue('월말 점검표로 확인');
  await audit(page);
  // Nothing is sent again by itself, whether the draft was saved automatically or with the button.
  await page.waitForTimeout(1800);
  await expect(alert).toBeVisible();
  await situation(page, '다음 저장 실패');
  await button(page, '초안 저장').click();
  await expect(button(page, '초안 저장')).toBeEnabled();
  await page.waitForTimeout(1800);
  await expect(alert).toBeVisible();
  await expect(status(page)).toContainText('저장하지 못함');
  // A draft that could not be saved asks before it is left.
  await menu(page, '계약');
  await button(page, '계속 작성').click();
  await button(alert, '다시 저장').click();
  await expect(alert).toHaveCount(0);
  await expect(status(page)).toContainText('C-2026-019 · 저장됨');
  await button(page, '다음').click();
  await page.getByRole('group', {name: '1번째 품목'}).locator('input').nth(2).fill('900000');
  await button(page, '다음').click();
  await page.getByRole('combobox', {name: /승인자/}).click();
  await page.getByRole('option', {name: /김서연/}).click();
  await button(page, '다음').click();
  await button(page, '계약 등록').click();
  await expect(page.getByRole('heading', {name: '등록한 계약 4건'})).toBeFocused();
  await expect(button(page, '사옥 정기 청소')).toHaveCount(1);
  await menu(page, '작성 중');
  await expect(page.getByRole('heading', {name: '초안 0건'})).toBeVisible();
});

test('contracts: starting over asks without saving, and a change after a failure is saved by itself', both, async ({page}) => {
  await openDraft(page);
  const name = text(page, /계약 이름/), alert = page.getByRole('alert');
  for (const start of ['처음 데이터로 되돌리기', '데이터 없이 시작', '조회 실패로 다시 열기']) {
    await name.fill(`청소 ${start}`);
    await situation(page, start);
    const dialog = page.getByRole('dialog', {name: '작성한 내용을 버릴까요?'});
    await expect(dialog).toBeVisible();
    // The draft waits while the question is open.
    await page.waitForTimeout(1800);
    await expect(status(page)).toContainText('저장하지 않은 변경 있음');
    await button(dialog, '계속 작성').click();
    await expect(name).toHaveValue(`청소 ${start}`);
    await expect(status(page)).toContainText('· 저장됨');
  }
  await situation(page, '다음 저장 실패');
  await name.fill('청소 계약');
  await expect(alert).toBeVisible();
  await name.fill('청소와 방역 계약');
  await expect(status(page)).toContainText('· 저장됨');
  await expect(alert).toHaveCount(0);
  await name.fill('버릴 이름');
  await situation(page, '처음 데이터로 되돌리기');
  await button(page, '버리기').click();
  await expect(page.getByRole('heading', {name: '초안 1건'})).toBeVisible();
  await expect(button(page, '사옥 정기 청소')).toBeVisible();
});

test('contracts: a conflict stops saving, compares three values and saves the chosen ones', all, async ({page}) => {
  await openDraft(page);
  await button(page, '예제: 다른 사용자가 수정').click();
  await text(page, /계약 이름/).fill('사옥 정기 청소와 방역');
  await text(page, /검수 기준/).fill('월말 점검표로 확인');
  const alert = page.getByRole('alert').filter({hasText: '박하은님이 이 계약을 먼저 저장했습니다'});
  await expect(alert).toContainText('자동 저장을 멈췄습니다');
  await expect(text(page, /계약 이름/)).toHaveValue('사옥 정기 청소와 방역');
  // No request follows a later change.
  await text(page, /검수 기준/).fill('월말 점검표와 사진으로 확인');
  await page.waitForTimeout(1300);
  await expect(status(page)).toContainText('다른 사용자가 먼저 저장함');
  await button(alert, '변경 내용 비교').click();
  await expect(field(page, '계약 이름')).toContainText('편집 시작 값: 사옥 정기 청소');
  await expect(compare(page).getByText('둘 다 바꿈')).toHaveCount(1);
  await expect(compare(page).getByRole('radio', {name: '최신 값: 2027-11-30'})).toBeChecked();
  await expect(compare(page).getByRole('radio', {name: '내 입력: 월말 점검표와 사진으로 확인'})).toBeChecked();
  await button(compare(page), '고른 값으로 저장').click();
  await expect(compare(page).getByText('저장할 값을 골라주세요.')).toBeVisible();
  await expect(compare(page).getByRole('radio', {name: '내 입력: 사옥 정기 청소와 방역'})).toBeFocused();
  await audit(page);
  // Closing the comparison leaves the text as it is.
  await button(compare(page), '비교 취소').click();
  await expect(text(page, /계약 이름/)).toHaveValue('사옥 정기 청소와 방역');
  await expect(button(alert, '변경 내용 비교')).toBeFocused();
  await button(page, '초안 저장').click();
  await compare(page).getByRole('radio', {name: /^내 입력: 사옥/}).check();
  await button(compare(page), '고른 값으로 저장').click();
  await expect(compare(page)).toBeHidden();
  await expect(button(page, '초안 저장')).toBeFocused();
  await expect(alert).toHaveCount(0);
  await expect(status(page)).toContainText('C-2026-019 · 저장됨');
  await button(page, '목록으로').click();
  await expect(page.getByRole('heading', {name: '초안 1건'})).toBeVisible();
  await button(page, '사옥 정기 청소와 방역').click();
  await expect(text(page, /종료일/)).toHaveValue('2027-11-30');
  await expect(text(page, /검수 기준/)).toHaveValue('월말 점검표와 사진으로 확인');
});

test('contracts: the keyboard alone compares, and an error keeps the chosen values', both, async ({page}) => {
  await openDraft(page);
  await button(page, '예제: 다른 사용자가 수정').click();
  await text(page, /계약 이름/).fill('청소 계약');
  await expect(button(page, '변경 내용 비교')).toBeVisible();
  // The notice of the menu says that the next save fails.
  await situation(page, '다음 저장 실패');
  await button(page, '변경 내용 비교').focus();
  await page.keyboard.press('Enter');
  const mine = compare(page).getByRole('radio', {name: '내 입력: 청소 계약'});
  await expect(compare(page)).toBeVisible();
  for (let count = 0; count < 4 && !await mine.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(mine).toBeChecked();
  const save = button(compare(page), '고른 값으로 저장');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(compare(page).getByRole('alert')).toContainText('고른 값은 그대로 있습니다');
  await expect(mine).toBeChecked();
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(compare(page)).toBeHidden();
  await expect(text(page, /계약 이름/)).toHaveValue('청소 계약');
  await expect(status(page)).toContainText('· 저장됨');
});

test('contracts: a registered contract is saved only on request and compares a conflict too', both, async ({page}) => {
  await open(page);
  await button(page, '브랜드 웹사이트 개편').click();
  await button(page, '예제: 다른 사용자가 수정').click();
  await text(page, /종료일/).fill('2027-04-30');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1300);
  await expect(status(page)).toContainText('저장하지 않은 변경 있음');
  for (let count = 0; count < 3; count += 1) await button(page, '다음').click();
  await button(page, '변경 저장').click();
  await button(page, '변경 내용 비교').click();
  await compare(page).getByRole('radio', {name: '내 입력: 2027-04-30'}).check();
  await button(compare(page), '고른 값으로 저장').click();
  await expect(page.getByRole('heading', {name: '등록한 계약 3건'})).toBeFocused();
  await expect(page.getByText('2027-01-04 ~ 2027-04-30')).toBeVisible();
  await expect(button(page, '브랜드 웹사이트 개편 (검토 1차)')).toBeVisible();
});
