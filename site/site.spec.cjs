const { test, expect } = require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');

// Demo results, excluding the copy feedback status that every CodeBlock in the same section renders.
const demoStatus = scope => scope.getByRole('status').and(scope.page().locator(':not(.idsCodeBlock-root [role="status"], .site-example-message)'));

test('React text field examples support search clearing and password visibility', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/text-fields');
  const search = page.getByRole('searchbox', { name: '검색', exact: true });
  await search.fill('텍스트');
  await page.getByRole('button', { name: '검색 지우기', exact: true }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  const email = page.getByRole('textbox', { name: '이메일', exact: true });
  await email.fill('minsu@');
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await email.blur();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  // The field error, not the same message in the section's copy code.
  await expect(page.getByText('올바른 이메일 주소를 입력해주세요.').and(page.locator(':not(.idsCodeBlock-root *)'))).toBeVisible();
  await email.fill('minsu@example.com');
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  const password = page.getByLabel('비밀번호', { exact: true });
  await expect(password).toHaveAttribute('type', 'password');
  const showPassword = page.getByRole('button', { name: '비밀번호 표시', exact: true });
  await password.fill('');
  await expect(showPassword).toBeVisible();
  await password.fill('테스트 비밀번호');
  await showPassword.click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('테스트 비밀번호');
  await expect(password).toBeFocused();
  const hidePassword = page.getByRole('button', { name: '비밀번호 숨기기', exact: true });
  await password.press('Tab');
  await expect(hidePassword).toBeFocused();
  await hidePassword.press('Enter');
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('테스트 비밀번호');
});

test('inline multi-select removes and clears selected values', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/select');
  const section = page.locator('.idenflu-ui-section').filter({ has: page.getByRole('heading', { level: 2, name: '태그형 복수 선택', exact: true }) });
  const trigger = section.getByRole('combobox', { name: /^참여 팀:/ });
  const control = trigger.locator('..');
  await control.getByRole('button', { name: '디자인 제거', exact: true }).click();
  await expect(control.getByRole('button', { name: '디자인 제거', exact: true })).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await control.locator('..').locator('.idsSelect-popup').getByRole('option', { name: '개발', exact: true }).click();
  await expect(control.getByRole('button', { name: '개발 제거', exact: true })).toBeVisible();
  await control.getByRole('button', { name: '참여 팀 모두 지우기', exact: true }).click();
  await expect(control.getByRole('button', { name: '개발 제거', exact: true })).toHaveCount(0);
  await expect(control.locator('.idsSelect-tag')).toHaveCount(0);
});

test('theme toggle updates color codes and persists across reload', {tag:'@theme'}, async ({ page }) => {
  await page.goto('/index.html#/foundations/colors');
  const initial = await page.locator('html').getAttribute('data-theme');
  // Every swatch shows the hex code of the color it paints in the current theme.
  const readSwatches = () => page.locator('[data-color-token]').evaluateAll(items => items.map(item => {
    const paint = getComputedStyle(item.querySelector('.site-swatch')).backgroundColor;
    // color-mix() roles such as the dark --ids-surface paint color(srgb …) channels from 0 to 1.
    const srgb = paint.startsWith('color(srgb ');
    const channels = paint.match(/[\d.]+/g).map(Number).map((value, index) => srgb && index < 3 ? value * 255 : value);
    const hex = channels.length === 4 && channels[3] === 0 ? '' :
      '#' + channels.slice(0, 3).map(value => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase();
    return {token:item.dataset.colorToken, code:item.querySelector('code').textContent, hex};
  }));
  const codes = async () => Object.fromEntries((await readSwatches()).map(({token, code}) => [token, code]));
  const expectPaintedCodes = async () => {
    const swatches = await readSwatches();
    expect(swatches.map(({token}) => token)).toEqual(expect.arrayContaining(['--ids-primary', '--ids-primary-control', '--ids-surface-raised', '--ids-control-border', '--ids-danger']));
    for (const {token, code, hex} of swatches) {
      expect(code, token).toMatch(/^#[0-9A-F]{6}$/);
      expect(code, token).toBe(hex);
    }
    return codes();
  };
  await expect(page.locator('[data-color-token="--ids-primary"] code')).toHaveText(/^#[0-9A-F]{6}$/);
  const before = await expectPaintedCodes();
  await page.getByRole('button', { name: initial === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환' }).click();
  const expected = initial === 'dark' ? 'light' : 'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme', expected);
  await expect.poll(async () => (await codes())['--ids-primary']).not.toBe(before['--ids-primary']);
  const after = await expectPaintedCodes();
  for (const token of ['--ids-primary', '--ids-primary-control', '--ids-danger', '--ids-canvas']) expect(after[token], token).not.toBe(before[token]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', expected);
  await expect.poll(codes).toEqual(after);
});

test('topbar tooltips support keyboard focus and stay within the viewport', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/tooltip');
  const settings = page.getByRole('button', { name: '화면 조정', exact: true });
  const theme = page.locator('.docs-topbar .theme-toggle');
  for (const button of [settings, theme]) {
    await button.focus();
    const tooltip = button.locator('..').getByRole('tooltip');
    await expect(tooltip).toBeVisible();
    const bounds = await tooltip.boundingBox();
    const trigger = await button.boundingBox();
    expect(bounds.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width);
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await button.blur();
  }
  await theme.focus();
  await theme.click();
  const themeTooltip = theme.locator('..').getByRole('tooltip', {includeHidden:true});
  await expect(themeTooltip).toHaveText(await theme.getAttribute('aria-label'));
  await expect(themeTooltip).toBeHidden();
  await settings.click();
  await expect(page.getByRole('dialog', { name: '화면 조정' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '화면 조정' })).toBeHidden();
});

test('Tooltip closes after pointer and keyboard activation while the trigger keeps focus', {tag:'@mobile'}, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/tooltip');
  const button = page.getByRole('button',{name:'프로젝트 이름',exact:true});
  const tooltip = button.locator('..').getByRole('tooltip',{includeHidden:true});
  // Only focus that arrives from the keyboard shows the tooltip.
  const focusByKeyboard = async () => {
    await page.keyboard.press('Tab');
    await expect(button).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(button).toBeFocused();
  };
  if (!isMobile) {
    await button.hover();
    await expect(tooltip).toBeVisible();
  }
  await button.click();
  await expect(button).toBeFocused();
  await expect(tooltip).toBeHidden();
  if (!isMobile) {
    await page.getByRole('heading',{level:1,name:'Tooltip',exact:true}).hover();
    await expect(button).toBeFocused();
    await expect(tooltip).toBeHidden();
    await button.hover();
    await expect(tooltip).toBeVisible();
  }
  await focusByKeyboard();
  await expect(tooltip).toBeVisible();
  await button.press('Enter');
  await expect(button).toBeFocused();
  await expect(tooltip).toBeHidden();
  await focusByKeyboard();
  await expect(tooltip).toBeVisible();
  await button.press('Space');
  await expect(button).toBeFocused();
  await expect(tooltip).toBeHidden();
});

test('basic React form validates, accepts corrected data and resets', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/patterns/form/basic');
  const example = page.locator('#form-basic');
  await example.getByRole('button', { name: '확인', exact: true }).click();
  const name = example.getByRole('textbox', { name: /이름/ });
  const email = example.getByRole('textbox', { name: /이메일/ });
  await expect(name).toBeFocused();
  await expect(example.getByText('이름을 입력해주세요.', { exact: true })).toBeVisible();
  await name.fill('김민수');
  await email.fill('minsu@example.com');
  await example.getByRole('button', { name: '확인', exact: true }).click();
  await expect(example.locator('form').getByRole('status')).toHaveText('기본 정보를 확인했습니다.');
  await example.getByRole('button', { name: '초기화' }).click();
  await expect(name).toHaveValue('');
  await expect(email).toHaveValue('');
});

test('chip selection and recipient editing update the visible state', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/chips');
  const selected = page.getByRole('button', { name: '개발', exact: true });
  await selected.click();
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  const input = page.getByRole('textbox', { name: '수신자', exact: true });
  await input.fill('김디자인');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  const added = page.getByRole('button', { name: '김디자인 제거' });
  await page.getByText('김디자인', { exact: true }).click();
  await expect(added).toBeVisible();
  await input.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(added).toBeFocused();
  await page.keyboard.press('Space');
  await expect(added).toHaveCount(0);
  await expect(input).toBeFocused();
  const initial = page.getByRole('button', { name: '홍길동 제거' });
  await initial.click();
  await expect(initial).toHaveCount(0);
  await page.getByRole('button', { name: '초기화' }).click();
  await expect(initial).toBeVisible();
});

test('table density preserves data while pagination changes rows and stepper moves between steps', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/table');
  const projects = page.getByRole('region', { name: '프로젝트 목록', exact: true });
  const projectSection = page.locator('.idenflu-ui-section').filter({ has: projects });
  const firstRow = projects.locator('tbody tr').first();
  await expect(firstRow).toContainText('디자인 시스템');
  const defaultHeight = (await firstRow.boundingBox()).height;
  await projectSection.getByRole('button', { name: 'SM', exact: true }).click();
  await expect(firstRow).toContainText('디자인 시스템');
  expect((await firstRow.boundingBox()).height).toBeLessThan(defaultHeight);
  await projectSection.getByRole('button', { name: 'LG', exact: true }).click();
  await expect(firstRow).toContainText('디자인 시스템');
  expect((await firstRow.boundingBox()).height).toBeGreaterThan(defaultHeight);
  await projectSection.getByRole('button', { name: '2페이지' }).click();
  await expect(firstRow).toContainText('고객 지원 워크스페이스');
  await expect(demoStatus(projectSection)).toContainText('5–8 / 16');
  await projectSection.getByRole('button', { name: '4페이지' }).click();
  await expect(demoStatus(projectSection)).toContainText('13–16 / 16');
  await expect(projectSection.getByRole('button', { name: '다음', exact: true })).toBeDisabled();
  await projectSection.getByRole('button', { name: 'MD', exact: true }).click();
  await expect(demoStatus(projectSection)).toContainText('13–16 / 16');
  await page.goto('/index.html#/components/stepper');
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await expect(page.getByRole('list', { name: '프로젝트 생성 단계' }).locator('[aria-current="step"]')).toContainText('팀원 초대');
});

test('table sections retain their rules and the scroll region is keyboard focusable', {tag:['@theme','@mobile']}, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/table');
  const billing = page.getByRole('region', { name: '11월 청구 내역' });
  const header = billing.locator('.idsTable-header .idsTable-headerCell').first();
  const bodyRows = billing.locator('.idsTable-body .idsTable-row');
  const footer = billing.locator('.idsTable-footer .idsTable-headerCell');
  await expect(header).toHaveCSS('border-top-width', '1px');
  await expect(footer).toHaveText('합계');
  await expect(footer).toHaveCSS('border-top-width', '1px');
  const sectionRule = await header.evaluate(cell => getComputedStyle(cell).borderBottomColor);
  await expect(bodyRows.last().locator('.idsTable-cell').first()).toHaveCSS('border-bottom-color', sectionRule);
  await expect(bodyRows.first().locator('.idsTable-cell').first()).not.toHaveCSS('border-bottom-color', sectionRule);
  await expect(footer).toHaveCSS('border-top-color', sectionRule);
  const bodyText = await bodyRows.first().locator('.idsTable-cell').first().evaluate(cell => ({
    color: getComputedStyle(cell).color, weight: getComputedStyle(cell).fontWeight,
  }));
  for (const cell of await billing.locator('.idsTable-footer .idsTable-cell').all()) {
    await expect(cell).toHaveCSS('color', bodyText.color);
    await expect(cell).toHaveCSS('font-weight', bodyText.weight);
  }

  await billing.focus();
  await expect(billing).toBeFocused();
  await expect(billing).not.toHaveCSS('box-shadow', 'none');
  if (isMobile) {
    expect(await billing.evaluate(region => region.scrollWidth)).toBeGreaterThan(await billing.evaluate(region => region.clientWidth));
    await billing.evaluate(region => { region.scrollLeft = 40; });
    expect(await billing.evaluate(region => region.scrollLeft)).toBeGreaterThan(0);
  }
});

test('list examples cap scrolling and fill the space between the title and selection summary', {tag:['@theme','@mobile']}, async ({ page }) => {
  await page.goto('/index.html#/components/list');
  const capped = page.getByRole('list', {name:'최대 높이가 있는 프로젝트 목록'});
  await expect(capped).toHaveCSS('max-height', '128px');
  await capped.press('End');
  await expect(capped).toBeFocused();
  await expect.poll(() => capped.evaluate(list => list.scrollTop)).toBeGreaterThan(0);

  const section = page.getByRole('region', {name:'남은 높이 채우기', exact:true});
  const filled = section.getByRole('group', {name:'프로젝트 목록'});
  // The selection summary; the section's CodeBlock has its own copy status.
  const summary = section.locator('p[role="status"]');
  const layout = () => filled.evaluate(list => ({
    height: list.clientHeight,
    contentHeight: list.scrollHeight,
    summaryOffset: list.nextElementSibling.getBoundingClientRect().bottom - list.parentElement.getBoundingClientRect().bottom,
    overflowWidth: list.scrollWidth - list.clientWidth,
  }));
  const initial = await layout();
  expect(initial.contentHeight).toBe(initial.height);
  expect(initial.summaryOffset).toBeCloseTo(0, 0);
  expect(initial.overflowWidth).toBe(0);

  await section.getByRole('button', {name:'항목 더 보기'}).click();
  const expanded = await layout();
  expect(expanded.height).toBe(initial.height);
  expect(expanded.contentHeight).toBeGreaterThan(expanded.height);
  await filled.evaluate(list => { list.scrollTop = list.scrollHeight; });
  expect(await filled.evaluate(list => list.scrollTop)).toBeGreaterThan(0);
  const project = filled.getByRole('button', {name:'웹사이트 개선'});
  await project.click();
  await expect(project).toHaveAttribute('aria-current', 'true');
  await expect(summary).toHaveText('선택: 웹사이트 개선');
  expect((await layout()).summaryOffset).toBeCloseTo(0, 0);
});

test('fill-height table keeps its header and footer at the viewport edges as rows grow', {tag:['@theme','@mobile']}, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/table');
  const region = page.getByRole('region', { name: '프로젝트 표 스크롤', exact: true });
  const addRow = page.getByRole('button', { name: '행 추가', exact: true });
  const rows = region.locator('.idsTable-body .idsTable-row');
  const layout = () => region.evaluate(viewport => {
    const top = viewport.getBoundingClientRect().top;
    const header = viewport.querySelector('.idsTable-header').getBoundingClientRect();
    const footer = viewport.querySelector('.idsTable-footer').getBoundingClientRect();
    const firstRow = viewport.querySelector('.idsTable-body .idsTable-row').getBoundingClientRect();
    const lastRow = viewport.querySelector('.idsTable-body .idsTable-row:last-child').getBoundingClientRect();
    return {
      headerOffset: header.top - top, footerGap: top + viewport.clientHeight - footer.bottom,
      gapAfterRows: footer.top - lastRow.bottom, firstRowHeight: firstRow.height,
      height: viewport.clientHeight, scrollTop: viewport.scrollTop, scrollHeight: viewport.scrollHeight,
    };
  });

  await expect(rows).toHaveCount(2);
  const initial = await layout();
  expect(initial.scrollHeight).toBe(initial.height);
  expect(initial.gapAfterRows).toBeGreaterThan(0);
  expect(initial.headerOffset).toBeCloseTo(0, 0);
  expect(initial.footerGap).toBeCloseTo(0, 0);

  for (let index = 0; index < 8; index++) await addRow.click();
  await expect(rows).toHaveCount(10);
  await expect(region.locator('.idsTable-footer')).toContainText('10개');
  const filled = await layout();
  expect(filled.height).toBe(initial.height);
  expect(filled.scrollHeight).toBeGreaterThan(filled.height);
  expect(filled.firstRowHeight).toBeCloseTo(initial.firstRowHeight, 0);

  await addRow.press('Tab');
  await expect(region).toBeFocused();
  await page.keyboard.press('End');
  await expect.poll(async () => (await layout()).scrollTop).toBeGreaterThan(0);
  const scrolled = await layout();
  expect(scrolled.headerOffset).toBeCloseTo(0, 0);
  expect(scrolled.footerGap).toBeCloseTo(0, 0);
  await region.evaluate(viewport => { viewport.scrollTop = viewport.scrollHeight; });
  expect((await layout()).gapAfterRows).toBeCloseTo(0, 0);

  if (isMobile) {
    const alignment = await region.evaluate(viewport => {
      viewport.scrollLeft = 100;
      const columnRight = section => viewport.querySelector(`${section} .idsTable-cell:last-child`).getBoundingClientRect().right;
      return { scrollLeft: viewport.scrollLeft, header: columnRight('.idsTable-header'), body: columnRight('.idsTable-body'), footer: columnRight('.idsTable-footer') };
    });
    expect(alignment.scrollLeft).toBeGreaterThan(0);
    expect(alignment.header).toBeCloseTo(alignment.body, 0);
    expect(alignment.footer).toBeCloseTo(alignment.body, 0);
  }

  await page.setViewportSize({ width: page.viewportSize().width, height: 410 });
  await expect.poll(async () => (await layout()).height).toBeLessThan(initial.height);
  expect((await layout()).footerGap).toBeCloseTo(0, 0);

  const firstCell = rows.first().locator('.idsTable-cell').first();
  await firstCell.evaluate(cell => {
    const button = document.createElement('button');
    button.textContent = '프로젝트 열기';
    cell.replaceChildren(button);
  });
  const bodyButton = firstCell.getByRole('button');
  await region.evaluate(viewport => { viewport.scrollTop = 35; viewport.scrollLeft = 0; });
  await bodyButton.focus();
  await expect(bodyButton).toBeFocused();
  await expect.poll(() => bodyButton.evaluate(button => {
    const header = button.closest('table').tHead;
    return header.getBoundingClientRect().bottom - button.getBoundingClientRect().top;
  })).toBeLessThan(1);
});

test('table rows highlight only in interactive tables and selection marks the chosen rows', {tag:['@theme','@mobile']}, async ({ page, isMobile }) => {
  await page.goto('/index.html#/components/table');
  const transparent = 'rgba(0, 0, 0, 0)';
  const projects = page.getByRole('region', { name: '프로젝트 목록', exact: true });
  // #117: column headers use the --ids-surface background and --ids-text color of the current theme.
  const headerTokens = await projects.evaluate(region => {
    const probe = document.createElement('span');
    region.append(probe);
    const resolved = ['surface', 'text'].map(name => {
      probe.style.color = `var(--ids-${name})`;
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return resolved;
  });
  expect(headerTokens).not.toContain(transparent);
  const columnHeader = projects.locator('thead th').first();
  await expect(columnHeader).toHaveCSS('background-color', headerTokens[0]);
  await expect(columnHeader).toHaveCSS('color', headerTokens[1]);
  const files = page.getByRole('region', { name: '공유 파일 목록', exact: true });
  const section = page.locator('.idenflu-ui-section').filter({ has: files });
  const rows = files.locator('tbody tr');
  await expect(rows.nth(1)).toHaveAttribute('data-selected', 'true');
  await expect(demoStatus(section)).toHaveText('1개 파일 선택');
  if (!isMobile) {
    const staticRow = projects.locator('tbody tr').first();
    await staticRow.hover();
    await expect(staticRow).toHaveCSS('background-color', transparent);
    const colors = await files.evaluate(region => {
      const probe = document.createElement('span');
      region.append(probe);
      const colors = ['hover', 'selected-hover'].map(state => {
        probe.style.backgroundColor = `var(--ids-surface-${state})`;
        return getComputedStyle(probe).backgroundColor;
      });
      probe.remove();
      return colors;
    });
    expect(new Set(colors).size).toBe(2);
    expect(colors).not.toContain(transparent);

    for (const [index, hover] of colors.entries()) {
      const row = rows.nth(index);
      await row.hover();
      await expect(row).toHaveCSS('background-color', hover);
      await page.mouse.down();
      try {
        await expect(row).toHaveCSS('background-color', hover);
      } finally {
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    }
  }
  await rows.nth(0).getByText('브랜드 가이드 v3.pdf', { exact: true }).click();
  await expect(rows.nth(0)).toHaveAttribute('data-selected', 'true');
  await expect(demoStatus(section)).toHaveText('2개 파일 선택');
  await section.getByRole('checkbox', { name: '브랜드 가이드 v3.pdf 선택' }).uncheck();
  await expect(rows.nth(0)).not.toHaveAttribute('data-selected');
  const all = section.getByRole('checkbox', { name: '모든 파일 선택' });
  await expect.poll(() => all.evaluate(input => input.indeterminate)).toBe(true);
  await all.check();
  await expect(files.locator('tbody tr[data-selected="true"]')).toHaveCount(5);
  await all.focus();
  await page.keyboard.press('Tab');
  await expect(section.getByRole('checkbox', { name: '브랜드 가이드 v3.pdf 선택' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(rows.nth(0)).not.toHaveAttribute('data-selected');
  await expect(rows.nth(0)).not.toHaveCSS('background-color', transparent);
  await section.getByRole('button', { name: '선택 해제' }).click();
  await expect(files.locator('tbody tr[data-selected="true"]')).toHaveCount(0);
  await expect(demoStatus(section)).toHaveText('선택한 파일 없음');
});

test('menu and popover apply actions report their result', {tag:['@mobile', '@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/dropdown-menu');
  const menu = page.locator('.idenflu-ui-section').filter({ has: page.getByRole('heading', { level: 2, name: '작업 메뉴', exact: true }) });
  const menuTrigger = menu.getByRole('button', { name: '더보기' });
  const actions = menu.getByRole('menu', { name: '작업 메뉴' });
  const editItem = actions.getByRole('menuitem', { name: '수정' });
  await menuTrigger.click();
  await expect(actions).toBeVisible();
  await expect(menuTrigger).toBeFocused();
  const idleBackground = await editItem.evaluate(element => getComputedStyle(element).backgroundColor);
  await page.keyboard.press('ArrowDown');
  await expect(editItem).toBeFocused();
  // Keyboard focus draws its own --ids-focus ring in addition to the hover background (#49).
  const focusColor = await editItem.evaluate(element => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--ids-focus)';
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(editItem).toHaveCSS('outline-style', 'solid');
  await expect(editItem).toHaveCSS('outline-width', '2px');
  await expect(editItem).toHaveCSS('outline-color', focusColor);
  await expect(editItem).not.toHaveCSS('background-color', idleBackground);
  await editItem.click();
  await expect(demoStatus(menu)).toHaveText('수정 동작을 선택했습니다.');
  // Opening from the keyboard focuses the first enabled item; ArrowUp wraps to the last one.
  await page.keyboard.press('Enter');
  await expect(actions).toBeVisible();
  await expect(editItem).toBeFocused();
  await page.keyboard.press('ArrowUp');
  const divider = actions.getByRole('separator');
  const deleteItem = actions.getByRole('menuitem', { name: '삭제' });
  const copyItem = actions.getByRole('menuitem', { name: '복사' });
  const shareItem = actions.getByRole('menuitem', { name: '공유' });
  await expect(divider).toBeVisible();
  expect(await divider.evaluate(element => getComputedStyle(element, '::before').borderTopWidth)).toBe('1px');
  await expect(shareItem).toBeDisabled();
  await expect(deleteItem).toBeFocused();
  const resolveTextColor = (item, token) => item.evaluate((element, token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
  const disabledColor = await resolveTextColor(shareItem, '--ids-text-disabled');
  await expect(shareItem).toHaveCSS('color', disabledColor);
  await expect(await expectIcon(shareItem, 'link')).toHaveCSS('stroke', disabledColor);
  const dangerColor = await resolveTextColor(deleteItem, '--ids-text-danger');
  await expect(deleteItem).toHaveCSS('color', dangerColor);
  await expect(await expectIcon(deleteItem, 'trash')).toHaveCSS('stroke', dangerColor);
  await expect(copyItem).not.toHaveCSS('color', dangerColor);
  await page.keyboard.press('ArrowUp');
  await expect(copyItem).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(deleteItem).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(demoStatus(menu)).toHaveText('삭제 동작을 선택했습니다.');
  await expect(menuTrigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(actions).toBeVisible();
  await expect(editItem).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(actions).toBeHidden();
  await expect(menuTrigger).toBeFocused();
  await page.keyboard.press('Space');
  await expect(actions).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(actions).toBeHidden();
  await expect(menuTrigger).not.toBeFocused();
  await page.goto('/index.html#/components/popover');
  const popover = page.locator('.idenflu-ui-section').filter({ has: page.getByRole('heading', { level: 2, name: '설정 팝오버', exact: true }) });
  const trigger = popover.getByRole('button', { name: '표시 설정', exact: true });
  await trigger.click();
  await popover.getByRole('checkbox', { name: '상태' }).uncheck();
  await popover.getByRole('button', { name: '적용' }).click();
  await expect(demoStatus(popover)).toHaveText('설명 표시 중');
  await expect(trigger).toBeFocused();
});

test('number examples support keyboard stepping and documented sizes', async ({ page }) => {
  await page.goto('/index.html#/components/number-fields');
  const input = page.getByRole('spinbutton', { name: '정수만 입력' });
  await input.press('ArrowUp');
  await expect(input).toHaveValue('13');
  await expect(page.getByRole('spinbutton', { name: '금액', exact: true })).toHaveValue('12,500');
  await expect(page.getByRole('spinbutton', { name: '소수 금액', exact: true })).toHaveValue('12,500.5');
  for (const size of ['SM', 'MD', 'LG']) await expect(page.getByRole('spinbutton', { name: `${size} 숫자 입력` })).toBeVisible();
});

test('selection controls synchronize mixed and all-selected states', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/selection');
  const examples = page.getByRole('region', { name: '선택 컨트롤', exact: true });
  const all = examples.getByRole('checkbox', { name: '전체 선택' });
  await expect(all).toHaveJSProperty('indeterminate', true);
  await all.check();
  await expect(examples.getByRole('checkbox', { name: '푸시 알림' })).toBeChecked();
  await expect(all).toHaveJSProperty('indeterminate', false);
  await examples.getByRole('checkbox', { name: '이메일 알림' }).uncheck();
  await expect(all).toHaveJSProperty('indeterminate', true);
  await expect(examples.getByRole('checkbox', { name: '비활성 옵션' })).toBeDisabled();
});

test('selection documents visible and accessible descriptions', {tag:['@mobile','@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/selection');
  const examples = page.getByRole('region', { name: 'description 예시' });
  const code = page.getByRole('region', { name: '선택 설명 예제 코드', exact: true });
  for (const [role, name, description] of [
    ['checkbox', '프로젝트 소식 받기', '새 기능과 주요 변경 사항을 이메일로 받습니다.'],
    ['radio', '즉시 받기', '새 알림이 생길 때마다 전송합니다.'],
    ['radio', '주간 요약', '매주 월요일에 지난주 알림을 한 번에 전송합니다.'],
    ['switch', '마감 알림', '마감 하루 전에 알림을 보냅니다.'],
  ]) {
    await expect(examples.getByRole(role, { name, exact: true })).toHaveAccessibleDescription(description);
    await expect(examples.getByText(description, { exact: true })).toBeVisible();
    await expect(code).toContainText(`description="${description}"`);
  }
  await examples.getByRole('radio', { name: '주간 요약' }).check();
  await expect(examples.getByRole('radio', { name: '즉시 받기' })).not.toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test('switch tracks and thumbs follow the selection size tokens', {tag:['@mobile','@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/selection');
  const sizes = page.locator('.idenflu-ui-section').filter({
    has: page.getByRole('heading', { name: '스위치 사이즈', exact: true }),
  });
  for (const [size, width, height, thumb] of [
    ['SM', 28, 16, 12],
    ['MD', 36, 20, 16],
    ['LG', 44, 24, 20],
  ]) {
    const example = sizes.getByRole('group', { name: `${size} 스위치 예시` });
    for (const [label, thumbStart] of [['이메일 알림', width - thumb - 2], ['자동 저장', 2]]) {
      const control = example.getByRole('switch', { name: label, exact: true });
      const track = control.locator('..').locator('.idsSelection-indicator');
      await expect(track).toHaveCSS('width', `${width}px`);
      await expect(track).toHaveCSS('height', `${height}px`);
      expect(await track.evaluate(element => {
        const style = getComputedStyle(element, '::after');
        return [style.width, style.height, style.insetInlineStart];
      })).toEqual([`${thumb}px`, `${thumb}px`, `${thumbStart}px`]);
    }
  }
});

test('disabled checkboxes and radios use the disabled background token', {tag:['@mobile','@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/selection');
  const examples = page.getByRole('region', { name: '선택 컨트롤', exact: true });
  const disabledBackground = await examples.evaluate(section => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--ids-surface-disabled)';
    section.append(probe);
    const background = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return background;
  });
  for (const [role, name] of [
    ['checkbox', '비활성 옵션'],
    ['radio', '비활성'],
  ]) {
    const control = examples.getByRole(role, { name, exact: true });
    await expect(control).toBeDisabled();
    const indicator = control.locator('..').locator('.idsSelection-indicator');
    await expect(indicator).toHaveCSS('background-color', disabledBackground);
    await expect(indicator).toHaveCSS('opacity', '1');
  }
});

test('disabled switches fade the track color for each state', {tag:['@mobile','@theme']}, async ({ page }) => {
  await page.goto('/index.html#/components/selection');
  const examples = page.getByRole('region', { name: '선택 컨트롤', exact: true });
  for (const [activeName, disabledName] of [
    ['자동 저장', '비활성 스위치'],
    ['알림', '켜진 비활성 스위치'],
  ]) {
    const active = examples.getByRole('switch', { name: activeName, exact: true });
    const disabled = examples.getByRole('switch', { name: disabledName, exact: true });
    await expect(disabled).toBeDisabled();
    const activeTrack = active.locator('..').locator('.idsSelection-indicator');
    const disabledTrack = disabled.locator('..').locator('.idsSelection-indicator');
    const expectedBackground = await activeTrack.evaluate(track => {
      const color = getComputedStyle(track).backgroundColor;
      const probe = document.createElement('span');
      probe.style.backgroundColor = `color-mix(in srgb, ${color} 60%, transparent)`;
      track.parentElement.append(probe);
      const background = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return background;
    });
    const thumbStyle = track => track.evaluate(element => {
      const thumb = getComputedStyle(element, '::after');
      return [thumb.backgroundColor, thumb.insetInlineStart];
    });
    await expect(disabledTrack).toHaveCSS('background-color', expectedBackground);
    await expect(disabledTrack).toHaveCSS('opacity', '1');
    expect(await thumbStyle(disabledTrack)).toEqual(await thumbStyle(activeTrack));
  }
});

test('drawer validates, discards canceled changes, and restores saved settings', {tag:'@mobile'}, async ({ page }) => {
  await page.goto('/index.html#/components/drawer');
  const trigger = page.getByRole('button', { name: '상세 정보 열기' });
  const dialog = page.getByRole('dialog', { name: '프로젝트 설정' });
  await trigger.click();
  const name = dialog.getByRole('textbox', { name: '프로젝트 이름' });
  await name.fill('   ');
  await dialog.getByRole('button', { name: '저장' }).click();
  await expect(dialog.getByText('프로젝트 이름을 입력해주세요.')).toBeVisible();
  await expect(name).toBeFocused();
  await name.fill('취소할 이름');
  await dialog.getByRole('button', { name: '취소' }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(name).toHaveValue('디자인 시스템');
  await name.fill('  새 프로젝트  ');
  await dialog.getByRole('button', { name: '저장' }).click();
  const editing = page.locator('.idenflu-ui-section').filter({ has: page.getByRole('heading', { level: 2, name: '설정 편집', exact: true }) });
  await expect(demoStatus(editing)).toHaveText('새 프로젝트 설정을 저장했습니다.');
  await trigger.click();
  await expect(name).toHaveValue('새 프로젝트');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
