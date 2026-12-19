const {test,expect}=require('@playwright/test');

// Issue #61: on small screens the screen settings button joins the topbar instead of floating over fields.
const sample='/index.html?layout=sidebar';
const panel=page=>page.locator('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');
const trigger=page=>page.getByRole('button',{name:'화면 조정',exact:true});
const settings=page=>page.getByRole('dialog',{name:'화면 조정',exact:true});
const largest={fontSize:18,lineHeight:32,spacing:150,controlHeight:48};
const sizes=[{width:320,height:740},{width:390,height:844}];

async function open(page,size,hash,preferences){
  await page.setViewportSize(size);
  await page.goto(`${sample}${hash}`);
  await page.waitForFunction(()=>Boolean(window.IdenfluPreferences));
  if(preferences)await page.evaluate(value=>window.IdenfluPreferences.set(value),preferences);
}

async function openRoles(page,size,preferences){
  await open(page,size,'',preferences);
  await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem',{name:'역할 관리',exact:true}).click();
  await expect(panel(page).getByRole('heading',{level:1,name:'역할 관리',exact:true})).toBeVisible();
}

// The trigger sits whole inside the topbar and the viewport, receives pointer input at its center
// and overlaps no visible control of the active tab.
function placement(page){
  return trigger(page).evaluate(button=>{
    const box=button.getBoundingClientRect(),bar=document.querySelector('.layout-workspace-topbar').getBoundingClientRect();
    const tab=document.querySelector('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');
    const area=tab.getBoundingClientRect();
    const x=box.left+box.width/2,y=box.top+box.height/2;
    const covered=[...tab.querySelectorAll('button,input,select,textarea,a[href],[role="combobox"],[tabindex]:not([tabindex="-1"])')].filter(control=>{
      if(!control.getClientRects().length)return false;
      const rect=control.getBoundingClientRect();
      // Only the part of the control that the panel shows can be covered.
      const left=Math.max(rect.left,area.left),right=Math.min(rect.right,area.right);
      const top=Math.max(rect.top,area.top),bottom=Math.min(rect.bottom,area.bottom);
      return right>left&&bottom>top&&left<box.right&&right>box.left&&top<box.bottom&&bottom>box.top;
    });
    return {
      inTopbar:box.top>=bar.top-1&&box.bottom<=bar.bottom+1&&box.left>=bar.left-1&&box.right<=bar.right+1,
      inViewport:box.width>0&&box.left>=0&&box.right<=window.innerWidth&&box.top>=0,
      hit:button.contains(document.elementFromPoint(x,y)),
      covered:covered.map(control=>control.getAttribute('aria-label')||control.textContent.trim().slice(0,40)),
    };
  });
}

async function expectClearBeforeAndAfterScroll(page,label){
  const clear={inTopbar:true,inViewport:true,hit:true,covered:[]};
  expect(await placement(page),`${label} before scrolling`).toEqual(clear);
  await panel(page).evaluate(element=>{element.scrollTop=element.scrollHeight;});
  expect(await placement(page),`${label} after scrolling`).toEqual(clear);
  await panel(page).evaluate(element=>{element.scrollTop=0;});
}

for(const size of sizes){
  test(`settings, roles and inspections stay clear of the settings button at ${size.width}px`,{tag:['@mobile','@mobile-only']},async({page})=>{
    for(const [name,preferences] of [['default',undefined],['largest',largest]]){
      await open(page,size,'#/settings',preferences);
      await expect(panel(page).getByRole('heading',{level:1,name:'워크스페이스 설정',exact:true})).toBeVisible();
      await expectClearBeforeAndAfterScroll(page,`${name} settings`);
      await openRoles(page,size);
      await expectClearBeforeAndAfterScroll(page,`${name} roles`);
      await open(page,size,'#/equipment/inspections');
      await expect(panel(page).getByRole('heading',{level:1,name:'점검 일정',exact:true})).toBeVisible();
      await expectClearBeforeAndAfterScroll(page,`${name} inspections`);
    }
  });

  test(`the right edge of a settings select opens its list at ${size.width}px`,{tag:['@mobile','@mobile-only']},async({page})=>{
    await open(page,size,'#/settings');
    const select=panel(page).getByRole('combobox',{name:'사이드 메뉴 스타일: 카테고리형 (기본)',exact:true});
    await select.scrollIntoViewIfNeeded();
    const box=await select.boundingBox();
    // The arrow side of the trigger is where the floating button used to sit.
    await page.mouse.click(box.x+box.width-6,box.y+box.height/2);
    await expect(page.getByRole('option',{name:'트리형',exact:true})).toBeVisible();
    await expect(select).toHaveAttribute('aria-expanded','true');
    await page.keyboard.press('Escape');
    await expect(select).toHaveAttribute('aria-expanded','false');
  });

  test(`screen settings open by touch and keyboard and return focus at ${size.width}px`,{tag:['@mobile','@mobile-only']},async({page})=>{
    await open(page,size,'#/settings');
    await trigger(page).tap();
    await expect(settings(page)).toBeVisible();
    await expect(trigger(page)).toHaveAttribute('aria-expanded','true');
    await settings(page).getByRole('button',{name:'화면 조정 닫기',exact:true}).tap();
    await expect(settings(page)).toBeHidden();
    await expect(trigger(page)).toBeFocused();
    await trigger(page).press('Enter');
    await expect(settings(page)).toBeVisible();
    await expect.poll(()=>settings(page).evaluate(element=>element.contains(document.activeElement))).toBe(true);
    await settings(page).getByRole('slider',{name:'글자 크기'}).focus();
    await page.keyboard.press('Escape');
    await expect(settings(page)).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });
}

test('wide screens keep the floating settings button at the bottom right',async({page,isMobile})=>{
  test.skip(isMobile);
  await open(page,{width:1440,height:1000},'#/settings');
  const state=await trigger(page).evaluate(button=>{
    const box=button.getBoundingClientRect(),bar=document.querySelector('.layout-workspace-topbar').getBoundingClientRect();
    return {
      position:getComputedStyle(button.closest('.layout-floating-settings')).position,
      belowTopbar:box.top>bar.bottom,
      corner:window.innerWidth-box.right<64&&window.innerHeight-box.bottom<64,
    };
  });
  expect(state).toEqual({position:'fixed',belowTopbar:true,corner:true});
  await trigger(page).click();
  await expect(settings(page)).toBeVisible();
  await settings(page).getByRole('button',{name:'화면 조정 닫기',exact:true}).click();
  await expect(trigger(page)).toBeFocused();
});
