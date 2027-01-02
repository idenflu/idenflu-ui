const { test, expect } = require('@playwright/test');

// #79: on the documentation page, a search or condition reset made with Enter or Space keeps
// keyboard focus in the grid, and the next Tab continues through the grid's own tools.
const route = '/index.html#/components/data-grid';

test('the project grid resets return focus to the search field', {tag:'@mobile'}, async ({page, isMobile}) => {
  await page.goto(route);
  const grid = page.getByRole('group',{name:'프로젝트 데이터그리드',exact:true});
  const search = grid.getByRole('searchbox',{name:'프로젝트 검색',exact:true});
  // Cards add the filter button right after the search field.
  const nextTool = grid.getByRole('button',{name:isMobile ? '컬럼 필터' : '촘촘한 행 간격',exact:true});
  const rows = grid.locator('[data-grid-row-id]');
  const reset = grid.locator('.idsDataGrid-state').getByRole('button',{name:'조건 초기화',exact:true});
  const clear = grid.getByRole('button',{name:'검색 초기화',exact:true});
  for (const key of ['Enter','Space']) {
    await search.fill('정말없음XYZ');
    await reset.focus();
    await reset.press(key);
    await expect(reset).toHaveCount(0);
    await expect(search,`${key}: the condition reset keeps focus in the grid`).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(rows).toHaveCount(5);
    await page.keyboard.press('Tab');
    await expect(nextTool).toBeFocused();
  }
  for (const key of ['Enter','Space']) {
    await search.fill('디자인');
    await clear.focus();
    await clear.press(key);
    await expect(clear).toHaveCount(0);
    await expect(search,`${key}: the search clear keeps focus in the grid`).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(nextTool).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(search).toBeFocused();
    await page.keyboard.type('결제');
    await expect(search).toHaveValue('결제');
  }
});

test('without a search field the toolbar demo resets continue in the first column filter', async ({page}) => {
  await page.goto(route);
  const grid = page.getByRole('group',{name:'상단 도구 모음 데이터그리드',exact:true});
  await page.getByRole('group',{name:'기본 도구 표시 설정',exact:true}).getByRole('checkbox',{name:'검색 입력 표시',exact:true}).uncheck();
  await expect(grid.getByRole('searchbox')).toHaveCount(0);
  await grid.getByRole('button',{name:'컬럼 필터',exact:true}).click();
  const name = grid.getByRole('textbox',{name:'프로젝트 필터',exact:true});
  await name.fill('정말없음XYZ');
  const reset = grid.locator('.idsDataGrid-state').getByRole('button',{name:'조건 초기화',exact:true});
  await reset.focus();
  await reset.press('Enter');
  await expect(reset).toHaveCount(0);
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
  await page.keyboard.press('Tab');
  await expect(grid.getByRole('combobox',{name:/^담당자 필터/})).toBeFocused();

  await name.fill('디자인');
  const toolbarReset = grid.getByRole('button',{name:'필터 초기화',exact:true});
  await toolbarReset.focus();
  await toolbarReset.press('Space');
  await expect(toolbarReset).toHaveCount(0);
  await expect(name).toBeFocused();
  await expect(grid.locator('tbody tr[data-grid-row-id]')).toHaveCount(3);
});
