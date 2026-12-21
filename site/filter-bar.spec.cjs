const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/filter-bar');
  await expect(page.locator('#filter-bar-period')).toBeVisible();
});

test('period chips reflect partial dates and move focus to the neighbour or the first field',
  {tag:'@mobile'}, async ({page}) => {
    const form = page.getByRole('search', {name:'기간별 프로젝트 조회'});
    const [start, end] = await form.locator('input:not([type=hidden])').all();
    const apply = form.getByRole('button', {name:'조회', exact:true});
    const chips = form.locator('.idsChip-remove');
    await apply.click();
    await expect(form.getByRole('list')).toContainText('기간 · 2026-07-01 ~ 2026-12-31');
    await chips.last().click();
    await expect(chips.first()).toBeFocused();
    await end.fill('');
    await form.getByLabel('담당자').fill('김민수');
    await apply.click();
    await expect(form.getByRole('list')).toContainText('기간 · 2026-07-01부터');
    await chips.first().click();
    await expect(chips.first()).toBeFocused();
    await expect(start).toHaveValue('');
    await expect(end).toHaveValue('');
    await chips.first().click();
    await expect(start).toBeFocused();
  });

test('a failed request keeps the last successful query and retries its own input',
  {tag:'@mobile'}, async ({page}) => {
    const demo = page.locator('#filter-bar-failure');
    await demo.getByRole('button', {name:'실패 재현'}).click();
    await expect(demo.getByRole('alert')).toContainText('조회에 실패');
    await expect(demo.getByRole('list')).toContainText('검색어 · 디자인');
    await expect(demo.locator('output')).toContainText('디자인 시스템 v2');
    await demo.getByLabel('검색어', {exact:true}).fill('다른 검색어');
    await demo.getByRole('button', {name:'다시 시도'}).click();
    await expect(demo.getByRole('alert')).toHaveCount(0);
    await expect(demo.getByRole('list')).toContainText('검색어 · 모바일');
    await expect(demo.locator('output')).toContainText('모바일 앱 온보딩');
    await expect(demo.locator('output')).toContainText('2건');
  });

test('a summary without fields returns focus to the drawer trigger', {tag:'@mobile'}, async ({page}) => {
  const form = page.getByRole('search', {name:'프로젝트 조건 요약'});
  const trigger = form.getByRole('button', {name:'조건 설정'});
  await trigger.click();
  const drawer = page.getByRole('dialog', {name:'조건 설정'});
  await drawer.getByRole('button', {name:'적용'}).click();
  await expect(drawer).toBeHidden();
  const chips = form.locator('.idsChip-remove');
  await chips.first().click();
  await chips.first().click();
  await expect(trigger).toBeFocused();
  await expect(chips).toHaveCount(0);
});

test('field widths, wrapping, actions and surface stay inside the bar',
  {tag:['@mobile','@theme']}, async ({page,isMobile}) => {
    const width = page.locator('#filter-bar-width');
    const keyword = width.locator('.projectKeyword');
    const state = width.locator('.projectState');
    if (!isMobile) expect((await keyword.boundingBox()).width).toBeGreaterThan((await state.boundingBox()).width);
    await width.getByRole('button',{name:'320px로 보기'}).click();
    expect((await keyword.boundingBox()).y).toBeLessThan((await state.boundingBox()).y);
    for (const id of ['width','many','surface','period']) {
      const form = page.locator('#filter-bar-' + id + ' form');
      const layout = await form.evaluate(bar => {
        const root = bar.getBoundingClientRect();
        const fields = Array.from(bar.querySelectorAll('.idsFilterBar-fields > :not(style), .idsFilterBar-actions'), e=>e.getBoundingClientRect());
        return fields.every((a,i) => a.left >= root.left-1 && a.right <= root.right+1 &&
          fields.slice(i+1).every(b => b.left >= a.right-1 || b.top >= a.bottom-1));
      });
      expect(layout,id).toBe(true);
    }
    const many = page.locator('#filter-bar-many form');
    const dates = await many.locator('.projectDates').boundingBox();
    expect(dates.y).toBeGreaterThan((await many.getByText('프로젝트명', {exact:true}).boundingBox()).y);
    const buttons = many.locator('.idsFilterBar-actions button');
    const [reset, submit] = await buttons.evaluateAll(list=>list.map(e=>e.getBoundingClientRect()));
    expect(reset.top).toBe(submit.top);
    const bounds = await many.boundingBox();
    expect(submit.right).toBeCloseTo(bounds.x + bounds.width, 0);
    if (!isMobile) expect(submit.bottom).toBeCloseTo(dates.y + dates.height, 0);
    const surface = page.locator('#filter-bar-surface form');
    await expect(surface).toHaveCSS('border-top-width','1px');
    const colors = await surface.evaluate(e => [
      getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('.idsField-group')).borderTopColor,
    ]);
    expect(colors[0]).not.toBe(colors[1]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  });
