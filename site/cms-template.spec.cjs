const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The cms template as a standalone screen (?template=cms). The example time starts at 09:00 of this day.
const day = '2026-12-29';
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name, exact: true});
const count = (page, name) => page.getByRole('heading', {level: 2, name, exact: true});
const title = (page, name) => page.getByRole('heading', {level: 1, name, exact: true});
const body = page => page.getByRole('textbox', {name: /^본문/});
const side = page => page.getByRole('region', {name: '게시', exact: true});
const reader = page => page.getByRole('article', {name: '독자 화면'});
const runs = page => page.getByRole('list', {name: '예약 실행 기록'}).getByRole('listitem');
const tab = (page, name) => page.getByRole('group', {name: '화면'}).or(page.getByRole('radiogroup', {name: '화면'})).getByText(name, {exact: true}).click();
const at = page => side(page).getByRole('combobox', {name: /예약 시각/}).or(side(page).getByRole('textbox', {name: /예약 시각/}));
const open = async page => {
  await page.clock.setFixedTime(new Date(`${day}T14:00:00`));
  await page.goto('/index.html?template=cms');
  await expect(count(page, '전체 3건')).toBeVisible();
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const noOverflow = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
const png = async (page, name) => {
  const url = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), {width: 80, height: 40});
    canvas.getContext('2d').fillRect(10, 10, 40, 20);
    return canvas.toDataURL('image/png');
  });
  return {name, mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64')};
};
const write = async (page, name, text) => {
  await button(page, '공지 작성').click();
  await expect(title(page, '새 공지')).toBeFocused();
  await page.getByRole('textbox', {name: /제목/}).fill(name);
  await body(page).click();
  await page.keyboard.type(text);
};
const schedule = async (page, time) => {
  await page.getByRole('radio', {name: '예약 게시'}).check();
  await at(page).fill(`${day} ${time}`);
  await at(page).press('Tab');
};

test('cms: formatting and pictures survive a failed upload, a failed save and a reopen', both, async ({page}) => {
  await open(page);
  await write(page, '주차장 이용 변경', '지하 2층을 ');
  await page.keyboard.press('ControlOrMeta+b');
  await page.keyboard.type('무료로');
  await page.keyboard.press('ControlOrMeta+b');
  await page.keyboard.type(' 이용합니다.');

  // Only the file that failed is sent again; the text stays as it is.
  await situation(page, '다음 저장 실패');
  await page.locator('input[type="file"]').setInputFiles(await png(page, '안내도.png'));
  await expect(page.getByText('이미지를 올리지 못했습니다: 안내도.png')).toBeVisible();
  await expect(body(page)).toContainText('지하 2층을 무료로 이용합니다.');
  await button(page, '다시 시도').click();
  await expect(body(page).locator('img')).toHaveCount(1);

  // A picture without a description is caught before anyone reads it.
  await button(side(page), '지금 게시').click();
  await expect(page.getByText(/대체 텍스트가 없는 이미지가 1장 있습니다/)).toBeVisible();
  await expect(body(page)).toBeFocused();
  await body(page).locator('img').click();
  await button(page, '이미지 편집').click();
  const alt = page.getByRole('textbox', {name: '대체 텍스트'});
  await alt.fill('지하 2층 주차 구역 안내도');
  await alt.press('Enter');
  await expect(body(page).locator('img')).toHaveAttribute('alt', '지하 2층 주차 구역 안내도');

  await situation(page, '다음 저장 실패');
  await button(side(page), '초안 저장').click();
  await expect(side(page).getByRole('alert')).toContainText('초안을 저장하지 못했습니다');
  await expect(side(page).getByRole('alert')).toContainText('작성한 내용은 그대로 있습니다');
  await button(side(page), '다시 시도').click();
  await expect(title(page, '주차장 이용 변경')).toBeVisible();

  await button(page, '목록으로').click();
  await expect(button(page, '주차장 이용 변경')).toBeFocused();
  await expect(count(page, '전체 4건')).toBeVisible();
  await button(page, '주차장 이용 변경').click();
  await expect(body(page).locator('strong, b')).toHaveText('무료로');
  await expect(body(page).locator('img')).toHaveCount(1);
  await tab(page, '독자 화면');
  await expect(reader(page).getByRole('heading', {name: '주차장 이용 변경'})).toBeVisible();
  await expect(reader(page).locator('strong')).toHaveText('무료로');
  await expect(reader(page).getByRole('img', {name: '지하 2층 주차 구역 안내도'})).toBeVisible();
  await noOverflow(page);
});

test('cms: the preview keeps the order of text and pictures and edits not saved yet', both, async ({page}) => {
  await open(page);
  await button(page, '본관 1층 출입구 공사 안내').click();
  await page.getByRole('textbox', {name: /제목/}).fill('본관 정문 공사 안내');
  await tab(page, '독자 화면');
  await expect(reader(page).getByRole('heading', {name: '본관 정문 공사 안내'})).toBeVisible();
  expect(await reader(page).locator('.cms-body > *').evaluateAll(all => all.map(one => one.tagName))).toEqual(['P', 'FIGURE', 'H2', 'P']);
  await expect(reader(page).getByRole('img', {name: /동쪽 출입구를 이용합니다/})).toBeVisible();
  await tab(page, '작성');
  await expect(page.getByRole('textbox', {name: /제목/})).toHaveValue('본관 정문 공사 안내');
  await button(page, '목록으로').click();
  await button(dialog(page, '저장하지 않은 내용을 버릴까요?'), '버리기').click();
  await expect(button(page, '본관 1층 출입구 공사 안내')).toBeFocused();
});

test('cms: missing text and a past time lead to the field to correct', both, async ({page}) => {
  await open(page);
  await button(page, '공지 작성').click();
  await tab(page, '독자 화면');
  await button(side(page), '지금 게시').press('Enter');
  // The preview gives way to the form that has the mistakes.
  await expect(page.getByRole('textbox', {name: /제목/})).toBeFocused();
  await expect(page.getByText('제목을 입력해주세요.')).toBeVisible();
  await expect(page.getByText('본문을 입력해주세요.')).toBeVisible();
  await page.getByRole('textbox', {name: /제목/}).fill('승강기 점검');
  await button(side(page), '지금 게시').press('Enter');
  await expect(body(page)).toBeFocused();
  await page.keyboard.type('점검 시간에는 계단을 이용해주세요.');
  await schedule(page, '08:30');
  await button(side(page), '예약').click();
  await expect(page.getByText(`지금(${day} 09:00) 이후의 시각을 입력해주세요.`)).toBeVisible();
  await expect(at(page)).toBeFocused();
  await schedule(page, '09:30');
  await button(side(page), '예약').click();
  await expect(page.getByText(`${day} 09:30 게시 예정`, {exact: true})).toBeVisible();
  await noOverflow(page);
});

test('cms: a notice is published right away only after it is confirmed', both, async ({page}) => {
  await open(page);
  await button(page, '새해 연휴 고객센터 운영 안내').click();
  await button(side(page), '지금 게시').click();
  const confirm = dialog(page, '지금 게시할까요?');
  await button(confirm, '취소').click();
  await expect(side(page)).toBeVisible();
  await situation(page, '다음 저장 실패');
  await button(side(page), '지금 게시').click();
  await button(confirm, '게시').click();
  await expect(confirm.getByRole('alert')).toBeVisible();
  await button(confirm, '다시 시도').click();
  await expect(confirm).toBeHidden();
  await expect(title(page, '새해 연휴 고객센터 운영 안내')).toBeFocused();
  await expect(page.getByText(`${day} 09:00 게시`, {exact: true})).toBeVisible();
  await expect(reader(page)).toContainText('채팅 상담만');
  await expect(body(page)).toHaveCount(0);
});

test('cms: a changed schedule runs once at its new time and a cancelled one never does', both, async ({page}) => {
  await open(page);
  const construction = '본관 1층 출입구 공사 안내', holiday = '새해 연휴 고객센터 운영 안내';
  // 11:00 becomes 12:00.
  await button(page, construction).click();
  await schedule(page, '12:00');
  await button(side(page), '예약 변경').click();
  await expect(page.getByText(`${day} 12:00 게시 예정`, {exact: true})).toBeVisible();
  await button(page, '목록으로').click();
  await button(page, holiday).click();
  await schedule(page, '10:00');
  await button(side(page), '예약').click();
  await expect(title(page, holiday)).toBeFocused();
  await button(side(page), '예약 취소').click();
  await button(dialog(page, '예약을 취소할까요?'), '예약 취소').click();
  await expect(button(side(page), '초안 저장')).toBeVisible();
  await expect(title(page, holiday)).toBeFocused();
  await expect(body(page)).toContainText('채팅 상담만');
  await button(page, '목록으로').click();

  // Before the time nothing is out.
  await button(page, '30분 뒤로').click();
  await expect(page.getByRole('status').filter({hasText: '예제 시각'})).toContainText(`${day} 09:30`);
  await expect(page.getByText(`공지 · ${day} 12:00 게시 예정`)).toBeVisible();
  await expect(runs(page)).toHaveCount(0);
  await button(page, '다음 게시 시각으로').click();
  await expect(page.getByText(`공지 · ${day} 12:00 게시`, {exact: true})).toBeVisible();
  await expect(runs(page)).toHaveText([
    new RegExp(`^${construction}${day} 12:00 실행 · ${day} 12:00 예약게시함$`),
    new RegExp(`^${construction}${day} 11:00 실행 · ${day} 11:00 예약바뀐 예약이라 건너뜀$`),
    new RegExp(`^${holiday}${day} 10:00 실행 · ${day} 10:00 예약취소한 예약이라 건너뜀$`),
  ]);
  // The queue delivers the same jobs again.
  await button(page, '같은 작업 다시 실행').click();
  await expect(runs(page)).toHaveCount(6);
  await expect(runs(page).filter({hasText: '게시함'})).toHaveCount(1);
  await expect(runs(page).filter({hasText: '이미 게시해 건너뜀'})).toHaveCount(2);
  await expect(page.locator('.cms-list').getByRole('listitem').filter({hasText: holiday})).toContainText('초안');
  await button(page, construction).click();
  await expect(page.getByText('예약한 시각에 게시', {exact: true})).toHaveCount(1);
  await noOverflow(page);
});

test('cms: loading errors, empty data and axe in each theme', {tag: ['@theme', '@mobile']}, async ({page}) => {
  const audit = async () => {
    // Colors still in transition would be measured halfway.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
    const {unexpected, incomplete} = await auditAxe(page);
    expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
    await noOverflow(page);
  };
  await open(page);
  await button(page, '다음 게시 시각으로').click();
  await expect(runs(page)).toHaveCount(1);
  await audit();
  await button(page, '본관 1층 출입구 공사 안내').click();
  await expect(reader(page)).toBeVisible();
  await audit();
  await button(page, '목록으로').click();
  await button(page, '새해 연휴 고객센터 운영 안내').click();
  await page.getByRole('radio', {name: '예약 게시'}).check();
  await button(side(page), '예약').click();
  await expect(page.getByText('예약할 날짜와 시각을 입력해주세요.')).toBeVisible();
  await audit();
  await button(page, '목록으로').click();
  await situation(page, '조회 실패로 다시 열기');
  await expect(page.getByRole('alert')).toContainText('공지를 불러오지 못했습니다');
  await button(page, '다시 조회').click();
  await expect(count(page, '전체 3건')).toBeVisible();
  await situation(page, '데이터 없이 시작');
  await button(page, '첫 공지 작성').click();
  await expect(title(page, '새 공지')).toBeFocused();
});
