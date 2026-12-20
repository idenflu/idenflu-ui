const {test,expect}=require('@playwright/test');

// #80: the four project lists put searching first. Search keeps the Primary fill, new project uses the
// Primary outline, and the DataGrid toggles keep their #20 look (neutral outline off, Primary fill on).
const sample='/index.html?layout=sidebar';
const lists=['전체 프로젝트','진행 중 프로젝트','검토 요청','완료된 프로젝트'];
const panel=page=>page.locator('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');
const look=locator=>locator.evaluate(element=>{
  const style=getComputedStyle(element);
  return {background:style.backgroundColor,color:style.color,shadow:style.boxShadow};
});
const settle=locator=>locator.evaluate(element=>Promise.all(element.getAnimations().map(animation=>animation.finished)));
// A violet brand scale stands in for an app's own accent color.
const customAccent=':root { --color-brand-100: #f3edff; --color-brand-200: #e4d7fe; --color-brand-300: #b79cf2; --color-brand-500: #6d28d9; --color-brand-600: #5b21b6; --color-brand-700: #4c1d95; --color-brand-800: #3b1676; --color-brand-900: #261050; }';

async function navigate(page,label){
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem',{name:label,exact:true}).click();
  await expect(panel(page).getByRole('heading',{level:1,name:label,exact:true})).toBeVisible();
}

test('the four project lists fill search, outline new project and keep Enter search and the create dialog',async({page})=>{
  await page.goto(sample);
  for(const title of lists){
    if(title!=='전체 프로젝트')await navigate(page,title);
    const search=panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true});
    const grid=panel(page).getByRole('group',{name:`${title} 목록`,exact:true});
    const submit=search.getByRole('button',{name:'검색',exact:true});
    const create=grid.locator('.idsDataGrid-toolbar').getByRole('button',{name:'새 프로젝트',exact:true});
    await expect(submit).toHaveClass(/\bidsButton-default\b/);
    await expect(submit).toHaveClass(/\bidsButton-primary\b/);
    await expect(submit.locator('.icon-search')).toHaveCount(1);
    await expect(create).toHaveClass(/\bidsButton-outline\b/);
    await expect(create).toHaveClass(/\bidsButton-primary\b/);
    await expect(create).toHaveText('새 프로젝트');
    await expect(create.locator('.icon-plus')).toHaveCount(1);
    const tools=await grid.locator('.idsDataGrid-tools button').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')||button.textContent.trim()));
    expect(tools.slice(0,5)).toEqual(['새 프로젝트','컬럼 필터','촘촘한 행 간격','CSV 내보내기','Excel 내보내기']);

    // Enter in the keyword field submits the same search.
    const rows=grid.locator('tbody tr[data-grid-row-id]');
    const id=await rows.first().getAttribute('data-grid-row-id');
    const keyword=search.getByRole('searchbox',{name:'프로젝트명 / ID',exact:true});
    await keyword.fill(id);
    await expect(submit).toBeEnabled();
    await keyword.press('Enter');
    await expect(submit).toBeEnabled();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute('data-grid-row-id',id);

    // The create dialog opens by pointer and keyboard and returns focus to the button when it closes.
    const creation=page.getByRole('dialog',{name:'새 프로젝트',exact:true});
    await create.click();
    await expect(creation).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(creation).toBeHidden();
    await expect(create).toBeFocused();
    await create.press('Enter');
    await expect(creation).toBeVisible();
    await creation.getByRole('button',{name:'취소',exact:true}).click();
    await expect(creation).toBeHidden();
    await expect(create).toBeFocused();
  }
});

test('new project states stay apart from the active grid toggles in light, dark and a custom accent',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(sample);
  const grid=panel(page).getByRole('group',{name:'전체 프로젝트 목록',exact:true});
  const create=grid.locator('.idsDataGrid-toolbar').getByRole('button',{name:'새 프로젝트',exact:true});
  const submit=panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true}).getByRole('button',{name:'검색',exact:true});
  const filterToggle=grid.getByRole('button',{name:'컬럼 필터',exact:true});
  const densityToggle=grid.getByRole('button',{name:'촘촘한 행 간격',exact:true});
  const idleTool=grid.getByRole('button',{name:'CSV 내보내기',exact:true});

  // Row selection, column filters and compact rows are all on.
  await grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox').check();
  await expect(grid.locator('.idsDataGrid-selectionCount')).toContainText('1개 선택됨');
  if(await filterToggle.getAttribute('aria-pressed')==='false')await filterToggle.click();
  await expect(filterToggle).toHaveAttribute('aria-pressed','true');
  await expect(densityToggle).toHaveAttribute('aria-pressed','true');

  const results={};
  for(const accent of ['default','custom']){
    if(accent==='custom')await page.addStyleTag({content:customAccent});
    for(const theme of ['light','dark']){
      await page.evaluate(value=>window.IdenfluTheme.set(value),theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
      await page.mouse.move(0,0);
      await page.evaluate(()=>document.activeElement?.blur());
      const tokens=await page.evaluate(()=>{
        const probe=document.createElement('span');
        document.body.append(probe);
        const resolve=token=>{probe.style.color=`var(${token})`;return getComputedStyle(probe).color;};
        const values={primary:resolve('--primary'),border:resolve('--border-accent')};
        probe.remove();
        return values;
      });
      const label=`${accent} ${theme}`;

      const rest=await look(create);
      expect(rest.background,label).toBe('rgba(0, 0, 0, 0)');
      expect(rest.color,label).toBe(tokens.primary);
      expect(rest.shadow,label).toBe(`${tokens.border} 0px 0px 0px 1px inset`);
      // Search and the pressed toggles share the Primary fill; idle tools keep a neutral outline.
      const fill=await look(submit);
      expect(fill.background,label).not.toBe(rest.background);
      for(const toggle of [filterToggle,densityToggle]){
        await expect(toggle).toHaveClass(/\bidsButton-default\b/);
        await expect(toggle).toHaveClass(/\bidsButton-primary\b/);
        expect((await look(toggle)).background,label).toBe(fill.background);
      }
      expect((await look(idleTool)).shadow,label).not.toBe(rest.shadow);

      // Hover adds a tint of the outline's own color and keeps its label and border.
      await create.hover();
      await expect.poll(async()=>(await look(create)).background).not.toBe(rest.background);
      await settle(create);
      const hovered=await look(create);
      expect([hovered.color,hovered.shadow],label).toEqual([rest.color,rest.shadow]);
      expect(hovered.background,label).not.toBe(fill.background);

      // Pressing deepens the tint. Releasing elsewhere keeps the create dialog closed.
      await page.mouse.down();
      await expect.poll(async()=>(await look(create)).background).not.toBe(hovered.background);
      await settle(create);
      const pressed=await look(create);
      expect(pressed.background,label).not.toBe(rest.background);
      await page.mouse.move(0,0);
      await page.mouse.up();
      await expect(page.locator('dialog[open]')).toHaveCount(0);
      await create.evaluate(element=>element.blur());

      // Keyboard focus adds a ring around the outline.
      await page.keyboard.press('Shift');
      await create.focus();
      await expect.poll(()=>create.evaluate(element=>element.matches(':focus-visible'))).toBe(true);
      const focused=await look(create);
      expect(focused.shadow,label).not.toBe(rest.shadow);
      expect(focused.shadow,label).not.toBe('none');
      await create.evaluate(element=>element.blur());

      results[label]={rest,fill:fill.background};
    }
  }
  // The custom accent recolors the outline and the fill in both themes.
  for(const theme of ['light','dark']){
    expect(results[`custom ${theme}`].rest.shadow).not.toBe(results[`default ${theme}`].rest.shadow);
    expect(results[`custom ${theme}`].fill).not.toBe(results[`default ${theme}`].fill);
  }
});
