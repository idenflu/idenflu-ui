import { expect, test } from '@playwright/test';

const open = async (page) => {
  await page.goto('/dist/index.html#/foundations/sizes?section=sizes-density');
  const first = page.getByRole('region', { name: '첫 번째 영역', exact: true });
  const second = page.getByRole('region', { name: '두 번째 영역', exact: true });
  await expect(first).toBeVisible();
  return { first, second };
};
const height = async (locator) => Math.round((await locator.boundingBox()).height);
const color = (locator) => locator.evaluate((node) => getComputedStyle(node).backgroundColor);
const save = (panel) => panel.getByRole('button', { name: '저장', exact: true });
const choose = (panel, group, name) =>
  panel.getByRole('group', { name: group }).getByText(name, { exact: true }).click();

test('brand and screen density change independently without leaking to the next area @theme', async ({ page }) => {
  const { first, second } = await open(page);
  expect(await height(save(first))).toBe(32);
  expect(await height(save(second))).toBe(40);
  const neighbor = await color(save(second));
  const before = await color(save(first));
  expect(before).not.toBe(neighbor);

  await choose(first, '첫 번째 영역 브랜드', '예시 브랜드');
  expect(await height(save(first))).toBe(32);
  await expect.poll(() => color(save(first))).toBe(neighbor);

  await choose(first, '첫 번째 영역 밀도', '기본');
  expect(await height(save(first))).toBe(36);
  await expect.poll(() => color(save(first))).toBe(neighbor);
  expect(await height(save(second))).toBe(40);
  await expect(first.locator('[data-density-area] input').first()).toHaveCSS('font-size', /^(14|16)px$/);
});

test('error, selection, focus and the open list stay inside a narrow area @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const { second } = await open(page);
  const area = second.locator('[data-density-area]');
  await expect(area.getByText('프로젝트 이름을 입력해 주세요.')).toBeVisible();
  await expect(area.getByRole('checkbox', { checked: true }).first()).toBeVisible();
  const select = area.getByRole('combobox', { name: '진행 상태' });
  await select.click();
  const option = page.getByRole('option', { name: '완료' });
  await expect(option).toBeVisible();
  const box = await option.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await page.keyboard.press('Escape');
  for (const density of ['조밀', '기본', '여유']) {
    await choose(second, '두 번째 영역 밀도', density);
    expect(await area.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    const field = area.locator('input').first();
    const input = await field.boundingBox();
    const bounds = await area.boundingBox();
    expect(input.x + input.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
  }
});

test('the copy code follows the selected settings', async ({ page }) => {
  const { first } = await open(page);
  const code = first.getByLabel('첫 번째 영역 설정 코드');
  await expect(code).toContainText('data-screen-density="compact"');
  await expect(code).not.toContainText('createThemeCss');
  await choose(first, '첫 번째 영역 브랜드', '예시 브랜드');
  await choose(first, '첫 번째 영역 밀도', '여유');
  await expect(code).toContainText('data-brand="plum" data-screen-density="comfortable"');
  await expect(code).toContainText('createThemeCss');
});
