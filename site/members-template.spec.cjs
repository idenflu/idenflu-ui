const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

// The organization tree and bulk edits of the members template (?template=members). Inviting and moving are covered by templates.spec.cjs.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const narrow = page => page.viewportSize().width <= 720;
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const title = page => page.locator('#mem-list');
const tree = page => page.getByRole('list', {name: '조직 선택'});
const item = (page, name) => tree(page).locator('.mem-tree-item').filter({hasText: new RegExp(`^${name}`)});
const bar = page => page.getByRole('group', {name: '선택한 구성원'});
const bulk = page => page.getByRole('dialog', {name: '정보 일괄 편집'});
const target = (page, name) => bulk(page).locator('.mem-targets > li').filter({hasText: name});
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
};
const open = async page => {
  await page.goto('/index.html?template=members');
  await expect(title(page)).toHaveText('한결제작소 36명');
  await expect(page.getByRole('group', {name: '구성원', exact: true}).getByText('36개 항목', {exact: true})).toHaveCount(0);
};
const choose = async (page, scope, label, option) => {
  await scope.getByRole('combobox', {name: label}).click();
  await page.getByRole('option', {name: option}).first().click();
};
const organization = async (page, name) => {
  if (narrow(page)) await choose(page, page, '조직', new RegExp(`^${name}`));
  else await item(page, name).click();
  await expect(title(page)).toContainText(name);
};
const pick = async (page, name) => {
  await page.getByRole('searchbox', {name: '이름이나 이메일 검색'}).or(page.getByRole('textbox', {name: '이름이나 이메일 검색'})).fill(name);
  await page.getByRole('checkbox', {name: new RegExp(name)}).check();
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

test('members: the tree counts like the list, and closing a branch keeps the choice', {tag: ['@theme']}, async ({page}) => {
  await open(page);
  await item(page, '디자인팀').click();
  await expect(title(page)).toHaveText('디자인팀 6명');
  await button(page, '제품본부 하위 조직 접기').click();
  await expect(item(page, '디자인팀')).toHaveCount(0);
  await expect(title(page)).toHaveText('디자인팀 6명');
  await expect(item(page, '제품본부')).toContainText('디자인팀 선택됨');
  await audit(page);
  await item(page, '제품본부').focus();
  await page.keyboard.press('ArrowRight');
  await expect(item(page, '디자인팀')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  const total = Number((await title(page).textContent()).match(/(\d+)명/)[1]);
  await expect(item(page, '제품본부')).toContainText(`${total}명`);
  // Without the organizations below, both the list and the tree count direct members only.
  await page.getByRole('checkbox', {name: '하위 조직 포함'}).uncheck();
  await expect(title(page)).toHaveText('제품본부 3명');
  await expect(item(page, '제품본부')).toContainText('3명');
  await expect(item(page, '한결제작소')).toContainText('3명');
  await button(page, '모두 접기').click();
  await expect(tree(page).getByRole('listitem')).toHaveCount(1);
  await expect(title(page)).toHaveText('제품본부 3명');
  await button(page, '모두 펼치기').click();
  await expect(tree(page).getByRole('listitem')).toHaveCount(10);
});

test('members: a bulk edit across organizations survives an error and changes only what was chosen', all, async ({page}) => {
  await open(page);
  await organization(page, '디자인팀');
  await pick(page, '정유진');
  await expect(bar(page)).toContainText('모두 이 목록에 있습니다.');
  await organization(page, '영업팀');
  await expect(bar(page)).toContainText('1명 선택');
  await expect(bar(page)).toContainText('이 목록 0명 · 다른 조직 1명(정유진)');
  await pick(page, '윤지호');
  await expect(bar(page)).toContainText('2명 선택');
  await button(bar(page), '정보 일괄 편집').click();
  await expect(target(page, '정유진')).toContainText('제품본부 / 디자인팀');
  await button(bulk(page), '변경').click();
  await expect(bulk(page).getByRole('alert')).toContainText('바꿀 항목을 하나 이상');
  await expect(bulk(page).getByRole('checkbox', {name: '소속 조직 바꾸기'})).toBeFocused();
  await bulk(page).getByRole('checkbox', {name: '근무지 바꾸기'}).check();
  await button(bulk(page), '변경').click();
  await expect(bulk(page).getByText('새 근무지를 골라주세요.')).toBeVisible();
  await expect(bulk(page).getByRole('combobox', {name: /새 근무지/})).toBeFocused();
  await choose(page, bulk(page), /새 근무지/, '재택');
  await expect(bulk(page).getByRole('status').filter({hasText: '2명이 바뀝니다.'})).toBeVisible();
  await expect(target(page, '윤지호')).toContainText('본사');
  await expect(target(page, '윤지호')).toContainText('재택');
  await audit(page);
  await page.keyboard.press('Escape');
  await button(page, '계속 편집').click();
  await expect(bulk(page).getByRole('combobox', {name: /새 근무지/})).toContainText('재택');
  await button(bulk(page), '취소').click();
  await button(page, '버리기').click();
  await expect(bar(page)).toContainText('2명 선택');

  await situation(page, '다음 저장 실패');
  await button(bar(page), '정보 일괄 편집').click();
  await bulk(page).getByRole('checkbox', {name: '근무지 바꾸기'}).check();
  await choose(page, bulk(page), /새 근무지/, '재택');
  await button(bulk(page), '2명 변경').click();
  await expect(bulk(page).getByRole('alert')).toContainText('아무도 바꾸지 않았으며');
  await expect(bulk(page).locator('.mem-targets > li')).toHaveCount(2);
  await button(bulk(page), '2명 변경').click();
  await expect(bulk(page)).toBeHidden();
  await expect(title(page)).toBeFocused();
  await expect(bar(page)).toHaveCount(0);
  await button(page, '윤지호').click();
  const info = page.getByRole('dialog', {name: '구성원 정보'});
  await expect(info.getByRole('combobox', {name: /근무지/})).toContainText('재택');
  await expect(info.getByRole('combobox', {name: /권한/})).toContainText('일반 구성원');
  await expect(info.getByRole('combobox', {name: /소속 조직/})).toHaveValue('영업팀');
  await page.keyboard.press('Escape');
  await page.getByRole('searchbox', {name: '이름이나 이메일 검색'}).or(page.getByRole('textbox', {name: '이름이나 이메일 검색'})).fill('오태윤');
  const size = (await title(page).innerText()).split(' ').pop();
  await expect(page.getByText(`전체 ${size} 중 1명`, {exact: true})).toBeVisible();
  await button(page, '오태윤').click();
  await expect(info.getByRole('combobox', {name: /근무지/})).toContainText('본사');
});

test('members: a bulk edit keeps the last administrator and changes nobody else', both, async ({page}) => {
  await open(page);
  await pick(page, '김서연');
  await pick(page, '이도현');
  await button(bar(page), '정보 일괄 편집').click();
  await bulk(page).getByRole('checkbox', {name: '권한 바꾸기'}).check();
  await choose(page, bulk(page), /새 권한/, '조회 전용');
  await button(bulk(page), '2명 변경').click();
  await expect(bulk(page).getByRole('alert')).toContainText('전체 관리자가 한 명 이상');
  await expect(bulk(page).getByRole('combobox', {name: /새 권한/})).toContainText('조회 전용');
  await choose(page, bulk(page), /새 권한/, '전체 관리자');
  await expect(bulk(page).getByText('1명이 바뀝니다. 1명은 이미 같은 값입니다.')).toBeVisible();
  await expect(target(page, '김서연')).toContainText('바뀌는 값 없음');
  await expect(target(page, '이도현')).toContainText('조직 관리자');
  await button(bulk(page), '1명 변경').click();
  await expect(bulk(page)).toBeHidden();
});

test('members: the keyboard alone selects members and edits them', both, async ({page}) => {
  await open(page);
  await page.getByRole('checkbox', {name: /강민재/}).focus();
  await page.keyboard.press('Space');
  await button(bar(page), '정보 일괄 편집').focus();
  await page.keyboard.press('Enter');
  const field = bulk(page).getByRole('checkbox', {name: '근무지 바꾸기'});
  await expect(bulk(page)).toBeVisible();
  for (let count = 0; count < 8 && !await field.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const save = button(bulk(page), '1명 변경');
  for (let count = 0; count < 4 && !await save.evaluate(element => element === document.activeElement); count += 1) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(bulk(page)).toBeHidden();
  await expect(title(page)).toBeFocused();
});
