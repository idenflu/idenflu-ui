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
