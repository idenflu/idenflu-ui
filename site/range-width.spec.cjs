const {test,expect}=require('@playwright/test');

for(const [picker,labels] of [['date-picker',['조회 기간','계약 기간']],['datetime-picker',['점검 기간','행사 기간']]]) {
  test(picker+' exposes both endpoints on narrow panels and enlarged screens',{tag:['@mobile','@theme']},async({page})=>{
    await page.goto('/index.html#/components/'+picker);
    const groups=[];
    for(const suffix of ['기본','채움']) for(const label of labels) {
      const group=page.getByRole('group',{name:label+' · '+suffix,exact:true});
      await expect(group).toBeVisible();
      groups.push(group);
    }
    for(const enlarged of [false,true]){
      if(enlarged)await page.evaluate(()=>window.IdenfluPreferences.set({fontSize:18,spacing:150,controlHeight:48,lineHeight:32}));
      for(const [index,group] of groups.entries()){
        await group.evaluate(e=>{e.parentElement.style.maxWidth='272px'});
        const inputs=group.getByRole('textbox');
        await expect(inputs).toHaveCount(2);
        await expect(inputs.first()).toHaveAccessibleName(/시작/);
        await expect(inputs.last()).toHaveAccessibleName(/종료/);
        await expect.poll(()=>inputs.evaluateAll(nodes=>nodes.every(e=>e.value && e.scrollWidth<=e.clientWidth))).toBe(true);
        const button=group.locator('.idsField-action');
        if(index%2){
          await expect(button).toBeDisabled();
          await expect(button).toBeHidden();
          // Hide the icon, but keep the last column so both dates still align.
          await expect(button).toHaveCSS('visibility','hidden');
          await expect(group.getByRole('button')).toHaveCount(0);
          const widths=group=>group.getByRole('textbox').evaluateAll(inputs=>inputs.map(i=>i.clientWidth));
          expect(await widths(group)).toEqual(await widths(groups[index-1]));
        }else{
          await expect(button).toBeVisible();
          await expect(button).toBeEnabled();
        }
        await inputs.first().focus();
        await page.keyboard.press('Tab');
        await expect(inputs.last()).toBeFocused();
        if(index%2===0){
          await page.keyboard.press('Tab');
          await expect(button).toBeFocused();
        }
      }
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
