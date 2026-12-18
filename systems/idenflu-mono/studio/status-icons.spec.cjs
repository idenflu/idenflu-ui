const {test,expect}=require('@playwright/test');
const React=require('../../../packages/react/node_modules/react');
const {renderToStaticMarkup}=require('../../../packages/react/node_modules/react-dom/server');
const icons=require('../../../packages/react/dist/icons/index.cjs');
const base='/systems/idenflu-mono/index.html#/';
// Status badges render the public SVG icon components, which carry no name class. Compare their shapes with
// the same components rendered from @idenflu/mono-react/icons, e.g. circle-dashed -> CircleDashedIcon.
const shape=name=>{
  const component=icons[name.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')+'Icon'];
  return renderToStaticMarkup(React.createElement(component)).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
};
const shapes=locator=>locator.locator('svg.idsIcon').evaluateAll(nodes=>nodes.map(node=>node.innerHTML));
const workflow=[['대기','circle-dashed'],['진행 중','circle-dot'],['완료','check-circle'],['주의','warning'],['오류','x-circle']];

test('status semantics stay consistent across badge, toast and data grid examples',{tag:['@mobile','@theme']},async({page})=>{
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
  const work=page.getByRole('group',{name:'업무 상태별 배지',exact:true});
  const workShapes=await shapes(work);
  for(const [icon,count] of [['pause-circle',1],['minus-circle',1],['ban',2]]) expect(workShapes.filter(item=>item===shape(icon))).toHaveLength(count);
  for (const icon of await work.locator('svg.idsIcon').all()) await expect(icon).toBeVisible();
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
    const badge=grid.locator('tbody .idsBadge-root').filter({hasText:new RegExp(`^${state}$`)});
    await expect(badge).toHaveCount(1);
    expect(await shapes(badge)).toEqual([shape(icon)]);
  }
  await guide.getByRole('button',{name:'반전',exact:true}).click();
  await expect(grid.locator('tbody .idsBadge-fill')).toHaveCount(10);
  const filled=await shapes(grid.locator('tbody'));
  for(const icon of ['x-circle','ban']) expect(filled.filter(item=>item===shape(icon))).toHaveLength(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});

test('access icons separate role labels from permission outcomes and fit all preview sizes',{tag:['@mobile','@theme']},async({page})=>{
  await page.goto(base+'foundations/icons');
  const section=page.locator('#access-role-icons');
  await expect(section.locator('.studio-icon-expansion-list li')).toHaveCount(10);
  for(const size of [14,16,18,20]) {
    await section.getByRole('button',{name:`${size}px`,exact:true}).click();
    const boxes=await section.locator('.studio-icon-expansion-list .idsIcon-root').evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,mask:getComputedStyle(n).maskImage})));
    for(const box of boxes){expect(box.width).toBe(size);expect(box.height).toBe(size);expect(box.mask).not.toBe('none');}
  }
  await expect(section.getByRole('group',{name:'역할 표시 예시'}).locator('.idsBadge-root')).toHaveText(['소유자','관리자','편집자','뷰어']);
  await expect(section.getByRole('group',{name:'접근 상태 예시'}).locator('.idsBadge-root')).toHaveText(['허용','접근 거부','계정 잠금','권한 확인']);
  const statuses=page.locator('#status-icon-guide');
  await expect(statuses.locator('tbody tr')).toHaveCount(10);
  await statuses.getByRole('button',{name:'14px',exact:true}).click();
  const progress=statuses.locator('tr[data-status="progress"] .studio-status-icon-sample .idsIcon-root');
  await expect(progress).toHaveCount(2);
  for (const icon of await progress.all()) {
    await expect(icon).toHaveCSS('animation-name','none');
    await expect(icon).toHaveCSS('width','14px');
    await expect(icon).toHaveCSS('height','14px');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)).toBe(false);
});
