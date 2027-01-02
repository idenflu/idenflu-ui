const {test, expect} = require('@playwright/test');
const {expectIcon} = require('./tests/icon-shapes.cjs');
const {auditAxe} = require('../tests/axe.cjs');

// The metric details of the dashboard template (?template=dashboard). Requests and branches are covered by templates.spec.cjs.
const all = {tag: ['@mobile', '@theme']};
const both = {tag: ['@mobile']};
const button = (scope, name) => scope.getByRole('button', {name, exact: typeof name === 'string'});
const metric = (page, name) => button(page, `${name} 상세 보기`);
const shown = (page, name) => page.locator('.dash-metrics > div').filter({has: metric(page, name)}).locator('strong');
const detail = (page, name) => page.getByRole('dialog', {name: `${name} 상세`});
const line = (scope, name) => scope.locator('.dash-compare > div').filter({has: scope.page().locator('dt', {hasText: new RegExp(`^${name}`)})});
const digits = text => Number(text.replace(/[^\d.]/g, ''));
const open = async page => {
  await page.goto('/index.html?template=dashboard');
  await expect(metric(page, '매출')).toBeVisible();
};
const branch = async (page, name) => {
  await page.getByRole('combobox', {name: /^매장/}).click();
  await page.getByRole('option', {name, exact: true}).click();
  await expect(page.locator('.idsSkeleton-root')).toHaveCount(0);
};
const situation = async (page, name) => {
  await button(page, '예제 상황').click();
  await page.getByRole('menuitem', {name}).click();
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

/** Adds up every page of the records shown. Each value is read by its column name, in a table or in cards. */
async function total(dialog, header) {
  const next = button(dialog, '다음');
  let sum = 0, count = 0;
  for (;;) {
    const values = await dialog.locator('.idsDataGrid-root').evaluate((grid, name) => {
      const heads = [...grid.querySelectorAll('thead tr:first-child th')].map(cell => cell.textContent.trim());
      const index = heads.findIndex(text => text.startsWith(name));
      if (index >= 0) return [...grid.querySelectorAll('tbody tr')].map(row => row.cells[index].textContent);
      return [...grid.querySelectorAll('dt')].filter(term => term.textContent.trim() === name).map(term => term.nextElementSibling.textContent);
    }, header);
    sum += values.reduce((all, value) => all + Number(value.replace(/[^\d]/g, '')), 0);
    count += values.length;
    if (!await next.count() || await next.isDisabled()) break;
    await next.click();
  }
  if (await button(dialog, '1페이지').count()) await button(dialog, '1페이지').click();
  return {sum, count};
}

test('dashboard: the records of a metric add up to it for all branches and for one', both, async ({page}) => {
  await open(page);
  for (const [name, days, count] of [['전체 매장', '최근 7일', 49], ['강남점', '최근 7일', 7]]) {
    if (name !== '전체 매장') await branch(page, name);
    const summary = await shown(page, '매출').textContent();
    await metric(page, '매출').click();
    const dialog = detail(page, '매출');
    await expect(dialog.getByRole('heading', {name: `${name} · ${days}`})).toBeVisible();
    await expect(line(dialog, '이번 기간')).toContainText(`2026.12.19 ~ 2026.12.25 · 내역 ${count}건`);
    await expect(line(dialog, '이전 기간')).toContainText('2026.12.12 ~ 2026.12.18');
    const amount = digits(await line(dialog, '이번 기간').locator('dd').textContent());
    expect(Math.round(amount / 10000)).toBe(digits(summary));
    expect(await total(dialog, '매출')).toEqual({sum: amount, count});
    if (name === '강남점') await expect(dialog.locator('.idsDataGrid-root')).not.toContainText('홍대점');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(metric(page, '매출')).toBeFocused();
    await expect(page.getByRole('combobox', {name: /^매장/})).toContainText(name);
    await expect(button(page, days)).toHaveAttribute('aria-pressed', 'true');
  }
  // A ratio divides the totals. It is not the average of the days.
  await metric(page, '취소율').click();
  const rate = detail(page, '취소율');
  await expect(line(rate, '이번 기간')).toBeVisible();
  const value = await line(rate, '이번 기간').locator('dd').textContent();
  const canceled = await total(rate, '취소');
  const orders = await total(rate, '주문');
  expect(`${(canceled.sum / orders.sum * 100).toFixed(1)}%`).toBe(value);
  await expect(shown(page, '취소율')).toHaveText(value);
});

test('dashboard: a zero base and missing records are told apart', all, async ({page}) => {
  await open(page);
  // Closed last week: records exist and their values are 0.
  await branch(page, '인천 송도점');
  await expect(page.getByText('이전 기간이 0원이라 증감률 없음')).toBeVisible();
  await metric(page, '매출').click();
  const amount = detail(page, '매출');
  await expect(line(amount, '이전 기간')).toContainText('내역 7건');
  await expect(line(amount, '이전 기간').locator('dd')).toHaveText('0원');
  await expect(line(amount, '차이').locator('dd')).toHaveText(/^\+/);
  await button(amount, '이전 기간').click();
  await expect(amount.getByText('0원', {exact: true})).toHaveCount(8);
  await audit(page);
  await button(amount, '닫기').click();
  await metric(page, '주문당 금액').click();
  const average = detail(page, '주문당 금액');
  await expect(line(average, '이전 기간').locator('dd')).toHaveText('계산할 수 없음');
  await expect(line(average, '차이')).toContainText('이전 기간 주문이 0건이라 비교할 수 없음');
  await button(average, '닫기').click();
  // Opened this week: there is nothing to compare with.
  await branch(page, '제주 협재점');
  await expect(page.getByText('이전 기간의 내역 없음')).toHaveCount(4);
  await metric(page, '매출').click();
  await expect(line(amount, '이전 기간')).toContainText('내역 0건');
  await expect(line(amount, '이전 기간').locator('dd')).toHaveText('내역 없음');
  await expect(line(amount, '차이').locator('dd')).toHaveText('비교 불가');
  await button(amount, '이전 기간').click();
  await expect(amount.getByText(/이전 기간에 집계한 내역이 없습니다/).first()).toBeVisible();
  await audit(page);
  await button(amount, '닫기').click();
  await branch(page, '세종점');
  await expect(page.getByText('집계된 실적이 없습니다')).toBeVisible();
});

test('dashboard: the keyboard alone opens a metric, retries a failed query and returns to it', all, async ({page}) => {
  await open(page);
  await situation(page, '조회 실패로 다시 열기');
  await button(page, '다시 조회').first().click();
  await expect(metric(page, '주문')).toBeVisible();
  await button(page, '최근 4주').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.idsSkeleton-root')).toHaveCount(0);
  await metric(page, '주문').focus();
  await page.keyboard.press('Enter');
  const dialog = detail(page, '주문');
  await expect(dialog.getByRole('alert')).toContainText('지표 내역을 불러오지 못했습니다');
  await audit(page);
  await button(dialog, '다시 조회').focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('heading', {name: '전체 매장 · 최근 4주'})).toBeFocused();
  await expect(line(dialog, '이번 기간')).toContainText('2026.11.28 ~ 2026.12.25');
  await expect(line(dialog, '이번 기간').locator('dd')).toHaveText(await shown(page, '주문').textContent());
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(metric(page, '주문')).toBeFocused();
  await expect(button(page, '최근 4주')).toHaveAttribute('aria-pressed', 'true');
});

test('dashboard: enhanced trends open the same metric for the chosen period', all, async ({page}) => {
  await page.goto('/index.html?template=dashboard&layout=enhanced');
  // Querying again keeps the rotating arrow. Resets use other icons.
  await expectIcon(button(page, '새로고침'), 'rotate');
  await button(page, '최근 4주').click();
  await expect(page.locator('.signal')).toHaveCount(3);
  for (const [kind, icon] of [['refund', 'refund'], ['discount', 'percent']]) {
    const badge = page.locator('.badge-icon.' + kind).first();
    await expectIcon(badge, icon);
    await expect(badge.locator('svg')).toHaveCSS('width', '19px');
  }
  await expect(page.locator('.sales-number')).toBeVisible();
  await metric(page, '주문').click();
  await expect(detail(page, '주문').getByRole('heading', {name: '전체 매장 · 최근 4주'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(metric(page, '주문')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
