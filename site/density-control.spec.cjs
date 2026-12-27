const {test,expect}=require('@playwright/test');

const storageKey='idenflu-ui-preferences-v1';
const trigger=page=>page.getByRole('button',{name:'화면 밀도',exact:true});
const popup=page=>page.getByRole('dialog',{name:'문서 화면 밀도',exact:true});
const choice=(scope,name)=>scope.getByRole('group',{name:'문서 화면 밀도',exact:true}).getByRole('button',{name,exact:true});
const token=(page,name,selector='html')=>page.locator(selector).first().evaluate((node,property)=>{
  const probe=document.createElement('i');
  probe.style.cssText=`position:absolute;width:var(${property})`;
  node.append(probe);
  const width=getComputedStyle(probe).width;
  probe.remove();
  return width;
},name);
const height=async locator=>(await locator.boundingBox()).height;
async function choose(page,name){
  await trigger(page).click();
  await choice(popup(page),name).click();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toBeHidden();
}

test('the documentation density changes controls and table rows, and stays on every page and after reload',{tag:['@theme','@mobile']},async({page})=>{
  await page.goto('/index.html#/components/table');
  const row=page.locator('#main tbody tr').first();
  await expect(row).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key),storageKey)).toBeNull();
  const normal=await height(row);
  await choose(page,'조밀');
  expect([await token(page,'--ids-control-base-height'),await token(page,'--ids-space-04')]).toEqual(['32px','12px']);
  expect(await height(row)).toBeLessThan(normal);
  await choose(page,'여유');
  expect([await token(page,'--ids-control-base-height'),await token(page,'--ids-space-04')]).toEqual(['40px','20px']);
  expect(await height(row)).toBeGreaterThan(normal);

  await page.evaluate(()=>{location.hash='#/components/text-fields';});
  const input=page.getByRole('textbox',{name:'기본 상태',exact:true});
  await expect(input).toBeVisible();
  expect(await height(input)).toBe(40);
  await page.reload();
  await expect(input).toBeVisible();
  expect(await height(input)).toBe(40);
  await trigger(page).click();
  await expect(choice(popup(page),'여유')).toHaveAttribute('aria-pressed','true');
  await choice(popup(page),'기본').click();
  expect(await height(input)).toBe(36);
});

test('a saved density is on the page before the app starts',async({page})=>{
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({controlHeight:32,spacing:75,defaultsVersion:3})),storageKey);
  await page.route('**/docs-dist/app.js',route=>route.abort());
  await page.goto('/index.html#/overview');
  expect([await token(page,'--ids-control-base-height'),await token(page,'--ids-space-04')]).toEqual(['32px','12px']);
});

test('density can be chosen with the keyboard and returns focus',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/components/table');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(trigger(page)).toHaveAttribute('aria-expanded','true');
  await expect(choice(popup(page),'기본')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(choice(popup(page),'조밀')).toBeFocused();
  const before=await choice(popup(page),'조밀').boundingBox();
  await page.keyboard.press('Space');
  await expect(choice(popup(page),'조밀')).toHaveAttribute('aria-pressed','true');
  // The choices do not move or resize while the page around them does.
  await expect.poll(()=>choice(popup(page),'조밀').boundingBox()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(popup(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

test('화면 조정 shares the choice, explains manual sizes and resets to the default',async({page})=>{
  await page.goto('/index.html#/components/table');
  await choose(page,'조밀');
  await page.getByRole('button',{name:'화면 조정',exact:true}).click();
  const panel=page.getByRole('dialog',{name:'화면 조정',exact:true});
  await expect(choice(panel,'조밀')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#react-pref-controlHeight')).toHaveValue('32');
  await expect(page.locator('#react-pref-spacing')).toHaveValue('75');
  await choice(panel,'여유').click();
  await expect(page.locator('#react-pref-controlHeight')).toHaveValue('40');
  await page.locator('#react-pref-controlHeight').fill('44');
  await expect(panel).toContainText('직접 조정한 값(높이 44px, 여백 125%)');
  for(const name of ['조밀','기본','여유'])await expect(choice(panel,name)).toHaveAttribute('aria-pressed','false');
  await panel.getByRole('button',{name:'초기화',exact:true}).click();
  await expect(choice(panel,'기본')).toHaveAttribute('aria-pressed','true');
});

test('the current document stays visible in the sidebar at every density',async({page})=>{
  await page.setViewportSize({width:1280,height:640});
  await page.goto('/index.html#/components/table');
  const current=page.locator('#site-nav [aria-current="page"]');
  await expect(current).toBeInViewport({ratio:1});
  await trigger(page).click();
  for(const name of ['여유','조밀','기본']){
    await choice(popup(page),name).click();
    const [item,nav]=await Promise.all([current.boundingBox(),page.locator('#site-nav').boundingBox()]);
    expect(item.y).toBeGreaterThanOrEqual(nav.y-1);
    expect(item.y+item.height).toBeLessThanOrEqual(nav.y+nav.height+1);
  }
});

test('a density that cannot be saved still applies and says so',async({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked');};});
  await page.goto('/index.html#/components/table');
  await trigger(page).click();
  await choice(popup(page),'조밀').click();
  await expect(popup(page).getByRole('status')).toHaveText('저장할 수 없어 현재 화면에만 적용됩니다.');
  expect(await token(page,'--ids-control-base-height')).toBe('32px');
});

test('areas with their own density, the edited theme and templates keep theirs',async({page})=>{
  await page.goto('/index.html#/foundations/sizes?section=sizes-density');
  const areas=page.locator('[data-density-area]');
  await expect(areas).toHaveCount(2);
  await choose(page,'여유');
  expect(await token(page,'--ids-space-04','[data-density-area][data-screen-density="compact"]')).toBe('12px');
  expect(await height(areas.first().getByRole('button',{name:'저장',exact:true}))).toBe(32);

  await page.goto('/index.html#/theme-editor');
  const preview=page.locator('.site-theme-scope[data-screen-density]').first();
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute('data-screen-density','default');
  expect([await token(page,'--ids-control-base-height'),await token(page,'--ids-control-base-height','.site-theme-scope[data-screen-density]')]).toEqual(['40px','36px']);

  await page.goto('/index.html?template=dashboard');
  await expect(page.getByRole('heading',{level:1}).first()).toBeVisible();
  expect(await token(page,'--ids-control-base-height')).toBe('36px');
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).controlHeight,storageKey)).toBe(40);
});

test('the top bar and the density choices fit 320px at every density',{tag:['@mobile','@mobile-only']},async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/index.html#/components/table');
  for(const name of ['조밀','기본','여유']){
    await trigger(page).click();
    await choice(popup(page),name).click();
    const box=await popup(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    const [brand,tools]=await Promise.all([page.locator('.mobile-brand > a').evaluate(node=>{
      const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect().right;
    }),page.locator('.docs-topbar-tools').boundingBox()]);
    expect(brand).toBeLessThanOrEqual(tools.x);
    expect(tools.x+tools.width).toBeLessThanOrEqual(320);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  }
});
