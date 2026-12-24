const {test,expect}=require('@playwright/test');
const {auditAxe}=require('../tests/axe.cjs');
const url='/index.html#/components/select';
function section(page,title) { return page.locator('.idenflu-ui-section').filter({has:page.getByRole('heading',{name:title,exact:true})}); }
async function size(control) {return control.evaluate(node=>({width:node.getBoundingClientRect().width,height:node.getBoundingClientRect().height}));}
async function noOverflow(control) {
  await expect.poll(()=>control.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
}

test('custom options expose visible names and fit the popup while open', {tag:['@mobile','@theme']}, async({page})=>{
  await page.goto(url+'?section=select-custom-option-title');
  const fields=page.locator('#select-custom-option .idsSelect-field');
  await expect(fields).toHaveCount(4);
  await page.evaluate(()=>document.fonts.ready);
  // The route-wide audit runs with these popups closed.
  for(const field of await fields.all()) {
    const combo=field.getByRole('combobox');
    await combo.click();
    const list=field.getByRole('listbox');
    await expect(list).toBeVisible();
    await noOverflow(list);
    await page.evaluate(()=>Promise.allSettled(document.getAnimations()
      .filter(animation=>animation instanceof CSSTransition).map(animation=>animation.finished)));
    const result=await auditAxe(page,{include:'#select-custom-option'});
    expect(result.unexpected).toEqual([]);
    expect(result.incomplete).toEqual([]);
    await combo.press('Escape');
  }
});

test('Select options use distinct selected, active, hovered and pressed backgrounds', {tag:['@mobile','@theme']}, async({page, isMobile})=>{
  await page.goto(url);
  const trigger = section(page,'기본 선택').getByRole('combobox',{name:/^담당 팀:/});
  await trigger.press('ArrowDown');
  const list = page.getByRole('listbox',{name:'담당 팀',exact:true});
  const colors = await list.evaluate(element => {
    const probe = document.createElement('span');
    element.appendChild(probe);
    const styles = getComputedStyle(probe);
    const tokens = ['selected', 'selected-hover', 'hover', 'pressed'];
    const resolved = Object.fromEntries(tokens.map(token => {
      probe.style.backgroundColor = `var(--ids-surface-${token})`;
      return [token, styles.backgroundColor];
    }));
    probe.remove();
    return resolved;
  });
  expect(new Set(Object.values(colors)).size).toBe(4);
  const selected = list.getByRole('option',{name:'디자인',exact:true});
  const next = list.getByRole('option',{name:'개발',exact:true});
  const disabled = list.getByRole('option',{name:'운영',exact:true});
  await expect(selected).toHaveAttribute('data-active','true');
  await expect(selected).toHaveCSS('background-color', colors['selected-hover']);
  await trigger.press('ArrowDown');
  await expect(next).toHaveAttribute('data-active','true');
  await expect(next).toHaveCSS('background-color', colors.pressed);
  await expect(selected).toHaveCSS('background-color', colors.selected);

  if (!isMobile) {
    await next.hover();
    await expect(next).toHaveCSS('background-color', colors.hover);
    await disabled.hover();
    await expect(disabled).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(next).toHaveAttribute('data-active','true');
    // #50: a hovered selected option keeps the selected hover tone instead of the neutral hover.
    await selected.hover();
    await expect(selected).toHaveCSS('background-color', colors['selected-hover']);
    await page.mouse.move(0, 0);
  }
  await trigger.press('Escape');

  const multiTrigger = section(page,'복수 선택').getByRole('combobox',{name:/^검색 없는 복수 선택:/});
  await multiTrigger.press('ArrowDown');
  const multiList = page.getByRole('listbox',{name:'검색 없는 복수 선택',exact:true});
  const multiSelected = multiList.getByRole('option',{name:'디자인',exact:true});
  await expect(multiSelected).toHaveAttribute('aria-selected','true');
  await expect(multiSelected).toHaveAttribute('data-active','true');
  await expect(multiSelected).toHaveCSS('background-color', colors['selected-hover']);
  if (!isMobile) {
    await multiSelected.hover();
    await expect(multiSelected).toHaveCSS('background-color', colors['selected-hover']);
    // #50: pressing a selected option stays in the selected hover tone; an unselected option uses the pressed tone.
    await page.mouse.down();
    await expect(multiSelected).toHaveCSS('background-color', colors['selected-hover']);
    await page.mouse.up();
    await expect(multiSelected).toHaveAttribute('aria-selected','false');
    const multiNext = multiList.getByRole('option',{name:'개발',exact:true});
    await expect(multiNext).toHaveAttribute('aria-selected','false');
    await multiNext.hover();
    await expect(multiNext).toHaveCSS('background-color', colors.hover);
    await page.mouse.down();
    await expect(multiNext).toHaveCSS('background-color', colors.pressed);
    await page.mouse.up();
    await expect(multiNext).toHaveAttribute('aria-selected','true');
  }
});

test('selection indicators precede the option text in both modes', {tag:['@mobile','@theme']}, async({page})=>{
  await page.goto(url);
  const trigger=section(page,'기본 선택').getByRole('combobox',{name:/^담당 팀:/});
  await trigger.focus();
  await trigger.press('ArrowDown');
  const list=page.getByRole('listbox',{name:'담당 팀',exact:true});
  const selected=list.getByRole('option',{name:'디자인',exact:true});
  const unselected=list.getByRole('option',{name:'개발',exact:true});
  const disabled=list.getByRole('option',{name:'운영',exact:true});
  await expect(selected.locator('.idsSelect-optionCheck')).toBeVisible();
  await expect(unselected.locator('.idsSelect-optionCheck')).toBeHidden();
  await expect(disabled.locator('.idsSelect-optionCheck')).toBeHidden();
  await expect(list.locator('input[type="checkbox"]')).toHaveCount(0);
  const mark=await selected.locator('.idsSelect-optionCheck').boundingBox();
  const label=await selected.locator('.idsSelect-optionLabel').boundingBox();
  expect(mark.x+mark.width).toBeLessThan(label.x);
  expect(label.x).toBe((await unselected.locator('.idsSelect-optionLabel').boundingBox()).x);
  await noOverflow(list);
  await trigger.press('End');
  await trigger.press('Enter');
  await expect(trigger).toHaveAccessibleName('담당 팀: 마케팅');
  await expect(trigger).toBeFocused();

  await page.getByRole('combobox',{name:/^담당 팀 · 설명:/}).click();
  const boxList=page.getByRole('listbox',{name:'담당 팀 · 설명',exact:true});
  const checked=boxList.getByRole('option',{selected:true});
  const unchecked=boxList.getByRole('option',{name:/^브랜드 디자인/});
  const unavailable=boxList.getByRole('option',{name:/^운영/});
  await expect(checked.locator('input[type="checkbox"]')).toBeChecked();
  await expect(unchecked.locator('input[type="checkbox"]')).not.toBeChecked();
  await expect(unavailable.locator('input[type="checkbox"]')).toBeDisabled();
  await expect(boxList.getByRole('checkbox')).toHaveCount(0);
  const box=await checked.locator('.idsSelection-indicator').boundingBox();
  const boxLabel=await checked.locator('.idsSelect-optionLabel').boundingBox();
  expect(box.x+box.width).toBeLessThan(boxLabel.x);
  await noOverflow(boxList);
});

test('ten selected items keep plain and inline field dimensions and all options remain editable',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const plain=section(page,'복수 선택'),inline=section(page,'태그형 복수 선택');
  const controls=[...await plain.locator('.idsSelect-trigger').all(),...await inline.locator('.idsSelect-inlineControl').all()];
  const initial=await Promise.all(controls.map(size));
  await plain.getByRole('button',{name:'복수 선택 10개 모두 선택',exact:true}).click();
  await inline.getByRole('button',{name:'태그형 복수 선택 10개 모두 선택',exact:true}).click();
  for(let i=0;i<controls.length;i++) {
    expect(await size(controls[i])).toEqual(initial[i]);
    await noOverflow(controls[i]);
  }
  for(const label of ['참여 팀','검색 없는 태그 선택']) {
    const trigger=inline.getByRole('combobox',{name:new RegExp(`^${label}:`)});
    const root=trigger.locator('../..'),control=trigger.locator('..');
    const tags=control.locator('.idsSelect-tags');
    const more=tags.getByRole('button',{name:/더 보기$/});
    await expect(more).toBeVisible();
    const count=await tags.locator('.idsSelect-tag').count();
    expect(count).toBeLessThan(10);
    await expect(more).toHaveText(`+${10-count}개`);
    expect(await root.locator('select').evaluate(node=>node.selectedOptions.length)).toBe(10);
    await noOverflow(tags);
    await more.click();
    const list=root.locator('.idsSelect-options');
    await expect(list.getByRole('option')).toHaveCount(10);
    await expect(list.locator('[aria-selected="true"]')).toHaveCount(10);
    await list.getByRole('option',{name:'고객 지원',exact:true}).click();
    await trigger.press('Escape');
    expect(await root.locator('select').evaluate(node=>node.selectedOptions.length)).toBe(9);
    await expect(trigger).not.toHaveAttribute('aria-label',/고객 지원/);
    await noOverflow(control);
  }
  await inline.getByRole('button',{name:'태그형 복수 선택 초기화',exact:true}).click();
  await expect(inline.locator('button.idsSelect-more')).toHaveCount(0);
  for(let i=2;i<controls.length;i++) expect(await size(controls[i])).toEqual(initial[i]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('responsive tags refit after resizing and move focus away from a tag that becomes hidden',{tag:['@mobile','@theme']},async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto(url);
  const inline=section(page,'태그형 복수 선택');
  await inline.getByRole('button',{name:'태그형 복수 선택 10개 모두 선택',exact:true}).click();
  const trigger=inline.getByRole('combobox',{name:/^참여 팀:/});
  const control=trigger.locator('..'),tags=control.locator('.idsSelect-tags');
  await expect(tags.locator('button.idsSelect-more')).toBeVisible();
  const wideCount=await tags.locator('.idsSelect-tag').count();
  const rendered=tags.locator('.idsSelect-tag').first();
  const metric=tags.locator('[data-tag-metric]').first();
  await expect(rendered).toHaveCSS('display','flex');
  await expect(metric).toHaveCSS('display','flex');
  expect((await rendered.boundingBox()).width).toBeCloseTo((await metric.boundingBox()).width);
  const original=await size(control);
  await tags.locator('.idsSelect-tag .idsChip-remove').last().focus();
  await page.setViewportSize({width:320,height:740});
  await expect.poll(()=>tags.locator('.idsSelect-tag').count()).toBeLessThan(wideCount);
  await expect(trigger).toBeFocused();
  expect((await size(control)).height).toBe(original.height);
  await noOverflow(tags);
  await page.setViewportSize({width:1280,height:900});
  await expect.poll(()=>tags.locator('.idsSelect-tag').count()).toBe(wideCount);
  expect(await size(control)).toEqual(original);
});

test('tag summary follows size tokens and larger type without a scrollbar',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(url);
  const inline=section(page,'태그형 복수 선택');
  const trigger=inline.getByRole('combobox',{name:/^참여 팀:/});
  const root=trigger.locator('../..'),control=trigger.locator('..');
  await inline.getByRole('button',{name:'태그형 복수 선택 10개 모두 선택',exact:true}).click();
  for(const token of ['sm','md','lg']) {
    await root.evaluate((node,value)=>node.setAttribute('data-size',value),token);
    const reference=page.getByRole('combobox',{name:new RegExp(`^${token.toUpperCase()} 선택:`)});
    await expect.poll(async()=>Math.abs((await size(control)).height-(await size(reference)).height)).toBeLessThan(1);
    await noOverflow(control.locator('.idsSelect-tags'));
    const chips=control.locator('.idsSelect-tag');
    await expect(control.locator('button.idsSelect-more')).toHaveText(`+${10-await chips.count()}개`);
  }
  await page.evaluate(()=>window.IdenfluPreferences.set({fontSize:18,controlHeight:48,spacing:150}));
  const reference=page.getByRole('combobox',{name:/^LG 선택:/});
  await expect.poll(async()=>Math.abs((await size(control)).height-(await size(reference)).height)).toBeLessThan(1);
  await noOverflow(control.locator('.idsSelect-tags'));
});

test('fill comparison fields stay inside their columns with the largest preferences and fallback fonts',{tag:['@mobile','@mobile-only']},async({page})=>{
  // CI machines can fall back to wider system fonts; abort web fonts so the widest case is checked everywhere.
  await page.route(/\.woff2?(?:$|[?#])/,route=>route.abort());
  await page.setViewportSize({width:320,height:740});
  await page.goto(url);
  await page.waitForFunction(()=>Boolean(window.IdenfluPreferences));
  await page.evaluate(()=>window.IdenfluPreferences.set({fontSize:18,lineHeight:32,spacing:150,controlHeight:48,radius:12}));
  const columns=page.locator('#select-variant .site-field-grid > *');
  await expect(columns).toHaveCount(2);
  // Compare each field with its own column: a field can widen an auto column while still fitting the viewport margin.
  await expect.poll(()=>columns.evaluateAll(nodes=>nodes.flatMap(column=>{
    const bounds=column.getBoundingClientRect();
    return [...column.children].filter(child=>{
      const box=child.getBoundingClientRect();
      return box.left<bounds.left-0.5||box.right>bounds.right+0.5;
    }).map(child=>`${(child.querySelector(':scope > label')??child).textContent} ${Math.round(child.getBoundingClientRect().width)}/${Math.round(bounds.width)}`);
  }))).toEqual([]);
  // Inline tags fit by summarizing the remaining values, so every visible tag stays inside the tag area.
  for(const suffix of ['기본','채움']) {
    const tags=page.getByRole('combobox',{name:new RegExp(`^협업 팀 · ${suffix}:`)}).locator('..').locator('.idsSelect-tags');
    await expect.poll(()=>tags.evaluate(node=>{
      const bounds=node.getBoundingClientRect();
      const shown=[...node.children].filter(child=>!child.classList.contains('idsSelect-metrics'));
      const more=Number(node.querySelector(':scope > .idsSelect-more')?.textContent.match(/\d+/)?.[0]??0);
      return {inside:shown.every(child=>child.getBoundingClientRect().right<=bounds.right+0.5),total:node.querySelectorAll(':scope > .idsSelect-tag').length+more};
    }),`협업 팀 · ${suffix}`).toEqual({inside:true,total:2});
  }
});
