const {test, expect} = require('@playwright/test');
const columnCount = locator => locator.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length);

test('the Grid width demo compares equal columns and the 12-column layout', {tag:['@theme','@mobile']}, async ({page, isMobile}) => {
  await page.goto('/index.html#/components/grid?section=grid-container-columns-title');
  const section = page.locator('#grid-container-columns');
  const own = section.locator('#grid-container-own');
  const ratio = section.locator('#grid-ratio');
  const select = section.getByRole('combobox', {name:/^Grid 최대 너비:/});
  for (const [width, count] of [[320,1],[416,2],[640,3],[320,1]]) {
    await select.click();
    await page.getByRole('option', {name:`최대 ${width}px`, exact:true}).click();
    await expect(own).toHaveCSS('max-width', width + 'px');
    await expect.poll(() => columnCount(own)).toBe(isMobile ? 1 : count);
    expect(await columnCount(ratio)).toBe(12);
    const sizes = () => ratio.locator(':scope > *').evaluateAll(items => items.map(item => getComputedStyle(item).gridColumnStart));
    await expect.poll(sizes).toEqual(!isMobile && width === 640 ? ['span 6','span 3','span 3'] : ['span 12','span 12','span 12']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('Grid demos preserve form behavior, respond to controls and avoid horizontal overflow', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/grid');
  const section = page.locator('#grid-spans');
  const name = section.getByRole('textbox',{name:'프로젝트 이름',exact:true});
  const team = section.getByRole('combobox',{name:/^담당 팀:/});
  await team.click();
  await page.getByRole('option',{name:'플랫폼 개발',exact:true}).click();
  const visibility = section.getByRole('combobox',{name:/^공유 범위:/});
  await visibility.focus();
  await visibility.press('ArrowDown');
  await page.getByRole('option',{name:'워크스페이스에 공개',exact:true}).click();
  expect(await section.locator('form').evaluate(form => Object.fromEntries(new FormData(form)))).toMatchObject({team:'engineering',visibility:'workspace'});
  await name.fill('');
  await section.getByRole('button',{name:'프로젝트 만들기',exact:true}).click();
  await expect(name).toBeFocused();
  await expect(section.getByText('프로젝트 이름을 입력해주세요.',{exact:true})).toBeVisible();
  await name.fill('Grid 예제 프로젝트');
  await section.getByRole('button',{name:'프로젝트 만들기',exact:true}).click();
  // The form's result line; the section's CodeBlock has its own copy status.
  await expect(section.locator('p[role="status"]')).toHaveText('프로젝트를 만들었습니다: Grid 예제 프로젝트');
  await section.getByRole('button',{name:'입력 초기화',exact:true}).click();
  await expect(name).toHaveValue('디자인 시스템 개선');
  await expect(team).toContainText('프로덕트 디자인');
  await expect(visibility).toContainText('팀원에게 공개');
  await page.getByRole('combobox',{name:/^Grid 간격:/}).click();
  await page.getByRole('option',{name:'32px',exact:true}).click();
  await expect(page.locator('#grid-spacing-preview')).toHaveCSS('column-gap','32px');
  await page.getByRole('combobox',{name:/^Grid 간격:/}).click();
  await page.getByRole('option',{name:'var(--ids-space-06) · 여백 배율 반영',exact:true}).click();
  await expect(page.locator('#grid-spacing-preview')).toHaveCSS('column-gap','24px');
  await page.getByRole('combobox',{name:/^Grid 세로 정렬:/}).click();
  await page.getByRole('option',{name:'가운데 · center',exact:true}).click();
  await expect(page.locator('#grid-spacing-preview')).toHaveCSS('align-items','center');
  const cards = page.locator('#grid-responsive-cards');
  await expect.poll(() => columnCount(cards)).toBe((await cards.boundingBox()).width < 416 ? 1 : (await cards.boundingBox()).width < 960 ? 2 : 3);
  const grid = await page.locator('#grid-form-layout').boundingBox();
  expect((await page.locator('#grid-form-notice').boundingBox()).width).toBeCloseTo(grid.width, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test('migrated field, size and form layouts preserve their spacing and full-width rows', {tag:'@mobile'}, async ({page}) => {
  const mobile = page.viewportSize().width === 320;
  for (const [route, selector, count, rowGap, columnGap] of [
    ['components/text-fields','.site-field-grid',2,24,32],
    ['components/number-fields','.site-size-grid',3,24,24],
    ['patterns/form/basic','.form-pattern-grid',2,20,24],
  ]) {
    await page.goto(`/index.html#/${route}`);
    const grid = page.locator(selector).first();
    await expect(grid).toHaveClass(/\bidsGrid-root\b/);
    await expect.poll(() => columnCount(grid)).toBe(mobile ? 1 : count);
    await expect(grid).toHaveCSS('row-gap',`${rowGap}px`);
    await expect(grid).toHaveCSS('column-gap',`${columnGap}px`);
    for (const item of await grid.locator(':scope > .idsGrid-root').all()) {
      expect((await item.boundingBox()).width).toBeCloseTo((await grid.boundingBox()).width, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  }
});
