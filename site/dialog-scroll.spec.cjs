const {test, expect} = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const packageRoot = resolve(__dirname, '../packages/react');
const requireReact = createRequire(resolve(packageRoot, 'package.json'));
const { build } = requireReact('esbuild');
let fixtureScript;
let fixtureStyles;
let motionStyles;

test.use({launchOptions: {
  executablePath: process.env.IDENFLU_TEST_CHROMIUM,
  ignoreDefaultArgs: ['--hide-scrollbars'],
}});

test.beforeAll(async () => {
  fixtureStyles = (await Promise.all([
    'src/styles/space.css',
    'src/components/dialog/dialog.css',
    'src/components/drawer/drawer.css',
  ].map(file => readFile(resolve(packageRoot, file), 'utf8')))).join('\n');
  motionStyles = await readFile(resolve(packageRoot, 'src/styles/shared.css'), 'utf8');
  const result = await build({stdin:{resolveDir:packageRoot, loader:'tsx', contents:`
    import * as React from 'react';
    import {createRoot} from 'react-dom/client';
    import {Button, Dialog, Drawer} from './src';
    function Fixture() {
      const [open,setOpen]=React.useState(false),[nested,setNested]=React.useState(false),[mounted,setMounted]=React.useState(true),[drawer,setDrawer]=React.useState(null);
      return <main style={{minHeight:'2400px'}}><section style={{paddingTop:320}}>
        <div id="width-marker" style={{width:'60%',marginInline:'auto'}}>배경 정렬 기준</div>
        <span id="fixed-marker" style={{position:'fixed',top:0,right:'var(--ids-scroll-lock-right, 0px)'}}>고정 요소</span>
        <Button onClick={()=>{setMounted(true);setNested(false);setOpen(true);}}>모달 열기</Button>
        <Button onClick={()=>setDrawer(true)}>서랍 열기</Button>
        {drawer!==null&&<Drawer open={drawer} onOpenChange={setDrawer} aria-label="서랍"><Button onClick={()=>setDrawer(false)}>서랍 닫기</Button></Drawer>}
        {mounted&&<Dialog open={open} onOpenChange={setOpen} aria-label="스크롤 잠금 시험">
          <h2>스크롤 잠금 시험</h2>
          <Button onClick={()=>setNested(true)}>중첩 창 열기</Button>
          <Button onClick={()=>setOpen(false)}>닫기</Button>
          <Drawer open={nested} onOpenChange={setNested} aria-label="중첩 창">
            <h2>중첩 창</h2><Button onClick={()=>setNested(false)}>중첩 창 닫기</Button>
            <Button onClick={()=>setMounted(false)}>모달 모두 제거</Button>
            <Button onClick={()=>{setNested(false);setOpen(false);}}>모두 닫기</Button>
          </Drawer>
        </Dialog>}
      </section></main>;
    }
    createRoot(document.getElementById('fixture')).render(<React.StrictMode><Fixture/></React.StrictMode>);
  `},bundle:true,write:false,format:'iife',platform:'browser',target:'es2020'});
  fixtureScript = result.outputFiles[0].text;
});

async function mount(page) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>html {overflow-y:scroll} html::-webkit-scrollbar {width:18px} html::-webkit-scrollbar-thumb {background:#888}</style>
    </head><body><div id="fixture"></div></body></html>`);
  await page.addStyleTag({content:fixtureStyles});
  await page.addScriptTag({content:fixtureScript});
  return page.getByRole('button', {name:'모달 열기', exact:true});
}

const state = page => page.evaluate(() => {
  const bounds = document.getElementById('width-marker').getBoundingClientRect();
  const root = document.documentElement;
  const style = getComputedStyle(root);
  return {
    x: bounds.x, width: bounds.width, y: scrollY, overflow: style.overflowY,
    bodyOverflow: getComputedStyle(document.body).overflowY,
    viewportGap: innerWidth - root.clientWidth,
    fixedRight: document.getElementById('fixed-marker').getBoundingClientRect().right,
  };
});

test('modal locks wheel scrolling without moving the page or its horizontal alignment', {tag:'@mobile'}, async ({page, isMobile}) => {
  const opener = await mount(page);
  // Focus before measuring so activation does not scroll the opener into view.
  await opener.focus();
  await page.evaluate(() => scrollTo(0, 150));
  const before = await state(page);
  if (!isMobile) expect(before.viewportGap).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  const during = await state(page);
  expect(during.overflow).toBe('hidden');
  expect(during.bodyOverflow).toBe('hidden');
  expect(during.y).toBe(before.y);
  expect(during.x).toBeCloseTo(before.x, 1);
  expect(during.width).toBeCloseTo(before.width, 1);
  expect(during.viewportGap).toBe(0);
  expect(during.fixedRight).toBeCloseTo(before.fixedRight, 1);
  await page.mouse.move(4, 120);
  await page.mouse.wheel(0, 600);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect((await state(page)).y).toBe(before.y);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  const after = await state(page);
  expect(after.overflow).toBe('scroll');
  expect(after.y).toBe(before.y);
  expect(after.x).toBeCloseTo(before.x, 1);
  expect(after.width).toBeCloseTo(before.width, 1);
  expect(after.fixedRight).toBeCloseTo(before.fixedRight, 1);
});

test('a nested Drawer reaches the viewport edge and restores the original document styles', {tag:'@mobile'}, async ({page}) => {
  const opener = await mount(page);
  const root = page.locator('html');
  await root.evaluate(element => {
    element.style.setProperty('scrollbar-gutter', 'stable both-edges', 'important');
    element.style.setProperty('padding-left', '7px');
    element.style.setProperty('padding-right', '11px', 'important');
    element.style.setProperty('padding-inline-end', '15px', 'important');
  });
  const readInlineStyles = () => root.evaluate(({style}) =>
    Array.from(style).sort().map(property => [property, style.getPropertyValue(property), style.getPropertyPriority(property)])
  );
  const originalStyles = await readInlineStyles();
  const before = await state(page);
  await opener.click();
  const outer = page.getByRole('dialog', {name:'스크롤 잠금 시험', exact:true});
  const innerTrigger = outer.getByRole('button', {name:'중첩 창 열기', exact:true});
  await innerTrigger.click();
  const inner = page.getByRole('dialog', {name:'중첩 창', exact:true});
  await expect(inner).toBeVisible();
  await expect.poll(() => inner.evaluate(element => innerWidth - element.getBoundingClientRect().right)).toBeCloseTo(0, 1);
  expect((await state(page)).x).toBeCloseTo(before.x, 1);
  expect((await state(page)).width).toBeCloseTo(before.width, 1);
  await page.keyboard.press('Escape');
  await expect(inner).toBeHidden();
  await expect(innerTrigger).toBeFocused();
  expect((await state(page)).overflow).toBe('hidden');
  await innerTrigger.click();
  await inner.getByRole('button', {name:'모달 모두 제거', exact:true}).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  const restored = await state(page);
  expect(restored.overflow).toBe('scroll');
  expect(restored.bodyOverflow).toBe('visible');
  expect(restored.x).toBeCloseTo(before.x, 1);
  expect(restored.width).toBeCloseTo(before.width, 1);
  expect(await readInlineStyles()).toEqual(originalStyles);
});

test('short pages do not gain an empty scrollbar gutter when a modal opens', {tag:'@mobile'}, async ({page}) => {
  const opener = await mount(page);
  await page.evaluate(() => {
    document.documentElement.style.overflowY='auto';
    document.querySelector('main').style.minHeight='0';
    document.querySelector('main > section').style.paddingTop='24px';
  });
  const before = await state(page);
  expect(before.viewportGap).toBe(0);
  await opener.click();
  const during = await state(page);
  expect(during.width).toBeCloseTo(before.width, 1);
  expect(during.x).toBeCloseTo(before.x, 1);
  expect(during.viewportGap).toBe(0);
  await page.keyboard.press('Escape');
  expect((await state(page)).overflow).toBe('auto');
});

/**
 * Presses a button when one is given and holds the panel's transitions at `time`, so the
 * position is read in the same frame. Returns the position as painted then.
 */
const press = (page, panel, button, time = 0) => page.evaluate(async ([panel, button, time]) => {
  if (button) [...document.querySelectorAll('button')].find(item => item.textContent === button).click();
  // React applies the click in a microtask, still before the next frame.
  await new Promise(resolve => queueMicrotask(resolve));
  const dialog = document.querySelector(`dialog[aria-label="${panel}"]`);
  for (const item of dialog.getAnimations()) if (item instanceof CSSTransition) { item.pause(); item.currentTime = time; }
  const { left, top } = dialog.getBoundingClientRect(), style = getComputedStyle(dialog);
  return { left, top, opacity: +style.opacity, display: style.display, gap: innerWidth - document.documentElement.clientWidth };
}, [panel, button, time]);
const finish = page => page.evaluate(async () => {
  for (const item of document.getAnimations()) if (item instanceof CSSTransition) item.finish();
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});
const heldAnimations = page => page.evaluate(() => [...document.querySelectorAll('dialog')].flatMap(item => item.getAnimations()).length);

test('panels fade out where they were although the page scrollbar comes back', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await mount(page);
  await page.addStyleTag({content:motionStyles});
  for (const [panel, open, close] of [['스크롤 잠금 시험', '모달 열기', '닫기'], ['서랍', '서랍 열기', '서랍 닫기']]) {
    await press(page, panel, open);
    await finish(page);
    const shown = await press(page, panel);
    expect(shown.gap, panel).toBe(0);
    const leaving = await press(page, panel, close);
    expect(leaving.gap, panel).toBeGreaterThan(0);
    expect(leaving.left, panel).toBeCloseTo(shown.left, 1);
    expect(leaving.top, panel).toBeCloseTo(shown.top, 1);
    const midway = await press(page, panel, null, 60);
    expect(midway.opacity, panel).toBeGreaterThan(0);
    expect(midway.opacity, panel).toBeLessThan(1);
    if (panel === '서랍') expect(midway.left).toBeGreaterThan(shown.left);
    else expect(midway.left).toBeCloseTo(shown.left, 1);

    // Opened again while it leaves, it ends up exactly where it was.
    const reopened = await press(page, panel, open);
    expect(reopened.left, panel).toBeCloseTo(midway.left, 1);
    await finish(page);
    const again = await press(page, panel);
    expect(again.left, panel).toBeCloseTo(shown.left, 1);
    expect(again.top, panel).toBeCloseTo(shown.top, 1);

    await press(page, panel, close);
    await finish(page);
    expect((await press(page, panel)).display, panel).toBe('none');
    expect(await heldAnimations(page), panel).toBe(0);
  }
});

test('panels closed together both stay in place', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await mount(page);
  await page.addStyleTag({content:motionStyles});
  await press(page, '스크롤 잠금 시험', '모달 열기');
  await press(page, '중첩 창', '중첩 창 열기');
  await finish(page);
  const outer = await press(page, '스크롤 잠금 시험'), inner = await press(page, '중첩 창');
  const innerLeaving = await press(page, '중첩 창', '모두 닫기');
  const outerLeaving = await press(page, '스크롤 잠금 시험');
  expect(outerLeaving.gap).toBeGreaterThan(0);
  expect(outerLeaving.left).toBeCloseTo(outer.left, 1);
  expect(innerLeaving.left).toBeCloseTo(inner.left, 1);
  await finish(page);
  expect(await heldAnimations(page)).toBe(0);
});
