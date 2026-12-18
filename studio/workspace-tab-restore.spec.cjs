const {test,expect}=require('@playwright/test');

const sample='/index.html?layout=sidebar';
const tabList=page=>page.locator('.layout-workspace-tabs > .idsTabs-list');
const activeTab=page=>tabList(page).getByRole('tab',{selected:true});
const panel=page=>page.locator('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');
const hash=page=>page.evaluate(()=>location.hash);

test('a project created before reloading leaves no empty detail tab and its address stays recoverable',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto(sample);
  await page.getByRole('button',{name:'새 프로젝트',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'새 프로젝트',exact:true});
  await dialog.getByRole('textbox',{name:'프로젝트 이름',exact:true}).fill('임시 프로젝트');
  await dialog.getByRole('button',{name:'프로젝트 만들기',exact:true}).click();
  await expect(activeTab(page)).toHaveText('임시 프로젝트');
  const created=await hash(page);
  expect(created).toMatch(/^#\/projects\/PRJ-\d+$/);
  await tabList(page).getByRole('tab',{name:/전체 프로젝트/}).click();
  expect(await hash(page)).toBe('#/projects');
  await page.reload();
  await expect(activeTab(page)).toHaveText(/전체 프로젝트/);
  expect(await hash(page)).toBe('#/projects');
  await expect(tabList(page).getByRole('tab')).toHaveCount(2);
  await expect(tabList(page).getByRole('tab',{name:/대시보드/})).toHaveCount(1);
  await expect(tabList(page).getByRole('tab',{name:/임시 프로젝트|프로젝트 상세/})).toHaveCount(0);
  // Returning to the reset project's address explains it and links back to the list.
  await page.goto(`${sample}${created}`);
  await expect(activeTab(page)).toHaveText('찾을 수 없음');
  expect(await hash(page)).toBe(created);
  await expect(panel(page).getByRole('heading',{level:1,name:'프로젝트를 찾을 수 없습니다',exact:true})).toBeVisible();
  await panel(page).getByRole('button',{name:'전체 프로젝트',exact:true}).click();
  await expect(activeTab(page)).toHaveText(/전체 프로젝트/);
  expect(await hash(page)).toBe('#/projects');
});
