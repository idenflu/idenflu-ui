const { test, expect } = require('@playwright/test');
const { render } = require('./tests/copied-app.cjs');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const route = '/index.html#/components/image-viewer';
/** Counts the local addresses the page holds. */
const trackLocalUrls = page => page.addInitScript(() => {
  const live = window.liveUrls = new Set();
  const { createObjectURL, revokeObjectURL } = URL;
  URL.createObjectURL = value => { const url = createObjectURL.call(URL, value); live.add(url); return url; };
  URL.revokeObjectURL = url => { live.delete(url); revokeObjectURL.call(URL, url); };
});
/** A PNG of one color drawn by the browser. */
const photo = (page, name, color, width, height) => page.evaluate(async ([color, width, height]) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
  return canvas.toDataURL('image/png').split(',')[1];
}, [color, width, height]).then(data => ({ name, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }));

test('a thumbnail opens its own image and closing returns to it', { tag: ['@mobile', '@theme'] }, async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#image-viewer-gallery');
  const thumbnails = demo.getByRole('list', { name: '점검 이미지' }).getByRole('button');
  await expect(thumbnails).toHaveCount(4);
  for (const thumbnail of await thumbnails.locator('img').all())
    await expect.poll(() => thumbnail.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
  await thumbnails.nth(1).click();
  const viewer = page.getByRole('dialog', { name: '출고 송장 스캔본.svg' });
  await expect(viewer.getByRole('img', { name: '받는 곳과 바코드가 인쇄된 출고 송장' })).toBeVisible();
  await expect(viewer).toContainText('2 / 4');
  const saved = page.waitForEvent('download');
  await viewer.getByRole('button', { name: '원본 다운로드' }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe('출고 송장 스캔본.svg');
  expect(readFileSync(await file.path(), 'utf8')).toBe(readFileSync(resolve(__dirname, 'assets/image-viewer/shipping-label.svg'), 'utf8'));
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: '컨베이어 점검 기록.svg' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(thumbnails.nth(1)).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

for (const [name, open] of [
  ['the ImageViewer document', page => page.goto(route).then(() => page.locator('#image-viewer-file-upload'))],
  ['the FileUpload document', page => page.goto('/index.html#/components/file-upload').then(() => page.locator('#file-upload-image-viewer'))],
  ['the copied code', async page => {
    await page.goto(route);
    await render(page, JSON.parse(readFileSync(resolve(__dirname, 'dist/demo-sources.json'), 'utf8'))['image-viewer/file-upload']);
    return page.locator('body');
  }],
]) test(`${name} shows chosen images from memory and releases them`, { tag: ['@mobile'] }, async ({ page }) => {
  await trackLocalUrls(page);
  const demo = await open(page);
  const files = [
    await photo(page, '입고.png', '#2e6fdb', 1200, 800),
    await photo(page, '검수.png', '#1f9d63', 600, 1400),
    { name: '보고서.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') },
    { name: '손상.png', mimeType: 'image/png', buffer: Buffer.from('not an image') },
  ];
  const requests = [];
  // The document may still load its own parts. Nothing is sent and nothing goes elsewhere.
  page.on('request', request => {
    const { protocol, origin } = new URL(request.url());
    if (request.method() !== 'GET' || (protocol !== 'blob:' && protocol !== 'data:' && origin !== new URL(page.url()).origin)) requests.push(request.url());
  });
  const view = demo.getByRole('button', { name: /이미지 \d장 보기/ });
  await expect(view).toBeDisabled();
  await demo.locator('input[type="file"]').setInputFiles(files);
  await expect(view).toHaveText('이미지 3장 보기');
  await view.click();
  const viewer = page.getByRole('dialog');
  await expect(viewer.getByRole('img', { name: '입고.png' })).toBeVisible();
  expect(await page.evaluate(() => window.liveUrls.size)).toBe(1);
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByRole('img', { name: '검수.png' })).toBeVisible();
  expect(await viewer.getByRole('img').evaluate(node => [node.naturalWidth, node.naturalHeight])).toEqual([600, 1400]);
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByRole('alert')).toContainText('이미지를 표시할 수 없습니다.');
  await viewer.getByRole('button', { name: '닫기' }).click();
  await expect(viewer).toHaveCount(0);
  await expect(view).toBeFocused();
  expect(await page.evaluate(() => window.liveUrls.size)).toBe(0);
  // Files stay attached and can be opened again.
  await demo.getByRole('button', { name: /입고\.png/ }).click();
  await expect(view).toHaveText('이미지 2장 보기');
  await view.click();
  await expect(viewer.getByRole('img', { name: '검수.png' })).toBeVisible();
  expect(requests).toEqual([]);
});

test('a refused original explains itself and the next request succeeds', async ({ page }) => {
  await page.goto(route);
  const demo = page.locator('#image-viewer-download');
  await demo.getByRole('button', { name: '송장 보기' }).click();
  const viewer = page.getByRole('dialog');
  const download = viewer.getByRole('button', { name: '원본 다운로드' });
  await download.click();
  await expect(download).toHaveAttribute('aria-busy', 'true');
  await expect(viewer.getByRole('alert')).toBeVisible();
  await expect(download).toBeFocused();
  await download.click();
  await expect(viewer.getByRole('alert')).toHaveCount(0);
  await expect(download).toHaveAttribute('aria-busy', 'false');
  await expect(viewer.getByRole('alert')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(demo.getByText('원본을 2번 요청했습니다.')).toBeVisible();
});
