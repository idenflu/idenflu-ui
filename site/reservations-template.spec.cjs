const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The reservations template as a standalone screen (?template=reservations). Its reservations are placed
// around today and past hours cannot be booked, so the clock is fixed on Wednesday, 2026-12-16 at noon.
test.use({timezoneId: 'Asia/Seoul'});
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const track = (page, facility) => page.getByRole('list', {name: `${facility} 시간대`});
const free = (page, facility, start) => track(page, facility).getByRole('button', {name: new RegExp(`${start}.*비어 있음`)});
const create = page => page.getByRole('dialog', {name: '새 예약'});
// The number field also has buttons named after it, and an open dialog can hold a toast with the same role.
const people = dialog => dialog.locator('input').and(dialog.getByLabel(/인원/));
const availability = dialog => dialog.locator('.rsv-check').getByRole('status');
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const open = async page => {
  await page.clock.setFixedTime(new Date('2026-12-16T03:00:00Z'));
  await page.goto('/index.html?template=reservations');
  await expect(title(page, '2026년 12월 16일 수요일')).toBeVisible();
  await expect(track(page, '한강룸')).toBeVisible();
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).click();
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('reservations: conditions narrow the free time and lead to the next open day', both, async ({page}) => {
  await open(page);
  await expect(page.locator('.app-page-head')).toContainText('1시간 이상 비어 있는 시설 7곳');
  // Noon has passed the morning, so the first free time starts now.
  await expect(free(page, '남산룸', '12:00')).toBeVisible();
  await choose(page, page, /필요한 시간/, '3시간');
  await expect(page.locator('.app-page-head')).toContainText('3시간 이상 비어 있는 시설 4곳');
  await expect(free(page, '남산룸', '12:00')).toHaveCount(0);
  await expect(track(page, '남산룸')).toContainText('1시간 30분만 비어 있음');

  await choose(page, page, /시설 종류/, '스튜디오');
  await expect(track(page, '한강룸')).toHaveCount(0);
  await button(page, '다음 날').click();
  await button(page, '다음 날').click();
  await expect(page.getByText('12월 18일 금요일에는 3시간 이상 예약할 수 있는 시설이 없습니다.')).toBeVisible();
  await button(page, '12월 19일 토요일 보기').click();
  await expect(title(page, '2026년 12월 19일 토요일')).toBeVisible();
  await expect(page.getByRole('region', {name: /시설 현황$/})).toBeFocused();

  await choose(page, page, /정원/, '20명 이상');
  await expect(page.getByRole('heading', {name: '조건에 맞는 시설이 없습니다'})).toBeVisible();
  await button(page, '조건 초기화').click();
  await expect(track(page, '한강룸')).toBeVisible();
  await expect(page.getByRole('region', {name: /시설 현황$/})).toBeFocused();

  const jump = page.getByRole('textbox', {name: '이동할 날짜'});
  await jump.fill('2026-12-15');
  await jump.press('Enter');
  await expect(page.locator('.app-page-head')).toContainText('지난 날짜라 예약할 수 없습니다.');
  await button(page, '12월 16일 수요일 보기').click();
  await expect(title(page, '2026년 12월 16일 수요일')).toBeVisible();
  await noOverflow(page);
});

test('reservations: the keyboard books a free time, avoids a conflict and reaches the result', both, async ({page}) => {
  await open(page);
  await free(page, '한강룸', '12:00').focus();
  await page.keyboard.press('Enter');
  const dialog = create(page), time = name => dialog.getByRole('combobox', {name});
  await expect(time(/시설/)).toContainText('한강룸');
  await expect(time(/시작/)).toContainText('12:00');
  await expect(time(/종료/)).toContainText('13:00');
  await expect(availability(dialog)).toHaveText('예약할 수 있는 시간입니다.');
  await button(dialog, '예약').click();
  await expect(dialog.getByText('용도를 입력해주세요.')).toBeVisible();
  await expect(dialog.getByRole('textbox', {name: /용도/})).toBeFocused();
  await page.keyboard.type('설계 회의');
  await people(dialog).fill('6');
  await button(dialog, '예약').click();
  await expect(dialog.getByText('한강룸 정원은 4명입니다.')).toBeVisible();
  await expect(people(dialog)).toBeFocused();

  // The end follows the start and keeps the length.
  await choose(page, dialog, /시작/, '14:00');
  await expect(time(/종료/)).toContainText('15:00');
  await expect(availability(dialog)).toHaveText('14:00–15:00 ‘일대일 면담’ 예약과 겹칩니다.');
  await expect(time(/시작/)).toHaveAttribute('aria-invalid', 'true');
  await expect(button(dialog, '15:00–16:00')).toBeVisible();
  // Rooms for six that are free at two o'clock: the studio is, 남산룸 and 세미나실 are taken.
  const places = dialog.getByRole('group', {name: '같은 시간에 비어 있는 시설'}).getByRole('button');
  await expect(places).toHaveText(['촬영 스튜디오 · 6명']);
  await places.focus();
  await page.keyboard.press('Enter');
  await expect(time(/시설/)).toContainText('촬영 스튜디오');
  await expect(availability(dialog)).toHaveText('예약할 수 있는 시간입니다.');
  await expect(button(dialog, '예약')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  const booked = track(page, '촬영 스튜디오').getByRole('button', {name: /설계 회의/});
  await expect(booked).toContainText('14:00–15:00 · 내 예약');
  await noOverflow(page);
});

test('reservations: a time taken meanwhile is refused with the latest free time', both, async ({page}) => {
  await open(page);
  await button(page, '다음 날').click();
  await free(page, '촬영 스튜디오', '12:00').focus();
  await page.keyboard.press('Enter');
  const dialog = create(page);
  await dialog.getByRole('textbox', {name: /용도/}).fill('상품 소개 촬영');
  await people(dialog).fill('3');
  await choose(page, dialog, /시작/, '14:00');
  await expect(availability(dialog)).toHaveText('예약할 수 있는 시간입니다.');
  await button(dialog, '예약').click();
  await expect(availability(dialog)).toHaveText('그사이 정하준 님이 14:00–15:00에 먼저 예약했습니다.');
  await expect(dialog.getByRole('combobox', {name: /시작/})).toBeFocused();
  await expect(dialog.getByRole('textbox', {name: /용도/})).toHaveValue('상품 소개 촬영');
  await button(dialog, '15:00–16:00').click();
  await button(dialog, '예약').click();
  await expect(dialog).toBeHidden();
  await expect(track(page, '촬영 스튜디오').getByRole('button', {name: /채용 홍보 촬영/})).toBeVisible();
  // Part of the pressed free time is left, but the keyboard goes on from the new reservation.
  await expect(track(page, '촬영 스튜디오').getByRole('button', {name: /상품 소개 촬영/})).toBeFocused();
  await noOverflow(page);
});

test('reservations: own reservations change and cancel, recovering from failures', both, async ({page}) => {
  await open(page);
  await track(page, '한강룸').getByRole('button', {name: /광고 시안 검토/}).click();
  const detail = page.getByRole('dialog', {name: '광고 시안 검토'});
  await expect(detail).toContainText('이도윤');
  await button(detail, '닫기').click();
  await expect(track(page, '한강룸').getByRole('button', {name: /광고 시안 검토/})).toBeFocused();

  await menu(page, '내 예약');
  await expect(page.locator('.app-page-head')).toContainText('앞으로 이용할 예약 3건');
  await situation(page, '다음 저장 실패');
  await button(page, '설계 검토 예약 변경').click();
  const edit = page.getByRole('dialog', {name: '예약 변경'});
  await expect(availability(edit)).toHaveText('예약할 수 있는 시간입니다.');
  await choose(page, edit, /종료/, '12:30');
  await page.keyboard.press('Escape');
  await button(page, '계속 입력').click();
  await button(edit, '저장').click();
  await expect(edit.getByRole('alert')).toContainText('입력한 내용은 그대로 있습니다.');
  await button(edit, '저장').click();
  await expect(edit).toBeHidden();
  await expect(button(page, '설계 검토 예약 변경')).toBeFocused();
  await expect(page.getByRole('listitem').filter({hasText: '설계 검토'})).toContainText('10:00–12:30');

  await situation(page, '다음 저장 실패');
  await button(page, '설계 검토 예약 취소').click();
  const confirm = page.getByRole('dialog', {name: '예약을 취소할까요?'});
  await button(confirm, '예약 취소').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await button(confirm, '다시 시도').click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('region', {name: '내 예약 목록'})).toBeFocused();
  await expect(page.locator('.app-page-head')).toContainText('앞으로 이용할 예약 2건');

  // Canceling from the timetable frees the time at once.
  await menu(page, '시설 현황');
  await track(page, '한강룸').getByRole('button', {name: /일대일 면담/}).click();
  await button(edit, '예약 취소').click();
  await button(confirm, '예약 취소').click();
  await expect(edit).toBeHidden();
  await expect(free(page, '한강룸', '12:00')).toContainText('16:00');
  await expect(page.getByRole('region', {name: /시설 현황$/})).toBeFocused();
  await noOverflow(page);
});

test('reservations: pressing inside a free time starts there', async ({page}) => {
  await open(page);
  const gap = free(page, '촬영 스튜디오', '13:00'), {width, height} = await gap.boundingBox();
  // Seven hours from 13:00, pressed a little after 16:30.
  await gap.click({position: {x: width * 3.6 / 7, y: height / 2}});
  await expect(create(page).getByRole('combobox', {name: /시작/})).toContainText('16:30');
  await page.keyboard.press('Escape');
  await expect(gap).toBeFocused();
  // The last half hour is too short, so the reservation ends with the free time.
  await gap.click({position: {x: width - 4, y: height / 2}});
  await expect(create(page).getByRole('combobox', {name: /시작/})).toContainText('19:00');
});

test('reservations: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await audit();
  await button(page, '새 예약').click();
  // The first free time of the day among the shown facilities.
  await expect(create(page).getByRole('combobox', {name: /시작/})).toContainText('12:00');
  await choose(page, create(page), /시작/, '14:00');
  await expect(create(page).getByRole('group', {name: '한강룸의 다른 시간'})).toBeVisible();
  await audit();
  await page.keyboard.press('Escape');
  await button(page, '버리기').click();
  await expect(create(page)).toBeHidden();
  await situation(page, '조회 실패로 다시 열기');
  await expect(button(page, '다시 조회')).toBeVisible();
  await expect(button(page, '새 예약')).toHaveCount(0);
  await button(page, '다시 조회').click();
  await expect(track(page, '한강룸')).toBeVisible();
  await menu(page, '내 예약');
  await audit();
  await situation(page, '데이터 없이 시작');
  await expect(page.getByRole('heading', {name: '앞으로 이용할 예약이 없습니다'})).toBeVisible();
  await audit();
  await button(page, '빈 시간 찾기').click();
  await expect(page.locator('.app-page-head')).toContainText('1시간 이상 비어 있는 시설 7곳');
  await audit();
});
