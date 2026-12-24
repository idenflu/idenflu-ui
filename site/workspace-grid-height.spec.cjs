const {test,expect}=require('@playwright/test');

// Issue #57: short or zoomed tabs must still show whole project rows and reach every row.
const sample='/index.html?layout=sidebar#/projects';
const panel=page=>page.locator('.layout-workspace-panel:not([hidden])');
const largest={fontSize:18,lineHeight:32,spacing:150,controlHeight:48};

async function openProjects(page,{width,height},preferences){
  await page.setViewportSize({width,height});
  await page.goto(sample);
  await page.waitForFunction(()=>Boolean(window.IdenfluPreferences));
  if(preferences)await page.evaluate(value=>window.IdenfluPreferences.set(value),preferences);
  const grid=panel(page).getByRole('group',{name:'전체 프로젝트 목록',exact:true});
  await expect(grid.locator('tr[data-grid-row-id]').first()).toBeVisible();
  return grid;
}

// Row area below the sticky header, the first row's height and the document scroll state.
function rowArea(grid){
  return grid.evaluate(element=>{
    const scroll=element.querySelector('.layout-project-scroll');
    const header=scroll.querySelector('thead').getBoundingClientRect().height;
    const row=scroll.querySelector('tbody tr[data-grid-row-id]');
    return {
      client:scroll.clientHeight,
      below:scroll.clientHeight-header,
      row:row?row.getBoundingClientRect().height:0,
      pageFits:document.documentElement.scrollHeight<=window.innerHeight+1,
    };
  });
}

// Brings a row into view and checks that it is whole below the header and that its project
// button and checkbox cell receive pointer input instead of the header or a floating control.
async function expectRowUsable(row,label){
  const link=row.locator('.layout-project-link');
  await link.scrollIntoViewIfNeeded();
  await expect.poll(()=>row.evaluate(element=>{
    const scroll=element.closest('.layout-project-scroll');
    const frame=scroll.getBoundingClientRect(),header=scroll.querySelector('thead tr:last-child > :is(th,td)').getBoundingClientRect();
    const box=element.getBoundingClientRect();
    const top=Math.max(header.bottom,frame.top+scroll.clientTop),bottom=frame.top+scroll.clientTop+scroll.clientHeight;
    const hit=target=>{
      const rect=target.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      return x>=0&&y>=0&&x<=window.innerWidth&&y<=window.innerHeight&&target.contains(document.elementFromPoint(x,y));
    };
    return {
      whole:box.height>0&&box.top>=top-1&&box.bottom<=bottom+1,
      name:hit(element.querySelector('.layout-project-link')),
      select:hit(element.querySelector('.layout-project-row > td:has(input[type="checkbox"])')),
    };
  }),label).toEqual({whole:true,name:true,select:true});
}

async function expectAllRowsReachable(grid,label){
  const rows=grid.locator('tr[data-grid-row-id]');
  await expectRowUsable(rows.first(),`${label} first row`);
  const scroll=grid.locator('.layout-project-scroll');
  await scroll.evaluate(element=>{element.scrollTop=element.scrollHeight;});
  await expect.poll(()=>scroll.evaluate(element=>element.scrollTop+element.clientHeight>=element.scrollHeight-1),`${label} scrolls to the end`).toBe(true);
  await expectRowUsable(rows.last(),`${label} last row`);
  await scroll.evaluate(element=>{element.scrollTop=0;});
}

async function expectOpens(page,grid,open){
  const dialog=page.getByRole('dialog',{name:'프로젝트 상세',exact:true});
  const link=grid.locator('tr[data-grid-row-id]').first().locator('.layout-project-link');
  await link.scrollIntoViewIfNeeded();
  await open(link);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

test('a short tab keeps whole project rows and opens them by touch and keyboard',{tag:['@mobile','@mobile-only']},async({page})=>{
  const grid=await openProjects(page,{width:320,height:568});
  const area=await rowArea(grid);
  expect(area.client,'the row viewport keeps its height').toBeGreaterThan(0);
  expect(area.below,'the first row fits below the header').toBeGreaterThanOrEqual(area.row);
  expect(area.pageFits,'the document itself does not scroll').toBe(true);
  await expectAllRowsReachable(grid,'320×568');
  await expectOpens(page,grid,link=>link.tap());
  await expectOpens(page,grid,async link=>{ await link.focus(); await link.press('Enter'); });
});

test('selection and the column filter row keep the first row whole and the search criteria',{tag:['@mobile','@mobile-only']},async({page})=>{
  const grid=await openProjects(page,{width:320,height:740});
  const search=panel(page).getByRole('search',{name:'프로젝트 필터 검색',exact:true});
  const keyword=search.getByRole('searchbox',{name:'프로젝트명 / ID',exact:true});
  await keyword.fill('PRJ');
  await search.getByRole('combobox',{name:'담당 팀: 전체 팀',exact:true}).click();
  await page.getByRole('option',{name:'플랫폼 개발',exact:true}).click();
  await search.getByRole('button',{name:'검색',exact:true}).click();
  await expect.poll(()=>grid.locator('tr[data-grid-row-id]').evaluateAll(rows=>rows.length>1&&rows.every(row=>row.children[3]?.textContent==='플랫폼 개발')),{timeout:10000}).toBe(true);
  const first=grid.locator('tr[data-grid-row-id]').first();
  const id=await first.getAttribute('data-grid-row-id');
  await first.getByRole('checkbox').check();
  await expect(grid.locator('.layout-project-footer')).toContainText('1개 선택됨');
  const toggle=grid.getByRole('button',{name:'컬럼 필터',exact:true});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await expect(grid.locator('.layout-project-table thead tr:has(td)')).toHaveCount(1);
  const area=await rowArea(grid);
  expect(area.below,'the first row fits below the header and filter row').toBeGreaterThanOrEqual(area.row);
  expect(area.pageFits).toBe(true);
  await expect(grid.locator('.layout-project-footer')).toContainText('1개 선택됨');
  await expect(grid.locator(`tr[data-grid-row-id="${id}"]`).getByRole('checkbox')).toBeChecked();
  await expect(keyword).toHaveValue('PRJ');
  await expect(search.getByRole('combobox',{name:'담당 팀: 플랫폼 개발',exact:true})).toBeVisible();
  await expectAllRowsReachable(grid,'320×740 with filters');
  await expectOpens(page,grid,link=>link.tap());
  await expectOpens(page,grid,async link=>{ await link.focus(); await link.press('Enter'); });
});

test('the largest screen settings keep the row viewport and every row reachable',{tag:['@mobile','@mobile-only']},async({page})=>{
  const grid=await openProjects(page,{width:390,height:844},largest);
  expect(await page.evaluate(()=>window.IdenfluPreferences.get())).toMatchObject(largest);
  const area=await rowArea(grid);
  expect(area.client).toBeGreaterThan(0);
  expect(area.below,'the first row fits below the header').toBeGreaterThanOrEqual(area.row);
  expect(area.pageFits).toBe(true);
  await expectAllRowsReachable(grid,'390×844 largest');
  await expectOpens(page,grid,link=>link.tap());
});

test('wide screens keep the header and footer fixed around the scrolling rows',async({page,isMobile})=>{
  test.skip(isMobile);
  const grid=await openProjects(page,{width:1440,height:1000});
  const tab=panel(page);
  const scroll=grid.locator('.layout-project-scroll');
  const before=await grid.evaluate(element=>({
    header:element.querySelector('thead th').getBoundingClientRect().top,
    footer:element.querySelector('.layout-project-footer').getBoundingClientRect().top,
  }));
  await scroll.evaluate(element=>{element.scrollTop=(element.scrollHeight-element.clientHeight)/2;});
  await expect.poll(()=>scroll.evaluate(element=>element.scrollTop)).toBeGreaterThan(0);
  const after=await grid.evaluate(element=>{
    const panelBox=element.closest('.layout-workspace-panel').getBoundingClientRect();
    const footer=element.querySelector('.layout-project-footer').getBoundingClientRect();
    return {header:element.querySelector('thead th').getBoundingClientRect().top,footer:footer.top,footerInside:footer.bottom<=panelBox.bottom+1};
  });
  expect(Math.abs(after.header-before.header),'the sticky header stays in place').toBeLessThanOrEqual(1);
  expect(Math.abs(after.footer-before.footer),'the footer stays in place').toBeLessThanOrEqual(1);
  expect(after.footerInside).toBe(true);
  expect(await tab.evaluate(element=>({fits:element.scrollHeight<=element.clientHeight+1,top:element.scrollTop}))).toEqual({fits:true,top:0});
  // A row in the middle of the list is painted below the header and opens on click.
  const middle=grid.locator('tr[data-grid-row-id]').nth(60);
  await expectRowUsable(middle,'middle row');
  await middle.locator('.layout-project-link').click();
  await expect(page.getByRole('dialog',{name:'프로젝트 상세',exact:true})).toBeVisible();
});
