const {test,expect}=require('@playwright/test');
const url='/index.html#/components/select';
const labels=['전체','SI 구축','솔루션 납품'];

// Narrow the first single Select like a content-sized filter row and use the labels from the reported case.
async function openSelect(page,wrapperStyle) {
  await page.goto(url);
  const trigger=page.locator('.idsSelect-root:not([data-multiselect]):not(.idsSelect-search) > .idsSelect-trigger').first();
  await trigger.evaluate((node,style)=>node.closest('.idsSelect-root').parentElement.setAttribute('style',style),wrapperStyle);
  await trigger.click();
  const popup=trigger.locator('..').locator('.idsSelect-popup');
  await expect(popup).toBeVisible();
  // Options exist only while the list is open. The popup follows its new width in the next frames.
  await popup.evaluate(async(node,labels)=>{
    node.querySelectorAll('.idsSelect-optionLabel').forEach((label,index)=>{ label.textContent=labels[index%labels.length]; });
    for(let frame=0;frame<2;frame++) await new Promise(resolve=>requestAnimationFrame(resolve));
  },labels);
  return {trigger,popup};
}

function measure(popup) {
  return popup.evaluate(node=>{
    const box=element=>element.getBoundingClientRect();
    return {
      trigger:box(node.parentElement.querySelector('.idsSelect-trigger')).width,
      popup:{left:box(node).left,right:box(node).right,width:box(node).width},
      viewport:document.documentElement.clientWidth,
      options:[...node.querySelectorAll('.idsSelect-option')].slice(0,3).map(option=>{
        const label=option.querySelector('.idsSelect-optionLabel');
        return {
          lines:Math.round(box(label).height/parseFloat(getComputedStyle(label).lineHeight)),
          checkInset:Math.round(box(option.querySelector('.idsSelect-optionCheck')).left-box(option).left),
        };
      }),
    };
  });
}

test('a narrow Select widens its list so each option reads on one line without resizing the trigger',async({page})=>{
  const {popup}=await openSelect(page,'width:72px');
  const result=await measure(popup);
  expect(result.trigger).toBeCloseTo(72,0);
  expect(result.popup.width).toBeGreaterThan(result.trigger);
  for(const option of result.options) expect(option.lines).toBe(1);
});

test('a wide Select keeps the list at the trigger width with check icons aligned at the start',async({page})=>{
  const {popup}=await openSelect(page,'width:480px');
  const result=await measure(popup);
  expect(result.popup.width).toBeCloseTo(result.trigger,0);
  expect(new Set(result.options.map(option=>option.checkInset)).size).toBe(1);
});

test('a widened list near the viewport edge stays visible and keyboard selectable',{tag:'@mobile'},async({page})=>{
  const {trigger,popup}=await openSelect(page,'position:fixed;top:160px;right:4px;width:72px;z-index:1000');
  const result=await measure(popup);
  expect(result.popup.left).toBeGreaterThanOrEqual(11.5);
  expect(result.popup.right).toBeLessThanOrEqual(result.viewport-11.5);
  for(const option of result.options) expect(option.lines).toBe(1);
  await trigger.press('Home');
  await trigger.press('ArrowDown');
  await trigger.press('Enter');
  await expect(popup).toBeHidden();
  await trigger.click();
  await expect(popup.locator('.idsSelect-option').nth(1)).toHaveAttribute('aria-selected','true');
});
