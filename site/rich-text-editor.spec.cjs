const { test, expect } = require('@playwright/test');
const { render } = require('./tests/copied-app.cjs');

const route = '/index.html#/components/rich-text-editor';
const photo = { name: '이음부.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

test('the report example edits text, a list and a table', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#rich-text-editor-report');
  const text = demo.getByRole('textbox', { name: '점검 내용' });
  await expect(text.getByRole('heading', { name: '컨베이어 3호기 정기 점검' })).toBeVisible();
  // A press past the text puts the caret after it. End scrolls the page instead on macOS.
  const last = text.locator('td').last();
  const { width, height } = await last.boundingBox();
  await last.click({ position: { x: width - 4, y: height / 2 } });
  await page.keyboard.type(' OK');
  await expect(text.locator('td').last()).toHaveText('462N OK');
  await demo.getByRole('button', { name: '표 편집' }).click();
  await page.getByRole('menuitem', { name: '아래에 행 추가' }).click();
  await expect(text.locator('tr')).toHaveCount(3);
  await demo.getByRole('button', { name: '실행 취소' }).click();
  await expect(text.locator('tr')).toHaveCount(2);
  await text.getByText('이음부를 교체').click();
  await demo.getByRole('button', { name: '들여쓰기' }).click();
  await expect(text.locator('ol ol li')).toHaveCount(1);
  await fits(page);
});

test('an upload fails, is retried and unlocks saving', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#rich-text-editor-upload');
  await demo.getByLabel('이미지 첨부', { exact: true }).and(page.locator('input')).setInputFiles(photo);
  await expect(demo.getByRole('button', { name: '저장' })).toBeDisabled();
  await expect(demo.getByRole('alert')).toContainText('이음부.png');
  await demo.getByRole('button', { name: '다시 시도' }).click();
  await expect(demo.getByRole('img', { name: '이음부.png' })).toBeVisible();
  await demo.getByRole('button', { name: '저장' }).click();
  await expect(demo.getByText('이미지 1장을 포함해 저장했습니다.')).toBeVisible();
});

test('the form asks for content, shows its own error and resets', { tag: '@mobile' }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#rich-text-editor-form');
  const text = demo.getByRole('textbox', { name: '공지 내용' });
  await demo.getByRole('button', { name: '등록' }).click();
  await expect(text).toBeFocused();
  await page.keyboard.type('6F');
  await demo.getByRole('button', { name: '등록' }).click();
  await expect(demo.getByText('작업 일정을 목록이나 표로 정리하세요.', { exact: true })).toBeVisible();
  await expect(text).toBeFocused();
  await demo.getByRole('button', { name: '글머리 기호 목록' }).click();
  await demo.getByRole('button', { name: '등록' }).click();
  await expect(demo.getByText('‘정기 점검 안내’ 공지를 등록했습니다.')).toBeVisible();
  await demo.getByRole('button', { name: '초기화' }).click();
  await expect(text).toHaveText('');
  await fits(page);
});

test('stored HTML loses its scripts and unsafe links', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', dialog => { dialogs++; void dialog.dismiss(); });
  await page.goto(route);
  const demo = page.locator('#rich-text-editor-html');
  await demo.getByRole('button', { name: '저장된 HTML 불러오기' }).click();
  const text = demo.getByRole('group', { name: '이전 게시글' });
  await expect(text.getByRole('link')).toHaveText(['지도']);
  await text.getByText('제2창고').click();
  await expect(text.locator('script, [onclick]')).toHaveCount(0);
  expect(dialogs).toBe(0);
});

for (const key of ['report', 'upload', 'form', 'html'])
  test(`the copied ${key} example runs with the package alone`, { tag: '@mobile' }, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const sources = require('./dist/demo-sources.json');
    await render(page, sources[`rich-text-editor/${key}`]);
    await expect(page.locator('[aria-multiline="true"], [role="group"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
