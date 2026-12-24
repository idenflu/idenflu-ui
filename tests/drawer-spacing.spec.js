const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  import { XIcon } from './dist/icons/index.js';
  export default function () {
    const { side, size, header, title = true, actions = true } = window.example;
    const name = <ui.DrawerTitle>필터</ui.DrawerTitle>;
    return <ui.Drawer defaultOpen side={side} size={size} variant="divided" aria-label="필터">
      {header ? <header>{name}<ui.IconButton label="닫기"><XIcon /></ui.IconButton></header> : title && name}
      <form style={{ display: 'contents' }}>
        <ui.DrawerContent><p style={{ margin: 0 }}>본문</p></ui.DrawerContent>
        {actions && <ui.DrawerActions><ui.Button>적용</ui.Button></ui.DrawerActions>}
      </form>
    </ui.Drawer>;
  }
`;

/** Paddings as "top right bottom left" for each part, and the width left for the content. */
const measure = page => page.locator('dialog').evaluate(panel => {
  const padding = element => element && [ 'Top', 'Right', 'Bottom', 'Left' ].map(edge => parseFloat(getComputedStyle(element)[`padding${edge}`])).join(' ');
  return {
    panel: padding(panel), text: panel.querySelector('p').clientWidth,
    header: padding(panel.querySelector('header')), title: padding(panel.querySelector('.idsDrawer-title')),
    content: padding(panel.querySelector('.idsDrawer-content')), actions: padding(panel.querySelector('.idsDrawer-actions')),
  };
});

async function openDrawer(page, example, viewport, insets) {
  await page.setViewportSize(viewport);
  if (insets) {
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets });
  }
  await page.addInitScript(value => { window.example = value; }, example);
  await mountPackage(page, source);
  return measure(page);
}

for (const [width, text] of [[601, 448], [600, 448], [390, 358]]) {
  test(`the content of a Drawer keeps the same inset at ${width}px`, async ({ page }) => {
    const inset = '16 16 16 16';
    expect(await openDrawer(page, {}, { width, height: 800 })).toEqual({ panel: '0 0 0 0', text, header: null, title: inset, content: inset, actions: inset });
  });
}

const portrait = [{ width: 390, height: 844 }, { top: 59, right: 0, bottom: 34, left: 0 }];
const landscape = [{ width: 844, height: 390 }, { top: 0, right: 59, bottom: 21, left: 59 }];
for (const [name, example, [viewport, insets], expected] of [
  ['the notch and the home indicator', {}, portrait, { title: '59 16 16 16', content: '16 16 16 16', actions: '16 16 34 16' }],
  ['the notch above a header', { header: true }, portrait, { header: '59 16 16 16', title: '0 0 0 0' }],
  ['the home indicator below content without actions', { actions: false }, portrait, { content: '16 16 34 16' }],
  ['only the edge of a bottom panel', { side: 'bottom' }, portrait, { title: '16 16 16 16', actions: '16 16 34 16' }],
  ['every edge of a full panel', { side: 'bottom', size: 'full' }, portrait, { title: '59 16 16 16', actions: '16 16 34 16' }],
  ['the side of a phone on its side', {}, landscape, { title: '16 59 16 16', content: '16 59 16 16', actions: '16 59 21 16' }],
  ['the far edge of a panel taller than the screen', { side: 'top' }, landscape, { title: '16 59 16 59', actions: '16 59 21 59' }],
]) {
  test(`a Drawer keeps clear of ${name}`, async ({ page }) => {
    expect(await openDrawer(page, example, viewport, insets)).toMatchObject(expected);
  });
}
