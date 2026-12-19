const { test, expect } = require('@playwright/test');

const route = '/index.html#/components/data-grid';
const sizingGrid = page => page.getByRole('group',{name:'반응형 열 너비 데이터그리드',exact:true});
const previewMode = (page,name) => page.getByRole('group',{name:'열 너비 예시 폭',exact:true}).getByRole('button',{name,exact:true});
const layout = grid => grid.evaluate(element => {
  const scroll = element.querySelector('.idsDataGrid-scroll');
  const table = element.querySelector('.idsDataGrid-table');
  const cells = [...element.querySelectorAll('thead tr:first-child > th')];
  return {
    available:scroll.clientWidth,
    extent:scroll.scrollWidth,
    table:table.getBoundingClientRect().width,
    widths:cells.map(cell => cell.getBoundingClientRect().width),
    pinnedOffset:cells[1].style.insetInlineStart,
  };
});

async function waitForResponsiveSizing(grid) {
  await expect.poll(async () => {
    const result = await layout(grid);
    const owner = Math.max(110,Math.min(300,Math.round((result.available - 52) * .25)));
    return Math.abs(result.widths[3] - owner) < 1;
  }).toBe(true);
}

test('percentage and flex columns respond to preview width while retaining pixel constraints',{tag:'@mobile'}, async ({page}) => {
  await page.goto(route);
  const grid = sizingGrid(page);
  await previewMode(page,'720px').click();
  await waitForResponsiveSizing(grid);
  const wide = await layout(grid);
  expect(wide.widths[0]).toBeCloseTo(52,0);
  expect(wide.widths[4]).toBeCloseTo(120,0);
  expect(wide.pinnedOffset).toBe('52px');
  expect(wide.table).toBeCloseTo(Math.max(wide.available,472 + wide.widths[3]),0);

  await previewMode(page,'480px').click();
  await expect.poll(async () => (await layout(grid)).widths.slice(1)).toEqual([180,120,110,120]);
  const narrow = await layout(grid);
  expect(narrow.extent).toBeGreaterThan(narrow.available);
  expect(narrow.table).toBeCloseTo(582,0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('manual column widths stay fixed across preview changes and reset with Enter or double click', async ({page}) => {
  await page.goto(route);
  const grid = sizingGrid(page);
  await previewMode(page,'720px').click();
  await waitForResponsiveSizing(grid);
  const separator = grid.getByRole('separator',{name:'프로젝트 열 너비',exact:true});
  await expect(separator).toBeVisible();
  const original = Number(await separator.getAttribute('aria-valuenow'));
  await separator.press('ArrowRight');
  await expect(separator).toHaveAttribute('aria-valuenow',String(original + 10));
  await previewMode(page,'480px').click();
  await expect(separator).toHaveAttribute('aria-valuenow',String(original + 10));
  await separator.press('Enter');
  await expect(separator).toHaveAttribute('aria-valuenow','180');
  await separator.press('ArrowRight');
  await expect(separator).toHaveAttribute('aria-valuenow','190');
  await separator.dblclick();
  await expect(separator).toHaveAttribute('aria-valuenow','180');
  await expect(separator).toHaveAccessibleDescription(/Enter 또는 더블클릭/);
});

test('hidden columns release flexible space and pinned offsets survive narrow horizontal scrolling',{tag:'@mobile'}, async ({page,isMobile}) => {
  await page.goto(route);
  const grid = sizingGrid(page);
  await previewMode(page,'720px').click();
  await waitForResponsiveSizing(grid);
  const before = await layout(grid);
  await grid.getByRole('button',{name:'표시 열',exact:true}).click();
  await grid.getByRole('dialog',{name:'반응형 열 너비 데이터그리드 표시 열',exact:true}).getByRole('checkbox',{name:'담당자',exact:true}).uncheck();
  await grid.getByRole('button',{name:'표시 열',exact:true}).click();
  await expect(grid.locator('colgroup col')).toHaveCount(4);
  await expect.poll(async () => {
    const after = await layout(grid);
    return Math.abs(after.table - Math.max(after.available,472)) < 1;
  }).toBe(true);
  const after = await layout(grid);
  if (after.available > 582) expect(after.widths[1]).toBeGreaterThan(before.widths[1]);

  await grid.getByRole('button',{name:'표시 열',exact:true}).click();
  await grid.getByRole('dialog',{name:'반응형 열 너비 데이터그리드 표시 열',exact:true}).getByRole('checkbox',{name:'담당자',exact:true}).check();
  await grid.getByRole('button',{name:'표시 열',exact:true}).click();
  await previewMode(page,'480px').click();
  await expect.poll(async () => (await layout(grid)).table).toBe(582);
  const first = grid.locator('tbody tr').first().locator('td').nth(1);
  const initial = await first.boundingBox();
  await grid.locator('.idsDataGrid-scroll').evaluate(element => {element.scrollLeft=element.scrollWidth;});
  const scrolled = await first.boundingBox();
  if (isMobile) expect(scrolled.x).toBeLessThan(initial.x);
  else expect(scrolled.x).toBeCloseTo(initial.x,0);
  expect((await layout(grid)).pinnedOffset).toBe('52px');
});

// A cell is usable only when its center is inside the scroll viewport and not under a sticky column.
const uncovered = locator => locator.evaluate(element => {
  const rect = element.getBoundingClientRect();
  const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  return !!hit && (hit === element || element.contains(hit));
});
const pinningState = grid => grid.evaluate(element => {
  const position = getComputedStyle(element.querySelector('tbody .idsDataGrid-pinned')).position;
  return {released:position === 'static', attribute:element.dataset.pinning ?? null};
});
const scrollToEnd = grid => grid.locator('.idsDataGrid-scroll').evaluate(element => {
  element.scrollLeft = element.scrollWidth;
  return element.scrollLeft;
});
const lastColumnPositions = grid => grid.evaluate(element => {
  const rows = [...element.querySelectorAll('thead tr, tbody tr')].filter(row => row.cells.length > 1);
  return rows.map(row => Math.round(row.cells[row.cells.length - 1].getBoundingClientRect().left));
});
const resizePanel = (page,width) => page.getByRole('group',{name:'열 너비 미리보기',exact:true})
  .evaluate((element,value) => { element.style.maxInlineSize = `${value}px`; },width);

test('pinned columns release only while a narrow panel leaves no room for the other columns', async ({page}) => {
  await page.goto(route);
  const grid = sizingGrid(page);
  await grid.scrollIntoViewIfNeeded();
  await resizePanel(page,480);
  await expect.poll(async () => (await layout(grid)).widths[1]).toBe(180);
  // Reproduce the reported 52px selection column plus a 260px pinned column with the keyboard.
  const separator = grid.getByRole('separator',{name:'프로젝트 열 너비',exact:true});
  for (let step = 0; step < 8; step += 1) await separator.press('ArrowRight');
  await expect(separator).toHaveAttribute('aria-valuenow','260');
  expect((await pinningState(grid)).released).toBe(false);
  const columnHeaders = ['담당 팀','담당자'].map(name => grid.locator('thead th').filter({has:page.getByRole('button',{name,exact:true})}));
  const statusHeader = grid.locator('thead th').last();
  const reachable = async header => { await header.scrollIntoViewIfNeeded(); return uncovered(header); };

  await resizePanel(page,300);
  await expect.poll(async () => { await scrollToEnd(grid); return uncovered(statusHeader); }).toBe(true);
  await expect.poll(() => uncovered(grid.locator('tbody tr').first().locator('td').last())).toBe(true);
  for (const header of columnHeaders) await expect.poll(() => reachable(header)).toBe(true);
  expect(await pinningState(grid)).toEqual({released:true,attribute:'released'});
  await expect(separator).toHaveAttribute('aria-valuenow','260');
  const positions = await lastColumnPositions(grid);
  expect(new Set(positions).size).toBe(1);

  await resizePanel(page,480);
  await expect.poll(async () => (await pinningState(grid)).released).toBe(false);
  expect((await pinningState(grid)).attribute).toBeNull();
  await expect(separator).toHaveAttribute('aria-valuenow','260');
  await expect.poll(async () => { await scrollToEnd(grid); return uncovered(statusHeader); }).toBe(true);

  await resizePanel(page,300);
  await expect.poll(async () => (await pinningState(grid)).released).toBe(true);
  await expect(separator).toHaveAttribute('aria-valuenow','260');
  // Keyboard users reach the last column's header controls without a pointer.
  await grid.locator('.idsDataGrid-scroll').evaluate(element => { element.scrollLeft = 0; });
  const statusSort = statusHeader.getByRole('button',{name:'상태',exact:true});
  await statusSort.focus();
  await expect(statusSort).toBeFocused();
  await expect.poll(() => uncovered(statusSort)).toBe(true);
});

test('keyboard-widened pinned columns keep the last columns readable at 640px and recover when space returns', async ({page}) => {
  await page.setViewportSize({width:640,height:900});
  await page.goto(route);
  const grid = page.getByRole('group',{name:'프로젝트 데이터그리드',exact:true});
  const separator = grid.getByRole('separator',{name:'프로젝트 열 너비',exact:true});
  await separator.focus();
  await separator.press('End');
  await expect(separator).toHaveAttribute('aria-valuenow','600');

  expect(await scrollToEnd(grid)).toBeGreaterThan(0);
  for (const name of ['담당 팀','상태','마감일']) {
    await expect.poll(async () => {
      const header = grid.locator('thead th').filter({has:page.getByRole('button',{name,exact:true})});
      await header.scrollIntoViewIfNeeded();
      return uncovered(header);
    }).toBe(true);
  }
  const lastCell = grid.locator('tbody tr').first().locator('td').last();
  await expect.poll(async () => { await scrollToEnd(grid); return uncovered(lastCell); }).toBe(true);
  expect(await pinningState(grid)).toEqual({released:true,attribute:'released'});
  // The filter row and body share the header's column positions while released.
  expect(new Set(await grid.evaluate(element => [...element.querySelectorAll('thead tr, tbody tr')]
    .filter(row => row.cells.length > 1).map(row => Math.round(row.cells[row.cells.length - 1].getBoundingClientRect().left)))).size).toBe(1);
  const dueFilter = grid.getByRole('textbox',{name:'마감일 필터',exact:true});
  await dueFilter.focus();
  await expect.poll(() => uncovered(dueFilter)).toBe(true);

  await page.setViewportSize({width:1440,height:900});
  await expect.poll(async () => (await pinningState(grid)).released).toBe(false);
  await expect(separator).toHaveAttribute('aria-valuenow','600');
  await separator.press('Enter');
  await expect(separator).toHaveAttribute('aria-valuenow','260');
});

test('focused cells scroll clear of sticky columns while pinning is active', async ({page}) => {
  await page.setViewportSize({width:1024,height:900});
  await page.goto(route);
  const grid = page.getByRole('group',{name:'프로젝트 데이터그리드',exact:true});
  await expect.poll(async () => (await pinningState(grid)).released).toBe(false);
  await scrollToEnd(grid);
  const teamSort = grid.getByRole('button',{name:'담당 팀',exact:true});
  await teamSort.focus();
  await expect(teamSort).toBeFocused();
  await expect.poll(() => uncovered(teamSort)).toBe(true);
  const filter = grid.getByRole('textbox',{name:'담당자 필터',exact:true});
  await scrollToEnd(grid);
  await filter.focus();
  await expect.poll(() => uncovered(filter)).toBe(true);
});
