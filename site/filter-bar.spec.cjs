const { test, expect } = require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/filter-bar');
  await expect(page.locator('#filter-bar-period')).toBeVisible();
});

// The same layout checks run against the copied examples in copied-workflows.spec.cjs.
const {
  near, measure, expectButtonsAtEnd, expectRows, expectManyGrid, expectDefaultRootFontSize,
  resizeBar, expectManyBoundaries, expectManySearchAndReset, manyGridSelector,
} = require('./tests/filter-bar-layout.cjs');

// The status field keeps the height of its neighbours with or without a selection.
// actions: 'beside' ends the last input line, 'below' sits under every input.
async function expectSubmitLayout(form, message, {oneRow, actions}) {
  const layout = await measure(form, '.project-filter-fields > :not(style)');
  const {fields, buttons} = layout;
  expect(fields.map(field => field.label), message).toEqual(['프로젝트명', '담당 팀', '상태']);
  for (const field of fields) {
    near(field.height, fields[0].height, message + ' ' + field.label + ' height');
    near(field.control.height, fields[0].control.height, message + ' ' + field.label + ' input height');
  }
  if (oneRow) expectRows([fields], message);
  expectButtonsAtEnd(layout, message);
  const last = fields.at(-1);
  if (actions === 'beside') {
    near(buttons[0].bottom, last.control.bottom, message + ' actions on the input line');
    expect(buttons[0].left, message).toBeGreaterThan(last.right);
  } else {
    expect(buttons[0].top, message + ' actions below').toBeGreaterThan(Math.max(...fields.map(field => field.control.bottom)));
  }
}

test('period chips reflect partial dates and move focus to the neighbour or the first field',
  {tag:'@mobile'}, async ({page}) => {
    const form = page.getByRole('search', {name:'기간별 프로젝트 조회'});
    const [start, end] = await form.locator('input:not([type=hidden])').all();
    const apply = form.getByRole('button', {name:'조회', exact:true});
    const chips = form.getByRole('list').getByRole('button');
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
  const chips = form.getByRole('list').getByRole('button');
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
      // The many example's fields sit in one Grid, so its cells are compared instead of the Grid's box.
      const layout = await form.evaluate((bar, grid) => {
        const root = bar.getBoundingClientRect();
        const fields = Array.from(bar.querySelectorAll(
          `.project-filter-fields > :not(style):not([data-project-filters]), ${grid} > *, .project-filter-actions`), e=>e.getBoundingClientRect());
        return {count: fields.length, inside: fields.every((a,i) => a.left >= root.left-1 && a.right <= root.right+1 &&
          fields.slice(i+1).every(b => b.left >= a.right-1 || b.top >= a.bottom-1))};
      }, manyGridSelector);
      expect(layout.inside,id).toBe(true);
      expect(layout.count,id).toBe({width:3, many:6, surface:2, period:3}[id]);
    }
    const surface = page.locator('#filter-bar-surface form');
    await expect(surface).toHaveCSS('border-top-width','1px');
    const colors = await surface.evaluate(e => [
      getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('input[type="search"]').parentElement).borderTopColor,
    ]);
    expect(colors[0]).not.toBe(colors[1]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  });

test('the submitted search keeps the status field one line high and its × apart from the chips',
  {tag:['@mobile','@theme']}, async ({page, isMobile}) => {
    const demo = page.locator('#filter-bar-submit');
    const form = demo.getByRole('search', {name:'프로젝트 검색', exact:true});
    const status = form.getByRole('combobox', {name:/^상태:/});
    const clear = form.getByRole('button', {name:'상태 모두 지우기', exact:true});
    const applied = form.getByRole('group', {name:'적용된 조건', exact:true}).getByRole('listitem');
    const note = demo.locator('p[role="status"]');
    // Desktop ends at 1280px (about 764px of content), where the actions sit under the inputs.
    const layout = isMobile ? {oneRow:false, actions:'below'} : {oneRow:true, actions:'below'};
    await page.evaluate(() => document.fonts.ready);
    const expectAllColors = async () => {
      const team = form.locator('.idsSelect-valueText').filter({hasText:'전체 팀'});
      const statusText = form.getByText('전체 상태', {exact:true});
      await expect(statusText).toHaveCSS('color', await team.evaluate(node => getComputedStyle(node).color));
    };
    await expectAllColors();
    await expect(clear).toHaveCount(0);
    if (isMobile) await expectSubmitLayout(form, 'mobile', layout);
    else {
      await expectSubmitLayout(form, '1440px', {oneRow:true, actions:'beside'});
      await form.evaluate(bar => { bar.style.width = '30rem'; });
      await expectSubmitLayout(form, 'bar 30rem', {oneRow:false, actions:'beside'});
      await form.evaluate(bar => bar.style.removeProperty('width'));
      await page.setViewportSize({width:1280, height:1000});
      await expectSubmitLayout(form, '1280px', layout);
    }

    await status.click();
    await page.getByRole('option', {name:'진행 중', exact:true}).click();
    await status.press('Escape');
    await expect(status).toHaveAccessibleName('상태: 진행 중');
    await expect(clear).toBeVisible();
    await expectSubmitLayout(form, 'one status', layout);
    await status.click();
    for (const name of ['준비 중', '검토 중', '완료']) await page.getByRole('option', {name, exact:true}).click();
    await status.press('Escape');
    await expectSubmitLayout(form, 'four statuses', layout);

    await form.getByRole('button', {name:'검색', exact:true}).click();
    await expect(note).toHaveText('조회 1회 · 결과 6건');
    await expect(applied).toHaveCount(4);
    // The × in the field clears only the selection being edited.
    await clear.click();
    await expect(clear).toHaveCount(0);
    await expect(status).toBeFocused();
    await expect(status).toHaveAccessibleName('상태: 전체 상태');
    await expect(applied).toHaveCount(4);
    await expect(note).toHaveText('조회 1회 · 결과 6건 · 변경한 조건이 아직 적용되지 않았습니다.');
    await expectAllColors();
    await expectSubmitLayout(form, 'cleared statuses', layout);
    // The × of an applied condition queries again without it.
    await form.getByRole('button', {name:'상태 필터 해제: 완료', exact:true}).click();
    await expect(applied).toHaveCount(3);
    await expect(note).toContainText('조회 2회 · 결과 5건');
    await form.getByRole('button', {name:'초기화', exact:true}).click();
    await expect(applied).toHaveCount(0);
    await expect(note).toHaveText('조회 3회 · 결과 6건');
  });

// #118: the fields sit in a Grid with container columns, without layout CSS of the example's own.
// #205: the search button holds an icon and text, and used to lose the gap between them while loading.
test('the search button keeps its width while loading, so the reset button stays in place',
  {tag:['@mobile','@theme']}, async ({page}) => {
    const form = page.locator('#filter-bar-submit').getByRole('search', {name:'프로젝트 검색', exact:true});
    const search = form.getByRole('button', {name:'검색', exact:true});
    const reset = form.getByRole('button', {name:'초기화', exact:true});
    await expectIcon(reset, 'filter-clear');
    await page.evaluate(() => document.fonts.ready);
    await search.scrollIntoViewIfNeeded();
    // Offsets inside the form, so scrolling the page does not count as movement.
    const boxes = () => form.evaluate(element => {
      const origin = element.getBoundingClientRect();
      return [...element.querySelectorAll('.project-filter-actions button')].filter(button => /^(검색|초기화)$/.test(button.textContent.trim())).map(button => {
        const {left, top, width, height} = button.getBoundingClientRect();
        return [left - origin.left, top - origin.top, width, height].map(value => Math.round(value * 10) / 10);
      });
    });
    const before = await boxes();
    expect(before).toHaveLength(2);
    await search.press('Enter');
    await expect(search).toHaveAttribute('aria-busy', 'true');
    await expect(search.locator(':scope > [aria-hidden="true"]')).toBeVisible();
    expect(await boxes()).toEqual(before);
    await expect(search).toBeEnabled();
    await expect(search).toBeFocused();
    expect(await boxes()).toEqual(before);
    await expect(reset).toBeEnabled();
  });

// #304 #306: conditions removed while a query runs add up, and the note follows the edited fields.
test('conditions removed one after another leave only the last request and keep the edited keyword',
  {tag:'@mobile'}, async ({page, isMobile}) => {
    await page.clock.install({time:new Date('2026-11-04T00:00:00Z')});
    await page.reload();
    const demo = page.locator('#filter-bar-submit');
    const form = demo.getByRole('search', {name:'프로젝트 검색', exact:true});
    const note = demo.locator('p[role="status"]');
    const keyword = form.getByRole('searchbox', {name:'프로젝트명', exact:true});
    const status = form.getByRole('combobox', {name:/^상태:/});
    const applied = form.getByRole('group', {name:'적용된 조건', exact:true}).getByRole('listitem');
    const removeButton = name => form.getByRole('button', {name, exact:true});
    await expect(note).toHaveText('조회 0회 · 결과 6건');
    await page.clock.pauseAt(new Date('2026-11-04T00:05:00Z'));
    for (const press of [target => isMobile ? target.tap() : target.click(), target => target.press('Enter')]) {
      await keyword.fill('PRJ-00');
      await form.getByRole('combobox', {name:/^담당 팀/}).click();
      await page.getByRole('option', {name:'프로덕트 디자인', exact:true}).click();
      await status.click();
      await page.getByRole('option', {name:'진행 중', exact:true}).click();
      await status.press('Escape');
      await form.getByRole('button', {name:'검색', exact:true}).click();
      await expect(note).toContainText('조회 중…');
      await expect(note).not.toContainText('변경한 조건');
      await page.clock.runFor(600);
      await expect(applied).toHaveCount(3);
      await expect(note).toContainText('결과 1건');
      await keyword.fill('PRJ-003');
      await expect(note).toContainText('변경한 조건이 아직 적용되지 않았습니다.');

      await press(removeButton('검색어 필터 해제: PRJ-00'));
      await page.clock.runFor(300);
      await press(removeButton('담당 팀 필터 해제: 프로덕트 디자인'));
      // The first request would have answered by now.
      await page.clock.runFor(400);
      await expect(applied).toHaveCount(3);
      await page.clock.runFor(200);
      await expect(applied).toHaveCount(1);
      await expect(note).toContainText('결과 2건 · 변경한 조건이 아직 적용되지 않았습니다.');
      await expect(keyword).toHaveValue('PRJ-003');
      await expect(removeButton('상태 필터 해제: 진행 중')).toBeFocused();
      await press(removeButton('상태 필터 해제: 진행 중'));
      await page.clock.runFor(600);
      await expect(applied).toHaveCount(0);
      await expect(keyword).toBeFocused();
      await keyword.fill(' ');
      await expect(note).not.toContainText('변경한 조건');
      await expect(note).toContainText('결과 6건');
    }
  });

// #307: the search leads, and reset stays an outlined secondary action before it.
test('reset looks the same in both submitted searches and never submits', {tag:['@mobile','@theme']}, async ({page}) => {
  for (const [name, submitName] of [['프로젝트 검색', '검색'], ['프로젝트 상세 조회', '조회']]) {
    const form = page.getByRole('search', {name, exact:true});
    const buttons = form.locator('.project-filter-actions button');
    await expect(buttons).toHaveText(['초기화', submitName]);
    const style = await buttons.evaluateAll(nodes => nodes.map(node => {
      const probe = document.createElement('i');
      node.append(probe);
      const token = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
      const {color, backgroundColor, height} = getComputedStyle(node);
      const result = {type:node.type, color, backgroundColor, height, text:token('--ids-text'), secondary:token('--ids-text-secondary')};
      probe.remove();
      return result;
    }));
    expect(style.map(item => item.type)).toEqual(['button', 'submit']);
    expect([style[0].text, style[0].secondary]).toContain(style[0].color);
    expect(style[1].backgroundColor).not.toBe(style[0].backgroundColor);
    expect(style[0].height).toBe(style[1].height);
  }
  const demo = page.locator('#filter-bar-submit');
  await demo.getByRole('button', {name:'초기화', exact:true}).click();
  await expect(demo.locator('p[role="status"]')).toHaveText('조회 0회 · 결과 6건');
});

// #303: a narrow field shows the first selected name before the count.
test('a narrow status field shows the first name and the remaining count', {tag:'@mobile'}, async ({page, isMobile}) => {
  const form = page.locator('#filter-bar-submit').getByRole('search', {name:'프로젝트 검색', exact:true});
  const status = form.getByRole('combobox', {name:/^상태:/});
  const control = status.locator('..');
  const tags = form.getByRole('group', {name:'상태 선택 항목', exact:true}).locator(':scope > .idsSelect-tag');
  const more = form.getByRole('button', {name:/^상태 선택 항목 .*더 보기$/});
  await page.evaluate(() => document.fonts.ready);
  await status.click();
  for (const name of ['진행 중', '완료']) await page.getByRole('option', {name, exact:true}).click();
  await status.press('Escape');
  const height = await control.evaluate(node => node.getBoundingClientRect().height);
  const setWidth = width => control.evaluate((node, value) => { node.style.width = value; }, width);
  for (const width of ['170px', '']) {
    await setWidth(width);
    await expect(tags.first()).toContainText('진행 중');
    if (width) {
      await expect(tags).toHaveCount(1);
      await expect(more).toHaveText('+1개');
      await expect(tags.getByRole('button')).toHaveCount(0);
    }
    await expect(status).toHaveAccessibleName('상태: 진행 중, 완료');
    await expect(status).toBeFocused();
    near(await control.evaluate(node => node.getBoundingClientRect().height), height, `${width || 'full'} height`);
  }
  // The name opens the list, which removes a value that has no × of its own.
  await setWidth('170px');
  await expect(tags.getByRole('button')).toHaveCount(0);
  if (isMobile) await tags.tap();
  else await tags.click();
  await page.getByRole('option', {name:'진행 중', exact:true}).click();
  await expect(tags).toHaveText(['완료']);
  await expect(more).toHaveCount(0);
  await form.getByRole('button', {name:'상태 모두 지우기', exact:true}).click();
  await expect(tags).toHaveCount(0);
});

test('many fields share one grid whose columns follow the bar width', {tag:['@mobile','@theme']},
  async ({page, isMobile}) => {
    const section = page.locator('#filter-bar-many');
    const form = page.getByRole('search', {name:'프로젝트 상세 조회', exact:true});
    const status = form.getByRole('combobox', {name:/^상태:/});
    const clear = form.getByRole('button', {name:'상태 모두 지우기', exact:true});
    const owner = form.getByRole('textbox', {name:'담당자', exact:true});
    const output = section.locator('output');
    await page.evaluate(() => document.fonts.ready);
    // The example and its copied code place the fields with Grid props alone.
    await expect(section.locator('style')).toHaveCount(0);
    await expect(form.locator('[data-project-filters] > [data-project-period]')).toHaveCount(1);
    if (isMobile) await expectManyGrid(form, 1, 'mobile');
    else {
      expect(page.viewportSize().width).toBe(1440);
      await expectDefaultRootFontSize(page);
      await expectManyGrid(form, 3, '1440px');
      // The columns change without replacing the fields: the same input keeps its text and focus.
      await owner.fill('김민수');
      const input = await owner.elementHandle();
      const grid = await form.locator(manyGridSelector).elementHandle();
      await expectManyBoundaries(form, '1440px');
      await expect(owner).toBeFocused();
      await expect(owner).toHaveValue('김민수');
      expect(await owner.evaluate((element, before) => element === before, input)).toBe(true);
      expect(await form.locator(manyGridSelector).evaluate((element, before) => element === before, grid)).toBe(true);
      await owner.fill('');
      await expectManyGrid(form, 3, '1440px restored');
      await page.setViewportSize({width:1280, height:1000});
      await expectManyGrid(form, 3, '1280px');
      await page.setViewportSize({width:1440, height:1000});
    }
    // Status tags and the × stay inside the one-line field.
    await expect(clear).toHaveCount(0);
    await status.click();
    for (const name of ['준비 중', '진행 중', '완료']) await page.getByRole('option', {name, exact:true}).click();
    await status.press('Escape');
    await expect(clear).toBeVisible();
    if (isMobile) {
      await expectManyGrid(form, 1, 'mobile with statuses');
      await expectManySearchAndReset(page, form, output, 1, 'mobile');
      return;
    }
    await expectManyGrid(form, 3, '1440px with statuses');
    await expectManyBoundaries(form, '1440px with statuses');
    // The bar keeps the same columns in a narrower window, as its own width decides them.
    await page.setViewportSize({width:1280, height:1000});
    for (const [width, columns] of [['25.5rem', 1], ['26rem', 2], ['33rem', 2], ['39.5rem', 2], ['40rem', 3]]) {
      await resizeBar(form, width);
      await expectManyGrid(form, columns, '1280px bar ' + width);
    }
    await page.setViewportSize({width:1440, height:1000});
    // 조회 adds the applied conditions under the buttons and 초기화 restores the first layout, at every column count.
    for (const [width, columns] of [['320px', 1], ['416px', 2], ['640px', 3]]) {
      await resizeBar(form, width);
      await expectManySearchAndReset(page, form, output, columns, `bar ${width}`);
    }
  });

test('many fields summarize only entered conditions and answer a default query', {tag:['@mobile','@theme']},
  async ({page}) => {
    const section = page.locator('#filter-bar-many');
    const form = section.getByRole('search', {name:'프로젝트 상세 조회', exact:true});
    const summary = form.getByRole('group', {name:'적용된 조건', exact:true});
    const result = section.locator('output');
    const submit = form.getByRole('button', {name:'조회', exact:true});
    const owner = form.getByRole('textbox', {name:'담당자', exact:true});
    const status = form.getByRole('combobox', {name:/^상태:/});
    const clear = form.getByRole('button', {name:'상태 모두 지우기', exact:true});
    await expect(result).toBeEmpty();
    await owner.fill('   ');
    await submit.click();
    await expect(summary).toHaveCount(0);
    await expect(result).toHaveText('결과 4건 · 디자인 시스템 v2, 모바일 앱 온보딩, 파트너 포털, 결제 흐름 개선');

    await form.getByRole('combobox', {name:'담당 팀: 전체', exact:true}).click();
    await page.getByRole('option', {name:'디자인', exact:true}).click();
    await expect(result).toContainText('4건');
    await submit.click();
    await expect(summary.getByRole('listitem')).toHaveCount(1);
    await expect(summary.getByRole('listitem')).toContainText('담당 팀 · 디자인');
    await expect(result).toHaveText('결과 2건 · 디자인 시스템 v2, 모바일 앱 온보딩');

    // Like the first example, the status × shows only with a selection and clears only the field.
    await expect(status).toHaveAccessibleName('상태: 전체 상태');
    await expect(clear).toHaveCount(0);
    await status.click();
    await page.getByRole('option', {name:'완료', exact:true}).click();
    await status.press('Escape');
    await expect(clear).toBeVisible();
    await submit.click();
    await expect(summary.getByRole('listitem')).toHaveCount(2);
    await expect(summary.getByRole('listitem').last()).toContainText('상태 · 완료');
    await expect(result).toHaveText('결과 0건');
    await clear.click();
    await expect(clear).toHaveCount(0);
    await expect(status).toBeFocused();
    await expect(summary.getByRole('listitem')).toHaveCount(2);

    await form.getByRole('button', {name:'초기화', exact:true}).click();
    await expect(form.getByRole('combobox', {name:'담당 팀: 전체', exact:true})).toBeVisible();
    await expect(owner).toHaveValue('');
    await expect(summary).toHaveCount(0);
    await expect(result).toBeEmpty();
  });
