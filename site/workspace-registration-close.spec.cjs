const {test,expect}=require('@playwright/test');

// #73: closing a conveyor registration tab with unsaved input asks once. Keeping the draft leaves the
// tabs, the selected tab, the URL, the input and the current step as they were.
const sample='/index.html?layout=sidebar';
const registrationURL=`${sample}#/equipment/conveyors/new`;
const panel=page=>page.locator('.layout-workspace-panel:not([hidden])');
const tabList=page=>page.getByRole('tablist',{name:'열린 업무 화면',exact:true});
// At 320px only the selected tab is laid out, so the other tabs are found with hidden ones included.
const tabs=page=>tabList(page).getByRole('tab',{includeHidden:true});
const tab=(page,name)=>tabList(page).getByRole('tab',{name,exact:true,includeHidden:true});
const selectedTab=page=>tabList(page).getByRole('tab',{selected:true});
const openDialogs=page=>page.locator('dialog[open]');
const dialog=(page,name)=>page.getByRole('dialog',{name,exact:true});
const tabMenu=page=>page.getByRole('button',{name:'전체 탭',exact:true});
const tabList_=page=>page.getByRole('dialog',{name:'전체 탭',exact:true});
const equipmentName=page=>panel(page).getByRole('textbox',{name:'설비 이름',exact:true});
const currentStep=page=>panel(page).getByRole('list',{name:'컨베이어 등록 단계',exact:true}).locator('[aria-current="step"]');

async function workspaceState(page){
  return {
    tabs:await tabs(page).allTextContents(),
    selected:await selectedTab(page).textContent(),
    hash:await page.evaluate(()=>location.hash),
  };
}

async function chooseFromTabMenu(page,name){
  await tabMenu(page).click();
  await tabList_(page).getByRole('button',{name:name==='대시보드'?'대시보드 (고정)':name,exact:true}).click();
}

async function openFromMenu(page,isMobile,name){
  if(isMobile)await page.getByRole('button',{name:'메뉴 열기',exact:true}).click();
  await page.locator('.layout-tree-navigation:visible').getByRole('treeitem',{name,exact:true}).click();
  await expect(panel(page).getByRole('heading',{level:1,name,exact:true})).toBeVisible();
}

async function choose(page,label,option){
  await panel(page).getByRole('combobox',{name:new RegExp(`^${label}:`)}).click();
  await page.getByRole('listbox',{name:label,exact:true}).getByRole('option',{name:option,exact:true}).click();
}

async function fillBasicInformation(page,{code='CV-TEST-101',name='회귀 검증 컨베이어'}={}){
  await panel(page).getByRole('textbox',{name:'설비 코드',exact:true}).fill(code);
  await equipmentName(page).fill(name);
  await choose(page,'설치 위치','물류 1동 · 입고 구역');
  await choose(page,'담당자','박지훈');
  const installed=panel(page).getByRole('textbox',{name:'설치일',exact:true});
  await installed.fill('2026-11-08');
  await installed.press('Tab');
}

test('closing a changed registration tab with × or Delete asks once and keeping the draft changes nothing',{tag:'@mobile'},async({page})=>{
  await page.goto(registrationURL);
  await fillBasicInformation(page);
  await panel(page).getByRole('button',{name:'다음 단계',exact:true}).click();
  await expect(currentStep(page)).toContainText('하위 유닛');
  const before=await workspaceState(page);
  expect(before.selected).toBe('컨베이어 등록');
  expect(before.hash).toBe('#/equipment/conveyors/new');
  const confirmation=dialog(page,'컨베이어 등록 탭을 닫을까요?');
  const keep=confirmation.getByRole('button',{name:'계속 작성',exact:true});

  // Pointer: the registration stays selected while the user decides, and keeping the draft changes nothing.
  await page.getByRole('button',{name:'컨베이어 등록 탭 닫기',exact:true}).click();
  await expect(confirmation).toBeVisible();
  await expect(openDialogs(page)).toHaveCount(1);
  await expect(keep).toBeFocused();
  expect(await workspaceState(page)).toEqual(before);
  await keep.click();
  await expect(openDialogs(page)).toHaveCount(0);
  await expect.poll(()=>workspaceState(page)).toEqual(before);
  await expect(currentStep(page)).toContainText('하위 유닛');

  // Keyboard: Delete on the focused tab, then Escape returns focus to the tab.
  const registration=tab(page,'컨베이어 등록');
  await registration.focus();
  await page.keyboard.press('Delete');
  await expect(confirmation).toBeVisible();
  await expect(openDialogs(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(registration).toBeFocused();
  await expect.poll(()=>workspaceState(page)).toEqual(before);
  await expect(currentStep(page)).toContainText('하위 유닛');
  await panel(page).getByRole('button',{name:'이전 단계',exact:true}).click();
  await expect(panel(page).getByRole('textbox',{name:'설비 코드',exact:true})).toHaveValue('CV-TEST-101');
  await expect(equipmentName(page)).toHaveValue('회귀 검증 컨베이어');
});

test('discarding closes only the registration tab and focuses the remaining tab, and an unchanged form closes without asking',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto(registrationURL);
  await equipmentName(page).fill('저장하지 않을 초안');
  const before=await tabs(page).allTextContents();
  await page.evaluate(()=>{
    window.replacedHashes=[];
    const replace=history.replaceState;
    history.replaceState=function(state,title,url){window.replacedHashes.push(new URL(url,location.href).hash);return replace.call(this,state,title,url);};
  });
  const replaced=()=>page.evaluate(()=>window.replacedHashes);
  const registration=tab(page,'컨베이어 등록');
  await registration.focus();
  await page.keyboard.press('Delete');
  const confirmation=dialog(page,'컨베이어 등록 탭을 닫을까요?');
  await expect(confirmation).toBeVisible();
  expect(await replaced()).toEqual([]);
  await page.keyboard.press('Tab');
  const discard=confirmation.getByRole('button',{name:'저장하지 않고 닫기',exact:true});
  await expect(discard).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(registration).toHaveCount(0);
  await expect.poll(()=>tabs(page).allTextContents()).toEqual(before.slice(0,-1));
  await expect(selectedTab(page)).toHaveText('전체 프로젝트');
  await expect(selectedTab(page)).toBeFocused();
  await expect(page).toHaveURL(/#\/projects$/);
  // The address goes straight to the neighbour without passing through the dashboard.
  expect(await replaced()).toEqual(['#/projects']);

  // The discarded draft is gone, and a form without changes closes at once.
  await openFromMenu(page,isMobile,'컨베이어');
  await panel(page).getByRole('button',{name:'새 컨베이어',exact:true}).click();
  await expect(equipmentName(page)).toHaveValue('');
  await page.getByRole('button',{name:'컨베이어 등록 탭 닫기',exact:true}).click();
  await expect(registration).toHaveCount(0);
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(selectedTab(page)).toHaveText('컨베이어');
  await expect(page).toHaveURL(/#\/equipment\/conveyors$/);
  expect(await replaced()).not.toContain('#/dashboard');
});

test('closing other or all work tabs asks before discarding a registration in the background',{tag:'@mobile'},async({page})=>{
  await page.goto(registrationURL);
  await equipmentName(page).fill('일괄 닫기 전 초안');
  await chooseFromTabMenu(page,'전체 프로젝트');
  await expect(selectedTab(page)).toHaveText('전체 프로젝트');
  await expect(page).toHaveURL(/#\/projects$/);
  await expect(openDialogs(page)).toHaveCount(0);
  const before=await workspaceState(page);

  const others=dialog(page,'다른 작업 탭을 닫을까요?');
  await chooseFromTabMenu(page,'다른 탭 닫기');
  await expect(others).toBeVisible();
  await expect(openDialogs(page)).toHaveCount(1);
  await others.getByRole('button',{name:'계속 작성',exact:true}).click();
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(tabMenu(page)).toBeFocused();
  await expect.poll(()=>workspaceState(page)).toEqual(before);

  const all=dialog(page,'작업 탭을 모두 닫을까요?');
  await chooseFromTabMenu(page,'모두 닫기');
  await expect(all).toBeVisible();
  await expect(openDialogs(page)).toHaveCount(1);
  await all.getByRole('button',{name:'확인 창 닫기',exact:true}).click();
  await expect(openDialogs(page)).toHaveCount(0);
  await expect.poll(()=>workspaceState(page)).toEqual(before);

  await chooseFromTabMenu(page,'컨베이어 등록');
  await expect(page).toHaveURL(/#\/equipment\/conveyors\/new$/);
  await expect(equipmentName(page)).toHaveValue('일괄 닫기 전 초안');
  // The selected registration stays open when the other tabs close, so nothing is discarded.
  await chooseFromTabMenu(page,'다른 탭 닫기');
  await expect(openDialogs(page)).toHaveCount(0);
  await expect.poll(()=>tabs(page).allTextContents()).toEqual(['대시보드 (고정)','컨베이어 등록']);

  await chooseFromTabMenu(page,'모두 닫기');
  await expect(all).toBeVisible();
  await all.getByRole('button',{name:'저장하지 않고 닫기',exact:true}).click();
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(tabs(page)).toHaveCount(1);
  await expect(selectedTab(page)).toHaveText(/대시보드/);
  await expect(selectedTab(page)).toBeFocused();
  await expect(page).toHaveURL(/#\/dashboard$/);
});

test('confirming close-others from the keyboard discards a background registration and focuses the current tab',{tag:'@mobile'},async({page})=>{
  await page.goto(registrationURL);
  await equipmentName(page).fill('다른 탭 닫기로 버릴 초안');
  await chooseFromTabMenu(page,'전체 프로젝트');
  await expect(selectedTab(page)).toHaveText('전체 프로젝트');
  await tabMenu(page).focus();
  await page.keyboard.press('Enter');
  await expect(tabList_(page)).toBeVisible();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowUp');
  await expect(tabList_(page).getByRole('button',{name:'다른 탭 닫기',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  const others=dialog(page,'다른 작업 탭을 닫을까요?');
  await expect(others).toBeVisible();
  await expect(others.getByRole('button',{name:'계속 작성',exact:true})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(others.getByRole('button',{name:'저장하지 않고 닫기',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(openDialogs(page)).toHaveCount(0);
  await expect.poll(()=>tabs(page).allTextContents()).toEqual(['대시보드 (고정)','전체 프로젝트']);
  await expect(selectedTab(page)).toHaveText('전체 프로젝트');
  await expect(selectedTab(page)).toBeFocused();
  await expect(page).toHaveURL(/#\/projects$/);
});

// The dialog is modal, so a tab that appears while it waits is opened by script, as an app event would.
test('confirming closes only the listed tabs and keeps one opened while waiting, with its address',async({page,isMobile})=>{
  test.skip(isMobile);
  await page.goto(registrationURL);
  await equipmentName(page).fill('대기 중 새 탭 확인용 초안');
  await chooseFromTabMenu(page,'전체 프로젝트');
  await chooseFromTabMenu(page,'모두 닫기');
  const all=dialog(page,'작업 탭을 모두 닫을까요?');
  await expect(all).toBeVisible();
  await page.locator('.layout-tree-navigation:visible [role="treeitem"]').filter({hasText:/^멤버 관리$/}).evaluate(element=>element.click());
  await expect(selectedTab(page)).toHaveText('멤버 관리');
  await all.getByRole('button',{name:'저장하지 않고 닫기',exact:true}).click();
  await expect.poll(()=>tabs(page).allTextContents()).toEqual(['대시보드 (고정)','멤버 관리']);
  await expect(selectedTab(page)).toHaveText('멤버 관리');
  await expect(page).toHaveURL(/#\/members$/);
});

test('switching tabs and browser history keep a changed registration without asking',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto(`${sample}#/projects`);
  await openFromMenu(page,isMobile,'컨베이어');
  await panel(page).getByRole('button',{name:'새 컨베이어',exact:true}).click();
  await expect(page).toHaveURL(/#\/equipment\/conveyors\/new$/);
  await equipmentName(page).fill('탭 전환 후 보존할 초안');
  const registration=tab(page,'컨베이어 등록');

  // Arrow keys switch tabs at every width; tab clicks are checked where the other tabs are visible.
  await registration.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(selectedTab(page)).toHaveText('컨베이어');
  await expect(page).toHaveURL(/#\/equipment\/conveyors$/);
  await page.keyboard.press('ArrowRight');
  await expect(registration).toHaveAttribute('aria-selected','true');
  await expect(registration).toBeFocused();
  await expect(page).toHaveURL(/#\/equipment\/conveyors\/new$/);
  if(!isMobile){
    await tab(page,'전체 프로젝트').click();
    await expect(page).toHaveURL(/#\/projects$/);
    await registration.click();
    await expect(page).toHaveURL(/#\/equipment\/conveyors\/new$/);
  }
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(equipmentName(page)).toHaveValue('탭 전환 후 보존할 초안');

  // Going back while the confirmation is open dismisses it without closing the tab.
  await page.getByRole('button',{name:'컨베이어 등록 탭 닫기',exact:true}).click();
  await expect(dialog(page,'컨베이어 등록 탭을 닫을까요?')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/equipment\/conveyors$/);
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(selectedTab(page)).toHaveText('컨베이어');
  await expect(registration).toHaveCount(1);
  await page.goForward();
  await expect(page).toHaveURL(/#\/equipment\/conveyors\/new$/);
  await expect(equipmentName(page)).toHaveValue('탭 전환 후 보존할 초안');
  await expect(openDialogs(page)).toHaveCount(0);
});

test('a registered conveyor leaves no draft to confirm when the work tabs close',{tag:'@mobile'},async({page})=>{
  await page.goto(registrationURL);
  await fillBasicInformation(page,{code:'CV-TEST-173',name:'등록 후 닫을 컨베이어'});
  await panel(page).getByRole('button',{name:'다음 단계',exact:true}).click();
  await panel(page).getByRole('button',{name:'다음 단계',exact:true}).click();
  await expect(currentStep(page)).toContainText('최종 검토');
  await panel(page).getByRole('button',{name:'컨베이어 등록',exact:true}).click();
  await expect(page).toHaveURL(/#\/equipment\/conveyors$/);
  const detail=dialog(page,'컨베이어 상세');
  await expect(detail).toBeVisible();
  await detail.getByRole('button',{name:'닫기',exact:true}).click();
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(tab(page,'컨베이어 등록')).toHaveCount(0);
  await chooseFromTabMenu(page,'모두 닫기');
  await expect(openDialogs(page)).toHaveCount(0);
  await expect(tabs(page)).toHaveCount(1);
  await expect(page).toHaveURL(/#\/dashboard$/);
});
