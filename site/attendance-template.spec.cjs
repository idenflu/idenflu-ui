const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The attendance template as a standalone screen (?template=attendance). Its records are placed around
// the current time, so the clock is fixed on Wednesday, 2026-12-16 at noon. Date rules are covered by tests/attendance.test.mjs.
test.use({timezoneId: 'Asia/Seoul'});
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 860;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const heading = (page, name) => page.getByRole('heading', {level: 2, name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name, exact: true});
const field = (scope, name) => scope.getByRole('textbox', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const open = async page => {
  await page.clock.setFixedTime(new Date('2026-12-16T03:00:00Z'));
  await page.goto('/index.html?template=attendance');
  await expect(heading(page, '12월 16일 수요일(오늘) 8건')).toBeVisible();
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const jump = async (page, date) => {
  await field(page, '이동할 날짜').fill(date);
  await field(page, '이동할 날짜').press('Enter');
};
const shift = (page, name, day) => button(page, new RegExp(`^${name} ${day}`));
/** On a phone the board shows one day, so the day is opened first. */
const openShift = async (page, name, date, day) => {
  if (narrow(page)) await jump(page, date);
  await shift(page, name, day).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('attendance: a missing check-out is filled in after an error and keeps its history', both, async ({page}) => {
  await open(page);
  await page.getByText('확인할 기록 2', {exact: true}).click();
  await expect(heading(page, '확인할 기록 2건')).toBeVisible();
  await button(page, '이도윤 12월 15일 화요일 기록 수정').click();
  const edit = dialog(page, '이도윤 12월 15일 출퇴근 수정');
  await button(edit, '저장').click();
  await expect(edit.getByText('이미 끝난 근무입니다. 퇴근 시각을 입력해주세요.')).toBeVisible();
  await expect(edit.getByText('사유를 입력해주세요.')).toBeVisible();
  await expect(field(edit, /퇴근/)).toBeFocused();
  // Past midnight belongs to the day the shift started.
  await field(edit, /퇴근/).fill('00:30');
  await field(edit, /사유/).fill('단말기 오류');
  await expect(edit.locator('form').getByRole('status')).toContainText('다음 날 00:30');
  await page.keyboard.press('Escape');
  await button(page, '계속 입력').click();
  await expect(field(edit, /사유/)).toHaveValue('단말기 오류');
  await page.keyboard.press('Escape');
  await button(page, '버리기').click();
  await expect(edit).toBeHidden();

  await situation(page, '다음 저장 실패');
  await button(page, '이도윤 12월 15일 화요일 기록 수정').click();
  await field(edit, /퇴근/).fill('00:30');
  await field(edit, /사유/).fill('단말기 오류');
  await button(edit, '저장').click();
  await expect(edit.getByRole('alert')).toContainText('입력한 내용은 그대로');
  await expect(field(edit, /퇴근/)).toHaveValue('00:30');
  await button(edit, '저장').click();
  await expect(edit).toBeHidden();
  // The row leaves the list, so the keyboard continues from its heading.
  await expect(heading(page, '확인할 기록 1건')).toBeFocused();

  await page.getByText('날짜별', {exact: true}).click();
  await button(page, '이전 날').click();
  const row = page.getByRole('listitem').filter({hasText: '이도윤'});
  await expect(row).toContainText('다음 날 00:30');
  await expect(row).toContainText('수정함');
  await button(row, '이도윤 기록 수정').click();
  await expect(edit.getByText('단말기 오류')).toBeVisible();
  await expect(edit.getByText(/이전 기록 13:\d\d 출근/)).toBeVisible();
  await button(edit, '삭제').click();
  await button(dialog(page, '출퇴근 기록을 삭제할까요?'), '삭제').click();
  await expect(edit).toBeHidden();
  await expect(row).toContainText('출근 기록 없음');
  await noOverflow(page);
});

test('attendance: an absent day becomes leave and an unplanned day is added', both, async ({page}) => {
  await open(page);
  await page.getByText('확인할 기록 2', {exact: true}).click();
  await button(page, '최준서 12월 15일 화요일 휴가 등록').click();
  const create = dialog(page, '휴가 등록');
  await expect(field(create, /시작일/)).toHaveValue('2026-12-15');
  await expect(create.locator('form').getByRole('status')).toContainText('1일 사용 · 2026년 남은 연차 15일');
  await button(create, '등록').click();
  await expect(create).toBeHidden();
  await expect(heading(page, '확인할 기록 1건')).toBeFocused();
  await menu(page, '기간 집계');
  await expect(page.getByText('14일', {exact: true})).toBeVisible();

  await menu(page, '출퇴근 기록');
  await page.getByText('날짜별', {exact: true}).click();
  await jump(page, '2026-12-13');
  await expect(heading(page, '12월 13일 일요일 1건')).toBeVisible();
  await button(page, '출퇴근 추가').click();
  const add = dialog(page, '12월 13일 출퇴근 추가');
  await button(add, '추가').click();
  await expect(add.getByRole('combobox', {name: /직원/})).toBeFocused();
  await choose(page, add, /직원/, /김서연/);
  await expect(add.getByText('배정한 근무가 없는 날입니다.')).toBeVisible();
  await field(add, /출근/).fill('10:00');
  await field(add, /퇴근/).fill('13:00');
  await field(add, /사유/).fill('설비 점검 지원');
  await button(add, '추가').click();
  await expect(add).toBeHidden();
  await expect(button(page, '출퇴근 추가')).toBeFocused();
  await expect(page.getByRole('listitem').filter({hasText: '김서연'})).toContainText('배정 없음');
  await noOverflow(page);
});

test('attendance: a shift needs rest before the next one and is assigned over several days', both, async ({page}) => {
  await open(page);
  await menu(page, '근무표');
  await openShift(page, '박하은', '2026-12-17', '12월 17일');
  const edit = dialog(page, '박하은 12월 17일 근무');
  await choose(page, edit, '근무조', /^야간/);
  await button(edit, '저장').click();
  await expect(edit.getByText('12월 17일 근무가 끝나고 12월 18일 근무까지 2시간만 쉽니다. 11시간 이상 두세요.')).toBeVisible();
  await expect(edit.getByRole('combobox', {name: '근무조'})).toBeFocused();
  await field(edit, /마지막 날/).fill('2026-12-18');
  await button(edit, '저장').click();
  await expect(edit).toBeHidden();
  await expect(shift(page, '박하은', '12월 17일')).toBeFocused();
  await expect(shift(page, '박하은', '12월 17일')).toContainText('다음 날 07:00');

  await openShift(page, '박하은', '2026-12-18', '12월 18일');
  const friday = dialog(page, '박하은 12월 18일 근무');
  await expect(friday.getByRole('combobox', {name: '근무조'})).toContainText('야간');
  await choose(page, friday, '근무조', '시각 직접 입력');
  await field(friday, /종료/).fill('06:00');
  await field(friday, /시작/).fill('20:00');
  await field(friday, /마지막 날/).focus();
  await expect(friday.locator('form').getByRole('status')).toContainText('20:00–다음 날 06:00 · 휴게를 빼고 9시간');
  await button(friday, '저장').click();
  await expect(friday).toBeHidden();
  await expect(page.getByText(/41시간/)).toBeVisible();

  // A day on leave opens the leave instead.
  await openShift(page, '김서연', '2026-12-17', '12월 17일');
  await expect(field(dialog(page, '휴가 수정'), /종료일/)).toHaveValue('2026-12-18');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await noOverflow(page);
});

test('attendance: the keyboard moves through the weekly board', async ({page}) => {
  await open(page);
  await menu(page, '근무표');
  await shift(page, '김서연', '12월 16일').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(shift(page, '박하은', '12월 17일')).toBeFocused();
  await expect(page.getByRole('table').locator('button[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press('End');
  await expect(shift(page, '박하은', '12월 20일')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog(page, '박하은 12월 20일 근무')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(shift(page, '박하은', '12월 20일')).toBeFocused();
  // The date is shared with the daily records.
  await menu(page, '출퇴근 기록');
  await expect(heading(page, /^12월 20일 일요일/)).toBeVisible();
});

test('attendance: leave stays within the balance and cancelling brings the shifts back', both, async ({page}) => {
  await open(page);
  await menu(page, '휴가');
  await button(page, '휴가 등록').click();
  const create = dialog(page, '휴가 등록');
  await choose(page, create, /직원/, /윤채원/);
  await field(create, /시작일/).fill('2026-12-17');
  // The end follows a later start as soon as the field is left.
  await page.keyboard.press('Tab');
  await expect(field(create, /종료일/)).toHaveValue('2026-12-17');
  await field(create, /종료일/).fill('2026-12-21');
  await button(create, '등록').click();
  await expect(create.getByText('2026년 남은 연차는 2일인데 3일을 쓰려고 합니다.')).toBeVisible();
  await expect(field(create, /시작일/)).toBeFocused();
  // The weekend has no shift, so it is not counted.
  await field(create, /종료일/).fill('2026-12-20');
  await button(create, '등록').click();
  await expect(create).toBeHidden();
  await expect(heading(page, '전체 휴가 4건')).toBeVisible();
  await expect(page.getByRole('listitem').filter({hasText: '윤채원'})).toContainText('연차 2일');
  await menu(page, '근무표');
  if (narrow(page)) await jump(page, '2026-12-18');
  await expect(shift(page, '윤채원', '12월 18일')).toContainText('연차');

  await menu(page, '휴가');
  await situation(page, '다음 저장 실패');
  await button(page, /^윤채원 .*휴가 취소$/).click();
  const confirm = dialog(page, '휴가를 취소할까요?');
  await button(confirm, '휴가 취소').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await button(confirm, '다시 시도').click();
  await expect(confirm).toBeHidden();
  await expect(heading(page, '전체 휴가 3건')).toBeFocused();
  await menu(page, '근무표');
  await expect(shift(page, '윤채원', '12월 18일')).toContainText('09:00–18:00');
  await noOverflow(page);
});

test('attendance: the summary follows the period and opens a day', both, async ({page}) => {
  await open(page);
  await menu(page, '기간 집계');
  await expect(heading(page, '12월 1일–12월 31일 집계')).toBeVisible();
  await button(page, '지난달').click();
  await expect(heading(page, '11월 1일–11월 30일 집계')).toBeVisible();
  await expect(field(page, '집계 종료일')).toHaveValue('2026-11-30');
  await button(page, '이번 달').click();
  await button(page, '정유진').click();
  const detail = dialog(page, '정유진 기간 상세');
  await expect(detail).toContainText('22:00–다음 날 07:00');
  await noOverflow(page);
  await button(detail, '12월 11일 금요일').click();
  await expect(detail).toBeHidden();
  await expect(page.getByRole('heading', {level: 1, name: '출퇴근 기록'})).toBeVisible();
  await expect(heading(page, /^12월 11일 금요일/)).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
});

test('attendance: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    // A dialog fades in and changes the colors axe reads.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await page.getByText('확인할 기록 2', {exact: true}).click();
  await audit();
  await button(page, '이도윤 12월 15일 화요일 기록 수정').click();
  await button(dialog(page, '이도윤 12월 15일 출퇴근 수정'), '저장').click();
  await expect(page.getByText('사유를 입력해주세요.')).toBeVisible();
  await audit();
  await page.keyboard.press('Escape');
  for (const name of ['근무표', '휴가', '기간 집계']) {
    await menu(page, name);
    await audit();
  }
  await button(page, '한지우').click();
  await expect(dialog(page, '한지우 기간 상세')).toBeVisible();
  await audit();
  await page.keyboard.press('Escape');
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('근태 기록을 불러오지 못했습니다');
  await button(page, '다시 조회').click();
  await expect(button(page, '한지우')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  for (const name of ['근무표', '휴가', '기간 집계', '출퇴근 기록']) {
    await menu(page, name);
    await expect(heading(page, /./).first()).toBeVisible();
    await audit();
  }
  await expect(page.getByText('근무와 출퇴근 기록이 없습니다')).toBeVisible();
  await button(page, '근무표에서 배정').click();
  await openShift(page, '김서연', '2026-12-16', '12월 16일');
  await choose(page, dialog(page, '김서연 12월 16일 근무'), '근무조', /^주간/);
  await button(dialog(page, '김서연 12월 16일 근무'), '저장').click();
  await expect(shift(page, '김서연', '12월 16일')).toContainText('09:00–18:00');
});
