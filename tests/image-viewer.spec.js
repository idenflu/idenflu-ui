const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');
const { auditAxe } = require('./axe.cjs');

const images = [
  ['floor-plan.svg', '물류센터 1층 배치도.svg'],
  ['conveyor-check.svg', '컨베이어 3호기 벨트 이음부 정기 점검 2026-12-24 오전 원본 사진.svg'],
  ['name-plate.svg', '설비 명판.svg'],
  ['missing.svg', '없는 파일.svg'],
].map(([file, name]) => ({ src: `/site/assets/image-viewer/${file}`, name }));

const mount = (page, props = '', options) => mountPackage(page, `
  export default function () {
    const [open, setOpen] = React.useState(false);
    return <main style={{ minHeight: 2400 }}>
      <ui.Button onClick={() => setOpen(true)}>이미지 보기</ui.Button>
      <ui.ImageViewer images={${JSON.stringify(images)}} open={open} onOpenChange={setOpen} ${props} />
    </main>;
  }
`, options);
const open = async page => {
  await page.getByRole('button', { name: '이미지 보기' }).click();
  await ready(page);
};
const image = page => page.locator('dialog img');
const ready = page => expect(image(page)).toBeVisible();
/** The drawn rectangle once any motion has ended, and the part of the image area inside its padding. */
const box = async page => {
  await image(page).evaluate(node => Promise.all(node.getAnimations().map(motion => motion.finished)));
  return image(page).evaluate(node => {
    const { left, top, width, height } = node.getBoundingClientRect();
    const area = node.parentElement.getBoundingClientRect();
    const space = parseFloat(getComputedStyle(node.parentElement).paddingLeft);
    return { left, top, width, height, area: { left: area.left + space, top: area.top + space, width: area.width - 2 * space, height: area.height - 2 * space } };
  });
};
const middle = ({ area }) => ({ x: area.left + area.width / 2, y: area.top + area.height / 2 });
const near = (actual, expected, tolerance = 1.5) => expect(Math.abs(actual - expected), `${actual} is near ${expected}`).toBeLessThanOrEqual(tolerance);

test('every state fits the screen, keeps the tools apart from the image and passes axe', { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
  const errors = await mount(page, 'downloadable');
  await open(page);
  const size = page.viewportSize();
  const check = async state => {
    const layout = await page.locator('dialog').evaluate(dialog => {
      const rect = node => { const { left, top, right, bottom, width, height } = node.getBoundingClientRect(); return { left, top, right, bottom, width, height }; };
      return {
        dialog: rect(dialog), area: rect(dialog.querySelector('[aria-busy]:not(button)')), title: rect(dialog.querySelector('h2')),
        buttons: [...dialog.querySelectorAll('button')].filter(node => !node.closest('[role="alert"]')).map(rect), scroll: [dialog.scrollWidth, dialog.scrollHeight],
      };
    });
    expect([layout.dialog.width, layout.dialog.height, ...layout.scroll], state).toEqual([size.width, size.height, size.width, size.height]);
    for (const [index, button] of layout.buttons.entries()) {
      near(button.width, button.height);
      expect(button.left).toBeGreaterThanOrEqual(0);
      expect(button.right).toBeLessThanOrEqual(size.width);
      expect(button.bottom <= layout.area.top || button.top >= layout.area.bottom, `button ${index} leaves the image free`).toBe(true);
      for (const other of layout.buttons.slice(index + 1))
        expect(button.right <= other.left + 0.5 || other.right <= button.left + 0.5 || button.bottom <= other.top + 0.5 || other.bottom <= button.top + 0.5).toBe(true);
    }
    expect(layout.title.right).toBeLessThanOrEqual(layout.buttons[0].left);
    // The image area keeps most of the screen.
    expect(layout.area.height / size.height).toBeGreaterThan(0.6);
    const { unexpected, incomplete } = await auditAxe(page, { include: 'dialog' });
    expect({ unexpected, incomplete }, state).toEqual({ unexpected: [], incomplete: [] });
    await testInfo.attach(state, { body: await page.screenshot(), contentType: 'image/png' });
  };
  const first = await box(page);
  expect(first.left).toBeGreaterThanOrEqual(first.area.left);
  expect(first.left + first.width).toBeLessThanOrEqual(first.area.left + first.area.width);
  near(first.width / first.height, 1600 / 1000, 0.01);
  await check('first image');
  await page.keyboard.press('ArrowRight');
  await ready(page);
  await check('long name');
  await page.keyboard.press('ArrowRight');
  await ready(page);
  // Small images are not blown up.
  if (size.width > 400) expect((await box(page)).width).toBe(360);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('alert')).toContainText('이미지를 표시할 수 없습니다.');
  await check('broken image');
  expect(errors).toEqual([]);
});

test('the wheel zooms at the pointer, dragging stops at the edges and the page stays put', async ({ page }) => {
  const errors = await mount(page);
  await page.evaluate(() => scrollTo(0, 0));
  await open(page);
  const start = await box(page);
  const at = { x: start.left + start.width * 0.25, y: start.top + start.height * 0.25 };
  await page.mouse.move(at.x, at.y);
  for (let step = 0; step < 5; step++) await page.mouse.wheel(0, -120);
  await expect.poll(async () => (await box(page)).width).toBeGreaterThan(start.width * 2.5);
  const zoomed = await box(page);
  near((at.x - zoomed.left) / zoomed.width, 0.25, 0.01);
  near((at.y - zoomed.top) / zoomed.height, 0.25, 0.01);

  // Drags far past the edge, also with the pointer leaving the window.
  await page.mouse.down();
  await page.mouse.move(at.x + 5000, at.y + 5000, { steps: 4 });
  await page.mouse.up();
  const dragged = await box(page);
  near(dragged.left, dragged.area.left);
  near(dragged.top, dragged.area.top);
  await page.mouse.move(at.x, at.y);
  await page.mouse.move(at.x + 40, at.y + 40);
  expect((await box(page)).left).toBe(dragged.left);

  await page.getByRole('button', { name: '오른쪽으로 90° 회전' }).click();
  const turned = await box(page);
  near(turned.width / turned.height, 1000 / 1600, 0.01);
  expect(turned.left).toBeLessThanOrEqual(turned.area.left + 1);
  expect(turned.left + turned.width).toBeGreaterThanOrEqual(turned.area.left + turned.area.width - 1);
  await page.getByRole('button', { name: '처음 상태로' }).click();
  near((await box(page)).width, start.width);

  // Double-click toggles between fit and the original size.
  await page.mouse.dblclick(at.x, at.y);
  near((await box(page)).width, 1600);
  await page.mouse.dblclick(at.x, at.y);
  near((await box(page)).width, start.width);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

test('fingers swipe, pinch and pan without moving the page @mobile-only @mobile', async ({ page, context }) => {
  await mount(page);
  await open(page);
  const session = await context.newCDPSession(page);
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const drag = async (from, to) => {
    await touch('touchStart', from);
    for (let step = 1; step <= 5; step++)
      await touch('touchMove', { x: from.x + (to.x - from.x) * step / 5, y: from.y + (to.y - from.y) * step / 5 });
    await touch('touchEnd');
  };
  const { x, y } = middle(await box(page));
  const title = page.locator('dialog h2');
  // A short or a vertical move is not a swipe.
  await drag({ x, y }, { x: x - 30, y });
  await drag({ x, y: y - 80 }, { x: x - 50, y: y + 90 });
  await expect(title).toHaveText(images[0].name);
  await drag({ x: x + 60, y }, { x: x - 60, y });
  await expect(title).toHaveText(images[1].name);
  await drag({ x: x - 60, y }, { x: x + 60, y });
  await expect(title).toHaveText(images[0].name);
  await drag({ x: x - 60, y }, { x: x + 60, y });
  await expect(title).toHaveText(images[0].name);
  await ready(page);

  const start = await box(page);
  await touch('touchStart', { x: x - 20, y, id: 1 }, { x: x + 20, y, id: 2 });
  for (const reach of [30, 45, 60, 80]) await touch('touchMove', { x: x - reach, y, id: 1 }, { x: x + reach, y, id: 2 });
  await touch('touchEnd');
  const pinched = await box(page);
  near(pinched.width / start.width, 4, 0.2);
  near(pinched.left + pinched.width / 2, x, 3);
  await expect(title).toHaveText(images[0].name);

  await drag({ x: x + 60, y }, { x: x - 60, y });
  const panned = await box(page);
  near(panned.left, pinched.left - 120, 2);
  await expect(title).toHaveText(images[0].name);

  // Pinching in never leaves the image smaller than the fitted size.
  await touch('touchStart', { x: x - 100, y, id: 1 }, { x: x + 100, y, id: 2 });
  for (const reach of [60, 20, 5]) await touch('touchMove', { x: x - reach, y, id: 1 }, { x: x + reach, y, id: 2 });
  await touch('touchEnd');
  near((await box(page)).width, start.width);
  expect(await page.evaluate(() => [scrollX, scrollY, visualViewport.scale])).toEqual([0, 0, 1]);
});

test('focus stays inside, a tooltip closes before the viewer and reduced motion changes the view at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await mount(page, '', { strict: true });
  await open(page);
  await expect(page.getByRole('button', { name: '닫기' })).toBeFocused();
  const names = new Set();
  for (let step = 0; step < 16; step++) {
    await page.keyboard.press('Tab');
    names.add(await page.evaluate(() => document.activeElement.closest('dialog') && document.activeElement.getAttribute('aria-label')));
  }
  expect([...names]).toEqual(['다음 이미지', '확대', '화면에 맞춤', '실제 크기 1:1', '오른쪽으로 90° 회전', '처음 상태로', '닫기']);
  await page.getByRole('button', { name: '확대' }).focus();
  await expect(page.getByRole('tooltip').filter({ visible: true })).toHaveText('확대');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip').filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
  const { width } = await box(page);
  await page.keyboard.press('Enter');
  expect(await image(page).evaluate(node => node.getAnimations().length)).toBe(0);
  expect((await box(page)).width).toBeGreaterThan(width);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: '이미지 보기' })).toBeFocused();
  await expect(page.locator('dialog img')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('download saves the original without leaving the page and explains a blocked origin', async ({ page }) => {
  await mountPackage(page, `
    // The same server under another host name is another origin, and it sends no CORS header.
    const other = location.origin.replace('127.0.0.1', 'localhost');
    export default () => <ui.ImageViewer defaultOpen downloadable images={[
    { src: '/site/assets/image-viewer/name-plate.svg', downloadSrc: '/site/assets/image-viewer/floor-plan.svg', name: '배치도 원본.svg' },
    { src: other + '/site/assets/image-viewer/name-plate.svg', name: '외부.svg' },
  ]} />`);
  await ready(page);
  const address = page.url();
  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: '원본 다운로드' }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe('배치도 원본.svg');
  const { readFile } = require('node:fs/promises');
  expect(await readFile(await file.path(), 'utf8')).toBe(await readFile(require('node:path').resolve(__dirname, '../site/assets/image-viewer/floor-plan.svg'), 'utf8'));
  await page.keyboard.press('ArrowRight');
  await ready(page);
  await page.getByRole('button', { name: '원본 다운로드' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(image(page)).toBeVisible();
  expect(page.url()).toBe(address);
  expect(page.context().pages()).toHaveLength(1);
});

test('forced colors keep every tool visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await mount(page, 'downloadable');
  await open(page);
  const colors = await page.locator('dialog').evaluate(dialog => [...dialog.querySelectorAll('button:not(:disabled) svg, button:not(:disabled) span')].filter(node => node.getClientRects().length).map(node => {
    const probe = document.createElement('canvas').getContext('2d');
    const read = color => { probe.fillStyle = color; return probe.fillStyle; };
    return [read(getComputedStyle(node).color), read(getComputedStyle(dialog).backgroundColor)];
  }));
  expect(colors.length).toBeGreaterThan(6);
  for (const [text, background] of colors) expect(text).not.toBe(background);
});
