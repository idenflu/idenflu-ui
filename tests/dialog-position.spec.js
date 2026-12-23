const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  export default function () {
    const [open, setOpen] = React.useState(false);
    const [clicks, setClicks] = React.useState(0);
    const [props, setProps] = React.useState({});
    window.app = { setProps, setOpen };
    const Panel = props.drawer ? ui.Drawer : ui.Dialog;
    const { drawer, lines = 2, ...rest } = props;
    return <main>
      <ui.Button onClick={() => setClicks(clicks + 1)}>배경 {clicks}</ui.Button>
      {Array.from({ length: 60 }, (_, index) => <p key={index}>본문 {index + 1}</p>)}
      <Panel modal={false} aria-label="도움말" {...rest} open={open} onOpenChange={setOpen}>
        <ui.DialogContent>{Array.from({ length: lines }, (_, index) => <p key={index}>도움말 {index + 1}</p>)}</ui.DialogContent>
      </Panel>
    </main>;
  }
`;
const css = `
  .corner { inset: auto 24px 24px auto; margin: 0; }
  .bottom { bottom: 24px; }
  .offset { margin: 40px; }
`;
const box = async page => {
  // The first text starts loading the web font, which changes the width of the dialog.
  await page.evaluate(() => document.fonts.ready);
  await page.locator('dialog').evaluate(dialog => Promise.all(dialog.getAnimations().map(animation => animation.finished)));
  const { x, y, width, height } = await page.getByRole('dialog', { name: '도움말' }).boundingBox();
  const viewport = page.viewportSize();
  return { left: x, top: y, right: viewport.width - x - width, bottom: viewport.height - y - height };
};
const show = async (page, props) => {
  await page.evaluate(() => window.app.setOpen(false));
  await expect(page.locator('dialog')).toBeHidden();
  await page.evaluate(value => { window.app.setProps(value); window.app.setOpen(true); }, props);
  await expect(page.locator('dialog')).toBeVisible();
  return box(page);
};

test('a non-modal Dialog opens centered on screen like a modal one, at any scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 380 });
  const errors = await mountPackage(page, source, { css });
  const modal = await show(page, { modal: true });
  const centered = await show(page, {});
  expect(centered).toEqual(modal);
  expect(centered.top).toBeCloseTo(centered.bottom, 0);
  expect(centered.left).toBeCloseTo(centered.right, 0);
  await page.evaluate(() => window.scrollTo(0, 900));
  expect(await box(page)).toEqual(centered);
  expect(await show(page, {})).toEqual(centered);

  // The page behind stays available.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: '배경 0' }).click();
  await expect(page.getByRole('button', { name: '배경 1' })).toBeVisible();
  await page.mouse.move(20, 300);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('positions from the app win over the centered default', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await mountPackage(page, source, { css });
  expect(await show(page, { className: 'corner' })).toMatchObject({ right: 24, bottom: 24 });
  expect(await show(page, { className: 'bottom' })).toMatchObject({ bottom: 24 });
  expect(await show(page, { className: 'offset' })).toMatchObject({ top: 40, left: 40 });
  expect(await show(page, { style: { top: 80 } })).toMatchObject({ top: 80 });
  expect(await show(page, { style: { top: 80, left: 30, margin: 0 } })).toMatchObject({ top: 80, left: 30 });
  expect(await show(page, { style: { inset: '10px 20px auto auto' } })).toMatchObject({ top: 10, right: 20 });
  expect((await show(page, { style: { left: 100 } })).left).toBeGreaterThan(100);
  // An app that places the dialog in the page keeps it where it was.
  const { top } = await show(page, { style: { position: 'absolute' } });
  expect(top + await page.evaluate(() => scrollY)).toBeGreaterThan(1200);
  // Going back to the default centers it again.
  const centered = await show(page, {});
  expect(centered.top).toBeCloseTo(centered.bottom, 0);
});

test('a non-modal Drawer keeps its edge, and long content scrolls on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await mountPackage(page, source, { css });
  expect(await show(page, { drawer: true })).toMatchObject({ top: 0, right: 0, bottom: 0 });
  expect(await show(page, { drawer: true, side: 'bottom' })).toMatchObject({ left: 0, right: 0, bottom: 0 });
  for (const size of [{ width: 320, height: 568 }, { width: 640, height: 240 }]) {
    await page.setViewportSize(size);
    const bounds = await show(page, { lines: 40 });
    for (const side of ['top', 'right', 'bottom', 'left']) expect(bounds[side], side).toBeGreaterThanOrEqual(29);
    await page.getByRole('dialog').hover();
    await page.mouse.wheel(0, 5000);
    await expect(page.getByText('도움말 40')).toBeInViewport();
  }
});
