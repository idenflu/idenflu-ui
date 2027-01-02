const {test,expect}=require('@playwright/test');

const route='/index.html#/components/data-grid';
const noDocumentOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);

test('a hidden column keeps its filter visible, restores the input and is removable from the keyboard',{tag:'@mobile'},async({page,isMobile})=>{
  await page.goto(route);
  const grid=page.getByRole('group',{name:'프로젝트 데이터그리드',exact:true});
  const status=grid.locator('.idsDataGrid-status');
  const filter=grid.getByRole('textbox',{name:'프로젝트 필터',exact:true});
  const columns=grid.getByRole('button',{name:'표시 열',exact:true});
  const projectColumn=grid.getByRole('dialog',{name:'프로젝트 데이터그리드 표시 열',exact:true}).getByRole('checkbox',{name:'프로젝트',exact:true});
  const filters=grid.getByRole('button',{name:'컬럼 필터',exact:true});
  // Cards open the filters from the toolbar and list every filter that has no input on screen.
  const summary=grid.getByRole('group',{name:isMobile?'적용한 필터':'숨긴 열 필터',exact:true});
  if(isMobile) await filters.click();
  await filter.fill('디자인 시스템');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await columns.click();
  await projectColumn.uncheck();
  await page.keyboard.press('Escape');
  await expect(summary).toContainText('프로젝트 · 디자인 시스템');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await columns.click();
  await projectColumn.check();
  await page.keyboard.press('Escape');
  await expect(summary).toHaveCount(0);
  await expect(filter).toHaveValue('디자인 시스템');
  await expect(status).toHaveText('1–1 / 1개 항목');
  await columns.click();
  await projectColumn.uncheck();
  await page.keyboard.press('Escape');
  const remove=summary.getByRole('button',{name:'프로젝트 필터 해제: 디자인 시스템',exact:true});
  await expect(remove).toBeVisible();
  const gridBox=await grid.boundingBox(),removeBox=await remove.boundingBox();
  expect(removeBox.x+removeBox.width).toBeLessThanOrEqual(gridBox.x+gridBox.width+1);
  expect(await noDocumentOverflow(page)).toBe(true);
  await remove.focus();
  await remove.press('Enter');
  await expect(summary).toHaveCount(0);
  await expect(status).toHaveText('1–5 / 120개 항목');
  await expect(isMobile?filters:columns).toBeFocused();
});

test('the current page and the whole search result are selected separately from the keyboard',{tag:'@mobile'},async({page})=>{
  await page.goto(route);
  const section=page.locator('#data-grid-select-all-results');
  const grid=section.getByRole('group',{name:'일괄 처리 데이터그리드',exact:true});
  const ids=section.locator('.component-helper[role="status"]');
  const scope=grid.getByRole('group',{name:'선택 범위',exact:true});
  await expect(scope).toHaveCount(0);
  const header=grid.getByRole('checkbox',{name:'현재 페이지 전체 선택',exact:true});
  await header.focus();
  await page.keyboard.press('Space');
  await expect(scope).toContainText('현재 페이지 4건 선택됨');
  const action=scope.getByRole('button',{name:'검색 결과 전체 21건 선택',exact:true});
  await expect(header).toBeFocused();
  let steps=0;
  while(steps<20 && !await action.evaluate(element=>element===document.activeElement)) {
    await page.keyboard.press('Shift+Tab');
    steps++;
  }
  await expect(action).toBeFocused();
  expect(steps).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await expect(scope).toContainText('검색 결과 전체 21건 선택됨');
  const clear=scope.getByRole('button',{name:'검색 결과 선택 해제',exact:true});
  await expect(clear).toBeFocused();
  await expect(grid.locator('.idsDataGrid-selectionCount')).toHaveText('21개 선택됨');
  await expect(ids).toContainText('선택 ID 21개');
  expect(await noDocumentOverflow(page)).toBe(true);
  await grid.getByRole('checkbox',{name:'검토 요청 1 선택',exact:true}).press('Space');
  await expect(ids).toContainText('선택 ID 20개');
  await expect(scope).toHaveCount(0);
  await grid.getByRole('navigation').getByRole('button',{name:'다음',exact:true}).click();
  await expect(scope).toContainText('검색 결과 21건 중 20건 선택됨');
  await scope.getByRole('button',{name:'검색 결과 전체 21건 선택',exact:true}).click();
  await scope.getByRole('button',{name:'검색 결과 선택 해제',exact:true}).press('Enter');
  await expect(ids).toContainText('선택 ID 0개');
  await expect(header).toBeFocused();
});
