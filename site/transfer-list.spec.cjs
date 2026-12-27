const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { render } = require('./tests/copied-app.cjs');
const { auditAxe } = require('../tests/axe.cjs');

const route = '/index.html#/components/transfer-list';

test('columns move, keep their order and return one change at a time', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.goto(route);
  await expect(page.getByText('실험 단계의 이동 목록', { exact: true })).toBeVisible();
  const demo = page.locator('#transfer-list-columns');
  const order = demo.locator('p').filter({ hasText: '표에 표시하는 순서' });
  await demo.getByRole('searchbox', { name: '숨긴 열 검색' }).fill('일시');
  await demo.getByRole('button', { name: '검색 결과 2개 모두 추가' }).click();
  await expect(order).toHaveText('표에 표시하는 순서: 접수 번호 → 거래처명 → 처리 상태 → 접수 일시 → 최근 수정 일시');
  await demo.getByRole('option', { name: '처리 상태' }).click();
  await demo.getByRole('button', { name: '체크한 항목 위로' }).click();
  await expect(order).toContainText('접수 번호 → 처리 상태 → 거래처명');
  await demo.getByRole('button', { name: '되돌리기' }).click();
  await demo.getByRole('button', { name: '되돌리기' }).click();
  await expect(order).toHaveText('표에 표시하는 순서: 접수 번호 → 거래처명 → 처리 상태');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  const { unexpected, incomplete } = await auditAxe(page, { include: 'main' });
  expect({ unexpected, incomplete }).toEqual({ unexpected: [], incomplete: [] });
});

for (const [name, open] of [
  ['the document', async page => { await page.goto(route); return page.locator('#transfer-list-form'); }],
  ['the copied code', async page => {
    await render(page, JSON.parse(readFileSync(resolve(__dirname, 'dist/demo-sources.json'), 'utf8'))['transfer-list/form']);
    return page.locator('main');
  }],
]) test(`${name} asks for a person, keeps the choice after a failure and saves in order`, { tag: ['@mobile'] }, async ({ page }) => {
  const demo = await open(page);
  await demo.getByRole('button', { name: '배정 저장' }).click();
  await expect(demo.getByText('항목을 하나 이상 추가하세요.')).toBeVisible();
  await demo.getByRole('option', { name: /박민준/ }).click();
  await demo.getByRole('button', { name: '체크한 항목 1개 추가' }).click();
  await demo.getByRole('option', { name: /김지훈/ }).click();
  await demo.getByRole('button', { name: '체크한 항목 1개 추가' }).click();
  await demo.getByRole('button', { name: '배정 저장' }).click();
  await expect(demo.getByText('배정을 저장하지 못했습니다.')).toBeVisible();
  await demo.getByRole('button', { name: '다시 저장' }).click();
  await expect(demo.getByText('담당자 2명을 배정했습니다.')).toBeVisible();
  await expect(demo.getByText('박민준, 김지훈')).toBeVisible();
  await demo.getByRole('button', { name: '초기화' }).click();
  await expect(demo.getByText('추가한 항목이 없습니다.')).toBeVisible();
});

test('the state example hides, disables or explains the same list', { tag: ['@mobile'] }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#transfer-list-states');
  const state = name => demo.getByRole('group', { name: '상태' }).getByText(name, { exact: true }).click();
  await expect(demo.getByRole('button', { name: '되돌리기' })).toBeVisible();
  await state('읽기 전용');
  await expect(demo.getByRole('button', { name: '되돌리기' })).toHaveCount(0);
  await state('비활성');
  await expect(demo.getByRole('button', { name: /모두 추가/ })).toBeDisabled();
  await state('오류');
  await expect(demo.getByText('권한을 저장하지 못했습니다. 다시 저장해 주세요.', { exact: true })).toBeVisible();
});
