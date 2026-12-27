const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { render } = require('./tests/copied-app.cjs');

const route = '/index.html#/components/kanban-board';
const inColumn = (scope, name, title) => scope.getByRole('group', { name }).locator('[data-kanban-card]').filter({ hasText: title });
async function moveTo(scope, title, column) {
  await scope.getByRole('button', { name: `‘${title}’ 이동 메뉴` }).click();
  await scope.getByRole('menuitem', { name: new RegExp(`^‘${column}’ 열로 이동`) }).click();
}

test('the first example moves a card by dragging and assigns it', { tag: ['@theme'] }, async ({ page }) => {
  await page.goto(route);
  await expect(page.getByText('실험 단계의 칸반 보드', { exact: true })).toBeVisible();
  const demo = page.locator('#kanban-board-work-orders');
  await demo.scrollIntoViewIfNeeded();
  const from = await demo.getByText('출고장 바코드 리더 교체', { exact: true }).boundingBox();
  const target = await inColumn(demo, /^진행 중/, '분류기 센서').boundingBox();
  await page.mouse.move(from.x + 10, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(target.x + 80, target.y + target.height - 6, { steps: 10 });
  await page.mouse.up();
  const cards = demo.getByRole('group', { name: '진행 중 3장 / 최대 3장' }).locator('[data-kanban-card]');
  await expect(cards.nth(1)).toContainText('출고장 바코드 리더 교체');
  await demo.getByRole('combobox', { name: '‘출고장 바코드 리더 교체’ 담당자' }).click();
  await page.getByRole('option', { name: '이하늘' }).click();
  await expect(cards.nth(1)).toContainText('이하늘');
});

test('rules explain what is missing until the card can move', { tag: ['@mobile'] }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#kanban-board-rules');
  const menu = name => demo.getByRole('button', { name: `‘${name}’ 이동 메뉴` });
  await menu('라벨 용지 20롤').click();
  await expect(demo.getByRole('menuitem', { name: /발주.*승인 대기를 거친/ })).toBeDisabled();
  await expect(demo.getByRole('menuitem', { name: /승인 대기.*최대 2장/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(menu('라벨 용지 20롤')).toBeFocused();
  await expect(menu('제어 보드 6개')).toHaveCount(0);
  await menu('컨베이어 롤러 12개').click();
  await expect(demo.getByRole('menuitem', { name: /담당자를 지정한 뒤/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await demo.getByRole('combobox', { name: '‘컨베이어 롤러 12개’ 담당자' }).click();
  await page.getByRole('option', { name: '박준호' }).click();
  await moveTo(demo, '컨베이어 롤러 12개', '발주');
  await expect(inColumn(demo, /^발주/, '컨베이어 롤러 12개')).toBeVisible();
  // The empty column takes a card too.
  await moveTo(demo, '포장 상자 400개', '보류');
  await expect(inColumn(demo, /^보류/, '포장 상자 400개')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

for (const [name, open] of [
  ['the document', async page => { await page.goto(route); return page.locator('#kanban-board-save'); }],
  ['the copied code', async page => {
    await page.goto(route);
    await render(page, JSON.parse(readFileSync(resolve(__dirname, 'dist/demo-sources.json'), 'utf8'))['kanban-board/save']);
    return page.locator('body');
  }],
]) test(`${name} takes a failed change back, keeps the focus and saves it again`, { tag: ['@mobile'] }, async ({ page }) => {
  const demo = await open(page);
  const card = title => demo.locator('[data-kanban-card]').filter({ hasText: title });
  const menu = demo.getByRole('button', { name: '‘입고 수량 확인’ 이동 메뉴' });
  await moveTo(demo, '입고 수량 확인', '완료');
  await expect(inColumn(demo, /^완료/, '입고 수량 확인')).toHaveAttribute('aria-busy', 'true');
  await expect(menu).toBeFocused();
  await expect(demo.getByRole('alert')).toContainText('‘입고 수량 확인’ 카드를 저장하지 못했습니다.');
  await expect(inColumn(demo, /^할 일/, '입고 수량 확인')).toBeVisible();
  await expect(demo.getByRole('group', { name: /^할 일/ }).locator('[data-kanban-card]').first()).toContainText('입고 수량 확인');
  await expect(menu).toBeFocused();
  await demo.getByRole('switch', { name: '저장 실패 재현' }).uncheck();
  await demo.getByRole('button', { name: '다시 시도' }).click();
  await expect(demo.getByRole('alert')).toHaveCount(0);
  await expect(demo.getByText('‘입고 수량 확인’ 카드를 저장했습니다.')).toBeFocused();
  await expect(inColumn(demo, /^완료/, '입고 수량 확인')).toBeVisible();
  await expect(card('입고 수량 확인')).not.toHaveAttribute('aria-busy', 'true');
});

const taskOf = (demo, title) => demo.locator('[data-kanban-card]').filter({ has: demo.page().getByRole('button', { name: title, exact: true }) });
const columnOf = (demo, name) => demo.getByRole('group', { name: new RegExp(`^${name}`) });
const titles = async column => (await column.locator('[data-kanban-part="title"]').allTextContents()).join(', ');
async function pick(page, demo, label, option) {
  await demo.getByRole('combobox', { name: new RegExp(`^${label}`) }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
const openTasks = async page => {
  await page.goto(route);
  const demo = page.locator('#kanban-board-tasks');
  await demo.scrollIntoViewIfNeeded();
  return demo;
};

test('the task board filters, sorts and groups without losing the order of the app', { tag: ['@mobile'] }, async ({ page }) => {
  const demo = await openTasks(page);
  await pick(page, demo, '마감', '기한 지남');
  // A finished task is not late, whatever its date.
  await expect(demo.locator('[data-kanban-card]')).toHaveCount(1);
  await expect(taskOf(demo, '입고 라벨 양식 확정')).toContainText('2일 지남');
  await expect(columnOf(demo, '진행 중')).toHaveAccessibleName('진행 중 2장 / 최대 3장');
  await demo.getByRole('button', { name: '조건 지우기' }).click();
  await demo.getByRole('searchbox', { name: '검색' }).fill('문서');
  await expect(demo.locator('[data-kanban-card]')).toHaveCount(1);
  await expect(demo.getByText('조건에 맞는 카드 1장.')).toBeVisible();
  await demo.getByRole('button', { name: '조건 지우기' }).click();
  await pick(page, demo, '정렬', '최근 등록한 순');
  expect(await titles(columnOf(demo, '할 일'))).toBe('알림 문구 검토, 바코드 인식 거리 측정, 입고 라벨 양식 확정');
  await pick(page, demo, '정렬', '직접 정한 순서');
  expect(await titles(columnOf(demo, '할 일'))).toBe('입고 라벨 양식 확정, 알림 문구 검토, 바코드 인식 거리 측정');
  await pick(page, demo, '가로 묶기', '담당자');
  await expect(demo.getByRole('list', { name: '담당자 없음 할 일' })).toContainText('알림 문구 검토');
  await demo.getByRole('button', { name: '‘알림 문구 검토’ 이동 메뉴' }).click();
  await demo.getByRole('menuitem', { name: '‘이하늘’ 묶음으로 이동' }).click();
  await expect(demo.getByRole('combobox', { name: '‘알림 문구 검토’ 담당자' })).toHaveText(/이하늘/);
  await demo.getByRole('button', { name: '실행 취소' }).click();
  await expect(demo.getByRole('list', { name: '담당자 없음 할 일' })).toContainText('알림 문구 검토');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('several tasks move at once up to the limit, and one undo takes them back', async ({ page }) => {
  const demo = await openTasks(page);
  await demo.getByRole('button', { name: '여러 장 선택' }).click();
  for (const title of ['입고 라벨 양식 확정', '알림 문구 검토']) await demo.getByRole('checkbox', { name: `‘${title}’ 선택` }).check();
  await expect(demo.getByText('2장 선택')).toBeVisible();
  await demo.getByRole('button', { name: '상태 바꾸기' }).click();
  await page.getByRole('menuitem', { name: '진행 중' }).click();
  await expect(demo.getByText('1장을 ‘진행 중’ 열로 옮겼습니다. ‘알림 문구 검토’: 열이 가득 찼습니다.')).toBeVisible();
  await expect(columnOf(demo, '진행 중')).toHaveAttribute('data-limit', 'full');
  // The refused task stays selected for the next try, and the rule of the board applies too.
  await expect(demo.getByText('1장 선택')).toBeVisible();
  await demo.getByRole('button', { name: '상태 바꾸기' }).click();
  await page.getByRole('menuitem', { name: '완료' }).click();
  await expect(demo.getByText('‘알림 문구 검토’: 담당자를 지정한 뒤 완료하세요.')).toBeVisible();
  await demo.getByRole('button', { name: '담당자 바꾸기' }).click();
  await page.getByRole('menuitem', { name: '김서연' }).click();
  await expect(demo.getByRole('combobox', { name: '‘알림 문구 검토’ 담당자' })).toHaveText(/김서연/);
  const undo = demo.getByRole('button', { name: '실행 취소' });
  await undo.click();
  await expect(demo.getByRole('combobox', { name: '‘알림 문구 검토’ 담당자' })).toHaveText(/담당자 없음/);
  await undo.click();
  expect(await titles(columnOf(demo, '할 일'))).toBe('입고 라벨 양식 확정, 알림 문구 검토, 바코드 인식 거리 측정');
  await expect(undo).toHaveAttribute('aria-disabled', 'true');
});

for (const [name, open] of [['the document', openTasks], ['the copied code', async page => {
  await page.goto(route);
  await render(page, JSON.parse(readFileSync(resolve(__dirname, 'dist/demo-sources.json'), 'utf8'))['kanban-board/task-board']);
  return page.locator('body');
}]]) test(`${name} edits a task in a drawer and gives the focus back to it`, { tag: ['@mobile'] }, async ({ page }) => {
  const demo = await open(page);
  const title = text => demo.getByRole('button', { name: text, exact: true });
  await title('입고 라벨 양식 확정').click();
  const drawer = page.getByRole('dialog', { name: '업무 수정' });
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(title('입고 라벨 양식 확정')).toBeFocused();

  await title('입고 라벨 양식 확정').click();
  await drawer.getByRole('combobox', { name: '상태' }).click();
  await page.getByRole('option', { name: '완료' }).click();
  await drawer.getByRole('button', { name: '저장' }).click();
  // The same rule as a drag, told at the field.
  await expect(drawer.getByText('체크리스트를 모두 마친 뒤 완료하세요.')).toBeVisible();
  await drawer.getByRole('checkbox', { name: '시안 확정' }).check();
  await drawer.getByRole('textbox', { name: '제목' }).fill('입고 라벨 확정');
  await drawer.getByRole('button', { name: '저장' }).click();
  await expect(drawer).toBeHidden();
  // The card is in another column now.
  await expect(columnOf(demo, '완료').getByRole('button', { name: '입고 라벨 확정', exact: true })).toBeFocused();
  await expect(taskOf(demo, '입고 라벨 확정')).toBeInViewport();

  await title('알림 문구 검토').click();
  await drawer.getByRole('button', { name: '삭제' }).click();
  await expect(title('바코드 인식 거리 측정')).toBeFocused();
  await expect(title('알림 문구 검토')).toHaveCount(0);
  await demo.getByRole('button', { name: '실행 취소' }).click();
  await demo.getByRole('button', { name: '실행 취소' }).click();
  expect(await titles(columnOf(demo, '할 일'))).toBe('입고 라벨 양식 확정, 알림 문구 검토, 바코드 인식 거리 측정');
  // A locked task can be read.
  await title('컨베이어 신호 연결 시험').click();
  const detail = page.getByRole('dialog', { name: '업무 상세' });
  await expect(detail.getByRole('button', { name: '저장' })).toHaveCount(0);
  await detail.getByRole('button', { name: '닫기' }).last().click();
  await expect(title('컨베이어 신호 연결 시험')).toBeFocused();
});

test('columns and cards are added, and a column with cards cannot be deleted', async ({ page }) => {
  const demo = await openTasks(page);
  await demo.getByRole('button', { name: '열 추가' }).click();
  await page.keyboard.type('보류');
  await page.keyboard.press('Enter');
  const menu = demo.getByRole('button', { name: '‘보류’ 열 메뉴' });
  await expect(menu).toBeFocused();
  await demo.getByRole('button', { name: '‘보류’에 카드 추가' }).click();
  await page.keyboard.type('예산 확인');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(taskOf(demo, '예산 확인')).toBeVisible();
  await menu.click();
  await expect(demo.getByRole('menuitem', { name: /열 삭제/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await demo.getByRole('button', { name: '실행 취소' }).click();
  await menu.click();
  await demo.getByRole('menuitem', { name: /열 삭제/ }).click();
  await expect(columnOf(demo, '보류')).toHaveCount(0);
  await demo.getByRole('button', { name: '실행 취소' }).click();
  await expect(columnOf(demo, '보류')).toBeVisible();
  // A new card that the filter hides is told in words.
  await demo.getByRole('searchbox', { name: '검색' }).fill('문서');
  await demo.getByRole('button', { name: '‘할 일’에 카드 추가' }).click();
  await page.keyboard.type('견적 확인');
  await page.keyboard.press('Enter');
  await expect(demo.getByText(/‘견적 확인’ 카드를 추가했습니다\. 현재 조건에 맞지 않아 보이지 않습니다\./)).toBeVisible();
});

test('the long board renders a few cards and moves one to the end of another column', { tag: ['@mobile'] }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#kanban-board-many-cards');
  await demo.scrollIntoViewIfNeeded();
  expect(await demo.locator('[data-kanban-card]').count()).toBeLessThan(80);
  await moveTo(demo, '출고 1번', '출고');
  const moved = demo.getByRole('button', { name: '‘출고 1번’ 이동 메뉴' });
  await expect(moved).toBeFocused();
  await expect(moved).toBeInViewport();
  await expect(demo.getByRole('group', { name: '출고 501장' })).toBeInViewport();
});
