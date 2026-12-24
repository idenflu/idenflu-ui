const {test, expect} = require('@playwright/test');

const route = '/index.html#/components/data-grid';
const grids = ['프로젝트 데이터그리드', '대용량 데이터그리드'];
const gridFor = (page, name) => page.getByRole('group', {name, exact:true});
const openButton = (page, name) => page.getByRole('button', {name:`${name} 넓게 보기`, exact:true});
const closeButton = (page, name) => page.getByRole('button', {name:`${name} 넓게 보기 닫기`, exact:true});
const dialogFor = (page, name) => page.getByRole('dialog', {name:`${name} 넓게 보기`, exact:true});

// Columns whose header is entirely inside the grid's horizontal viewport.
const visibleColumns = grid => grid.locator('.idsDataGrid-scroll').evaluate(scroll => {
  const view = scroll.getBoundingClientRect();
  const right = view.left + scroll.clientWidth;
  const cells = [...scroll.querySelector('thead tr').children];
  return {
    total: cells.length,
    visible: cells.filter(cell => {
      const box = cell.getBoundingClientRect();
      return box.width > 0 && box.left >= view.left - 0.5 && box.right <= right + 0.5;
    }).length,
  };
});

test('the wide view shows more columns, and every column from 1280px, while the contents stay', async ({page}) => {
  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({width, height:900});
    await page.goto('about:blank');
    await page.goto(route);
    for (const name of grids) {
      const grid = gridFor(page, name);
      await grid.scrollIntoViewIfNeeded();
      const before = await visibleColumns(grid);
      expect(before.visible, `${width}px ${name}`).toBeLessThan(before.total);
      await openButton(page, name).click();
      await expect(dialogFor(page, name)).toBeVisible();
      const after = await visibleColumns(grid);
      expect(after.visible, `${width}px ${name}`).toBeGreaterThan(before.visible);
      if (width >= 1280) expect(after.visible, `${width}px ${name}`).toBe(after.total);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await closeButton(page, name).click();
      await expect(dialogFor(page, name)).toHaveCount(0);
      expect(await visibleColumns(grid)).toEqual(before);
    }
    // The fixed contents at 1280px and the collapsible contents below it are unchanged.
    const toc = page.locator('.docs-toc');
    if (width >= 1280) {
      await expect(toc).toHaveCSS('position', 'sticky');
      await expect(toc.getByRole('navigation', {name:'이 페이지 목차'})).toBeVisible();
    } else {
      await toc.locator(':scope > summary').click();
      await toc.locator('a[href$="section=data-grid-props-title"]').press('Enter');
      await expect(page.locator('#data-grid-props-title')).toBeFocused();
      await expect(toc).not.toHaveAttribute('open');
    }
  }
});

test('closing the wide view keeps search, sort, selection and scroll, and Escape returns focus to the toggle', async ({page}) => {
  await page.goto(route);
  const name = grids[0];
  const grid = gridFor(page, name);
  const search = grid.getByRole('searchbox', {name:'프로젝트 검색', exact:true});
  await search.fill('개선');
  await grid.getByRole('button', {name:'예산', exact:true}).click();
  const budget = grid.locator('thead th').filter({hasText:'예산'}).first();
  await expect(budget).toHaveAttribute('aria-sort', 'ascending');
  await grid.locator('tbody tr[data-grid-row-id]').first().getByRole('checkbox').check();
  await expect(grid.locator('.idsDataGrid-selectionCount')).toHaveText('1개 선택됨');
  const scroll = grid.locator('.idsDataGrid-scroll');
  await scroll.evaluate(node => { node.scrollLeft = 180; });
  const scrollLeft = await scroll.evaluate(node => node.scrollLeft);
  expect(scrollLeft).toBeGreaterThan(100);
  const pageY = await page.evaluate(() => window.scrollY);
  const firstRow = await grid.locator('tbody tr[data-grid-row-id]').first().getAttribute('data-grid-row-id');

  const toggle = openButton(page, name);
  await toggle.focus();
  await page.keyboard.press('Enter');
  const dialog = dialogFor(page, name);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog).toBeFocused();
  // The document behind the example is inert but keeps its contents and position.
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', true);
  await expect(page.locator('#sidebar')).toHaveJSProperty('inert', true);
  await expect(page.locator('.docs-toc')).toHaveJSProperty('inert', true);
  await expect(search).toHaveValue('개선');
  await expect(budget).toHaveAttribute('aria-sort', 'ascending');
  await expect(grid.locator('.idsDataGrid-selectionCount')).toHaveText('1개 선택됨');
  // The shell shortcut does not reach the inert search behind the example.
  await page.keyboard.press('/');
  await expect(page.getByRole('dialog', {name:'문서 검색', exact:true})).toBeHidden();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(closeButton(page, name)).toBeFocused();

  // Escape in a filled search box clears it first and keeps the wide view.
  await search.fill('개선 흐름');
  await search.press('Escape');
  await expect(dialog).toBeVisible();
  await search.fill('개선');
  await budget.getByRole('button', {name:'예산', exact:true}).focus();
  await page.keyboard.press('Escape');

  await expect(dialog).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await expect(toggle).toBeInViewport();
  expect(Math.abs(await page.evaluate(() => window.scrollY) - pageY)).toBeLessThanOrEqual(1);
  await expect(page.locator('.docs-topbar')).toHaveJSProperty('inert', false);
  await expect(page.locator('.docs-toc')).toHaveJSProperty('inert', false);
  await expect(search).toHaveValue('개선');
  await expect(budget).toHaveAttribute('aria-sort', 'ascending');
  await expect(grid.locator('.idsDataGrid-selectionCount')).toHaveText('1개 선택됨');
  await expect(grid.locator('tbody tr[data-grid-row-id]').first()).toHaveAttribute('data-grid-row-id', firstRow);
  expect(await scroll.evaluate(node => node.scrollLeft)).toBe(scrollLeft);
  expect(await page.evaluate(() => document.documentElement.classList.contains('site-example-expanded'))).toBe(false);
});

test('a wide view closed after the window narrows returns focus to its visible section heading', async ({page}) => {
  for (const close of ['button', 'Escape']) {
    await page.setViewportSize({width:1440, height:900});
    await page.goto('about:blank');
    await page.goto(route);
    const name = grids[1];
    await openButton(page, name).click();
    await expect(dialogFor(page, name)).toBeVisible();
    const sidebar = page.locator('#sidebar');
    // The hidden mobile menu and the expanded example can both make this sidebar inert.
    await page.setViewportSize({width:320, height:740});
    await expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    await page.setViewportSize({width:1440, height:900});
    await expect(sidebar).not.toHaveAttribute('aria-hidden', 'true');
    await expect(sidebar).toHaveJSProperty('inert', true);
    await page.setViewportSize({width:320, height:740});
    await expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    if (close === 'button') await closeButton(page, name).click();
    else await page.keyboard.press('Escape');
    await expect(dialogFor(page, name)).toHaveCount(0);
    await expect(sidebar).toHaveJSProperty('inert', true);
    await expect(openButton(page, name)).toBeHidden();
    const heading = page.getByRole('heading', {name:'가상 스크롤', level:2, exact:true});
    await expect(heading, close).toBeFocused();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    const [box, bar] = await Promise.all([heading.boundingBox(), page.locator('.docs-topbar').boundingBox()]);
    expect(box.y, close).toBeGreaterThanOrEqual(bar.y + bar.height - 0.5);
    expect(box.y + box.height, close).toBeLessThanOrEqual(740);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.setViewportSize({width:1440, height:900});
    await expect(sidebar).toHaveJSProperty('inert', false);
  }
});

test('narrow screens keep the grid at the content width without a wide view toggle', {tag:['@mobile', '@mobile-only']}, async ({page, isMobile}) => {
  test.skip(!isMobile, '좁은 화면 동작');
  await page.goto(route);
  for (const name of grids) await expect(openButton(page, name)).toBeHidden();
  const details = page.locator('.docs-toc');
  await expect(details).not.toHaveAttribute('open');
  await details.locator(':scope > summary').click();
  await details.locator('a[href$="section=data-grid-props-title"]').click();
  await expect(page.locator('#data-grid-props-title')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
