const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The settings template as a standalone screen (?template=settings).
const both = {tag: ['@mobile']};
const all = {tag: ['@mobile', '@theme']};
const open = async (page, view = 'settings') => {
  await page.goto(`/index.html?template=settings#${view}`);
  await expect(page.getByRole('heading', {level: 1, name: view === 'settings' ? '환경설정' : '적용 이력'})).toBeVisible();
  if (view === 'settings') await expect(field(page, '서비스 이름')).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const field = (scope, name) => scope.getByRole('textbox', {name: new RegExp('^' + name)});
const number = (page, key) => page.locator(`#setting-${key}`);
const group = (page, name) => page.getByRole('region', {name, exact: true});
const dialog = (page, name) => page.getByRole('dialog', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const bar = page => page.getByRole('group', {name: '변경한 설정'});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const audit = async page => {
  // Text fades in with the dialog, so its contrast is read once the motion is over.
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};

test('settings: restoring one group keeps the changes of another, and the preview is not the applied value', both, async ({page}) => {
  await open(page);
  await field(page, '서비스 이름').fill('새 포털');
  await number(page, 'loginAttempts').fill('3');
  await expect(group(page, '기본 정보')).toContainText('변경 1건');
  await expect(group(page, '기본 정보')).toContainText('현재 적용값 예시상사 업무 포털');
  await button(page, '로그인과 보안 기본값으로 복원').click();
  await expect(page.getByRole('heading', {name: '로그인과 보안'})).toBeFocused();
  await expect(button(page, '로그인과 보안 기본값으로 복원')).toBeDisabled();
  await expect(number(page, 'loginAttempts')).toHaveValue('5');
  await expect(number(page, 'sessionMinutes')).toHaveValue('30');
  await expect(page.getByRole('switch', {name: '2단계 인증 필수'})).not.toBeChecked();
  await expect(field(page, '서비스 이름')).toHaveValue('새 포털');
  await expect(bar(page)).toContainText('적용하지 않은 변경 3건');

  const preview = group(page, '로그인 화면');
  await expect(preview).toContainText('미리보기 · 적용 전');
  await expect(preview).toContainText('새 포털');
  await expect(preview).toContainText('30분 동안');
  await button(preview, '현재 적용').click();
  await expect(preview).toContainText('현재 적용 중');
  await expect(preview).toContainText('예시상사 업무 포털');
  await expect(preview).toContainText('60분 동안');
});

test('settings: a failed save keeps the edits and one success records one entry', all, async ({page}) => {
  await open(page);
  await number(page, 'logDays').fill('180');
  await page.getByRole('switch', {name: '알림 메일 보내기'}).focus();
  await page.keyboard.press('Space');
  await situation(page, '다음 저장 실패');
  await button(page, '변경 확인').click();
  const review = dialog(page, '변경 2건을 적용할까요?');
  await expect(field(review, '변경 이유')).toBeFocused();
  await expect(review.getByRole('row', {name: /접속 기록 보관/})).toHaveText('접속 기록 보관365일180일매일 자정');
  await expect(review.getByRole('row', {name: /알림 메일 보내기/})).toHaveText('알림 메일 보내기사용사용 안 함즉시');
  await expect(review).toContainText('180일이 지난 접속 기록을 삭제합니다.');
  await audit(page);
  await field(review, '변경 이유').fill('보관 기준 변경');
  await page.keyboard.press('Enter');
  await expect(review.getByRole('alert')).toContainText('편집한 값은 그대로 있습니다.');
  await expect(field(review, '변경 이유')).toHaveValue('보관 기준 변경');
  await button(review, '다시 시도').click();
  await expect(review).toBeHidden();
  await expect(bar(page)).toContainText('모든 설정이 적용된 상태입니다.');
  await expect(page.getByText(/^변경 \d+건$/)).toHaveCount(0);
  await expect(number(page, 'logDays')).toHaveValue('180');
  await expect(page.getByRole('heading', {name: '기본 정보'})).toBeFocused();
  await expect(button(page, '변경 확인')).toBeDisabled();

  await menu(page, '적용 이력');
  const entries = page.getByRole('list', {name: '적용 이력'}).locator(':scope > li');
  await expect(entries).toHaveCount(3);
  await expect(entries.first()).toContainText('보관 기준 변경');
  await expect(entries.first()).toContainText('접속 기록 보관 · 365일');
  await expect(entries.filter({hasText: '보관 기준 변경'})).toHaveCount(1);
  await audit(page);
  await menu(page, '환경설정');
  await expect(number(page, 'logDays')).toHaveValue('180');
});

test('settings: cancelling goes back to the last applied values, not to the defaults', both, async ({page}) => {
  await open(page);
  await number(page, 'uploadLimit').fill('200');
  await button(page, '변경 확인').click();
  await button(dialog(page, '변경 1건을 적용할까요?'), '적용').click();
  await expect(bar(page)).toContainText('모든 설정이 적용된 상태입니다.');
  await number(page, 'uploadLimit').fill('300');
  await field(page, '서비스 이름').fill('임시 이름');
  await button(bar(page), '변경 취소').click();
  const confirm = dialog(page, '변경을 모두 취소할까요?');
  await button(confirm, '계속 편집').click();
  await expect(number(page, 'uploadLimit')).toHaveValue('300');
  await button(bar(page), '변경 취소').click();
  await button(confirm, '변경 취소').click();
  await expect(number(page, 'uploadLimit')).toHaveValue('200');
  await expect(field(page, '서비스 이름')).toHaveValue('예시상사 업무 포털');
  await expect(page.getByRole('heading', {name: '기본 정보'})).toBeFocused();
  // Typing the applied value by hand is not a change.
  await number(page, 'uploadLimit').fill('201');
  await expect(bar(page)).toContainText('적용하지 않은 변경 1건');
  await number(page, 'uploadLimit').fill('200');
  await expect(button(page, '변경 확인')).toBeDisabled();
});

test('settings: wrong values are explained and leaving with changes asks first', both, async ({page}) => {
  await open(page);
  await field(page, '보내는 주소').fill('');
  await number(page, 'sessionMinutes').fill('3');
  await button(page, '변경 확인').click();
  await expect(page.getByText('5 이상 입력해주세요.')).toBeVisible();
  await expect(page.getByText('알림 메일을 보내려면 주소를 입력해주세요.')).toBeVisible();
  await expect(number(page, 'sessionMinutes')).toBeFocused();
  await expect(number(page, 'sessionMinutes')).toBeInViewport({ratio: 1});
  await number(page, 'sessionMinutes').fill('45');
  await expect(page.getByText('5 이상 입력해주세요.')).toBeHidden();
  await page.getByRole('switch', {name: '알림 메일 보내기'}).uncheck();
  await expect(page.getByText('알림 메일을 보내려면 주소를 입력해주세요.')).toBeHidden();

  await menu(page, '적용 이력');
  const leaving = dialog(page, '적용하지 않은 변경을 버릴까요?');
  await button(leaving, '계속 편집').click();
  await expect(number(page, 'sessionMinutes')).toHaveValue('45');
  await situation(page, '조회 실패로 다시 열기');
  await button(leaving, '버리기').click();
  await button(page, '다시 조회').click();
  await expect(number(page, 'sessionMinutes')).toHaveValue('60');
  await expect(bar(page)).toContainText('모든 설정이 적용된 상태입니다.');
});

test('settings: a number out of range is never left out in silence', both, async ({page}) => {
  await open(page);
  await field(page, '서비스 이름').fill('새 포털');
  await number(page, 'uploadLimit').fill('900');
  await expect(bar(page)).toContainText('적용하지 않은 변경 2건');
  await button(page, '변경 확인').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(number(page, 'uploadLimit')).toBeFocused();
  // The applied value never changed, so putting it back must also clear the typed text.
  await button(page, '변경 취소').click();
  await button(dialog(page, '변경을 모두 취소할까요?'), '변경 취소').click();
  await expect(number(page, 'uploadLimit')).toHaveValue('100');
  await expect(bar(page)).toContainText('마지막으로 적용한 값으로 되돌렸습니다.');
  await number(page, 'loginAttempts').fill('99');
  await button(page, '로그인과 보안 기본값으로 복원').click();
  await expect(number(page, 'loginAttempts')).toHaveValue('5');
});

test('settings: a new service starts from the defaults without history', all, async ({page}) => {
  await open(page);
  await audit(page);
  await situation(page, '데이터 없이 시작');
  await expect(field(page, '서비스 이름')).toHaveValue('업무 포털');
  await expect(button(page, /기본값으로 복원$/)).toHaveCount(4);
  for (const item of await button(page, /기본값으로 복원$/).all()) await expect(item).toBeDisabled();
  await menu(page, '적용 이력');
  await expect(page.getByText('적용한 변경이 없습니다')).toBeVisible();
});

test('settings: the main flow works with the keyboard at 320px', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await open(page);
  await number(page, 'loginAttempts').focus();
  await page.keyboard.press('ArrowUp');
  await expect(number(page, 'loginAttempts')).toHaveValue('6');
  await page.getByRole('switch', {name: '2단계 인증 필수'}).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('switch', {name: '2단계 인증 필수'})).not.toBeChecked();
  await button(page, '변경 확인').focus();
  await page.keyboard.press('Enter');
  await expect(field(dialog(page, '변경 2건을 적용할까요?'), '변경 이유')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(bar(page)).toContainText('모든 설정이 적용된 상태입니다.');
  await expect(number(page, 'loginAttempts')).toHaveValue('6');
  await audit(page);
});

test('settings: enhanced groups keep edits and reveal the first invalid field before review', all, async ({page}) => {
  await page.goto('/index.html?template=settings&layout=enhanced');
  const nav = page.getByRole('navigation', {name: '설정 종류'});
  const preview = group(page, '로그인 화면');
  await field(page, '서비스 이름').fill('새 포털');
  await expect(preview).toContainText('새 포털');
  await button(preview, '현재 적용').click();
  await expect(preview).toContainText('예시상사 업무 포털');
  await button(nav, '알림 메일').click();
  await field(page, '보내는 주소').fill('');
  await button(nav, '파일과 기록').click();
  await expect(field(page, '보내는 주소')).toBeHidden();
  await button(page, '변경 확인').click();
  await expect(field(page, '보내는 주소')).toBeFocused();
  await expect(page.getByText('알림 메일을 보내려면 주소를 입력해주세요.')).toBeVisible();
  await field(page, '보내는 주소').fill('portal@example.com');
  await button(nav, /^기본 정보/).click();
  await expect(field(page, '서비스 이름')).toHaveValue('새 포털');
  await audit(page);
  await button(page, '변경 확인').click();
  await expect(page.getByRole('dialog').getByRole('row', {name: /서비스 이름/})).toContainText('새 포털');
});
