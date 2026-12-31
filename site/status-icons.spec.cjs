const {test,expect}=require('@playwright/test');
const { expectIcon, shape, shapes } = require('./tests/icon-shapes.cjs');
const base='/index.html#/';
const workflow=[['대기','circle-dashed'],['진행 중','circle-dot'],['완료','check-circle'],['주의','warning'],['오류','x-circle']];

test('status semantics stay consistent across chip, toast and data grid examples',{tag:['@mobile','@theme']},async({page})=>{
  // Status labels are read-only Chips: spans outside the tab order that carry the same status icons.
  await page.goto(base+'components/chips');
  const chips=page.getByRole('group',{name:'상태별 칩',exact:true}).locator('.idsChip-root');
  await expect(chips).toHaveText(workflow.map(([label])=>label));
  await expect(page.getByRole('group',{name:'상태별 칩',exact:true}).getByRole('button')).toHaveCount(0);
  for(let i=0;i<workflow.length;i++) {
    const icon=chips.nth(i).locator('svg.idsIcon-root');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute('aria-hidden','true');
    expect(await shapes(chips.nth(i))).toEqual([shape(workflow[i][1])]);
    expect(await chips.nth(i).evaluate(node=>({tag:node.tagName,tabIndex:node.tabIndex,cursor:getComputedStyle(node).cursor}))).toEqual({tag:'SPAN',tabIndex:-1,cursor:'auto'});
  }
  const work=page.getByRole('group',{name:'업무 상태별 칩',exact:true});
  const workShapes=await shapes(work);
  for(const [icon,count] of [['pause-circle',1],['minus-circle',1],['ban',2]]) expect(workShapes.filter(item=>item===shape(icon))).toHaveLength(count);
  for (const icon of await work.locator('svg.idsIcon-root').all()) await expect(icon).toBeVisible();
  await expect(work.locator('.idsChip-fill')).toHaveText('차단');
  expect(new Set(workflow.map(([,icon])=>shape(icon))).size).toBe(workflow.length);
  await page.goto(base+'components/toast');
  await page.getByRole('button',{name:'오류 알림 표시',exact:true}).click();
  await expectIcon(page.locator('.idsToast-root[role="alert"] .idsToast-icon'), 'x-circle');
  await page.getByRole('button',{name:'주의 배경 토스트',exact:true}).click();
  await expectIcon(page.locator('.idsToast-root .idsToast-icon'), 'warning');
  await page.getByRole('button',{name:'오류 배경 토스트',exact:true}).click();
  await expectIcon(page.locator('.idsToast-root .idsToast-icon'), 'x-circle');
  await page.goto(base+'components/data-grid');
  const guide=page.locator('#data-grid-status-demo');
  const grid=guide.getByRole('group',{name:'상태 기준 데이터그리드',exact:true});
  for(const [state,icon] of [['대기','circle-dashed'],['진행 중','circle-dot'],['검토 중','circle-dot'],['보류','pause-circle'],['비활성','minus-circle'],['완료','check-circle'],['안내','info'],['주의','warning'],['오류','x-circle'],['차단','ban']]) {
    const badge=grid.locator('tbody span.idsChip-root').filter({hasText:new RegExp(`^${state}$`)});
    await expect(badge).toHaveCount(1);
    expect(await shapes(badge)).toEqual([shape(icon)]);
  }
  await expect(grid.locator('tbody .idsChip-soft')).toHaveCount(10);
  await expect(grid.locator('tbody').getByRole('button')).toHaveCount(0);
  await guide.getByRole('button',{name:'outline',exact:true}).click();
  await expect(grid.locator('tbody .idsChip-outline')).toHaveCount(10);
  await guide.getByRole('button',{name:'tintedOutline',exact:true}).click();
  await expect(grid.locator('tbody .idsChip-tintedOutline')).toHaveCount(10);
  await expect(guide.locator('.idsCodeBlock-root')).toContainText('variant="tintedOutline"');
  await guide.getByRole('button',{name:'fill',exact:true}).click();
  await expect(grid.locator('tbody .idsChip-fill')).toHaveCount(10);
  // Changing the appearance keeps the status cells out of the tab order.
  await expect(grid.locator('tbody').getByRole('button')).toHaveCount(0);
  const filled=await shapes(grid.locator('tbody'));
  for(const icon of ['x-circle','ban']) expect(filled.filter(item=>item===shape(icon))).toHaveLength(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('access icons separate role labels from permission outcomes and fit all preview sizes',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(base+'foundations/icons');
  const section=page.locator('#access-role-icons');
  await expect(section.locator('.site-icon-expansion-list li')).toHaveCount(10);
  for(const size of [14,16,18,20]) {
    await section.getByRole('button',{name:`${size}px`,exact:true}).click();
    const boxes=await section.locator('.site-icon-expansion-list .idsIcon-root').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,drawn:n.childElementCount > 0})));
    for(const box of boxes){expect(box.width).toBe(size);expect(box.height).toBe(size);expect(box.drawn).toBe(true);}
  }
  await expect(section.getByRole('group',{name:'역할 표시 예시'}).locator('.idsChip-root')).toHaveText(['소유자','관리자','편집자','뷰어']);
  await expect(section.getByRole('group',{name:'접근 상태 예시'}).locator('.idsChip-root')).toHaveText(['허용','접근 거부','계정 잠금','권한 확인']);
  const statuses=page.locator('#status-icon-guide');
  await expect(statuses.locator('tbody tr')).toHaveCount(10);
  await statuses.getByRole('button',{name:'14px',exact:true}).click();
  const progress=statuses.locator('tr[data-status="progress"] .site-status-icon-sample .idsIcon-root');
  await expect(progress).toHaveCount(2);
  for (const icon of await progress.all()) {
    await expect(icon).toHaveCSS('animation-name','none');
    await expect(icon).toHaveCSS('width','14px');
    await expect(icon).toHaveCSS('height','14px');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});
