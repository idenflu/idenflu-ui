const {test,expect}=require('@playwright/test');
const route='/index.html#/components/buttons';
const appearance=button=>button.evaluate(element=>{const s=getComputedStyle(element);return{background:s.backgroundColor,color:s.color,shadow:s.boxShadow};});

test('disabled, loading and icon buttons keep matching styling for each variant',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto(route);
  const states=[];
  for(const variant of ['default','soft','outline','ghost']){
    const group=page.locator(`#button-states [data-button-variant="${variant}"]`);
    const disabled=group.locator('button:disabled');
    // Disabled text, loading text and disabled IconButton.
    await expect(disabled).toHaveCount(3);
    await expect(disabled.nth(1)).toHaveAttribute('aria-busy','true');
    const first=await appearance(disabled.first());
    for(const index of [1,2]) expect(await appearance(disabled.nth(index))).toEqual(first);
    states.push(first);
    for(const index of [0,1]) {
      await expect(disabled.nth(index)).toHaveCSS('cursor','not-allowed');
      await disabled.nth(index).hover(); expect(await appearance(disabled.nth(index))).toEqual(first);
    }
  }
  expect(new Set(states.map(state=>JSON.stringify(state))).size).toBe(4);
});

test('loading replaces content without changing width',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const button=page.getByRole('button',{name:'저장하기',exact:true});
  await button.scrollIntoViewIfNeeded();
  const initial=await button.boundingBox();
  await button.click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy','true');
  await expect(button.locator('.idsButton-spinner')).toBeVisible();
  await expect(button.locator('.idsButton-loadingLabel')).toHaveCSS('opacity','0');
  // The button holds an icon and text, so the gap between them must survive too.
  await expect(button.locator('svg').first()).toBeAttached();
  const loading=await button.boundingBox();
  expect(loading.width).toBeCloseTo(initial.width,1);
  expect(loading.height).toBeCloseTo(initial.height,1);
  await expect(button).toBeEnabled();
  expect(await button.boundingBox()).toEqual(initial);
});

test('IconButton tooltip placements follow their triggers',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/icon-button');
  for(const placement of ['top','bottom','left','right']){
    const trigger=page.getByRole('button',{name:`${placement} 설정`,exact:true});
    await trigger.focus();
    const tip=trigger.locator('..').getByRole('tooltip');
    await expect(tip).toBeVisible();
    // The tooltip repeats the label, so it is not announced again as a description.
    await expect(tip).toHaveText(`${placement} 설정`);
    await expect(trigger).not.toHaveAttribute('aria-describedby');
    const a=await trigger.boundingBox(),b=await tip.boundingBox();
    if(placement==='top') expect(b.y+b.height).toBeLessThanOrEqual(a.y);
    if(placement==='bottom') expect(b.y).toBeGreaterThanOrEqual(a.y+a.height);
    if(placement==='left') expect(b.x+b.width).toBeLessThanOrEqual(a.x);
    if(placement==='right') expect(b.x).toBeGreaterThanOrEqual(a.x+a.width);
  }
});
