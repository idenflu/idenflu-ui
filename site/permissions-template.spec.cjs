const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// Comparing two roles in the permissions template (?template=permissions). Saving and leaving are covered by templates.spec.cjs.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const drawer = page => page.getByRole('dialog', {name: '역할 비교'});
const summary = page => drawer(page).getByRole('status').filter({hasText: /추가 \d+개|같습니다/});
const review = page => page.getByRole('dialog', {name: /저장할까요/});
const menu = (page, name) => button(page.getByRole('navigation', {name: '주요 메뉴'}), name).click();
const right = (page, name, action) => narrow(page)
  ? page.getByRole('group', {name, exact: true}).getByRole('checkbox', {name: action})
  : page.getByRole('checkbox', {name: `${name} ${action}`, exact: true});
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).first().click();
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const open = async page => {
  await page.goto('/index.html?template=permissions');
  await expect(page.locator('#perm-role')).toHaveText('운영 담당자');
};
/** The shown differences as {'정산 승인': ['없음', '있음', '추가']}, from the table or the list. */
const differences = page => drawer(page).evaluate(dialog => Object.fromEntries([...dialog.querySelectorAll('tbody tr, .perm-differences > li')].map(row => row.matches('tr')
  ? [row.querySelector('th').textContent, [...row.querySelectorAll('td')].map(cell => cell.textContent)]
  : [row.querySelector('strong').textContent, [...[...row.querySelectorAll('dd')].map(cell => cell.textContent), row.querySelector('.app-section-head > :last-child').textContent]])));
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

test('permissions: swapping the roles turns every difference around, and equal roles have none', all, async ({page}) => {
  await open(page);
  await button(page, '역할 비교').click();
  await choose(page, drawer(page), /비교할 역할/, /재무 담당자/);
  await expect(summary(page)).toContainText('추가 8개, 제외 9개');
  const before = await differences(page);
  expect(before['정산 승인']).toEqual(['없음', '있음', '추가']);
  expect(before['주문 수정']).toEqual(['있음', '없음', '제외']);
  expect(before['주문 조회']).toBeUndefined();
  await audit(page);
  await button(drawer(page), '서로 바꾸기').click();
  await expect(summary(page)).toContainText('추가 9개, 제외 8개');
  const after = await differences(page);
  expect(after).toEqual(Object.fromEntries(Object.entries(before).map(([key, [from, to, kind]]) => [key, [to, from, kind === '추가' ? '제외' : '추가']])));
  await button(drawer(page), '닫기').click();
  await expect(button(page, '역할 비교')).toBeFocused();
  // A copied role has the same rights.
  await button(page, '운영 담당자 역할 관리').click();
  await page.getByRole('menuitem', {name: '복제'}).click();
  await button(page.getByRole('dialog', {name: '역할 복제'}), '만들기').click();
  await expect(page.locator('#perm-role')).toHaveText('운영 담당자 사본');
  await button(page, '역할 비교').click();
  await choose(page, drawer(page), /비교할 역할/, /^운영 담당자(?! 사본)/);
  await expect(drawer(page).getByText('차이 없음')).toBeVisible();
  await expect(summary(page)).toHaveText('두 역할의 권한이 같습니다.');
  await audit(page);
});

test('permissions: a comparison shows saved and edited rights, and the draft is saved once after an error', all, async ({page}) => {
  await open(page);
  await right(page, '정산', '승인').check();
  await button(page, '역할 비교').click();
  await choose(page, drawer(page), /비교할 역할/, /재무 담당자/);
  // Saved, edited and the other role. The edit made both equal.
  expect((await differences(page))['정산 승인']).toEqual(['없음', '있음', '있음', '편집으로 같아짐']);
  expect((await differences(page))['정산 조회']).toEqual(['없음', '있음', '있음', '편집으로 같아짐']);
  expect((await differences(page))['주문 수정']).toEqual(['있음', '있음', '없음', '제외']);
  const changes = await drawer(page).getByRole('list', {name: '바뀌는 권한'}).textContent();
  await expect(drawer(page)).toContainText('박하은, 최준서, 정유진 외 2명에게 바로 적용합니다.');
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(right(page, '정산', '승인')).toBeChecked();
  await expect(right(page, '정산', '조회')).toBeChecked();

  await situation(page, '다음 저장 실패');
  // The notice of the menu covers the save bar of a small screen until it closes.
  await button(page, '변경 확인').click({timeout: 15000});
  expect(await review(page).getByRole('list', {name: '바뀌는 권한'}).textContent()).toBe(changes);
  await expect(review(page)).toContainText('박하은, 최준서, 정유진 외 2명에게 바로 적용합니다.');
  await button(review(page), '권한 저장').click();
  await expect(review(page).getByRole('alert')).toBeVisible();
  await button(review(page), '다시 시도').click();
  await expect(review(page)).toBeHidden();
  await expect(page.locator('#perm-role')).toBeFocused();
  await button(page, '역할 비교').click();
  await choose(page, drawer(page), /비교할 역할/, /재무 담당자/);
  expect((await differences(page))['정산 승인']).toBeUndefined();
  // The compared role is only read: its other rights still differ in the same way.
  await expect(summary(page)).toContainText('추가 6개, 제외 9개');
  await page.keyboard.press('Escape');
  await menu(page, '변경 이력');
  await expect(page.getByText(/^정산 조회·승인 권한 추가$/)).toHaveCount(1);
});

test('permissions: the keyboard alone compares two roles', both, async ({page}) => {
  await open(page);
  await button(page, '역할 비교').focus();
  await page.keyboard.press('Enter');
  const target = drawer(page).getByRole('combobox', {name: /비교할 역할/});
  await expect(drawer(page)).toBeVisible();
  for (let count = 0; count < 6 && !await target.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await expect(target).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(target).toContainText('외부 감사');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(drawer(page).getByRole('heading', {name: '외부 감사 기준 차이'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, '역할 비교')).toBeFocused();
});
