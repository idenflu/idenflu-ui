const {test, expect} = require('@playwright/test');
const {readFileSync} = require('node:fs');
const {noOverflow} = require('./tests/playground.cjs');

// 상태 비교 of the playground: the samples paint what the component paints for a real pointer and
// keyboard, the props and the view survive, and low contrast is reported where it is.
const address = (name, settings = '') => {
  const id = `${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}-playground-title`;
  return `/index.html#/playground?section=${id}${settings && `&props=${encodeURIComponent(settings)}`}`;
};
const comparison = '_view=states';
const view = page => {
  const area = page.locator('.playground-states');
  return {
    area,
    tab: name => page.getByRole('tab', {name, exact: true}),
    axis: name => area.getByRole('group', {name: '나눠 볼 속성', exact: true}).getByRole('button', {name, exact: true}),
    both: area.getByRole('switch', {name: '라이트·다크 나란히', exact: true}),
    theme: name => page.getByRole('group', {name: '미리보기 테마', exact: true}).getByRole('button', {name, exact: true}),
    table: name => area.getByRole('region', {name: new RegExp(`상태 비교표, ${name}$`)}),
    cell: (column, state, root = area) => root.locator(`[data-cell="${column}/${state}"]`),
    failures: area.locator('.playground-states-failures li'),
    option: (prop, value) => page.locator('.site-playground-controls').getByRole('group', {name: prop, exact: true}).getByRole('button', {name: value, exact: true}),
  };
};
const setTheme = (page, light, dark = '#7da9f0') => page.addInitScript(([light, dark]) => sessionStorage.setItem('idenflu-ui-theme-editor',
  JSON.stringify({brand: {name: 'team', light: {'--ids-primary': light}, dark: {'--ids-primary': dark}}, density: 'default'})), [light, dark]);

/** Everything a state may paint, for the component and each part of it. */
const looks = sample => sample.evaluate(root => [...root.querySelectorAll('*')].map(element => ['', '::before', '::after'].map(pseudo => {
  const style = getComputedStyle(element, pseudo || undefined);
  // The native input of Checkbox, Radio and Switch lies invisible over the drawn one.
  if (style.opacity === '0') return 'invisible';
  return ['color', 'background-color', 'background-image', 'border-color', 'border-style', 'border-width', 'box-shadow', 'outline-style', 'outline-color',
    'outline-width', 'outline-offset', 'text-decoration', 'opacity', 'transform', 'filter', 'visibility', 'z-index'].map(name => `${name}: ${style.getPropertyValue(name)}`).join('; ');
}).join(' | ')));

const field = 'input, textarea, [role="combobox"]';
// The part each component changes on. It is written here again, so a wrong part in the samples fails.
const interactive = {
  Button: {column: ['default', 'soft', 'outline', 'ghost'], hover: 'button', pressed: 'button', focus: 'button'},
  IconButton: {column: ['default', 'soft', 'outline', 'ghost'], hover: 'button', pressed: 'button', focus: 'button'},
  Link: {column: ['accent', 'inherit'], hover: 'a', focus: 'a'},
  Chip: {column: ['soft', 'outline', 'fill'], hover: 'button', focus: 'button', selected: 'button'},
  Checkbox: {column: ['md'], hover: 'label', focus: 'input', selected: 'label'},
  Radio: {column: ['md'], hover: 'label:has(input)', focus: 'input', selected: 'label:has(input)'},
  Switch: {column: ['md'], focus: 'input', selected: 'label'},
  TextField: {column: ['default', 'fill'], hover: field, focus: field},
  TextArea: {column: ['default', 'fill'], hover: field, focus: field},
  NumberField: {column: ['default', 'fill'], hover: field, pressed: 'button', focus: field},
  Select: {column: ['default', 'fill'], hover: field, focus: field},
  SearchSelect: {column: ['default', 'fill'], hover: field, focus: field},
  MultiSelect: {column: ['default', 'fill'], hover: field, focus: field},
  DatePicker: {column: ['default', 'fill'], hover: field, focus: field},
  DateRangePicker: {column: ['default', 'fill'], hover: field, focus: field},
  FileUpload: {column: ['top', 'left'], hover: 'input', focus: 'input'},
  FilterBar: {column: ['submit', 'live'], hover: 'li button', focus: 'li button'},
  Tabs: {column: ['md'], hover: '[role="tab"][aria-selected="false"]', focus: '[role="tab"][aria-selected="true"]', selectedHover: '[role="tab"][aria-selected="true"]'},
  DataGrid: {column: ['false'], hover: 'tbody td:nth-child(2)', focus: 'thead button', selected: 'tbody [type="checkbox"]'},
  TreeGrid: {column: ['md'], hover: 'tbody button', focus: 'tbody [tabindex="0"]', selected: 'tbody [type="checkbox"]'},
};

for (const [name, {column: columns, ...states}] of Object.entries(interactive)) {
  test(`${name} samples paint what a real pointer and keyboard paint`, {tag: '@theme'}, async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(address(name, comparison));
    const {cell} = view(page);
    await expect(cell(columns[0], 'rest')).toBeVisible();
    // The real component ends where the sample does; how it gets there is not compared.
    await page.addStyleTag({content: '*, *::before, *::after { transition: none !important; }'});
    for (const column of columns) {
      const live = cell(column, 'live').locator('[data-sample]');
      const sample = state => cell(column, state).locator('[data-sample]');
      const away = async () => {
        await page.mouse.move(2, 2);
        await page.evaluate(() => document.activeElement?.blur());
      };
      await live.scrollIntoViewIfNeeded();
      await away();
      const rest = await looks(live);
      expect(await looks(sample('rest')), `${column} rest`).toEqual(rest);
      for (const [state, target] of Object.entries(states)) {
        const part = live.locator(target).first();
        if (state === 'selected') {
          await part.click();
        } else if (state === 'focus') {
          await page.keyboard.press('Shift');
          await part.focus();
        } else {
          await part.hover();
          if (state === 'pressed') await page.mouse.down();
        }
        if (state === 'selected') await away();
        await expect.poll(() => looks(live), `${column} ${state}`).toEqual(await looks(sample(state)));
        expect(await looks(sample(state)), `${column} ${state} differs from rest`).not.toEqual(rest);
        // Leaving first ends a press without a click.
        await page.mouse.move(2, 2);
        await page.mouse.up();
        await away();
      }
    }
    expect(errors).toEqual([]);
  });
}

test('the props, the preview theme and what was typed survive the other view, and the columns follow the chosen control', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address('TextField'));
  const {tab, axis, cell, option, theme, area} = view(page);
  await option('variant', 'fill').press('Enter');
  await option('size', 'lg').press('Enter');
  await theme('내 테마 다크').press('Enter');
  const input = page.locator('.site-playground-preview input');
  await input.fill('비교 전 입력');

  await tab('상태 비교').press('Enter');
  await expect(tab('상태 비교')).toHaveAttribute('aria-selected', 'true');
  await expect(area).toContainText('size lg');
  await expect(area.locator('thead th').first()).toHaveText('상태');
  await expect(area.getByRole('columnheader')).toHaveText(['상태', 'default', 'fill']);
  // The theme of the preview is the theme of the comparison.
  await expect(area.getByRole('heading', {name: '내 테마 다크', exact: true})).toBeVisible();
  await expect(area.locator('.playground-states-area')).toHaveAttribute('data-theme', 'dark');
  await axis('size').press('Enter');
  await expect(area.getByRole('columnheader')).toHaveText(['상태', 'sm', 'md', 'lg']);
  await expect(area).toContainText('variant fill');
  const height = column => cell(column, 'rest').locator('input').evaluate(node => node.getBoundingClientRect().height);
  expect(await height('sm')).toBeLessThan(await height('md'));
  expect(await height('md')).toBeLessThan(await height('lg'));
  await expect(cell('md', 'error').locator('input')).toHaveAttribute('aria-invalid', 'true');
  await expect(cell('md', 'readonly').locator('input')).toHaveAttribute('readonly', '');
  await expect(cell('md', 'disabled').locator('input')).toBeDisabled();
  // Samples are for looking; the last row is for trying.
  expect(await cell('md', 'hover').locator('[data-sample]').evaluate(node => node.inert)).toBe(true);
  await cell('md', 'live').locator('input').fill('직접');
  await expect(cell('md', 'live').locator('input')).toHaveValue('직접');
  expect(await noOverflow(page)).toBe(true);

  await tab('속성과 코드').press('Enter');
  await expect(input).toHaveValue('비교 전 입력');
  await expect(option('variant', 'fill')).toHaveAttribute('aria-pressed', 'true');
  await expect(option('size', 'lg')).toHaveAttribute('aria-pressed', 'true');
  await expect(theme('내 테마 다크')).toHaveAttribute('aria-pressed', 'true');
});

test('another component, Back, a reload and a shared link keep the view', {tag: ['@mobile']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(address('Button', 'variant=outline&color=danger&size=md&disabled=false&loading=false'));
  const {tab, axis, both, area, option} = view(page);
  await tab('상태 비교').press('Enter');
  await axis('size').press('Enter');
  await both.press('Space');
  await expect(area.locator('.playground-states-theme')).toHaveCount(2);
  // The view stays out of the address, like the props.
  expect(page.url()).not.toContain('_view');
  await area.getByRole('button', {name: '비교 링크 복사', exact: true}).press('Enter');
  await expect(area.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const picker = page.getByRole('navigation', {name: '컴포넌트 선택', exact: true});
  const toggle = picker.getByRole('button', {name: /^컴포넌트 선택 · /});
  if (await toggle.isVisible()) await toggle.click();
  await picker.getByRole('link', {name: 'TextField', exact: true}).press('Enter');
  // The next component opens in the same view, with the same columns where it has them.
  await expect(area.getByRole('columnheader')).toHaveText(['상태', 'sm', 'md', 'lg', '상태', 'sm', 'md', 'lg']);
  await axis('variant').press('Enter');
  await page.goBack();
  await expect(area).toContainText('variant outline · color danger');
  await expect(axis('size')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(area).toContainText('variant outline · color danger');
  await expect(both).toBeChecked();
  await page.goForward();
  await expect(axis('variant')).toHaveAttribute('aria-pressed', 'true');

  const other = await context.newPage();
  await other.goto(link);
  const opened = view(other);
  await expect(opened.area).toContainText('variant outline · color danger');
  await expect(opened.axis('size')).toHaveAttribute('aria-pressed', 'true');
  await expect(opened.both).toBeChecked();
  // The editor's own link opens the editor, also from here.
  await opened.tab('속성과 코드').press('Enter');
  await other.locator('.site-playground-controls').getByRole('button', {name: '링크 복사', exact: true}).press('Enter');
  await expect(other.getByText('링크를 복사했습니다.', {exact: true}).first()).toBeVisible();
  expect(await other.evaluate(() => navigator.clipboard.readText())).not.toContain('_view');
  // A document has no such view, but the props of the link still open there.
  await other.goto(link.replace('#/playground?', '#/components/buttons?'));
  const documented = other.getByRole('group', {name: 'Button 조합 편집기', exact: true});
  await expect(documented.getByRole('group', {name: 'variant', exact: true}).getByRole('button', {name: 'outline', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect(documented.getByRole('tab')).toHaveCount(0);
  expect(await option('variant', 'outline').count()).toBeLessThanOrEqual(1);
});

test('low contrast names its place, colors and criterion, and goes away with a better color', async ({page}) => {
  // #ed0b1d on white is 4.50:1 at rest, but the outline shape drops below it under a pointer.
  await setTheme(page, '#ed0b1d');
  await page.goto(address('Button', comparison));
  const {theme, both, area, cell, failures, table} = view(page);
  await theme('내 테마 라이트').press('Enter');
  const note = (column, state) => cell(column, state).locator('.playground-states-note');
  await expect(note('outline', 'rest')).toHaveText(/4\.50:1$/);
  await expect(note('outline', 'hover')).toHaveText('낮은 대비 3.88:1');
  // 4.485 for the 8-bit colors on the screen and 4.474 as computed; the lower one decides.
  await expect(note('outline', 'pressed')).toHaveText('낮은 대비 4.47:1');
  await expect(note('soft', 'rest')).toHaveText(/5\.9\d:1$/);
  await expect(note('soft', 'hover')).toHaveText(/5\.9\d:1$/);
  await expect(note('soft', 'pressed')).toHaveText(/6\.5\d:1$/);
  const failure = failures.filter({hasText: '3.88:1'});
  await expect(failure).toContainText('일반 글자 · WCAG 1.4.3은 4.5:1 이상이어야 합니다.');
  await expect(failure).toHaveAttribute('data-foreground', '#ED0B1D');
  expect(Number(await failure.getAttribute('data-ratio'))).toBeCloseTo(3.883, 2);
  // The listed colors are the painted ones.
  const painted = await cell('outline', 'hover').locator('button').evaluate(node => {
    const {color} = getComputedStyle(node);
    return color;
  });
  expect(painted).toBe('rgb(237, 11, 29)');
  await failure.getByRole('button', {name: 'outline · 호버 위치 보기', exact: true}).press('Enter');
  await expect(cell('outline', 'hover')).toBeFocused();
  await expect(cell('outline', 'hover')).toBeInViewport();
  await expect(cell('outline', 'disabled')).toContainText('기준 예외');
  await expect(table('내 테마 라이트').locator('xpath=following-sibling::p[1]')).toHaveText(/미달 [1-9]/);

  // The dark theme beside it has its own color and its own result.
  await both.press('Space');
  await expect(area.locator('.playground-states-theme')).toHaveCount(2);
  await expect(cell('outline', 'hover', table('내 테마 라이트'))).toContainText('낮은 대비 3.88:1');
  await expect(cell('outline', 'hover', table('내 테마 다크'))).not.toContainText('낮은 대비');

  // The tabs of the same theme.
  await page.goto(address('Tabs', comparison));
  await expect(note('md', 'selectedHover')).toHaveText('낮은 대비 4.12:1');
  await expect(note('md', 'focus')).not.toContainText('낮은 대비');

  await page.evaluate(() => { location.hash = '#/theme-editor'; });
  await page.getByRole('textbox', {name: '라이트 브랜드 색', exact: true}).fill('#c00919');
  await page.goBack();
  await expect(area.getByRole('heading', {name: '내 테마 라이트', exact: true})).toBeVisible();
  await expect(failures).toHaveCount(0);
  await expect(note('md', 'selectedHover')).not.toContainText('낮은 대비');
});

test('the comparison follows the theme and the colors the reader set for the document', async ({page}) => {
  await page.goto(address('Button', comparison));
  const {area, both, cell, table} = view(page);
  const color = (state, root) => cell('default', state, root).locator('button').evaluate(node => getComputedStyle(node).backgroundColor);
  await expect(area.getByRole('heading', {name: '문서 화면 라이트', exact: true})).toBeVisible();
  await page.evaluate(() => window.IdenfluPreferences.set({colors: {light: {'--ids-primary': '#7a1fa2'}, dark: {'--ids-primary': '#e2b6ff'}}}));
  const values = await page.evaluate(() => window.IdenfluPreferences.cssText());
  await expect.poll(() => color('rest')).toBe('rgb(122, 31, 162)');
  const hover = await color('hover');
  expect(hover).not.toBe('rgb(122, 31, 162)');
  const alone = await area.locator('[data-cell="default/hover"] .playground-states-note').textContent();
  await both.press('Space');
  // Each theme beside the other paints what it paints alone, whichever the document uses.
  const light = table('문서 화면 라이트'), dark = table('문서 화면 다크');
  await expect.poll(() => color('hover', light)).toBe(hover);
  await expect(cell('default', 'hover', light).locator('.playground-states-note')).toHaveText(alone);
  const darkHover = await color('hover', dark);
  await page.evaluate(() => window.IdenfluTheme.set('dark'));
  await expect.poll(() => color('hover', light)).toBe(hover);
  await both.press('Space');
  await expect(area.getByRole('heading', {name: '문서 화면 다크', exact: true})).toBeVisible();
  await expect.poll(() => color('hover')).toBe(darkHover);
  expect(values).toContain('--ids-primary');
});

test('states a component lacks are named, and a dialog explains why it is not compared', {tag: ['@mobile']}, async ({page}) => {
  await page.goto(address('Link', comparison));
  const {area, tab} = view(page);
  await expect(area).toContainText('따로 비교할 모양이 없는 상태: 누름, 선택, 오류, 읽기 전용, 비활성, 처리 중');
  await page.goto(address('Badge', comparison));
  await expect(area).toContainText('이 컴포넌트는 상태별 표본 없이 속성의 선택지만 비교합니다.');
  await expect(area.locator('tbody th')).toHaveText(['기본', '직접 조작']);
  for (const name of ['Dialog', 'Drawer']) {
    await page.goto(address(name, comparison));
    await expect(area).toContainText('한 번에 하나만 열려 나란히 비교할 수 없습니다.');
    await expect(area.locator('table')).toHaveCount(0);
  }
  await area.getByRole('button', {name: '속성과 코드로 이동', exact: true}).press('Enter');
  await expect(tab('속성과 코드')).toHaveAttribute('aria-selected', 'true');
});

test('the samples are downloaded when the view opens, and a failed download can be tried again', async ({page}) => {
  await page.goto(address('Button'));
  const {area, tab} = view(page);
  await page.waitForLoadState('networkidle');
  await page.route('**/*.js', route => route.abort());
  await tab('상태 비교').press('Enter');
  await expect(area).toContainText('상태 비교를 불러오지 못했습니다.');
  await page.unroute('**/*.js');
  await area.getByRole('button', {name: '다시 시도', exact: true}).press('Enter');
  await expect(area.locator('table')).toBeVisible();
});

test('every comparison fits the page and has no accessibility violation', {tag: ['@mobile', '@theme']}, async ({page}) => {
  test.slow();
  await page.goto(address('Button', `${comparison}&_themes=both`));
  await expect(page.locator('.playground-states-theme')).toHaveCount(2);
  const names = await page.locator('.playground-picker-list a').allTextContents();
  expect(names.length).toBeGreaterThanOrEqual(37);
  await page.addScriptTag({content: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')});
  const {area} = view(page);
  for (const name of names) {
    await page.evaluate(hash => { location.hash = hash; }, address(name, `${comparison}&_themes=both`).split('#')[1]);
    await expect(page.locator('.playground-editor h2.idenflu-ui-section-title')).toHaveText(name);
    if (!/^(ConfirmDialog|Dialog|Drawer)$/.test(name)) await expect(area.locator('.playground-states-theme')).toHaveCount(2);
    expect(await noOverflow(page), name).toBe(true);
    const violations = await area.evaluate(async node => (await window.axe.run(node, {resultTypes: ['violations'], elementRef: true})).violations
      // The same component is repeated on purpose. The table headers, not its own name, tell the copies apart.
      .flatMap(({id, nodes}) => nodes.filter(({element}) => id !== 'landmark-unique' || !element.closest('[data-sample]'))
        .map(({html, failureSummary}) => `${id}: ${html} ${failureSummary}`)));
    expect(violations, name).toEqual([]);
  }
});
