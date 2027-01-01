const {test,expect}=require('@playwright/test');

test('outline buttons keep semantic colors, keyboard focus and disabled behavior',{tag:['@theme','@mobile']},async({page,isMobile})=>{
  const logs=[];
  page.on('console',message=>logs.push(message.text()));
  await page.goto('/index.html#/components/buttons');
  const outline=page.locator('#button-appearance tr[data-button-variant="outline"]');
  const primary=outline.getByRole('button',{name:'저장',exact:true});
  const secondary=outline.getByRole('button',{name:'취소',exact:true});
  const danger=outline.getByRole('button',{name:'삭제',exact:true});
  const disabled=page.locator('#button-states tr[data-button-variant="outline"]').locator('button:disabled').first();
  const colors=await page.evaluate(()=>{
    const probe=document.createElement('span');document.body.append(probe);
    const resolve=token=>{probe.style.color=`var(${token})`;return getComputedStyle(probe).color;};
    const values={primary:resolve('--ids-primary'),danger:resolve('--ids-danger'),primaryBorder:resolve('--ids-border-accent'),dangerBorder:resolve('--ids-border-danger'),disabledBorder:resolve('--ids-border-disabled')};
    probe.remove();return values;
  });
  await expect(primary).toHaveCSS('color',colors.primary);
  await expect(danger).toHaveCSS('color',colors.danger);
  for(const [button,border] of [[primary,colors.primaryBorder],[danger,colors.dangerBorder]]){
    await expect(button).toHaveClass(/\bidsButton-outline\b/);
    await expect(button).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    expect(await button.getAttribute('appearance')).toBeNull();
    await expect(button).toHaveCSS('box-shadow',`${border} 0px 0px 0px 1px inset`);
  }
  expect(colors.primaryBorder).not.toBe(colors.dangerBorder);
  await expect(danger).toHaveClass(/\bidsButton-danger\b/);
  const idleShadow=await danger.evaluate(el=>getComputedStyle(el).boxShadow);
  await danger.focus();
  await expect(danger).toBeFocused();
  expect(await danger.evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe(idleShadow);
  await page.keyboard.press('Enter');
  await expect.poll(()=>logs).toContain('outline danger 버튼을 눌렀습니다.');
  await page.keyboard.press('Tab');await expect(disabled).not.toBeFocused();
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveCSS('box-shadow',`${colors.disabledBorder} 0px 0px 0px 1px inset`);
  if(!isMobile){
    // Hover keeps the border and label and adds a tint of the button's own color.
    const look=button=>button.evaluate(el=>{const s=getComputedStyle(el);return{color:s.color,shadow:s.boxShadow,background:s.backgroundColor};});
    const hovered={};
    for(const [name,button] of [['primary',primary],['secondary',secondary],['danger',danger]]){
      await page.mouse.move(0,0);
      const idle=await look(button);
      await button.hover();
      // The tint fades in from transparent, which Chromium reports as oklab(0 0 0 / 0) mid-transition.
      await button.evaluate(el=>Promise.all(el.getAnimations().map(animation=>animation.finished)));
      await expect(button).not.toHaveCSS('background-color','rgba(0, 0, 0, 0)');
      hovered[name]=await look(button);
      expect([hovered[name].color,hovered[name].shadow]).toEqual([idle.color,idle.shadow]);
    }
    expect(new Set(Object.values(hovered).map(state=>state.background)).size).toBe(3);
    const idle=await look(disabled);
    await disabled.hover();
    expect(await look(disabled)).toEqual(idle);
  }
  await disabled.click({force:true});
  // A later enabled click proves events are flowing, so the disabled handler really did not run.
  await page.locator('#button-states tr[data-button-variant="outline"]').locator('button:enabled').click();
  await expect.poll(()=>logs).toContain('Outline 버튼을 실행했습니다.');
  expect(logs).not.toContain('비활성 버튼은 실행되지 않습니다.');
});

test('variant and color combinations stay readable side by side at 390px',{tag:'@theme'},async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/index.html#/components/buttons?section=button-appearance-title');
  const table=page.getByRole('table',{name:'Button variant와 color 조합',exact:true});
  await expect(table.getByRole('columnheader')).toHaveText(['variant','primary','secondary','danger']);
  await expect(table.getByRole('rowheader')).toHaveText(['default','soft','outline','ghost']);
  for(const variant of ['default','soft','outline','ghost']) {
    await expect(table.locator(`tr[data-button-variant="${variant}"]`).getByRole('button')).toHaveText(['저장','취소','삭제']);
  }
  const boxes=await table.getByRole('button').evaluateAll(buttons=>buttons.map(button=>{
    const box=button.getBoundingClientRect();
    return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,clipped:button.scrollWidth>button.clientWidth};
  }));
  expect(boxes).toHaveLength(12);
  for(const [index,box] of boxes.entries()) {
    expect(box.clipped,`button ${index}`).toBe(false);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(390);
    for(const other of boxes.slice(index+1)) expect(box.right<=other.left || other.right<=box.left || box.bottom<=other.top || other.bottom<=box.top).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});

test('the reset button on the state comparison page matches the fields beside it',{tag:['@theme','@mobile']},async({page},testInfo)=>{
  await page.goto('/index.html#/foundations/states?section=states-compare');
  const controls=page.locator('#states-compare .site-compare-controls');
  // #149: light Neutral 450 and dark Neutral 550, the default field boundary.
  const boundary=testInfo.project.use.colorScheme==='dark'?'rgb(121, 121, 121)':'rgb(147, 147, 147)';
  const reset=controls.getByRole('button',{name:'비교 초기화',exact:true});
  await expect(reset).toHaveCSS('box-shadow',`${boundary} 0px 0px 0px 1px inset`);
  await expect(controls.getByRole('combobox').first()).toHaveCSS('border-top-color',boundary);
  await expect(controls.getByRole('textbox',{name:'레이블',exact:true})).toHaveCSS('border-top-color',boundary);
});
