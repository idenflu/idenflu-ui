const { test, expect } = require('@playwright/test');
// Positions are compared after the opening motion has finished.
const settle = dialog => dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));

// The direct header owns the single divider and keeps the square close button at its top-right.
async function expectHeaderLayout(dialog) {
  const header = dialog.locator(':scope > header');
  await expect(header).toHaveCSS('border-bottom-width', '1px');
  await expect(header.locator('.idsDialog-title')).toHaveCSS('border-bottom-width', '0px');
  const layout = await header.evaluate(element => {
    const box = node => node.getBoundingClientRect();
    const style = getComputedStyle(element);
    const header = box(element), title = box(element.querySelector('.idsDialog-title'));
    const description = box(element.querySelector('.idsDialog-title + p'));
    const close = box(element.querySelector(':scope > .idsIconButton-root'));
    return {
      titleInset:title.left - header.left - parseFloat(style.paddingLeft),
      descriptionInset:description.left - title.left,
      closeInset:header.right - parseFloat(style.paddingRight) - close.right,
      closeTop:close.top - title.top,
      copyGap:close.left - Math.max(title.right, description.right),
      square:Math.abs(close.width - close.height),
      overflows:element.scrollWidth > element.clientWidth,
    };
  });
  expect(layout.titleInset).toBeCloseTo(0, 0);
  expect(layout.descriptionInset).toBeCloseTo(0, 0);
  expect(layout.closeInset).toBeCloseTo(0, 0);
  expect(layout.closeTop).toBeCloseTo(0, 0);
  expect(layout.copyGap).toBeGreaterThanOrEqual(0);
  expect(layout.square).toBeLessThan(1);
  expect(layout.overflows).toBe(false);
}

test('divided dialog confirms and returns focus to its opener', {tag:'@mobile'}, async ({ page }) => {
  await page.setViewportSize({width: page.viewportSize().width, height: 900});
  await page.goto('/index.html#/components/dialog');
  const opener = page.getByRole('button', { name: '구분선 타입 열기', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: '프로젝트 상세', exact: true });
  await expect(dialog).toHaveAccessibleDescription('프로젝트의 기본 정보와 공유 범위를 확인합니다.');
  await expect(dialog.locator(':scope > header')).toContainText('프로젝트 상세');
  await expectHeaderLayout(dialog);
  await expect(dialog.locator('.idsDialog-content')).toContainText('디자인 시스템 고도화');
  const close = dialog.getByRole('button', { name: '프로젝트 상세 닫기', exact: true });
  const cancel = dialog.getByRole('button', { name: '취소', exact: true });
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await dialog.locator('.idsDialog-content > div > p').click();
  await expect(dialog.locator('.idsDialog-content')).not.toBeFocused();
  await expect(dialog.locator(':scope > div.idsDialog-actions').getByRole('button', { name: '확인', exact: true })).toBeInViewport();
  await dialog.getByRole('button', { name: '확인', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.getByText('프로젝트 상세를 확인했습니다.', { exact: true })).toBeVisible();
});

test('long divided dialog scrolls its body while header and footer stay visible', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/dialog');
  const opener = page.getByRole('button', { name: '스크롤 타입 열기', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: '프로젝트 운영 안내', exact: true });
  const header = dialog.locator(':scope > header');
  await expect(header.getByRole('heading', {name: '프로젝트 운영 안내', level: 2})).toBeVisible();
  await expectHeaderLayout(dialog);
  const body = dialog.locator('.idsDialog-content');
  const footer = dialog.locator('.idsDialog-actions');
  const close = dialog.getByRole('button', { name: '운영 안내 닫기', exact: true });
  await settle(dialog);
  const before = { header: await header.boundingBox(), footer: await footer.boundingBox() };
  expect(await body.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(body).toBeFocused();
  await page.keyboard.press('End');
  await expect.poll(() => body.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect(await dialog.evaluate(element => element.scrollTop)).toBe(0);
  await expect(header).toBeInViewport();
  await expect(footer).toBeInViewport();
  expect((await header.boundingBox()).y).toBeCloseTo(before.header.y, 1);
  expect((await footer.boundingBox()).y).toBeCloseTo(before.footer.y, 1);
  const confirm = footer.getByRole('button', { name: '확인', exact: true });
  await confirm.focus();
  await confirm.press('Tab');
  await expect(dialog.getByRole('button', { name: '운영 안내 닫기', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});
