const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test.use({ viewport: { width: 1280, height: 800 } });

const source = `
  import { createPortal } from 'react-dom';
  import { createRoot as createAnotherRoot } from 'react-dom/client';
  let toast;
  const Capture = () => { toast = window.toast = ui.useToast(); return null; };
  const fail = () => toast.show({ message: '저장하지 못했습니다.', severity: 'danger', duration: null, action: <ui.Button variant="ghost" onClick={() => window.log.push('retry')}>다시 시도</ui.Button> });
  function Screen() {
    const [drawer, setDrawer] = React.useState(false);
    const [confirm, setConfirm] = React.useState(false);
    const [page, setPage] = React.useState(1);
    window.app = { setDrawer, setConfirm, setPage };
    const drawerProps = { open: drawer, onOpenChange: next => { window.log.push('drawer ' + next); setDrawer(next); }, 'aria-label': '상세' };
    const panel = <ui.Drawer {...drawerProps}>
      <ui.DrawerContent><ui.TextField label="이름" /></ui.DrawerContent>
      <ui.DrawerActions>
        <ui.Button onClick={() => setConfirm(true)}>삭제</ui.Button>
        <ui.Button onClick={fail}>저장</ui.Button>
      </ui.DrawerActions>
    </ui.Drawer>;
    const inner = <ui.Dialog open={confirm} onOpenChange={next => { window.log.push('confirm ' + next); setConfirm(next); }} closeOnBackdrop size="sm" aria-label="확인">
      <ui.DialogActions><ui.Button onClick={fail}>삭제 요청</ui.Button><ui.Button onClick={() => { setConfirm(false); setDrawer(false); }}>모두 닫기</ui.Button></ui.DialogActions>
    </ui.Dialog>;
    const place = element => window.portal ? createPortal(element, document.body) : element;
    const Page = page === 1 ? 'section' : 'article';
    return <>
      <Page key={page}><h1>화면 {page}</h1>
        <ui.Button onClick={() => setDrawer(true)}>상세 열기</ui.Button><ui.Button onClick={fail}>실패 알림</ui.Button>
      </Page>
      {place(window.conditional ? drawer && panel : panel)}
      {place(window.conditional ? confirm && inner : inner)}
    </>;
  }
  export default function () {
    const [on, setOn] = React.useState(true);
    window.setProvider = setOn;
    window.log ??= [];
    return on && <ui.ToastProvider className={window.regionClass}><Capture /><Screen /></ui.ToastProvider>;
  }
`;
const region = page => page.locator('.idsToastRegion-root');
const toasts = page => page.locator('.idsToastRegion-root > .idsToast-root');
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** The toast is on top at its center, so it is painted and takes the pointer. */
const onTop = locator => locator.evaluate(element => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
});
const settled = page => expect.poll(() => page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length)).toBe(0);
/** Distances from the viewport edges. */
const inset = locator => locator.evaluate(element => {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left, top, right: innerWidth - right, bottom: innerHeight - bottom };
});
const setup = (page, values) => page.addInitScript(value => { Object.assign(window, value); }, values);

for (const [name, values] of Object.entries({
  'a Drawer beside the provider content': {}, 'a conditional Drawer': { conditional: true }, 'a Drawer in a portal': { portal: true },
})) {
  test(`a toast shown over ${name} is visible and works with mouse and keyboard`, async ({ page, browserName }) => {
    // Safari reaches buttons with Option+Tab by default.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await setup(page, values);
    const errors = await mountPackage(page, source, { strict: true });
    const drawer = page.getByRole('dialog', { name: '상세' });
    await button(page, '상세 열기').press('Enter');
    await button(page, '저장').click();
    await settled(page);
    await expect(page.getByRole('alert')).toHaveText(/저장하지 못했습니다/);
    expect(await onTop(toasts(page))).toBe(true);
    // The region keeps its side and stays clear of the panel's buttons.
    const actions = await inset(drawer.locator('.idsDialog-actions'));
    expect(await inset(region(page))).toMatchObject({ right: 24, bottom: 800 - actions.top });

    // Pressing a toast, or its gap to the panel, is not a backdrop click.
    await button(page, '다시 시도').click();
    expect(await page.evaluate(() => window.log)).toEqual(['retry']);
    await toasts(page).locator('.idsToast-message').click();
    await expect(drawer).toBeVisible();

    // Tab goes from the panel to the toast and around, Escape returns to the panel first.
    await button(page, '저장').focus();
    await page.keyboard.press(tab);
    await expect(button(page, '다시 시도')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press(tab);
    await expect(button(page, '알림 닫기')).toBeFocused();
    await page.keyboard.press(tab);
    await expect(page.getByRole('textbox', { name: '이름' })).toBeFocused();
    await page.keyboard.press(`Shift+${tab}`);
    await expect(button(page, '알림 닫기')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('textbox', { name: '이름' })).toBeFocused();
    await expect(drawer).toBeVisible();
    await expect(toasts(page)).toHaveCount(1);
    expect(await page.evaluate(() => window.log)).toEqual(['retry', 'retry']);

    // Closing the focused toast returns focus into the panel.
    await button(page, '저장').focus();
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    await page.keyboard.press('Enter');
    await expect(toasts(page)).toHaveCount(0);
    await expect(button(page, '저장')).toBeFocused();
    await expect(drawer).toBeVisible();

    // The toast outlives the panel, and one Escape closes the panel.
    await page.keyboard.press('Enter');
    await expect(toasts(page)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(button(page, '상세 열기')).toBeFocused();
    expect(await onTop(toasts(page))).toBe(true);
    expect(await inset(region(page))).toMatchObject({ right: 24, bottom: 24 });
    await button(page, '다시 시도').click();
    expect(await page.evaluate(() => window.log)).toEqual(['retry', 'retry', 'drawer false', 'retry']);
    expect(errors).toEqual([]);
  });
}

/** Records every live element inserted into the document, which screen readers announce. */
const watchAnnouncements = page => page.evaluate(() => {
  window.announced = [];
  const live = element => element.matches('[role=alert], [role=status]') && element.getAttribute('aria-live') !== 'off';
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (!(node instanceof Element)) return;
    for (const element of [node, ...node.querySelectorAll('[role]')])
      if (element.isConnected && live(element)) window.announced.push(element.querySelector('.idsToast-message').textContent);
  }))).observe(document.body, { childList: true, subtree: true });
});

test('toasts keep their element, order, time and place while modals open and close over them', async ({ page }) => {
  await page.clock.install();
  const errors = await mountPackage(page, source);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  await watchAnnouncements(page);
  await page.evaluate(() => {
    window.toast.show({ message: '하나', duration: 3000 });
    window.toast.show({ message: '둘', severity: 'danger', duration: 6000 });
  });
  await expect(toasts(page)).toHaveCount(2);
  const handles = await toasts(page).elementHandles();
  const home = { right: 24, bottom: 24 };
  const unchanged = async (count, place) => {
    expect(await toasts(page).evaluateAll((nodes, previous) => nodes.every((node, index) => node === previous.at(index - nodes.length)), handles)).toBe(true);
    await expect(toasts(page)).toHaveCount(count);
    expect(await inset(region(page))).toMatchObject(place);
    expect(await onTop(toasts(page).last())).toBe(true);
  };
  await page.clock.runFor(1000);
  await page.evaluate(() => window.app.setDrawer(true));
  await expect(page.getByRole('dialog', { name: '상세' })).toBeVisible();
  // The panel is still sliding in; the toasts do not move with it.
  const overDrawer = { right: 24, bottom: 800 - (await inset(page.getByRole('dialog').locator('.idsDialog-actions'))).top };
  await unchanged(2, overDrawer);
  await page.clock.runFor(1000);
  await page.evaluate(() => window.app.setConfirm(true));
  await expect(page.getByRole('dialog', { name: '확인' })).toBeVisible();
  await unchanged(2, home);
  await page.clock.runFor(999);
  await unchanged(2, home);
  await page.clock.runFor(1);
  await unchanged(1, home);
  await page.evaluate(() => window.app.setConfirm(false));
  await expect(page.getByRole('dialog', { name: '확인' })).toBeHidden();
  await unchanged(1, overDrawer);
  await page.evaluate(() => window.app.setDrawer(false));
  await expect(page.getByRole('dialog', { name: '상세' })).toBeHidden();
  await unchanged(1, home);
  expect(await page.evaluate(() => window.announced)).toEqual(['하나', '둘']);

  // An update is announced again, from the element that is already there.
  const id = await page.evaluate(() => window.toast.show({ message: '업로드 중', duration: null }));
  await page.clock.runFor(1000);
  await page.evaluate(() => window.app.setDrawer(true));
  const upload = toasts(page).filter({ hasText: '업로드' });
  await expect(upload).toHaveAttribute('aria-live', 'off');
  await page.evaluate(value => window.toast.update(value, { message: '업로드하지 못했습니다.', severity: 'danger' }), id);
  await expect(upload).toHaveAttribute('role', 'alert');
  await expect(upload).not.toHaveAttribute('aria-live');
  expect(errors).toEqual([]);
});

test('a toast shown just before its modal closes is still announced', async ({ page }) => {
  await mountPackage(page, source);
  await button(page, '상세 열기').click();
  await page.evaluate(async () => {
    window.toast.show({ message: '저장했습니다.' });
    await Promise.resolve();
    window.app.setDrawer(false);
  });
  await expect(page.getByRole('dialog', { name: '상세' })).toBeHidden();
  await expect(toasts(page)).toHaveAttribute('role', 'status');
  await expect(toasts(page)).not.toHaveAttribute('aria-live');
});

test('hovering and focus keep pausing after the region moved', async ({ page }) => {
  await page.clock.install();
  await mountPackage(page, source);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  await page.evaluate(() => window.toast.show({ message: '머무름', duration: 1000, action: '확인' }));
  await toasts(page).hover();
  await page.evaluate(() => window.app.setDrawer(true));
  await expect(page.getByRole('dialog', { name: '상세' })).toBeVisible();
  await page.mouse.move(640, 740);
  await page.mouse.move(100, 100);
  await page.clock.runFor(999);
  await expect(toasts(page)).toHaveCount(1);
  await toasts(page).hover();
  await page.clock.runFor(5000);
  await expect(toasts(page)).toHaveCount(1);
  await button(page, '알림 닫기').focus();
  await page.mouse.move(100, 100);
  await page.clock.runFor(5000);
  await expect(toasts(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.clock.runFor(1);
  await expect(toasts(page)).toHaveCount(0);
});

for (const conditional of [false, true]) {
  test(`stacked ${conditional ? 'conditional ' : ''}modals keep the toast usable on the last one`, async ({ page }) => {
    await setup(page, { conditional });
    const errors = await mountPackage(page, source, { strict: true });
    await button(page, '상세 열기').press('Enter');
    await button(page, '삭제').press('Enter');
    await button(page, '삭제 요청').click();
    const confirm = page.getByRole('dialog', { name: '확인' });
    await settled(page);
    expect(await onTop(toasts(page))).toBe(true);
    await button(page, '다시 시도').click();
    expect(await page.evaluate(() => window.log)).toEqual(['retry']);
    await button(page, '알림 닫기').focus();
    await page.keyboard.press('Escape');
    await expect(confirm).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(confirm).toBeHidden();
    await expect(button(page, '삭제')).toBeFocused();
    expect(await onTop(toasts(page))).toBe(true);
    await button(page, '다시 시도').click();
    await button(page, '삭제').press('Enter');
    // A toast that holds focus when its modals close hands it to the first opener.
    await button(page, '알림 닫기').focus();
    await page.evaluate(() => { window.app.setConfirm(false); window.app.setDrawer(false); });
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(button(page, '상세 열기')).toBeFocused();
    await expect(toasts(page)).toHaveCount(1);
    await button(page, '다시 시도').click();
    expect(errors).toEqual([]);
  });
}

test('a modal opened from a toast returns focus to that toast', async ({ page }) => {
  await mountPackage(page, source);
  await page.evaluate(() => window.toast.show({ id: 'a', message: '업로드 실패', duration: null, action: null }));
  await page.evaluate(() => {
    const close = document.querySelector('.idsToast-dismiss');
    close.addEventListener('click', event => { event.stopPropagation(); window.app.setConfirm(true); }, { once: true });
  });
  await button(page, '알림 닫기').press('Enter');
  await expect(page.getByRole('dialog', { name: '확인' })).toBeVisible();
  expect(await onTop(toasts(page))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '확인' })).toBeHidden();
  await expect(button(page, '알림 닫기')).toBeFocused();
});

test('a press that starts on the toast and ends on the backdrop keeps the modal open', async ({ page }) => {
  await mountPackage(page, source);
  await button(page, '상세 열기').click();
  await button(page, '저장').click();
  await settled(page);
  await toasts(page).locator('.idsToast-message').hover();
  await page.mouse.down();
  await page.mouse.move(100, 100);
  await page.mouse.up();
  await page.waitForTimeout(50);
  await expect(page.getByRole('dialog', { name: '상세' })).toBeVisible();
  await page.mouse.click(100, 100);
  await expect(page.getByRole('dialog', { name: '상세' })).toBeHidden();
});

test('app styles, page changes and unmounting keep working while the region is in a modal', async ({ page }) => {
  await setup(page, { regionClass: 'top-start', conditional: true });
  const errors = await mountPackage(page, source, { strict: true });
  await page.addStyleTag({ content: '.top-start { inset: 16px auto auto 16px; width: 300px; padding: 2px; }' });
  await page.evaluate(() => window.toast.show({ message: '알림', duration: null }));
  await expect(toasts(page)).toHaveCount(1);
  const bounds = await inset(region(page));
  expect(bounds).toMatchObject({ left: 16, top: 16 });
  await expect(region(page)).toHaveCSS('box-sizing', 'border-box');
  await expect(region(page)).toHaveCSS('padding', '2px');
  expect((await region(page).boundingBox()).width).toBe(300);
  await page.evaluate(() => window.app.setDrawer(true));
  await expect(page.getByRole('dialog', { name: '상세' })).toBeVisible();
  expect(await region(page).evaluate(element => Boolean(element.closest('dialog')))).toBe(true);
  expect(await inset(region(page))).toEqual(bounds);
  // React inserts new page content next to the place the region left.
  await page.evaluate(() => window.app.setPage(2));
  await expect(page.locator('h1')).toHaveText('화면 2');
  await page.evaluate(() => window.setProvider(false));
  await expect(page.locator('#root')).toBeEmpty();
  await page.evaluate(() => window.setProvider(true));
  await page.evaluate(() => window.unmount());
  expect(await region(page).count()).toBe(0);
  expect(errors).toEqual([]);
});

test('toasts leave the buttons of a scrolling or resized modal reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  const errors = await mountPackage(page, `
    const Save = () => { const toast = ui.useToast(); return <ui.Button onClick={() => toast.show({ message: '저장하지 못했습니다.', severity: 'danger', duration: null })}>저장</ui.Button>; };
    export default function () {
      return <ui.ToastProvider><ui.Dialog defaultOpen size="sm" aria-label="긴 양식">
        <Save /><div style={{ height: 900 }}>본문</div>
        <ui.DialogActions><ui.Button onClick={() => { document.title = '완료'; }}>완료</ui.Button></ui.DialogActions>
      </ui.Dialog></ui.ToastProvider>;
    }`);
  await button(page, '저장').click();
  // The buttons are scrolled out of view, so the toast is in its usual place.
  expect(await inset(region(page))).toMatchObject({ right: 24, bottom: 24 });
  await page.getByRole('dialog').evaluate(element => element.scrollTo(0, element.scrollHeight));
  await expect.poll(async () => (await inset(region(page))).bottom).toBeGreaterThan(24);
  await button(page, '완료').click({ timeout: 2000 });
  await expect(page).toHaveTitle('완료');
  await page.setViewportSize({ width: 390, height: 1400 });
  await expect.poll(async () => (await inset(region(page))).bottom).toBe(24);
  expect(errors).toEqual([]);
});

test('an open modal without toasts is left alone, and toasts are exposed while it is open', async ({ page, browserName }) => {
  await mountPackage(page, source);
  await button(page, '상세 열기').click();
  expect(await region(page).evaluate(element => element.closest('dialog'))).toBe(null);
  await button(page, '저장').click();
  if (browserName !== 'chromium') return;
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  const exposed = role => nodes.filter(node => node.role?.value === role && !node.ignored);
  expect(exposed('alert')).toHaveLength(1);
  expect(exposed('region').map(node => node.name.value)).toEqual(['알림']);
  await button(page, '알림 닫기').click();
  await expect(toasts(page)).toHaveCount(0);
  expect(await region(page).evaluate(element => [element.closest('dialog'), element.hasAttribute('popover')])).toEqual([null, false]);
});

test('browsers without the Popover API still show and operate the toast', async ({ page }) => {
  await page.addInitScript(() => { delete HTMLElement.prototype.showPopover; });
  await mountPackage(page, source);
  await button(page, '상세 열기').click();
  await button(page, '저장').click();
  await settled(page);
  expect(await onTop(toasts(page))).toBe(true);
  await button(page, '다시 시도').click();
  expect(await page.evaluate(() => window.log)).toEqual(['retry']);
});
