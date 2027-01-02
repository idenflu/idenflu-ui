const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The calendar template as a standalone screen (?template=calendar). Its events are placed around
// today, so the clock is fixed on Wednesday, 2026-12-16.
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const open = async page => {
  await page.clock.setFixedTime(new Date('2026-12-16T03:00:00Z'));
  await page.goto('/index.html?template=calendar');
  await expect(title(page, '2026년 12월')).toBeVisible();
  await expect(page.getByRole('table', {name: '월간 달력'})).toBeVisible();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const day = (page, label) => button(page.getByRole('table'), new RegExp(`^${label}`));
const list = (page, label) => page.getByRole('list', {name: `${label} 일정`});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const act = async (page, event, action) => {
  await button(page, `${event} 작업`).first().click();
  await page.getByRole('menuitem', {name: action, exact: true}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('calendar: the keyboard moves through dates, months and views', both, async ({page}) => {
  await open(page);
  await day(page, '12월 16일').focus();
  await page.keyboard.press('ArrowRight');
  await expect(day(page, '12월 17일')).toBeFocused();
  await expect(list(page, '12월 17일 목요일')).toContainText('김서연 연차');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(day(page, '12월 31일')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(title(page, '2027년 1월')).toBeVisible();
  await expect(day(page, '1월 1일')).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect(day(page, '12월 1일')).toBeFocused();
  // A single day of the month is in the Tab order.
  await expect(page.getByRole('table').locator('button[tabindex="0"]')).toHaveCount(1);

  await button(page, '다음 달').click();
  await expect(title(page, '2027년 1월')).toBeVisible();
  await button(page, '오늘').click();
  await menu(page, '주간');
  await expect(title(page, '2026년 12월 13일–19일')).toBeVisible();
  await button(page, '다음 주').click();
  await button(page, '다음 주').click();
  await expect(title(page, '2026년 12월 27일–2027년 1월 2일')).toBeVisible();
  await menu(page, '일간');
  await expect(title(page, '2026년 12월 30일 수요일')).toBeVisible();
  await button(page, '이전 날').click();
  await expect(title(page, '2026년 12월 29일 화요일')).toBeVisible();
  const jump = page.getByRole('textbox', {name: '이동할 날짜'});
  await jump.fill('2026-12-16');
  await jump.press('Enter');
  await expect(title(page, '2026년 12월 16일 수요일')).toBeVisible();
  await expect(button(page, /^고객사 방문/)).toBeVisible();
  await noOverflow(page);
});

test('calendar: an event is checked, avoids a taken room, then is edited and removed', both, async ({page}) => {
  await open(page);
  await day(page, '12월 23일').click();
  await button(page, '새 일정').click();
  const create = page.getByRole('dialog', {name: '새 일정'}), input = name => create.getByRole('textbox', {name});
  await expect(input(/날짜/)).toHaveValue('2026-12-23');
  await button(create, '등록').click();
  await expect(create.getByText('제목을 입력해주세요.')).toBeVisible();
  await expect(input(/제목/)).toBeFocused();
  await input(/제목/).fill('설계 회의');
  await input(/종료/).fill('08:00');
  await button(create, '등록').click();
  await expect(create.getByText('종료 시각은 시작 시각보다 늦어야 합니다.')).toBeVisible();
  await expect(input(/종료/)).toBeFocused();
  await input(/종료/).fill('10:00');
  // The end follows the start and keeps the length.
  await input(/시작/).fill('14:30');
  await input(/메모/).focus();
  await expect(input(/종료/)).toHaveValue('15:30');
  await create.getByRole('combobox', {name: /회의실/}).click();
  await page.getByRole('option', {name: '세미나실'}).click();
  await button(create, '등록').click();
  await expect(create.getByText(/세미나실은 14:00–15:30에 ‘보안 교육’/)).toBeVisible();
  await input(/시작/).fill('16:00');
  await button(create, '등록').click();
  await expect(create).toBeHidden();
  await expect(button(page, '새 일정')).toBeFocused();
  await expect(list(page, '12월 23일 수요일')).toContainText('16:00–17:00 · 회의 · 세미나실');

  await act(page, '설계 회의', '편집');
  const edit = page.getByRole('dialog', {name: '일정 편집'});
  await edit.getByRole('checkbox', {name: '종일'}).check();
  await edit.getByRole('textbox', {name: /종료일/}).fill('2026-12-22');
  await button(edit, '저장').click();
  await expect(edit.getByText('종료일은 시작일과 같거나 늦어야 합니다.')).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, '계속 입력').click();
  await edit.getByRole('textbox', {name: /종료일/}).fill('2026-12-24');
  await button(edit, '저장').click();
  await expect(edit).toBeHidden();
  await day(page, '12월 24일').click();
  await expect(list(page, '12월 24일 목요일')).toContainText('설계 회의');
  await act(page, '설계 회의', '삭제');
  await button(page.getByRole('dialog', {name: '일정을 삭제할까요?'}), '삭제').click();
  await expect(button(page, '설계 회의')).toHaveCount(0);
  await expect(page.getByRole('region', {name: '2026년 12월 일정'})).toBeFocused();
  await noOverflow(page);
});

test('calendar: moving with the menu recovers from a failure and can be undone', both, async ({page}) => {
  await open(page);
  await situation(page, '다음 저장 실패');
  await act(page, '분기 계획 검토', '다음 날로 옮기기');
  const alert = page.getByRole('alert').filter({hasText: '옮기지 못했습니다'});
  await expect(alert).toBeInViewport();
  await expect(list(page, '12월 16일 수요일')).toContainText('분기 계획 검토');
  await button(alert, '다시 시도').click();
  await expect(alert).toHaveCount(0);
  const moved = list(page, '12월 17일 목요일').getByRole('button', {name: '분기 계획 검토', exact: true});
  await expect(moved).toBeFocused();
  await button(page, '실행 취소').click();
  await expect(list(page, '12월 16일 수요일')).toContainText('분기 계획 검토');

  // A move into a taken room opens the event on the date it was meant for.
  await day(page, '12월 14일').click();
  await act(page, '주간 회의', '다음 주로 옮기기');
  await expect(page.getByRole('alert').filter({hasText: '한강룸은 09:00–09:50'})).toBeVisible();
  await button(page, '시간이나 장소 바꾸기').click();
  const edit = page.getByRole('dialog', {name: '일정 편집'});
  await expect(edit.getByRole('textbox', {name: /날짜/})).toHaveValue('2026-12-21');
  await edit.getByRole('textbox', {name: /시작/}).fill('10:00');
  await button(edit, '저장').click();
  await expect(edit).toBeHidden();
  await expect(list(page, '12월 21일 월요일').getByRole('listitem')).toHaveCount(2);
});

test('calendar: dragging moves an event and an empty hour starts a new one', async ({page}) => {
  await open(page);
  const cell = label => page.getByRole('cell').filter({hasText: label});
  // The second day of a two-day event is dropped on Tuesday, so it starts on Monday.
  await cell('12월 18일').getByTitle('김서연 연차').dragTo(cell('12월 22일'));
  await expect(cell('12월 21일').getByTitle('김서연 연차')).toBeVisible();
  await expect(cell('12월 22일').getByTitle('김서연 연차')).toBeVisible();
  await expect(cell('12월 18일').getByTitle('김서연 연차')).toHaveCount(0);
  await menu(page, '주간');
  const column = page.getByRole('region', {name: '12월 22일 화요일'});
  // Hours start at 08:00 and are 52px tall.
  await column.getByRole('list', {name: '시간 일정'}).click({position: {x: 20, y: 52 * 3 + 10}});
  const create = page.getByRole('dialog', {name: '새 일정'});
  await expect(create.getByRole('textbox', {name: /날짜/})).toHaveValue('2026-12-22');
  await expect(create.getByRole('textbox', {name: /시작/})).toHaveValue('11:00');
  await expect(create.getByRole('textbox', {name: /종료/})).toHaveValue('12:00');
  await page.keyboard.press('Escape');
  await expect(create).toBeHidden();
  await button(page, /^12월 22일 화요일 일간으로 보기/).click();
  await expect(title(page, '2026년 12월 22일 화요일')).toBeVisible();
});

test('calendar: a narrow month shows up to three dots and the exact count above that', both, async ({page}) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({width, height: 844});
    await open(page);
    const cell = label => page.getByRole('cell').filter({hasText: label});
    const today = cell('12월 16일'), count = today.locator('.cal-count'), dots = today.locator('.cal-dots > span');
    await expect(count).toHaveText('4건');
    await expect(dots).toHaveCount(0);
    await expect(button(today, '12월 16일 수요일, 일정 4건')).toBeVisible();
    await expect(cell('12월 17일').locator('.cal-dots > span')).toHaveCount(1);
    await expect(cell('12월 17일').locator('.cal-count')).toHaveCount(0);
    expect(await count.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    await noOverflow(page);

    // A fifth event: the count follows, and no event is left out of it.
    await day(page, '12월 17일').click();
    await act(page, '김서연 연차', '전날로 옮기기');
    await expect(count).toHaveText('5건');
    await expect(button(today, '12월 16일 수요일, 일정 5건')).toBeVisible();

    await day(page, '12월 16일').click();
    for (const name of ['김서연 연차', '일대일 면담']) {
      const trigger = button(page, `${name} 작업`).first();
      await trigger.click();
      const remove = page.getByRole('menuitem', {name: '삭제', exact: true});
      await expect(remove).toBeInViewport({ratio: 1});
      await remove.click();
      const confirm = page.getByRole('dialog', {name: '일정을 삭제할까요?'});
      await button(confirm, '삭제').click();
      await expect(confirm).toBeHidden();
      await expect(trigger).toHaveCount(0);
    }
    await expect(dots).toHaveCount(3);
    await expect(count).toHaveCount(0);
    await expect(button(today, '12월 16일 수요일, 일정 3건')).toBeVisible();
  }
});

test('calendar: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  // Today has more events than a cell shows; the count is read on the selected background.
  if (!narrow(page)) await expect(page.getByText('+1건', {exact: true})).toBeVisible();
  for (const name of ['월간', '주간', '일간']) {
    await menu(page, name);
    await expect(button(page, /^고객사 방문/).first()).toBeVisible();
    await audit();
  }
  await button(page, '새 일정').click();
  await expect(page.getByRole('dialog', {name: '새 일정'})).toBeVisible();
  await page.keyboard.press('Escape');
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(button(page, /^고객사 방문/).first()).toBeVisible();
  await menu(page, '월간');
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('일정이 없는 날입니다')).toBeVisible();
  await audit();
  await button(page, '이 날짜에 등록').click();
  await expect(page.getByRole('dialog', {name: '새 일정'}).getByRole('textbox', {name: /날짜/})).toHaveValue('2026-12-16');
});
