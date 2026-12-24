const {test,expect}=require('@playwright/test');

const overview='/index.html#/patterns/layout';
const layouts=[
  {value:'top-menu',title:'상단 메뉴형',width:1440},
  {value:'top-side',title:'상단·좌측 혼합형',width:1224},
  {value:'icon-rail',title:'아이콘 레일형',width:1364},
  {value:'full-menu',title:'전체 메뉴형',width:1440},
];
const sample=(layout,hash='')=>`/index.html?layout=${layout}${hash}`;
const panel=page=>page.locator('.layout-workspace-panel:not([hidden])');
const heading=(page,name)=>panel(page).getByRole('heading',{level:1,name,exact:true});
const content=page=>page.locator('.layout-workspace-content');
const tabs=page=>page.getByRole('tablist',{name:'열린 업무 화면',exact:true});
const drawer=page=>page.getByRole('dialog',{name:'워크스페이스 메뉴',exact:true});
const trigger=(page,layout)=>layout==='full-menu'
  ?page.getByRole('button',{name:'전체 메뉴',exact:true})
  :page.getByRole('navigation',{name:'주 메뉴',exact:true}).getByRole('button',{name:'프로젝트',exact:true});
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

/** Opens a page of the project menu the way each layout offers it; narrow screens use the shared Drawer. */
async function openProjectPage(page,layout,name,isMobile){
  if(isMobile){
    await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
    await drawer(page).getByRole('treeitem',{name,exact:true}).click();
    await expect(drawer(page)).toBeHidden();
  }else{
    if(layout!=='top-side')await trigger(page,layout).click();
    await page.getByRole('link',{name,exact:true}).click();
  }
  await expect(heading(page,name)).toBeVisible();
}
async function expectCurrentPage(page,layout,name,isMobile){
  if(isMobile){
    await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
    await expect(drawer(page).locator('.layout-tree-item[aria-current="true"]')).toHaveText(name);
    await page.keyboard.press('Escape');
    await expect(drawer(page)).toBeHidden();
    return;
  }
  if(layout!=='top-side')await trigger(page,layout).click();
  await expect(page.locator('.layout-nav-link[aria-current="page"]')).toHaveText(name);
  if(layout!=='top-side')await page.keyboard.press('Escape');
}
async function searchMobile(page){
  await panel(page).getByRole('searchbox',{name:'프로젝트명 / ID',exact:true}).fill('모바일');
  await panel(page).getByRole('button',{name:'검색',exact:true}).click();
  await expect(panel(page).locator('.layout-filter-panel')).toContainText('모바일',{timeout:10000});
  await expect(panel(page).getByRole('button',{name:'검색',exact:true})).toBeEnabled();
}

test('Layout compares five types and opens each new sample without work tabs',async({page})=>{
  await page.goto(overview);
  await expect(page.locator('#layout-comparison tbody tr')).toHaveCount(5);
  for(const {value,title} of layouts){
    const link=page.getByRole('link',{name:`샘플 화면 열기, ${title} 레이아웃 (새 탭)`,exact:true});
    const opening=page.waitForEvent('popup');
    await link.click();
    const opened=await opening;
    await expect(opened).toHaveURL(new RegExp(`\\?layout=${value}$`));
    await expect(heading(opened,'전체 프로젝트')).toBeVisible();
    await expect(tabs(opened)).toHaveCount(0);
    await expect(opened.getByRole('switch',{name:'작업 탭',exact:true})).not.toBeChecked();
    await opened.close();
  }
});

for(const {value,width} of layouts){
  test(`${value}: a searched list survives its detail through the list button, Back and Forward`,{tag:'@mobile'},async({page,isMobile})=>{
    await page.goto(sample(value));
    await openProjectPage(page,value,'검토 요청',isMobile);
    await searchMobile(page);
    const rows=panel(page).locator('.layout-project-link');
    const count=await rows.count();
    expect(count).toBeGreaterThan(0);
    const grid=panel(page).locator('.layout-project-scroll');
    const row=rows.nth(Math.min(count-1,2));
    const name=await row.locator('.layout-project-link-title').innerText();
    await row.scrollIntoViewIfNeeded();
    const scroll=await grid.evaluate(element=>[element.scrollLeft,element.scrollTop]);
    const expectList=async()=>{
      await expect(heading(page,'검토 요청')).toBeVisible();
      await expect(page).toHaveURL(/#\/projects\/reviews$/);
      await expect(panel(page).getByRole('searchbox',{name:'프로젝트명 / ID',exact:true})).toHaveValue('모바일');
      await expect(rows).toHaveCount(count);
      await expect(row).toBeFocused();
      expect(await grid.evaluate(element=>[element.scrollLeft,element.scrollTop])).toEqual(scroll);
    };
    await row.click();
    await expect(heading(page,name)).toBeVisible();
    await expect(panel(page)).toBeFocused();
    await page.goBack();
    await expectList();
    await page.goForward();
    await expect(heading(page,name)).toBeVisible();
    await expectCurrentPage(page,value,'검토 요청',isMobile);
    await panel(page).getByRole('button',{name:'프로젝트 목록',exact:true}).click();
    await expectList();
    await expectCurrentPage(page,value,'검토 요청',isMobile);
  });

  test(`${value}: work tabs can be switched on for several screens and off again`,{tag:'@mobile'},async({page,isMobile})=>{
    await page.goto(sample(value));
    await openProjectPage(page,value,'검토 요청',isMobile);
    await searchMobile(page);
    const count=await panel(page).locator('.layout-project-link').count();
    const toggle=async()=>{
      if(isMobile)await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
      await (isMobile?drawer(page):page).getByRole('switch',{name:'작업 탭',exact:true}).click();
      if(isMobile)await page.keyboard.press('Escape');
    };
    const expectSearch=async()=>{
      await expect(heading(page,'검토 요청')).toBeVisible();
      await expect(panel(page).getByRole('searchbox',{name:'프로젝트명 / ID',exact:true})).toHaveValue('모바일');
      await expect(panel(page).locator('.layout-project-link')).toHaveCount(count);
    };
    await toggle();
    await expect(tabs(page).getByRole('tab',{selected:true})).toHaveText('검토 요청');
    await expectSearch();
    if(!isMobile){
      await tabs(page).getByRole('tab',{name:/^대시보드/}).click();
      await expect(heading(page,'대시보드')).toBeVisible();
      await tabs(page).getByRole('tab',{name:'검토 요청',exact:true}).click();
      await expectSearch();
    }
    await page.reload();
    await expect(tabs(page)).toBeVisible();
    await toggle();
    await expect(tabs(page)).toHaveCount(0);
    await expect(heading(page,'검토 요청')).toBeVisible();
    expect(await overflow(page)).toBe(0);
  });

  test(`${value}: the menu and the current location stay distinct at desktop widths`,{tag:'@theme'},async({page})=>{
    await page.goto(sample(value,'#/projects/reviews'));
    await expect(heading(page,'검토 요청')).toBeVisible();
    expect(Math.round((await content(page).boundingBox()).width)).toBe(width);
    if(value!=='top-side')await trigger(page,value).click();
    // The panel lies over the page, so opening a menu never narrows the list.
    expect(Math.round((await content(page).boundingBox()).width)).toBe(width);
    const current=page.locator('.layout-nav-link[aria-current="page"]');
    const other=page.locator('.layout-nav-link:not([aria-current])').first();
    await expect(current).toHaveText('검토 요청');
    const style=locator=>locator.evaluate(element=>{const {backgroundColor,borderInlineStartColor,color}=getComputedStyle(element);return {backgroundColor,borderInlineStartColor,color};});
    const [on,off]=[await style(current),await style(other)];
    for(const key of Object.keys(on))expect(on[key],key).not.toBe(off[key]);
    if(value!=='top-side'){
      const box=await current.boundingBox();
      const hit=await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('.layout-nav-link[aria-current="page"]'),[box.x+box.width/2,box.y+box.height/2]);
      expect(hit,'the open menu covers the page').toBe(true);
      await page.keyboard.press('Escape');
      await expect(trigger(page,value)).toBeFocused();
      await expect(page.locator('.layout-nav-panel')).toHaveCount(0);
    }
    // The tools fold before they reach the menu, down to the width where the Drawer takes over.
    for(const size of [1361,1360,1201,1200,1024,901]){
      await page.setViewportSize({width:size,height:900});
      const {clipped,overlap}=await page.locator('.layout-workspace-topbar').evaluate(bar=>{
        const boxes=[...bar.children].map(item=>item.getBoundingClientRect()).filter(box=>box.width>0);
        return {
          clipped:Math.max(...boxes.map(box=>box.right))-bar.getBoundingClientRect().right,
          overlap:Math.max(0,...boxes.slice(1).map((box,index)=>boxes[index].right-box.left)),
        };
      });
      expect(clipped,`${size}px`).toBeLessThanOrEqual(0);
      expect(overlap,`${size}px`).toBeLessThanOrEqual(0);
      if(value==='top-menu'||value==='top-side')
        expect(await page.locator('.layout-top-menu-item > span:first-child').evaluateAll(items=>items.filter(item=>item.scrollWidth>item.clientWidth).map(item=>item.textContent)),`${size}px`).toEqual([]);
    }
  });

  test(`${value}: a 320px screen moves through the shared Drawer by keyboard`,{tag:['@mobile','@mobile-only']},async({page})=>{
    for(const colorScheme of ['light','dark']){
      await page.emulateMedia({colorScheme});
      // The address names the start, since the plain one reopens the last screen. Only the hash differs from the
      // previous round, so reload to start the sample again in this theme.
      await page.goto(sample(value,'#/projects'));
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme',colorScheme);
      await expect(heading(page,'전체 프로젝트')).toBeVisible();
      const open=page.getByRole('button',{name:'메뉴 열기',exact:true});
      await expect(page.locator('.layout-top-menu, .layout-side-menu, .layout-rail-column, .layout-full-menu').locator('visible=true')).toHaveCount(0);
      // A path cut to a few letters says nothing; the heading and the Drawer carry the location instead.
      expect((await page.locator('.layout-topbar-location > nav').boundingBox()).width).toBeLessThanOrEqual(1);
      await open.focus();
      await page.keyboard.press('Enter');
      await expect(drawer(page)).toBeVisible();
      await expect(drawer(page).locator('.layout-tree-item[aria-current="true"]')).toHaveText('전체 프로젝트');
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toBeHidden();
      await expect(open).toBeFocused();
      await page.keyboard.press('Enter');
      const item=drawer(page).getByRole('treeitem',{name:'멤버 관리',exact:true});
      await item.focus();
      await page.keyboard.press('Enter');
      await expect(drawer(page)).toBeHidden();
      await expect(heading(page,'멤버 관리')).toBeVisible();
      expect(await overflow(page)).toBe(0);
    }
    // Reopening the plain address in the same browser tab returns to the last screen, with the menu on it.
    await page.goto(sample(value));
    await expect(heading(page,'멤버 관리')).toBeVisible();
    await expect(page).toHaveURL(/#\/members$/);
    await expect(tabs(page)).toHaveCount(0);
    await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
    await expect(drawer(page).locator('.layout-tree-item[aria-current="true"]')).toHaveText('멤버 관리');
  });
}

test('issue #225: navigation keeps its 40px height and follows a taller control setting',async({page})=>{
  for(const [layout,selector] of [['full-menu','.layout-full-menu-trigger'],['top-side','.layout-nav-link']]){
    await page.goto(sample(layout));
    const item=page.locator(selector).first();
    await expect(item).toBeVisible();
    const height=()=>item.evaluate(element=>Math.round(element.getBoundingClientRect().height));
    expect(await height()).toBe(40);
    await page.evaluate(()=>document.documentElement.style.setProperty('--ids-control-base-height','48px'));
    expect(await height()).toBe(48);
  }
});

test('choosing a category in the top and side layout swaps the side menu and opens its first page',async({page})=>{
  await page.goto(sample('top-side'));
  const side=page.locator('.layout-side-menu');
  await expect(side.getByRole('link')).toHaveText(['전체 프로젝트','진행 중 프로젝트','검토 요청','완료된 프로젝트','마스터-디테일']);
  await page.getByRole('navigation',{name:'업무 메뉴',exact:true}).getByRole('link',{name:'설비 관리',exact:true}).click();
  await expect(heading(page,'컨베이어')).toBeVisible();
  await expect(side.getByRole('link')).toHaveText(['컨베이어','점검 일정']);
  await expect(side.getByRole('link',{name:'컨베이어',exact:true})).toHaveAttribute('aria-current','page');
});

test('the full menu lists every category in five columns and closes when the page is pressed',async({page})=>{
  await page.goto(sample('full-menu'));
  await trigger(page,'full-menu').click();
  const groups=page.locator('.layout-full-menu-panel .layout-nav-group');
  await expect(groups).toHaveCount(5);
  const boxes=await groups.evaluateAll(items=>items.map(item=>item.getBoundingClientRect().top));
  expect(new Set(boxes).size).toBe(1);
  await page.mouse.click(720,960);
  await expect(page.locator('.layout-nav-panel')).toHaveCount(0);
});
