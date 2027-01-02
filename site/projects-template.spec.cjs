const {test, expect} = require('@playwright/test');
const {expectIcon} = require('./tests/icon-shapes.cjs');
const {auditAxe} = require('../tests/axe.cjs');

// The project template as a standalone screen (?template=projects). The planning rules themselves are covered
// by project-planning.spec.cjs and tests/project-planning.test.mjs: both screens run the same source.
const both = {tag: ['@mobile']};
const all = {tag: ['@mobile', '@theme']};
const open = async (page, view = 'gantt') => {
  await page.goto(`/index.html?template=projects#${view}`);
  await expect(page.getByRole('heading', {level: 1, name: '주문 서비스 개편'})).toBeVisible();
  await expect(button(page, '변경 이력')).toBeEnabled();
};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const dialog = (page, name) => page.getByRole('dialog', {name});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const row = (page, name) => page.getByRole('row', {name: new RegExp(name)});
const card = (page, name) => page.getByRole('listitem').filter({has: button(page, name)});
const column = (page, name) => page.getByRole('list', {name: new RegExp(name)});
const message = page => page.getByRole('main').getByRole('status').first();
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const moveCard = async (page, name, choice) => {
  await button(page, `‘${name}’ 이동 메뉴`).click();
  await page.getByRole('menuitem', {name: choice}).click();
};
/** Edits one cell of the list with its own editor. */
const pick = async (page, name, column, option) => {
  await button(page, `${name} ${column} 편집`).click();
  await page.getByRole('combobox', {name: new RegExp(`^${column}: `)}).last().click();
  await page.getByRole('option', {name: option, exact: true}).click();
  await button(page, `${column} 저장`).click();
};
const audit = async page => {
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
  const {unexpected, incomplete} = await auditAxe(page);
  expect({unexpected, incomplete}).toEqual({unexpected: [], incomplete: []});
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};

test('projects: the schedule, the owner and the status changed in three views belong to one task', async ({page}) => {
  await open(page);
  // The bar is ten days long, so three days are three tenths of it at any width.
  await button(page, '주').click();
  const bar = row(page, '^알림 문구 정리').locator('[data-part="move"]');
  await bar.scrollIntoViewIfNeeded();
  const box = await bar.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2, by = box.width * 0.3;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by / 2, y);
  await page.mouse.move(x + by, y, {steps: 3});
  await page.mouse.up();
  await expect(message(page)).toContainText('‘알림 문구 정리’ 저장 · 기간 2026-12-24 ~ 2027-01-02');

  await menu(page, '목록');
  const line = row(page, '알림 문구 정리');
  await expect(line).toContainText('2026-12-24');
  await pick(page, '알림 문구 정리', '담당자', '정수빈');
  await expect(message(page)).toContainText('담당자 정수빈');

  await menu(page, '보드');
  await expect(card(page, '알림 문구 정리')).toContainText('2026-12-24 ~ 2027-01-02');
  await moveCard(page, '알림 문구 정리', /완료/);
  await expect(column(page, '^완료').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toBeVisible();

  await menu(page, '목록');
  for (const text of ['정수빈', '완료', '100%', '2026-12-24']) await expect(row(page, '알림 문구 정리')).toContainText(text);
  await menu(page, '간트 차트');
  await expect(row(page, '^알림 문구 정리')).toContainText('완료');
  await button(page, '변경 이력').click();
  await expect(dialog(page, /변경 이력/).getByText('알림 문구 정리')).toHaveCount(3);
});

test('projects: a predecessor that is not finished refuses the move in every view', both, async ({page}) => {
  await open(page, 'board');
  await button(page, '‘통합 테스트’ 이동 메뉴').click();
  await expect(page.getByRole('menuitem', {name: /완료.*먼저 끝나야 하는 작업.*주문 화면 개발/})).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(column(page, '^할 일').getByRole('listitem').filter({hasText: '통합 테스트'})).toHaveCount(1);
  await expect(column(page, '^완료').getByRole('listitem').filter({hasText: '통합 테스트'})).toHaveCount(0);
  await menu(page, '목록');
  // The list has its own editor, and the same rule answers there.
  await pick(page, '통합 테스트', '상태', '완료');
  await expect(page.getByRole('main')).toContainText('먼저 끝나야 하는 작업이 남았습니다');
  await page.keyboard.press('Escape');
  await expect(row(page, '통합 테스트')).toContainText('할 일');
  await expect(row(page, '통합 테스트')).toContainText('0%');
  await button(page, '변경 이력').click();
  await expect(dialog(page, /변경 이력/)).not.toContainText('통합 테스트');
});

test('projects: a failed save goes back alone and the same change can be sent again', both, async ({page}) => {
  await open(page, 'board');
  await situation(page, '다음 저장 실패');
  await moveCard(page, '알림 문구 정리', /검토 중/);
  const alert = page.getByRole('alert').filter({hasText: '이전 값으로 되돌렸습니다'});
  await expect(alert).toContainText('‘알림 문구 정리’');
  await expect(column(page, '^진행 중').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toHaveCount(1);
  await button(alert, '다시 시도').click();
  await expect(alert).toHaveCount(0);
  await expect(column(page, '^검토 중').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toHaveCount(1);
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').click();
  await expect(column(page, '^검토 중').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toHaveCount(1);
});

test('projects: an edit made meanwhile is compared instead of overwritten', all, async ({page}) => {
  await open(page, 'board');
  await button(page, '동시 수정 만들기').click();
  await button(page, '알림 문구 정리').click();
  const detail = dialog(page, /알림 문구 정리/).first();
  await detail.getByRole('textbox', {name: /메모/}).fill('문구를 다시 확인합니다.');
  await button(detail, '저장').click();
  const conflict = dialog(page, /다른 편집자/);
  await expect(conflict).toBeVisible();
  await expect(conflict).toContainText('문구를 다시 확인합니다.');
  await audit(page);
  await button(conflict, '나중에 결정').click();
  await expect(detail.getByRole('textbox', {name: /메모/})).toHaveValue('문구를 다시 확인합니다.');
});

test('projects: a member edits only their own work and the view settings stay with each person', both, async ({page}) => {
  await open(page, 'list');
  await page.getByRole('searchbox', {name: '작업 찾기'}).fill('알림');
  const user = page.getByRole('combobox', {name: /예제 사용자/});
  await user.click();
  await page.getByRole('option', {name: /외부 열람자/}).click();
  await expect(user).toBeFocused();
  await expect(button(page, '변경 이력')).toBeEnabled();
  await expect(button(page, '작업 추가')).toHaveCount(0);
  await expect(page.getByRole('searchbox', {name: '작업 찾기'})).toHaveValue('');
  await user.click();
  await page.getByRole('option', {name: /김민수/}).click();
  await expect(page.getByRole('searchbox', {name: '작업 찾기'})).toHaveValue('알림');
  // Nothing is left in the browser, so a reload starts from the first data and the first view settings.
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => /plan|project/.test(key)))).toEqual([]);
});

test('projects: every view is readable, and an empty project starts with its first task', all, async ({page}) => {
  await open(page);
  let overdueColor;
  for (const view of ['간트 차트', '보드', '목록']) {
    await menu(page, view);
    await expect(button(page, '변경 이력')).toBeEnabled();
    if (view === '보드') {
      const overdue = card(page, '주문 화면 시안').getByText('지연', {exact: true});
      await expect(overdue).toBeVisible();
      overdueColor = await overdue.evaluate(el => getComputedStyle(el).color);
      await expect(card(page, '알림 문구 정리').getByText('지연', {exact: true})).toHaveCount(0);
    }
    if (view === '목록') await expect(page.getByText('지연', {exact: true})).toHaveCSS('color', overdueColor);
    await audit(page);
  }
  await situation(page, '데이터 없이 시작');
  await expect(page.getByText('등록된 작업이 없습니다')).toBeVisible();
  await button(page.getByRole('main'), '작업 추가').last().click();
  const detail = page.getByRole('dialog');
  await detail.getByRole('textbox', {name: /작업 이름/}).fill('첫 작업');
  await button(detail, /저장|추가/).click();
  await expect(detail).toBeHidden();
  await expect(row(page, '첫 작업')).toBeVisible();
});

test('projects: moving a card and saving the detail work with the keyboard at 320px', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await open(page, 'board');
  await button(page, '‘알림 문구 정리’ 이동 메뉴').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', {name: /검토 중/}).focus();
  await page.keyboard.press('Enter');
  await expect(column(page, '^검토 중').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toHaveCount(1);
  await button(page, '알림 문구 정리').focus();
  await page.keyboard.press('Enter');
  const detail = page.getByRole('dialog');
  await detail.getByRole('textbox', {name: /메모/}).fill('키보드로 저장');
  await button(detail, '저장').focus();
  await page.keyboard.press('Enter');
  await expect(detail).toBeHidden();
  await expect(message(page)).toContainText('메모');
  await expect(button(page, '알림 문구 정리')).toBeFocused();
  await audit(page);
});

test('projects: enhanced board shares the chosen owner and changes with the task list', all, async ({page}) => {
  await page.goto('/index.html?template=projects&layout=enhanced');
  await expect(card(page, '주문 화면 시안')).toContainText('지연');
  const people = page.getByRole('group', {name: '담당자', exact: true});
  await button(people, '이서연').click();
  await expect(button(people, '이서연')).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page, '주문 API 변경')).toHaveCount(0);
  await expect(card(page, '알림 문구 정리')).toContainText('40%');
  await audit(page);
  await moveCard(page, '알림 문구 정리', /완료/);
  await expect(column(page, '^완료').getByRole('listitem').filter({hasText: '알림 문구 정리'})).toBeVisible();
  await menu(page, '목록');
  await expect(row(page, '알림 문구 정리')).toContainText('100%');
  await expect(row(page, '주문 API 변경')).toHaveCount(0);
  await expectIcon(button(page, '보기 초기화'), 'undo');
  await button(page, '보기 초기화').click();
  await expect(row(page, '주문 API 변경')).toBeVisible();
});
