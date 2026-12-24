const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  import { flushSync } from 'react-dom';
  export default function () {
    const [open, setOpen] = React.useState({});
    const [props, setProps] = React.useState({});
    const show = (name, value) => setOpen(previous => ({ ...previous, [name]: value }));
    window.app = { show: (name, value) => flushSync(() => show(name, value)), setProps: value => flushSync(() => setProps(value)) };
    const { drawer, lines = 2, refuse, conditional, ...rest } = props;
    const Panel = drawer ? ui.Drawer : ui.Dialog;
    const panel = <Panel aria-label="창" {...rest} open={!!open.panel} onOpenChange={value => { window.requests = (window.requests ?? 0) + 1; if (!refuse) show('panel', value); }}>
      <ui.DialogTitle>제목</ui.DialogTitle>
      <ui.DialogContent>{Array.from({ length: lines }, (_, index) => <p key={index}>내용 {index + 1}</p>)}</ui.DialogContent>
      <ui.DialogActions><ui.Button onClick={() => show('nested', true)}>겹쳐 열기</ui.Button></ui.DialogActions>
      <ui.Dialog aria-label="확인" open={!!open.nested} onOpenChange={value => show('nested', value)}><ui.DialogContent>확인 내용</ui.DialogContent></ui.Dialog>
    </Panel>;
    return <main>
      <ui.Button onClick={() => show('panel', true)}>열기</ui.Button>
      {conditional ? open.panel && panel : panel}
      <ui.Button>다음</ui.Button>
      <button className="under" onClick={() => { window.pressed = (window.pressed ?? 0) + 1; }}>뒤 화면</button>
    </main>;
  }
`;
const css = '.under { position: fixed; inset: 0; z-index: -1; }';

/**
 * Shows or hides a panel and holds every transition it starts at `time`, or leaves
 * them running without one. Reads the panel and its backdrop as they are painted then.
 */
const step = (page, name, open, time) => page.evaluate(([name, open, time]) => {
  if (open !== null) window.app.show(name, open);
  const label = { panel: '창', nested: '확인' }[name];
  const dialog = document.querySelector(`dialog[aria-label="${label}"]`);
  if (!dialog) return null;
  const transitions = document.getAnimations().filter(item => item instanceof CSSTransition && item.effect.target === dialog);
  const timing = Object.fromEntries(transitions.map(item => [`${item.effect.pseudoElement ?? ''} ${item.transitionProperty}`.trim(), item.effect.getTiming().duration]));
  if (time !== null) for (const item of transitions) { item.pause(); item.currentTime = Math.min(time, item.effect.getTiming().duration - 0.01); }
  const style = getComputedStyle(dialog), { left, top } = dialog.getBoundingClientRect();
  const [x = 0, y = 0] = style.translate.split(' ').map(value => parseFloat(value) || 0);
  return { display: style.display, opacity: +style.opacity, x, y, left, top, backdrop: +getComputedStyle(dialog, '::backdrop').opacity, timing };
}, [name, open, time ?? null]);
const finish = page => page.evaluate(() => {
  for (const item of document.getAnimations()) if (item instanceof CSSTransition) item.finish();
});
const setProps = (page, props) => page.evaluate(value => window.app.setProps(value), props);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 560 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

test('Dialog and its backdrop appear together and fade out together in place', async ({ page }) => {
  const errors = await mountPackage(page, source, { css });
  for (const round of [1, 2]) {
    const start = await step(page, 'panel', true, 0);
    expect(start, `${round}`).toMatchObject({ display: 'flex', opacity: 0, x: 0, y: 8, backdrop: 0 });
    expect(start.timing).toEqual({ opacity: 120, translate: 240, '::backdrop opacity': 240 });
    await finish(page);
    const shown = await step(page, 'panel', null);
    expect(shown).toMatchObject({ opacity: 1, x: 0, y: 0, backdrop: 1, timing: {} });
    expect(start.top - shown.top).toBeCloseTo(8, 1);

    const leaving = await step(page, 'panel', false, 60);
    expect(leaving).toMatchObject({ display: 'flex', x: 0, y: 0, left: shown.left, top: shown.top });
    expect(leaving.opacity).toBeGreaterThan(0);
    expect(leaving.opacity).toBeLessThan(1);
    expect(leaving.backdrop).toBeCloseTo(leaving.opacity, 2);
    expect(new Set(Object.values(leaving.timing))).toEqual(new Set([120]));
    await finish(page);
    expect((await step(page, 'panel', null)).display).toBe('none');
  }
  expect(errors).toEqual([]);
});

test('Drawer slides in opaque from its edge and fades out toward it', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const [side, x, y] of [['right', 36, 0], ['left', -36, 0], ['top', 0, -36], ['bottom', 0, 36]]) {
    await setProps(page, { drawer: true, side });
    const start = await step(page, 'panel', true, 0);
    expect(start, side).toMatchObject({ opacity: 1, x, y, backdrop: 0 });
    expect(start.timing, side).toEqual({ translate: 240, '::backdrop opacity': 240 });
    await finish(page);
    const shown = await step(page, 'panel', null);
    expect([start.left - shown.left, start.top - shown.top], side).toEqual([x, y]);

    const leaving = await step(page, 'panel', false, 120);
    expect(leaving.opacity, side).toBeCloseTo(0, 2);
    expect(leaving.backdrop, side).toBeCloseTo(0, 2);
    expect(leaving.x, side).toBeCloseTo(x, 1);
    expect(leaving.y, side).toBeCloseTo(y, 1);
    await finish(page);
    expect((await step(page, 'panel', null)).display, side).toBe('none');
  }
});

test('closing midway and opening again continue from what is on screen', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const props of [{}, { modal: false }, { drawer: true }, { drawer: true, side: 'bottom' }]) {
    const label = JSON.stringify(props);
    await setProps(page, props);
    const near = (actual, expected) => {
      for (const key of ['opacity', ...(props.modal === false ? [] : ['backdrop'])]) expect(actual[key], `${label} ${key}`).toBeCloseTo(expected[key], 2);
      for (const key of ['left', 'top']) expect(Math.abs(actual[key] - expected[key]), `${label} ${key}`).toBeLessThan(0.1);
    };
    const opening = await step(page, 'panel', true, 60);
    near(await step(page, 'panel', false, 0), opening);
    const leaving = await step(page, 'panel', null, 50);
    expect(leaving.display).not.toBe('none');
    near(await step(page, 'panel', true, 0), leaving);
    await finish(page);
    const shown = await step(page, 'panel', null);
    expect(shown, label).toMatchObject({ opacity: 1, x: 0, y: 0 });

    // The place it opens in does not depend on how it was closed.
    await step(page, 'panel', false);
    await finish(page);
    await step(page, 'panel', true);
    await finish(page);
    expect(await step(page, 'panel', null), label).toEqual(shown);
    await step(page, 'panel', false);
    await finish(page);
  }
});

test('a long panel keeps its layout and scroll position while it leaves', async ({ page }) => {
  await mountPackage(page, source, { css });
  const layout = () => page.locator('dialog[aria-label="창"]').evaluate(dialog => {
    const origin = dialog.getBoundingClientRect();
    const content = dialog.querySelector('.idsDialog-content');
    return {
      size: [origin.width, origin.height],
      parts: ['title', 'content', 'actions'].map(part => {
        const box = dialog.querySelector(`.idsDialog-${part}`).getBoundingClientRect();
        return [box.top - origin.top, box.height].map(Math.round);
      }),
      scroll: [content.scrollTop, dialog.scrollTop],
    };
  });
  for (const props of [{ lines: 60 }, { lines: 60, drawer: true }]) {
    await setProps(page, props);
    await step(page, 'panel', true);
    await finish(page);
    await page.locator('dialog[aria-label="창"] > .idsDialog-content').evaluate(element => { element.scrollTop = 300; });
    const before = await layout();
    expect(before.scroll).toEqual([300, 0]);
    expect((await step(page, 'panel', false, 60)).display).toBe('flex');
    expect(await layout()).toEqual(before);
    await finish(page);
  }
});

test('motion={false} and reduced motion open and close at once', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const [reducedMotion, motion] of [['no-preference', false], ['reduce', true]]) {
    await page.emulateMedia({ reducedMotion });
    for (const drawer of [false, true]) {
      await setProps(page, { motion, drawer });
      const label = `${reducedMotion} ${drawer}`;
      expect(await step(page, 'panel', true), label).toMatchObject({ opacity: 1, x: 0, y: 0, backdrop: 1, timing: {} });
      expect(await step(page, 'panel', false), label).toMatchObject({ display: 'none', timing: {} });
    }
  }
  // It is an option of the component, not an attribute of the element.
  await expect(page.locator('dialog[motion]')).toHaveCount(0);
});

test('a leaving panel has already returned focus, scrolling and input to the page', async ({ page }) => {
  const errors = await mountPackage(page, source, { css });
  const opener = page.getByRole('button', { name: '열기', exact: true });
  for (const drawer of [false, true]) {
    await setProps(page, { drawer });
    await opener.press('Enter');
    await finish(page);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    expect((await step(page, 'panel', false, 40)).display).toBe('flex');
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('visible');
    // The panel sits between the two buttons in the document.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '다음', exact: true })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(opener).toBeFocused();
    const pressed = await page.evaluate(() => window.pressed ?? 0);
    const box = await page.locator('dialog[aria-label="창"] > .idsDialog-actions button').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.click(300, 540);
    expect(await page.evaluate(() => window.pressed)).toBe(pressed + 2);
    expect((await step(page, 'panel', null, 40)).display).toBe('flex');
    await finish(page);
  }
  expect(errors).toEqual([]);
});

test('nested, conditionally rendered and refused panels leave only when they should', async ({ page }) => {
  await mountPackage(page, source, { css });
  await step(page, 'panel', true);
  await page.getByRole('button', { name: '겹쳐 열기' }).click();
  await finish(page);
  expect((await step(page, 'nested', false, 60)).display).not.toBe('none');
  expect(await step(page, 'panel', null)).toMatchObject({ opacity: 1, backdrop: 1, timing: {} });
  await expect(page.getByRole('button', { name: '겹쳐 열기' })).toBeFocused();
  await page.getByRole('button', { name: '겹쳐 열기' }).click();
  await finish(page);
  expect(await step(page, 'nested', null)).toMatchObject({ opacity: 1, backdrop: 1 });
  // Closing both at once leaves nothing behind.
  await page.evaluate(() => { window.app.show('nested', false); window.app.show('panel', false); });
  await expect(page.locator('dialog:visible')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '열기', exact: true })).toBeEnabled();

  await setProps(page, { conditional: true });
  expect(await step(page, 'panel', true, 0)).toMatchObject({ opacity: 0, y: 8 });
  expect(await step(page, 'panel', false)).toBeNull();

  await setProps(page, { refuse: true });
  await step(page, 'panel', true);
  await finish(page);
  await page.evaluate(() => { window.requests = 0; });
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.requests)).toBe(1);
  expect(await step(page, 'panel', null)).toMatchObject({ opacity: 1, x: 0, y: 0, backdrop: 1, timing: {} });
});
