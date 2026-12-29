const {test,expect}=require('@playwright/test');

const sample='/index.html?layout=sidebar';
const settings=page=>page.getByRole('dialog',{name:'화면 조정',exact:true});
const trigger=page=>page.getByRole('button',{name:'화면 조정',exact:true});
// The panel and the room the page makes for it move as separate transitions.
const settled=page=>expect.poll(()=>page.evaluate(()=>['#site-settings-dialog','body','.layout-floating-settings']
  .flatMap(selector=>document.querySelector(selector)?.getAnimations()??[]).length)).toBe(0);

test('screen settings stay open while the visible workspace remains usable',async({page,isMobile})=>{
  test.skip(isMobile);
  await page.goto(sample);
  await trigger(page).click();
  await expect(settings(page)).toHaveAttribute('aria-modal','false');
  await expect(trigger(page)).toHaveAttribute('aria-expanded','true');
  expect(await settings(page).evaluate(element=>element.matches(':modal'))).toBe(false);
  await settled(page);
  const surface=await page.locator('.layout-sample-app').boundingBox();
  const side=await settings(page).boundingBox();
  expect(surface.x+surface.width).toBeLessThanOrEqual(side.x+1);
  await page.locator('.layout-workspace-sidebar').getByRole('treeitem',{name:'대시보드',exact:true}).click();
  await expect(page.locator('.layout-workspace-panel:not([hidden])').getByRole('heading',{name:'대시보드',exact:true})).toBeVisible();
  await expect(settings(page)).toBeVisible();
  await settings(page).getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
  await expect(trigger(page)).toBeFocused();
  await expect(trigger(page)).toHaveAttribute('aria-expanded','false');
});

test('screen settings preview a color immediately and restore focus after Escape',{tag:'@theme'},async({page})=>{
  await page.goto(sample);
  await trigger(page).click();
  const primary=settings(page).getByRole('textbox',{name:'Primary HEX',exact:true});
  await primary.fill('#26734d');
  await primary.press('Enter');
  await expect(page.locator('.layout-project-link-title .idsIcon-root').first()).toHaveCSS('color','rgb(38, 115, 77)');
  await expect(settings(page)).toBeVisible();
  await primary.press('Escape');
  await expect(settings(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test('screen settings do not lock document scrolling or trap keyboard navigation',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/text-fields');
  const overflow=await page.evaluate(()=>({body:getComputedStyle(document.body).overflow,root:getComputedStyle(document.documentElement).overflow}));
  await trigger(page).click();
  expect(await page.evaluate(()=>({body:getComputedStyle(document.body).overflow,root:getComputedStyle(document.documentElement).overflow}))).toEqual(overflow);
  const close=settings(page).getByRole('button',{name:'닫기',exact:true});
  await close.focus();
  await page.keyboard.press('Tab');
  expect(await settings(page).evaluate(element=>element.contains(document.activeElement))).toBe(false);
  await trigger(page).focus();
  // The trigger's tooltip opened after the panel, so the first Escape closes only the tooltip.
  const tooltip=page.getByRole('tooltip',{name:'화면 조정',exact:true});
  await expect(tooltip).toBeVisible();
  await trigger(page).press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(settings(page)).toBeVisible();
  await trigger(page).press('Escape');
  await expect(settings(page)).toBeHidden();
});

test('screen settings fit a narrow viewport and keep their close control available',{tag:['@mobile','@mobile-only']},async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto(sample);
  await trigger(page).click();
  await settings(page).evaluate(element=>Promise.all(element.getAnimations().map(animation=>animation.finished)));
  const box=await settings(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y+box.height).toBeLessThanOrEqual(740);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  await settings(page).getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
  await expect(settings(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

const docs='/index.html#/components/date-picker';
const heading=page=>page.getByRole('heading',{level:1});
const openDocs=async(page,width)=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width,height:900});
  await page.goto(docs);
  await expect(heading(page)).toBeVisible();
};
const slow=page=>page.addStyleTag({content:'html:root{--ids-motion-normal:60s}'});
/** Stops the running transitions at a share of their duration. Returns how many there were. */
const stopAt=(page,share)=>page.evaluate(part=>{
  const moving=['#site-settings-dialog','body'].flatMap(selector=>document.querySelector(selector).getAnimations());
  for(const animation of moving){animation.pause();animation.currentTime=animation.effect.getComputedTiming().duration*part;}
  return moving.length;
},share);
const finish=page=>page.evaluate(()=>{
  for(const selector of ['#site-settings-dialog','body'])for(const animation of document.querySelector(selector).getAnimations())animation.finish();
});
/** The topbar spans the whole document column, so its width is the width left for the page. */
const layout=page=>page.evaluate(()=>{
  const panel=document.querySelector('#site-settings-dialog'),box=panel.getBoundingClientRect(),style=getComputedStyle(panel);
  return {
    column:document.querySelector('.docs-topbar').getBoundingClientRect().width,
    covered:style.display==='none'?0:innerWidth-box.left,
    top:box.top,opacity:style.opacity,scroll:scrollY,
    overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
  };
});

test('the page gives way exactly as far as the opaque panel covers it at 1440px',async({page,isMobile})=>{
  test.skip(isMobile);
  await openDocs(page,1440);
  const before=await layout(page);
  await slow(page);
  let last=0;
  await trigger(page).click();
  for(const share of [0,.25,.6]){
    expect(await stopAt(page,share)).toBeGreaterThanOrEqual(2);
    const now=await layout(page);
    expect(now).toMatchObject({top:0,opacity:'1',overflow:false});
    expect(before.column-now.column).toBeCloseTo(now.covered,0);
    if(share)expect(now.covered).toBeGreaterThan(last);
    last=now.covered;
  }
  expect(last).toBeLessThan(440);
  await finish(page);
  expect(await layout(page)).toMatchObject({column:before.column-440,covered:440,overflow:false});

  await settings(page).getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
  await expect(trigger(page)).toBeFocused();
  expect(await stopAt(page,.4)).toBeGreaterThanOrEqual(2);
  const leaving=await layout(page);
  expect(leaving).toMatchObject({top:0,opacity:'1',overflow:false});
  expect(leaving.covered).toBeGreaterThan(0);
  expect(leaving.covered).toBeLessThan(440);
  expect(before.column-leaving.column).toBeCloseTo(leaving.covered,0);
  await finish(page);
  await expect(settings(page)).toBeHidden();
  expect(await layout(page)).toMatchObject({column:before.column,covered:0,overflow:false});
});

for(const width of [390,1199])test(`the panel slides over an unchanged page at ${width}px`,async({page,isMobile})=>{
  test.skip(isMobile);
  await openDocs(page,width);
  await page.evaluate(()=>scrollTo({top:300,behavior:'instant'}));
  const before=await layout(page);
  await slow(page);
  // Keyboard, because a click would first scroll a topbar that is out of view.
  await trigger(page).evaluate(button=>button.focus({preventScroll:true}));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox',{name:/^글꼴:/})).toBeFocused();
  await stopAt(page,.3);
  const now=await layout(page);
  expect(now).toMatchObject({column:before.column,scroll:before.scroll,top:0,opacity:'1',overflow:false});
  expect(now.covered).toBeGreaterThan(0);
  expect(now.covered).toBeLessThan(Math.min(440,width-24));
  await finish(page);
  expect((await layout(page)).covered).toBeCloseTo(Math.min(440,width-24),0);
  await page.keyboard.press('Escape');
  await finish(page);
  await expect(settings(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
  expect(await layout(page)).toMatchObject({column:before.column,scroll:before.scroll,overflow:false});
});

test('repeated toggles and crossing 1200px leave no gap or horizontal scroll',async({page,isMobile})=>{
  test.skip(isMobile);
  await openDocs(page,1440);
  const {column}=await layout(page);
  await trigger(page).focus();
  for(let press=0;press<5;press++){
    await trigger(page).evaluate(button=>button.click());
    await page.waitForTimeout(40);
  }
  await settled(page);
  await expect(settings(page)).toBeVisible();
  expect(await layout(page)).toMatchObject({column:column-440,covered:440,overflow:false});

  await page.setViewportSize({width:1199,height:900});
  await settled(page);
  await expect(page.locator('body')).toHaveCSS('padding-right','0px');
  expect((await layout(page)).overflow).toBe(false);
  await page.setViewportSize({width:1200,height:900});
  await settled(page);
  await expect(page.locator('body')).toHaveCSS('padding-right','440px');

  // Closing on one side of the boundary and finishing on the other.
  await trigger(page).evaluate(button=>button.click());
  await page.setViewportSize({width:1199,height:900});
  await expect(settings(page)).toBeHidden();
  await page.setViewportSize({width:1440,height:900});
  await settled(page);
  expect(await layout(page)).toMatchObject({column,covered:0,overflow:false});
});

test('the panel follows the motion setting and stands still without motion',async({page,isMobile})=>{
  test.skip(isMobile);
  await openDocs(page,1440);
  const durations=()=>page.evaluate(()=>['#site-settings-dialog','body'].map(selector=>{
    const style=getComputedStyle(document.querySelector(selector));
    const index=style.transitionProperty.split(', ').findIndex(name=>/^(translate|padding-inline-end|padding-right)$/.test(name));
    return parseFloat(style.transitionDuration.split(', ')[index]);
  }));
  for(const [motion,enter,leave] of [['smooth',.24,.18],['quick',.12,.09],['none',0,0]]){
    await page.evaluate(value=>window.IdenfluPreferences.set({motion:value}),motion);
    for(const value of await durations())expect(value).toBeCloseTo(leave,3);
    await trigger(page).click();
    for(const value of await durations())expect(value).toBeCloseTo(enter,3);
    await settled(page);
    await page.keyboard.press('Escape');
    await expect(settings(page)).toBeHidden();
    await settled(page);
  }
  await page.evaluate(()=>window.IdenfluPreferences.set({motion:'smooth'}));
  await page.emulateMedia({reducedMotion:'reduce'});
  const {column}=await layout(page);
  // Read in the same task as the click, before a frame could move anything.
  const read=()=>trigger(page).evaluate(async button=>{
    button.click();
    await Promise.resolve();
    const panel=document.querySelector('#site-settings-dialog');
    return {open:panel.open,left:panel.open?panel.getBoundingClientRect().left:null,column:document.querySelector('.docs-topbar').getBoundingClientRect().width};
  });
  expect(await read()).toEqual({open:true,left:1000,column:column-440});
  expect(await read()).toEqual({open:false,left:null,column});
});
