const {test,expect}=require('@playwright/test');

const all={tag:['@mobile']};
const section=page=>page.locator('#date-motion');
const heading=calendar=>calendar.locator('.idsDatePicker-heading');
const arrow=(calendar,name)=>calendar.getByRole('button',{name,exact:true});
const pickers=[['방문일','달력 열기','날짜 선택 달력'],['방문 일시','날짜 및 시간 선택 열기','날짜 및 시간 선택']];

async function open(page,[label,button,name]){
  const field=section(page).locator('.idsField-root').filter({has:page.getByRole('textbox',{name:label,exact:true})});
  await field.getByRole('button',{name:button,exact:true}).click();
  const calendar=section(page).getByRole('dialog',{name,exact:true});
  await expect(calendar).toBeVisible();
  return {calendar,input:field.getByRole('textbox',{name:label,exact:true})};
}
/** Runs the arrow inside the page and reads the first frame of the slide, held still. */
const press=(calendar,name)=>arrow(calendar,name).evaluate(button=>{
  const popup=button.closest('[role="dialog"]');
  // Relative to the popup, which may itself move when the month has more weeks.
  const still=()=>[...popup.querySelectorAll('.idsDatePicker-title, .idsDatePicker-weekdays')].map(element=>{
    const box=element.getBoundingClientRect(),origin=popup.getBoundingClientRect();
    return [box.left-origin.left,box.top-origin.top+popup.scrollTop,box.width].map(Math.round);
  });
  const before=still();
  button.click();
  return new Promise(resolve=>queueMicrotask(()=>{
    const rows=[...popup.querySelectorAll('[role="grid"] > [role="row"]')];
    const animations=rows.flatMap(row=>row.getAnimations());
    for(const animation of animations){animation.pause();animation.currentTime=0;}
    const style=getComputedStyle(rows[0]);
    const result={
      moving:animations.length===rows.length,duration:animations[0]?.effect.getComputedTiming().duration??0,
      from:parseFloat(style.translate)||0,opacity:style.opacity,
      fixed:JSON.stringify(still())===JSON.stringify(before),
      scrolls:popup.scrollWidth>popup.clientWidth||document.documentElement.scrollWidth>document.documentElement.clientWidth,
    };
    for(const animation of animations)animation.finish();
    resolve(result);
  }));
});

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/index.html#/components/date-picker?section=date-motion');
  await expect(section(page)).toBeVisible();
});

for(const picker of pickers)test(`${picker[0]} slides days, months and years by arrow direction without scrolling`,all,async({page})=>{
  const {calendar,input}=await open(page,picker);
  const value=await input.inputValue();
  const slide=async(name,from,title)=>{
    expect(await press(calendar,name),name).toEqual({moving:true,duration:120,from,opacity:'0',fixed:true,scrolls:false});
    await expect(heading(calendar)).toHaveText(title);
  };
  // December to January crosses the year, and February 2027 has fewer weeks.
  await slide('다음 달',24,'2027년 1월');
  await slide('다음 달',24,'2027년 2월');
  await slide('이전 달',-24,'2027년 1월');
  await arrow(calendar,'1월, 월 선택').click();
  await slide('다음 해',24,'2028년');
  await arrow(calendar,'2028년, 연도 선택').click();
  await slide('이전 12년',-24,'2016년 – 2027년');
  await expect(input).toHaveValue(value);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(input).toHaveValue(value);
});

test('fast presses all count, move focus to the shown month and end on the last one',all,async({page,isMobile})=>{
  const {calendar,input}=await open(page,pickers[0]);
  const next=arrow(calendar,'다음 달'),previous=arrow(calendar,'이전 달');
  // The day of the new month takes focus, so the keyboard returns to the arrow for each press.
  for(let count=0;count<5;count++)await next.press(count%2?'Space':'Enter');
  await expect(calendar.getByRole('button',{name:'2027년 5월 15일',exact:true})).toBeFocused();
  await expect(heading(calendar)).toHaveText('2027년 5월');
  for(let count=0;count<3;count++)await (isMobile?previous.tap():previous.click());
  await expect(heading(calendar)).toHaveText('2027년 2월');
  await expect(calendar.locator('.idsDatePicker-day')).toHaveCount(28);
  await expect(calendar.getByRole('button',{name:'2027년 5월 1일',exact:true})).toHaveCount(0);
  await expect(input).toHaveValue('2026-12-15');
  await calendar.getByRole('button',{name:'2027년 2월 28일',exact:true}).click();
  await expect(input).toHaveValue('2027-02-28');
  await expect(calendar).toHaveCount(0);
});

test('the nearest motion setting and reduced motion decide the speed',all,async({page})=>{
  const speed=section(page).getByRole('group',{name:'달력 모션',exact:true});
  for(const [name,duration] of [['빠르게 · 60ms',60],['없음',0]]){
    await speed.getByRole('button',{name,exact:true}).click();
    const {calendar}=await open(page,pickers[0]);
    expect((await press(calendar,'다음 달')).duration).toBe(duration);
    await expect(heading(calendar)).toHaveText('2027년 1월');
    await expect(calendar.locator('.idsDatePicker-row').first()).toHaveCSS('opacity','1');
    await page.keyboard.press('Escape');
    await expect(calendar).toHaveCount(0);
  }
  await speed.getByRole('button',{name:'기본 · 120ms',exact:true}).click();
  await page.emulateMedia({reducedMotion:'reduce'});
  const {calendar}=await open(page,pickers[0]);
  expect(await press(calendar,'다음 달')).toMatchObject({moving:false,from:0,opacity:'1'});
  await expect(heading(calendar)).toHaveText('2027년 1월');
});
