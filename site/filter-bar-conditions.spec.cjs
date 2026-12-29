const {test, expect} = require('@playwright/test');
const {near, resizeBar} = require('./tests/filter-bar-layout.cjs');
const {noOverflow, open, views} = require('./tests/playground.cjs');

// #305 #308 #309 #310: grouped conditions, a 12-column Grid in the bar, the place of the actions
// and detailed fields that open and close.
const box = locator => locator.evaluate(element => {
  const {left, right, top, bottom, width} = element.getBoundingClientRect();
  return {left, right, top, bottom, width};
});
const search = (page, name) => page.getByRole('search', {name, exact: true});
const visit = async page => {
  await page.goto('/index.html#/components/filter-bar');
  await expect(page.locator('#filter-bar-grid')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** How many of the 12 columns each field takes, line by line. */
const lines = form => form.evaluate(bar => {
  const grid = bar.querySelector('[data-ids-grid-breakpoint]');
  const rows = new Map();
  for (const item of grid.children) {
    const top = Math.round(item.getBoundingClientRect().top);
    rows.set(top, [...rows.get(top) ?? [], parseInt(getComputedStyle(item).gridColumnStart.replace('span ', ''), 10)]);
  }
  return [...rows.values()];
});

test('the 12-column fields follow the width of the bar and keep their text, focus and order', {tag: '@mobile'}, async ({page, isMobile}) => {
  await visit(page);
  const form = search(page, '12열 프로젝트 조회');
  const name = form.getByRole('searchbox', {name: '프로젝트명', exact: true});
  const output = page.locator('#filter-bar-grid output');
  await name.fill('포털');
  const input = await name.elementHandle();
  const widths = isMobile ? [['', [[12], [12], [12], [12]]]] : [
    ['390px', [[12], [12], [12], [12]]], ['639px', [[12], [12], [12], [12]]],
    ['640px', [[6, 3, 3], [12]]], ['959px', [[6, 3, 3], [12]]], ['960px', [[4, 2, 2, 4]]],
  ];
  for (const [width, expected] of widths) {
    if (width) await resizeBar(form, width);
    await expect.poll(() => lines(form), {message: width}).toEqual(expected);
    await expect(name).toBeFocused();
    expect(await name.evaluate((element, before) => element === before, input)).toBe(true);
    const [reset, submit] = [await box(form.getByRole('button', {name: '초기화', exact: true})), await box(form.getByRole('button', {name: '조회', exact: true}))];
    near(reset.top, submit.top, width + ' actions on one line');
    near(submit.right, (await box(form)).right, width + ' actions at the end');
  }
  await name.press('Enter');
  await expect(output).toHaveText('조회 조건 · 포털 · 전체 · 전체');
  await name.press('Tab');
  await expect(form.getByRole('button', {name: '프로젝트명 지우기'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(form.getByRole('combobox', {name: /^상태/})).toBeFocused();
  await form.getByRole('button', {name: '초기화', exact: true}).click();
  await expect(name).toHaveValue('');
  await expect(output).toHaveText('');
});

test('actions stay on one line in every layout, and stretch divides it equally', {tag: '@mobile'}, async ({page, isMobile}) => {
  await visit(page);
  const section = page.locator('#filter-bar-action-layout');
  const form = search(page, '버튼 배치 비교');
  const field = form.getByRole('searchbox', {name: '프로젝트명', exact: true});
  const reset = form.getByRole('button', {name: '초기화', exact: true});
  const submit = form.getByRole('button', {name: '검색', exact: true});
  const layout = name => section.getByRole('group', {name: 'actionLayout', exact: true}).getByRole('button', {name, exact: true}).click();
  const measure = async () => ({bar: await box(form), field: await box(field), reset: await box(reset), submit: await box(submit)});
  for (const width of isMobile ? [''] : ['320px', '390px', '720px']) {
    if (width) await resizeBar(form, width);
    for (const name of ['auto', 'bottom', 'stretch']) {
      await layout(name);
      const at = await measure(), message = `${name} ${width}`;
      near(at.reset.top, at.submit.top, message + ' one line');
      near(at.submit.right, at.bar.right, message + ' ends with the bar');
      expect(at.submit.left, message).toBeGreaterThan(at.reset.right);
      if (name !== 'auto') expect(at.reset.top, message).toBeGreaterThan(at.field.bottom);
      else if (width === '720px') expect(at.reset.top, message).toBeLessThan(at.field.bottom);
      if (name === 'stretch') {
        near(at.reset.left, at.bar.left, message + ' starts with the bar');
        near(at.reset.width, at.submit.width, message + ' equal widths');
      }
    }
  }
  // The end follows the writing direction.
  await layout('bottom');
  await form.evaluate(element => { element.dir = 'rtl'; });
  const rtl = await measure();
  near(rtl.submit.left, rtl.bar.left, 'rtl end');
  expect(rtl.reset.left).toBeGreaterThan(rtl.submit.right);
  await form.evaluate(element => element.removeAttribute('dir'));

  await field.fill('포털');
  await reset.click();
  await expect(section.locator('output')).toHaveText('검색 0회');
  await expect(field).toHaveValue('');
  await field.press('Tab');
  await expect(reset).toBeFocused();
  await reset.press('Tab');
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  await expect(section.locator('output')).toHaveText('검색 1회');
});

test('long labels and an extra action fit in equal parts at 320px', {tag: '@mobile'}, async ({page}) => {
  await visit(page);
  const form = search(page, '버튼 배치 비교');
  await page.locator('#filter-bar-action-layout').getByRole('button', {name: 'stretch', exact: true}).click();
  await resizeBar(form, '288px');
  const result = await form.evaluate(bar => {
    const submit = bar.querySelector('[type="submit"]');
    const area = submit.parentElement;
    const extra = submit.cloneNode(true);
    submit.textContent = '선택한 조건으로 프로젝트 검색';
    extra.type = 'button';
    extra.textContent = '조건 저장';
    area.append(extra);
    const boxes = [...area.children].map(button => button.getBoundingClientRect());
    return {
      widths: boxes.map(({width}) => width), tops: boxes.map(({top}) => top),
      clipped: [...area.children].some(button => button.scrollWidth > button.clientWidth || button.scrollHeight > button.clientHeight),
      overflow: bar.scrollWidth > bar.clientWidth,
    };
  });
  for (const width of result.widths) near(width, result.widths[0], 'equal widths');
  for (const top of result.tops) near(top, result.tops[0], 'one line');
  expect(result).toMatchObject({clipped: false, overflow: false});
});

test('closed details stay in the search, open for an invalid field and leave the tab order', views, async ({page}) => {
  await visit(page);
  const section = page.locator('#filter-bar-details');
  const form = search(page, '기본·상세 조건 조회');
  const toggle = form.getByRole('button', {name: '상세 필터', exact: true});
  const email = form.locator('input[type="email"]');
  const submit = form.getByRole('button', {name: '조회', exact: true});
  const reset = form.getByRole('button', {name: '초기화', exact: true});
  const output = section.locator('output');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(email).toBeHidden();
  await toggle.focus();
  await page.keyboard.press('Tab');
  await expect(reset).toBeFocused();

  const closed = await box(toggle), bar = await box(form);
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toBeFocused();
  const opened = await box(toggle);
  near(opened.top - (await box(form)).top, closed.top - bar.top, 'the button stays in place');
  expect((await box(email)).top).toBeGreaterThan(opened.bottom);
  expect((await box(submit)).top).toBeGreaterThan((await box(email)).bottom);
  await toggle.press('Tab');
  await expect(email).toBeFocused();
  await email.fill('minsu');
  await toggle.press('Space');
  await expect(email).toBeHidden();
  await expect(output).toContainText('결과 3건');

  // The browser blocks the search, so the field that stopped it has to be reachable.
  await submit.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(email).toBeFocused();
  await expect(email).toHaveValue('minsu');
  await expect(output).toContainText('결과 3건');

  await email.fill('minsu@example.com');
  await toggle.click();
  await expect(output).toContainText('결과 3건');
  await submit.click();
  await expect(output).toContainText('결과 2건');
  await expect(email).toBeHidden();
  const remove = form.getByRole('button', {name: '담당자 이메일 필터 해제: minsu@example.com', exact: true});
  await remove.press('Enter');
  await expect(output).toContainText('결과 3건');
  await expect(form.getByRole('searchbox')).toBeFocused();
  await expect(email).toHaveValue('');

  await toggle.click();
  await email.fill('jihoon@example.com');
  await toggle.click();
  await submit.click();
  await expect(output).toContainText('결과 1건');
  await reset.click();
  await expect(output).toContainText('결과 3건');
  await expect(email).toHaveValue('');
  expect(await noOverflow(page)).toBe(true);
});

test('values of one field stand beside its name once and are removed one by one or together', views, async ({page}) => {
  await visit(page);
  const section = page.locator('#filter-bar-groups');
  const form = search(page, '상태별 프로젝트 조회');
  const summary = form.getByRole('group', {name: '적용된 조건', exact: true});
  const values = summary.getByRole('list', {name: '상태', exact: true}).getByRole('listitem');
  await expect(values).toHaveText(['준비 중', '진행 중', '완료']);
  await expect(summary.getByText('상태', {exact: true})).toHaveCount(1);
  const remove = value => summary.getByRole('button', {name: `상태 필터 해제: ${value}`, exact: true});
  await remove('진행 중').press('Enter');
  await expect(values).toHaveText(['준비 중', '완료']);
  await expect(remove('완료')).toBeFocused();

  await section.getByRole('switch', {name: '같은 항목 묶기', exact: true}).press('Space');
  await expect(summary.getByRole('listitem')).toHaveText(['조회 범위 · 내가 참여한 프로젝트', '상태 · 준비 중', '상태 · 완료']);
  await section.getByRole('switch', {name: '같은 항목 묶기', exact: true}).press('Space');

  // Clearing the field leaves the applied conditions; clearing those keeps the fixed one.
  await form.getByRole('button', {name: '입력 초기화', exact: true}).click();
  await expect(values).toHaveCount(2);
  await summary.getByRole('button', {name: '적용 조건 모두 해제', exact: true}).press('Enter');
  await expect(summary.getByRole('listitem')).toHaveText(['조회 범위 · 내가 참여한 프로젝트']);
  await expect(form.getByRole('combobox')).toBeFocused();
  expect(await noOverflow(page)).toBe(true);
});

test('long and mixed groups wrap inside a 320px bar', {tag: '@mobile'}, async ({page}) => {
  await visit(page);
  const form = search(page, '상태별 프로젝트 조회');
  await resizeBar(form, '288px');
  const list = form.getByRole('list', {name: '상태', exact: true});
  const fits = await list.evaluate(element => {
    const label = element.querySelector('li button').parentElement.firstElementChild;
    label.textContent = '2026년 하반기 고객 경험 개선과 파트너 포털 통합 검토 대기';
    const bar = element.closest('form'), edge = bar.getBoundingClientRect().right;
    return bar.scrollWidth <= bar.clientWidth && [...element.children].every(item => item.getBoundingClientRect().right <= edge + 1);
  });
  expect(fits).toBe(true);
  const name = await box(form.getByText('상태', {exact: true}).last());
  expect((await box(list)).left).toBeGreaterThan(name.right);
});

test('the editor combines both arrangements with the actions, details and groups, and copies the same bar', views, async ({page, context}) => {
  const playground = await open(page, context, 'filter-bar', 'FilterBar');
  const {preview, code} = playground;
  const bar = preview.getByRole('search');
  await expect(code).not.toContainText(/actionLayout|details|<Grid|group:/);
  await playground.choose('필드 배치', 'Grid 직접 구성');
  await playground.toggle('상태를 상세 조건으로');
  await playground.toggle('같은 항목 묶기');
  await expect(code).toContainText('<Grid container columns={12} gap="space-03">');
  await expect(code).toContainText("group: 'state'");
  await expect(bar.getByRole('list', {name: '상태', exact: true}).getByRole('listitem')).toHaveText(['진행 중', '검토 중']);
  for (const layout of ['bottom', 'stretch']) {
    await playground.choose('actionLayout', layout);
    await expect(code).toContainText(`actionLayout="${layout}"`);
    const [reset, submit] = [await box(bar.getByRole('button', {name: '초기화', exact: true})), await box(bar.getByRole('button', {name: '검색', exact: true}))];
    near(reset.top, submit.top, layout + ' one line');
    if (layout === 'stretch') near(reset.width, submit.width, 'equal widths');
  }
  const toggle = bar.getByRole('button', {name: '상세 필터', exact: true});
  await toggle.press('Enter');
  await expect(bar.getByRole('combobox', {name: /^상태/})).toBeVisible();
  await bar.getByRole('button', {name: '상태 필터 해제: 검토 중', exact: true}).press('Enter');
  await expect(preview.getByRole('status').filter({hasText: '결과'})).toHaveText('결과 1건');
  await playground.copy();
  await playground.resize('Home');
  expect(await noOverflow(page)).toBe(true);
});
