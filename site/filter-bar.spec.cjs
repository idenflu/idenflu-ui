const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
  await page.goto('/index.html#/components/filter-bar');
  await expect(page.locator('#filter-bar-period')).toBeVisible();
});

const near = (actual, expected, message) =>
  expect(Math.abs(actual - expected), `${message}: ${actual} vs ${expected}`).toBeLessThanOrEqual(1);

// The bar, its real field roots with their controls and the action buttons, in page coordinates.
function measure(form, fieldSelector) {
  return form.evaluate((bar, selector) => {
    const box = node => {
      const {left, right, top, bottom, width, height} = node.getBoundingClientRect();
      return {left, right, top, bottom, width, height};
    };
    return {
      bar: box(bar),
      fields: Array.from(bar.querySelectorAll(selector), field => ({
        ...box(field),
        label: field.querySelector('.idsField-label').textContent,
        // A TextField without prefix or suffix renders only its input, without a group.
        control: box(field.querySelector('.idsField-group, .idsSelect-trigger, .idsSelect-inlineControl') ??
          field.querySelector('.idsField-input')),
      })),
      buttons: Array.from(bar.querySelectorAll('.idsFilterBar-actions > button'), box),
    };
  }, fieldSelector);
}

// Reset and the submit button stay side by side at the end of the bar.
function expectButtonsAtEnd({bar, buttons: [reset, submit]}, message) {
  near(submit.top, reset.top, message + ' buttons on one row');
  expect(submit.left, message).toBeGreaterThan(reset.right);
  near(submit.right, bar.right, message + ' buttons at the end');
}

// Fields of a row start together and their inputs share a line.
function expectRows(rows, message) {
  rows.forEach((row, index) => {
    for (const field of row) {
      near(field.top, row[0].top, `${message} ${field.label} row`);
      near(field.control.bottom, row[0].control.bottom, `${message} ${field.label} input line`);
    }
    if (index) expect(row[0].top, message).toBeGreaterThan(Math.max(...rows[index - 1].map(field => field.bottom)));
  });
}

// The status field keeps the height of its neighbours with or without a selection.
// actions: 'beside' ends the last input line, 'below' sits under every input.
async function expectSubmitLayout(form, message, {oneRow, actions}) {
  const layout = await measure(form, '.idsFilterBar-fields > :not(style)');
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

// The many grid fills the bar: 3 columns from 40rem, 2 from 26rem, otherwise 1.
async function expectManyGrid(form, columns, message) {
  const layout = await measure(form, '.projectFields > *');
  const {bar, fields} = layout;
  const [name, team, status, owner, dates] = fields;
  expect(fields.map(field => field.label), message).toEqual(['프로젝트명', '담당 팀', '상태', '담당자', '기간']);
  near(name.left, bar.left, message + ' grid start');
  if (columns === 3) {
    expectRows([[name, team, status], [owner, dates]], message);
    near(owner.left, name.left, message + ' 담당자 start');
    near(dates.left, team.left, message + ' 기간 start');
    near(status.right, bar.right, message + ' 상태 end');
    near(dates.right, bar.right, message + ' 기간 end');
    for (const field of [team, status, owner]) near(field.width, name.width, message + ' ' + field.label + ' width');
  } else if (columns === 2) {
    expectRows([[name, team], [status, owner], [dates]], message);
    near(status.left, name.left, message + ' 상태 start');
    near(owner.left, team.left, message + ' 담당자 start');
    near(dates.left, bar.left, message + ' 기간 start');
    for (const field of [team, owner, dates]) near(field.right, bar.right, message + ' ' + field.label + ' end');
    for (const field of [team, status, owner]) near(field.width, name.width, message + ' ' + field.label + ' width');
  } else {
    expectRows(fields.map(field => [field]), message);
    for (const field of fields) {
      near(field.left, bar.left, message + ' ' + field.label + ' start');
      near(field.right, bar.right, message + ' ' + field.label + ' end');
    }
  }
  expectButtonsAtEnd(layout, message);
  expect(layout.buttons[0].top, message + ' actions below').toBeGreaterThan(Math.max(...fields.map(field => field.bottom)));
}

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
    const surface = page.locator('#filter-bar-surface form');
    await expect(surface).toHaveCSS('border-top-width','1px');
    const colors = await surface.evaluate(e => [
      getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('.idsField-group')).borderTopColor,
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
    await expect(note).toHaveText('조회 1회 · 결과 6건 · 편집한 조건은 아직 적용하지 않았습니다.');
    await expectSubmitLayout(form, 'cleared statuses', layout);
    // The × of an applied condition queries again without it.
    await form.getByRole('button', {name:'상태 필터 해제: 완료', exact:true}).click();
    await expect(applied).toHaveCount(3);
    await expect(note).toContainText('조회 2회 · 결과 5건');
    await form.getByRole('button', {name:'초기화', exact:true}).click();
    await expect(applied).toHaveCount(0);
    await expect(note).toHaveText('조회 3회 · 결과 6건');
  });

test('many fields share one grid whose columns follow the bar width', {tag:['@mobile','@theme']},
  async ({page, isMobile}) => {
    const form = page.getByRole('search', {name:'프로젝트 상세 조회', exact:true});
    const status = form.getByRole('combobox', {name:/^상태:/});
    await page.evaluate(() => document.fonts.ready);
    if (isMobile) await expectManyGrid(form, 1, 'mobile');
    else {
      await expectManyGrid(form, 3, '1440px');
      await page.setViewportSize({width:1280, height:1000});
      await expectManyGrid(form, 3, '1280px');
    }
    // Status tags and the × stay inside the one-line field.
    await status.click();
    for (const name of ['준비 중', '진행 중', '완료']) await page.getByRole('option', {name, exact:true}).click();
    await status.press('Escape');
    await expect(form.getByRole('button', {name:'상태 모두 지우기', exact:true})).toBeVisible();
    if (isMobile) {
      await expectManyGrid(form, 1, 'mobile with statuses');
      return;
    }
    // The container query reads the bar's own width, on both sides of each breakpoint.
    for (const [width, columns] of [['25.5rem', 1], ['26rem', 2], ['33rem', 2], ['39.5rem', 2], ['40rem', 3]]) {
      await form.evaluate((bar, value) => { bar.style.width = value; }, width);
      await expectManyGrid(form, columns, 'bar ' + width);
    }
  });

test('many fields summarize only entered conditions and answer a default query', {tag:'@mobile'},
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
