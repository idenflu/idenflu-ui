const {test,expect}=require('@playwright/test');
const React=require('../packages/react/node_modules/react');
const {renderToStaticMarkup}=require('../packages/react/node_modules/react-dom/server');
const icons=require('../packages/react/dist/icons/index.cjs');
const base='/index.html#/';
// Status chips and badges render the public SVG icon components, which carry no name class. Compare their shapes with
// the same components rendered from @idenflu/idf-ui-react/icons, e.g. circle-dashed -> CircleDashedIcon.
const shape=name=>{
  const component=icons[name.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')+'Icon'];
  return renderToStaticMarkup(React.createElement(component)).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
};
const shapes=locator=>locator.locator('svg.idsIcon').evaluateAll(nodes=>nodes.map(node=>node.innerHTML));
const workflow=[['대기','circle-dashed'],['진행 중','circle-dot'],['완료','check-circle'],['주의','warning'],['오류','x-circle']];

test('status semantics stay consistent across chip, badge, toast and data grid examples',{tag:['@mobile','@theme']},async({page})=>{
  // Status labels are read-only Chips: spans outside the tab order that carry the same status icons.
  await page.goto(base+'components/chips');
  const chips=page.getByRole('group',{name:'상태별 칩',exact:true}).locator('.idsChip-root');
  await expect(chips).toHaveText(workflow.map(([label])=>label));
  await expect(page.getByRole('group',{name:'상태별 칩',exact:true}).getByRole('button')).toHaveCount(0);
  for(let i=0;i<workflow.length;i++) {
    const icon=chips.nth(i).locator('svg.idsIcon');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute('aria-hidden','true');
    expect(await shapes(chips.nth(i))).toEqual([shape(workflow[i][1])]);
    expect(await chips.nth(i).evaluate(node=>({tag:node.tagName,tabIndex:node.tabIndex,cursor:getComputedStyle(node).cursor}))).toEqual({tag:'SPAN',tabIndex:-1,cursor:'auto'});
  }
  const work=page.getByRole('group',{name:'업무 상태별 칩',exact:true});
  const workShapes=await shapes(work);
  for(const [icon,count] of [['pause-circle',1],['minus-circle',1],['ban',2]]) expect(workShapes.filter(item=>item===shape(icon))).toHaveLength(count);
  for (const icon of await work.locator('svg.idsIcon').all()) await expect(icon).toBeVisible();
  await expect(work.locator('.idsChip-fill')).toHaveText('차단');
  // The text Badge examples stay on the Badge page for existing code.
  await page.goto(base+'components/badge');
  for(const [group,solid] of [['상태별 배지',false],['반전 상태별 배지',true]]) {
    const badges=page.getByRole('group',{name:group,exact:true}).locator('.idsBadge-root');
    await expect(badges).toHaveText(workflow.map(([label])=>label));
    for(let i=0;i<workflow.length;i++) {
      const icon=badges.nth(i).locator('svg.idsIcon');
      await expect(icon).toBeVisible();
      await expect(icon).toHaveAttribute('aria-hidden','true');
      expect(await shapes(badges.nth(i))).toEqual([shape(workflow[i][1])]);
    }
  }
  const legacyShapes=await shapes(page.getByRole('group',{name:'업무 상태별 배지',exact:true}));
  for(const [icon,count] of [['pause-circle',1],['minus-circle',1],['ban',2]]) expect(legacyShapes.filter(item=>item===shape(icon))).toHaveLength(count);
  expect(new Set(workflow.map(([,icon])=>shape(icon))).size).toBe(workflow.length);
  await page.goto(base+'components/toast');
  await page.getByRole('button',{name:'오류 알림 표시',exact:true}).click();
  await expect(page.locator('.idsToast-root[role="alert"] .icon-x-circle')).toBeVisible();
  await page.getByRole('button',{name:'주의 배경 토스트',exact:true}).click();
  await expect(page.locator('.idsToast-root .icon-warning')).toBeVisible();
  await page.getByRole('button',{name:'오류 배경 토스트',exact:true}).click();
  await expect(page.locator('.idsToast-root .icon-x-circle')).toBeVisible();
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
    const boxes=await section.locator('.site-icon-expansion-list .idsIcon-root').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,mask:getComputedStyle(n).maskImage})));
    for(const box of boxes){expect(box.width).toBe(size);expect(box.height).toBe(size);expect(box.mask).not.toBe('none');}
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
