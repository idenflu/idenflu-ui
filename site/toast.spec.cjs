const {test,expect} = require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');

function contrast(first,second) {
  const luminance = color => color.match(/[\d.]+/g).slice(0,3).map(value => {
    const channel=Number(value)/255;
    return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
  }).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
  const a=luminance(first),b=luminance(second);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

async function colors(toast) {
  return toast.evaluate(element=>{
    const style=getComputedStyle(element);
    return {background:style.backgroundColor,text:style.color,icon:getComputedStyle(element.querySelector('.idsToast-icon')).color,
      close:getComputedStyle(element.querySelector('.idsToast-dismiss')).color};
  });
}

test('fill toasts color the whole background and provide matching status icons', {tag:['@theme','@mobile']}, async ({page})=>{
  await page.goto('/index.html#/components/toast');
  const backgrounds=new Set();
  for(const [name,severity,icon] of [['성공','success','check-circle'],['안내','info','info'],['주의','warning','warning'],['오류','danger','x-circle']]) {
    const trigger=page.getByRole('button',{name:`${name} 배경 토스트`,exact:true});
    await trigger.click();
    const toast=page.locator('.idsToast-root');
    await expect(toast).toHaveClass(new RegExp(`idsToast-${severity}`));
    await expect(toast).toHaveClass(/idsToast-fill/);
    await expect(toast).toHaveAttribute('role',severity==='danger'?'alert':'status');
    await expectIcon(toast.locator('.idsToast-icon'), icon);
    await expect(toast.locator('.idsToast-icon')).toHaveAttribute('aria-hidden','true');
    const palette=await colors(toast);
    backgrounds.add(palette.background);
    expect(contrast(palette.text,palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(palette.icon).toBe(palette.text);
    expect(palette.close).toBe(palette.text);
    const bounds=await toast.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(await toast.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
    await toast.getByRole('button',{name:'알림 닫기',exact:true}).click();
    await expect(trigger).toBeFocused();
  }
  expect(backgrounds.size).toBe(4);
});

test('retry retains the fill variant and undo restores the archived example', {tag:['@theme','@mobile']},async({page,isMobile})=>{
  await page.goto('/index.html#/components/toast');
  const error=page.getByRole('button',{name:'오류 배경 토스트',exact:true});
  await error.click();
  const toast=page.locator('.idsToast-root');
  const retry=toast.getByRole('button',{name:'다시 시도',exact:true});
  const message=await toast.locator('.idsToast-message').boundingBox(),action=await retry.boundingBox();
  if(isMobile) {
    expect(message.width).toBeGreaterThan(120);
    expect(action.y).toBeGreaterThanOrEqual(message.y+message.height);
  } else {
    expect(action.x).toBeGreaterThanOrEqual(message.x+message.width);
    await retry.hover();
  }
  const background=(await colors(toast)).background;
  expect(contrast(await retry.evaluate(element=>getComputedStyle(element).color),background)).toBeGreaterThanOrEqual(4.5);
  await retry.focus();
  await retry.press('Enter');
  await expect(toast).toHaveClass(/idsToast-fill/);
  await expect(toast).toHaveClass(/idsToast-success/);
  await expectIcon(toast.locator('.idsToast-icon'), 'check-circle');
  await expect(toast).toHaveAttribute('role','status');
  await expect(error).toBeFocused();
  expect((await colors(toast)).background).not.toBe(background);
  await toast.getByRole('button',{name:'알림 닫기',exact:true}).click();
  const info=page.getByRole('button',{name:'안내 배경 토스트',exact:true});
  await info.click();
  await toast.getByRole('button',{name:'실행 취소',exact:true}).click();
  await expect(toast).toHaveCount(0);
  await expect(info).toBeFocused();
  await expect(page.getByText('초안 문서 · 목록에 표시 중',{exact:true})).toBeVisible();
});

test('fill toast text and controls remain readable with custom status colors and forced colors', {tag:'@theme'},async({page})=>{
  await page.goto('/index.html#/components/toast');
  await page.evaluate(()=>{
    const theme=document.documentElement.dataset.theme;
    window.IdenfluPreferences.set({colors:{[theme]:{'--ids-success':'#000000','--ids-info':'#ffffff','--ids-warning':'#777777','--ids-danger':'#ffeb3b'}}});
  });
  for(const name of ['성공','안내','주의','오류']) {
    await page.getByRole('button',{name:`${name} 배경 토스트`,exact:true}).click();
    const toast=page.locator('.idsToast-root'),palette=await colors(toast);
    expect(contrast(palette.text,palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(palette.close).toBe(palette.text);
    expect(palette.icon).toBe(palette.text);
    await toast.getByRole('button',{name:'알림 닫기',exact:true}).click();
  }
  await page.emulateMedia({forcedColors:'active'});
  await page.getByRole('button',{name:'오류 배경 토스트',exact:true}).click();
  const toast=page.locator('.idsToast-root'),palette=await colors(toast);
  expect(contrast(palette.text,palette.background)).toBeGreaterThanOrEqual(4.5);
  const close=toast.getByRole('button',{name:'알림 닫기',exact:true});
  await close.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS('outline-style','solid');
});
