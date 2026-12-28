const {test,expect}=require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');

// #80: the four project lists put searching first. Search keeps the Primary fill, new project uses the
// Primary soft tint, reset a neutral outline, and the DataGrid toggles use the common pressed tint and accent edge.
const sample='/index.html?layout=sidebar';
const lists=['전체 프로젝트','진행 중 프로젝트','검토 요청','완료된 프로젝트'];
const panel=page=>page.locator('.layout-workspace-panel:not([hidden])');
const look=locator=>locator.evaluate(element=>{
  const style=getComputedStyle(element);
  return {background:style.backgroundColor,color:style.color,shadow:style.boxShadow};
});
const settle=locator=>locator.evaluate(element=>Promise.all(element.getAnimations().map(animation=>animation.finished)));
// Computed colors are rgb() or, for color-mix() values, color(srgb ...).
const channels=value=>{
  const srgb=value.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)\)$/);
  if(srgb)return srgb.slice(1,4).map(Number);
  const rgb=value.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  if(!rgb)throw new Error(`Expected an opaque color: ${value}`);
  return rgb.slice(1,4).map(channel=>Number(channel)/255);
};
const luminance=value=>channels(value).map(channel=>channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4)
  .reduce((sum,channel,index)=>sum+channel*[0.2126,0.7152,0.0722][index],0);
const contrast=(a,b)=>{
  const [light,dark]=[luminance(a),luminance(b)].sort((x,y)=>y-x);
  return (light+0.05)/(dark+0.05);
};
// A violet brand scale stands in for an app's own accent color.
const customAccent=':root { --ids-color-brand-100: #f3edff; --ids-color-brand-200: #e4d7fe; --ids-color-brand-300: #b79cf2; --ids-color-brand-500: #6d28d9; --ids-color-brand-600: #5b21b6; --ids-color-brand-700: #4c1d95; --ids-color-brand-800: #3b1676; --ids-color-brand-900: #261050; }';

async function navigate(page,label){
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem',{name:label,exact:true}).click();
  await expect(panel(page).getByRole('heading',{level:1,name:label,exact:true})).toBeVisible();
}

test('the four project lists fill search, soften new project and keep Enter search and the create dialog',async({page})=>{
  await page.goto(sample);
  for(const title of lists){
    if(title!=='전체 프로젝트')await navigate(page,title);
    const search=panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true});
    const grid=panel(page).getByRole('group',{name:`${title} 목록`,exact:true});
    const submit=search.getByRole('button',{name:'검색',exact:true});
    const create=grid.locator('.layout-project-toolbar').getByRole('button',{name:'새 프로젝트',exact:true});
    const fill=await look(submit);
    expect(fill.background).not.toBe('rgba(0, 0, 0, 0)');
    expect(fill.shadow).toBe('none');
    await expectIcon(submit, 'search');
    const reset=search.getByRole('button',{name:'초기화',exact:true});
    const neutral=await look(reset),soft=await look(create);
    expect(neutral.background).toBe('rgba(0, 0, 0, 0)');
    expect(neutral.shadow).not.toBe('none');
    expect(soft.shadow).toBe('none');
    expect(soft.background).not.toBe(neutral.background);
    expect(soft.background).not.toBe(fill.background);
    await expect(create).toHaveText('새 프로젝트');
    await expectIcon(create, 'plus');
    const tools=await grid.locator('.layout-project-tools button').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('aria-label')||button.textContent.trim()));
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
  const create=grid.locator('.layout-project-toolbar').getByRole('button',{name:'새 프로젝트',exact:true});
  const search=panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true});
  const submit=search.getByRole('button',{name:'검색',exact:true});
  const reset=search.getByRole('button',{name:'초기화',exact:true});
  const filterToggle=grid.getByRole('button',{name:'컬럼 필터',exact:true});
  const densityToggle=grid.getByRole('button',{name:'촘촘한 행 간격',exact:true});
  const idleTool=grid.getByRole('button',{name:'CSV 내보내기',exact:true});

  // Row selection, column filters and compact rows are all on.
  await grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox').check();
  await expect(grid.locator('.layout-project-footer')).toContainText('1개 선택됨');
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
        const values={text:resolve('--ids-text'), selected:resolve('--ids-surface-selected'), edge:resolve('--ids-border-accent')};
        probe.remove();
        return values;
      });
      const label=`${accent} ${theme}`;

      const rest=await look(create);
      expect(rest.shadow,label).toBe('none');
      expect(contrast(rest.color,rest.background),label).toBeGreaterThanOrEqual(4.5);
      const neutral=await look(reset);
      expect(neutral.background,label).toBe('rgba(0, 0, 0, 0)');
      expect(neutral.color,label).toBe(tokens.text);
      expect(neutral.shadow,label).not.toBe('none');
      // Only Search has a solid primary fill. The accent edge distinguishes pressed tools.
      const fill=await look(submit);
      expect(fill.background,label).not.toBe(rest.background);
      for(const toggle of [filterToggle,densityToggle]){
        await expect(toggle).toHaveAttribute('aria-pressed','true');
        await settle(toggle);
        const active=await look(toggle);
        expect(active.background,label).toBe(tokens.selected);
        expect(active.background,label).not.toBe(fill.background);
        expect(active.shadow,label).toContain(tokens.edge);
        expect(contrast(tokens.edge,active.background),label).toBeGreaterThanOrEqual(3);
      }
      expect((await look(idleTool)).shadow,label).not.toBe('none');

      // Hover deepens the tint without reaching the fill of search.
      await create.hover();
      await expect.poll(async()=>(await look(create)).background).not.toBe(rest.background);
      await settle(create);
      const hovered=await look(create);
      expect(contrast(hovered.color,hovered.background),label).toBeGreaterThanOrEqual(4.5);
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

      // Keyboard focus adds a ring.
      await page.keyboard.press('Shift');
      await create.focus();
      await expect.poll(()=>create.evaluate(element=>element.matches(':focus-visible'))).toBe(true);
      const focused=await look(create);
      expect(focused.shadow,label).not.toBe('none');
      await create.evaluate(element=>element.blur());

      results[label]={rest,fill:fill.background};
    }
  }
  // The custom accent recolors the tint and the fill in both themes.
  for(const theme of ['light','dark']){
    expect(results[`custom ${theme}`].rest.background).not.toBe(results[`default ${theme}`].rest.background);
    expect(results[`custom ${theme}`].fill).not.toBe(results[`default ${theme}`].fill);
  }
});

test('project names lead their id and progress, and the filter edge stays subtle',async({page})=>{
  await page.goto(sample);
  const grid=panel(page).getByRole('group',{name:'전체 프로젝트 목록',exact:true});
  const row=grid.locator('tr[data-grid-row-id="PRJ-001"]');
  const filters=panel(page).locator('.layout-filter-panel');
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    await expect(row.locator('.layout-project-link-title')).toHaveCSS('font-weight','500');
    await expect(row.locator('.layout-project-link small')).toHaveCSS('font-weight','400');
    await expect(row.locator('.layout-project-link small')).toHaveCSS('font-size','12px');
    await expect(row.locator('.layout-progress-cell > span').last()).toHaveCSS('font-size','12px');
  }
  for(const theme of ['light','dark']){
    await page.evaluate(value=>window.IdenfluTheme.set(value),theme);
    const subtle=await page.evaluate(()=>{
      const probe=document.createElement('span');
      probe.style.color='var(--ids-border-subtle)';
      document.body.append(probe);
      const color=getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect(filters,theme).toHaveCSS('border-top-color',subtle);
  }
});

test('narrow project toolbars keep the tools on one line and hold the table still on selection',async({page})=>{
  const names=['새 프로젝트','컬럼 필터','촘촘한 행 간격','내보내기'];
  const hintText='행을 선택하면 수정하거나 삭제할 수 있습니다.';
  for(const width of [390,430,464]){
    await page.setViewportSize({width,height:844});
    await page.goto(sample);
    const grid=panel(page).getByRole('group',{name:'전체 프로젝트 목록',exact:true});
    const tools=names.map(name=>grid.locator('.layout-project-toolbar').getByRole('button',{name,exact:true}));
    const first=grid.locator('tbody tr[data-grid-row-id]').first();
    const hint=grid.getByText(hintText,{exact:true});
    await expect(first).toBeVisible();
    await expect(hint).toBeVisible();
    const place=async()=>({
      tools:await Promise.all(tools.map(async tool=>{
        const box=await tool.boundingBox();
        return box.y+box.height/2;
      })),
      row:(await first.boundingBox()).y,
    });
    const before=await place();
    const line=await hint.boundingBox();
    expect(Math.max(...before.tools)-Math.min(...before.tools),`${width}px tools share a line`).toBeLessThanOrEqual(1);

    await first.getByRole('checkbox').check();
    const selection=grid.locator('.layout-project-selection:not([aria-hidden])');
    await expect(selection.getByRole('button',{name:'선택 삭제',exact:true})).toBeVisible();
    await expect(hint).toHaveCount(0);
    // The selection actions take the hint's place, so nothing else moves.
    const box=await selection.boundingBox();
    expect([Math.round(box.y-line.y),Math.round(box.height-line.height)],`${width}px selection line`).toEqual([0,0]);
    const after=await place();
    expect(Math.abs(after.row-before.row),`${width}px first row stays in place`).toBeLessThanOrEqual(1);
    after.tools.forEach((middle,index)=>expect(Math.abs(middle-before.tools[index]),`${width}px ${names[index]}`).toBeLessThanOrEqual(1));
    // Both scopes have counts and formats under a single button.
    const trigger=tools[3];
    await expect(grid.getByRole('button',{name:/내보내기/})).toHaveCount(1);
    await trigger.click();
    const menu=grid.getByRole('menu',{name:'내보내기',exact:true});
    for(const name of ['검색 결과 전체 120건','선택한 행 1건']){
      await expect(menu.getByRole('group',{name,exact:true}).getByRole('menuitem')).toHaveText(['CSV','Excel']);
    }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    // They also come first in the keyboard order, before the tools below them.
    const clear=selection.getByRole('button',{name:'선택 해제',exact:true});
    await clear.focus();
    await page.keyboard.press('Tab');
    await expect(tools[0]).toBeFocused();
    await clear.press('Enter');
    await expect(hint).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);

    // Without rows there is nothing to select, so the hint and its line go away.
    await panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true}).getByRole('button',{name:'초기화',exact:true}).click();
    await expect(hint).toHaveCount(0);
  }
  // Wider toolbars already fit the tools on one line and add no line for the hint.
  for(const width of [465,600,1440]){
    await page.setViewportSize({width,height:844});
    await page.goto(sample);
    const grid=panel(page).getByRole('group',{name:'전체 프로젝트 목록',exact:true});
    await expect(grid.locator('tbody tr[data-grid-row-id]').first()).toBeVisible();
    await expect(grid.getByText(hintText,{exact:true})).toBeHidden();
    // The grid leaves the menu for separate buttons once it is wider than 600px.
    for(const [name,count] of [['내보내기',width>600?0:1],['CSV 내보내기',width>600?1:0],['Excel 내보내기',width>600?1:0]])
      await expect(grid.getByRole('button',{name,exact:true}),`${width}px ${name}`).toHaveCount(count);
    const create=await grid.getByRole('button',{name:'새 프로젝트',exact:true}).boundingBox();
    const bar=await grid.locator('.layout-project-tools').boundingBox();
    expect(bar.height-create.height,`${width}px one line`).toBeLessThanOrEqual(1);
  }
});
