const {test, expect} = require('@playwright/test');
const {editor, open, noOverflow, views} = require('./tests/playground.cjs');

test('Checkbox leaves the mixed state by keyboard and stays put while disabled', views, async ({page, context}) => {
  const checkbox = await open(page, context, 'selection', 'Checkbox');
  const input = checkbox.preview.getByRole('checkbox', {name: '모든 문서 보관', exact: true});
  const status = checkbox.preview.getByRole('status');
  await expect(input).not.toBeChecked();
  await input.focus();
  await input.press('Space');
  await expect(input).toBeChecked();
  await expect(status).toHaveText('모두 선택했습니다.');
  // size keeps the selection; another starting state replaces it.
  await checkbox.choose('size', 'lg');
  await expect(input).toBeChecked();

  await checkbox.choose('처음 상태', '중간');
  await expect(input).toBeChecked({indeterminate: true});
  await expect(status).toHaveText('일부만 선택했습니다.');
  await expect(checkbox.code).toContainText('indeterminate={indeterminate}');
  await input.focus();
  await input.press('Space');
  await expect(input).toBeChecked();
  await expect(input).toBeChecked({indeterminate: false});

  await checkbox.toggle('disabled');
  await expect(input).toBeDisabled();
  await input.click({force: true});
  await expect(input).toBeChecked();
  await expect(checkbox.code).toContainText('label="모든 문서 보관" size="lg" disabled');
  await checkbox.copy();

  await checkbox.reset();
  await expect(input).toBeEnabled();
  await expect(input).not.toBeChecked();
  await expect(checkbox.code).not.toContainText('indeterminate');
  expect(await noOverflow(page)).toBe(true);
});

test('Radio keeps one choice in its group and Switch toggles by keyboard', views, async ({page, context}) => {
  const radio = await open(page, context, 'selection', 'Radio');
  const group = radio.preview.getByRole('radiogroup', {name: '수령 방법', exact: true});
  const item = name => group.getByRole('radio', {name, exact: true});
  const checked = () => group.getByRole('radio').evaluateAll(inputs => inputs.filter(input => input.checked).map(input => input.value));
  expect(await checked()).toEqual([]);
  await item('일반 배송').focus();
  await page.keyboard.press('Space');
  expect(await checked()).toEqual(['standard']);
  await page.keyboard.press('ArrowDown');
  await expect(item('빠른 배송')).toBeFocused();
  expect(await checked()).toEqual(['express']);
  await radio.choose('size', 'sm');
  await radio.toggle('disabled');
  await expect(item('방문 수령')).toBeDisabled();
  await item('방문 수령').click({force: true});
  expect(await checked()).toEqual(['express']);
  await expect(radio.code).toContainText('<RadioGroup label="수령 방법" size="sm" disabled value={value} onValueChange={setValue}>');
  await radio.copy();

  const toggle = editor(page, 'Switch');
  const input = toggle.preview.getByRole('switch', {name: '자동 백업', exact: true});
  await input.focus();
  await input.press('Space');
  await expect(input).toBeChecked();
  await expect(toggle.preview.getByRole('status')).toHaveText('매일 백업합니다.');
  await toggle.toggle('disabled');
  await input.click({force: true});
  await expect(input).toBeChecked();

  // Each editor restores only itself.
  await toggle.reset();
  await expect(input).not.toBeChecked();
  expect(await checked()).toEqual(['express']);
  await radio.reset();
  expect(await checked()).toEqual([]);
  expect(await noOverflow(page)).toBe(true);
});

test('DatePicker keeps a typed or picked date while its props change', views, async ({page, context}) => {
  const date = await open(page, context, 'date-picker', 'DatePicker');
  const input = date.preview.getByRole('textbox', {name: '방문 예정일', exact: true});
  const calendar = date.preview.getByRole('button', {name: '달력 열기', exact: true});
  await input.fill('20261110');
  await input.press('Tab');
  await expect(input).toHaveValue('2026-11-10');
  await expect(date.preview.getByRole('status').first()).toHaveText('선택한 날짜: 2026-11-10');
  await calendar.press('Enter');
  await date.preview.getByRole('button', {name: '2026년 11월 12일', exact: true}).click();
  await expect(input).toHaveValue('2026-11-12');

  await date.choose('size', 'lg');
  await date.choose('variant', 'fill');
  await date.toggle('readOnly');
  await expect(input).toHaveValue('2026-11-12');
  await expect(input).not.toBeEditable();
  await expect(date.preview.locator('.idsField-action')).toBeDisabled();
  await date.toggle('readOnly', false);
  await date.toggle('disabled');
  await expect(input).toBeDisabled();
  await expect(input).toHaveValue('2026-11-12');
  await expect(date.code).toContainText('size="lg" variant="fill" disabled');
  await date.copy();
  await date.reset();
  await expect(input).toHaveValue('2026-11-02');
  expect(await noOverflow(page)).toBe(true);
});

test('DateRangePicker arranges by width and keeps the entered range', views, async ({page, context, isMobile}) => {
  const range = await open(page, context, 'date-picker', 'DateRangePicker');
  const inputs = range.preview.getByRole('group', {name: '휴가 기간', exact: true}).getByRole('textbox');
  const expectRows = rows => expect.poll(() => inputs.evaluateAll(nodes =>
    new Set(nodes.map(node => Math.round(node.getBoundingClientRect().top))).size)).toBe(rows);
  const expectRange = async () => {
    await expect(inputs.first()).toHaveValue('2026-11-09');
    await expect(inputs.last()).toHaveValue('2026-11-13');
  };
  await inputs.first().fill('20261109');
  await inputs.first().press('Tab');
  await inputs.last().fill('20261113');
  await inputs.last().press('Tab');
  await expectRange();

  await range.resize('Home');
  await expectRows(2);
  await range.resize('End');
  // The 320px screen has no room for the 18em that puts both dates on one row.
  await expectRows(isMobile ? 2 : 1);
  await expectRange();
  for (const [layout, rows] of [['inline', 1], ['stacked', 2]]) {
    await range.choose('rangeLayout', layout);
    for (const key of ['Home', 'End']) {
      await range.resize(key);
      await expectRows(rows);
    }
    await expectRange();
    await expect(range.code).toContainText(`rangeLayout="${layout}"`);
  }
  await range.copy();

  // Resetting the other editor leaves this range alone.
  await editor(page, 'DatePicker').reset();
  await expectRange();
  await range.reset();
  await expect(inputs.first()).toHaveValue('2026-11-02');
  await expect(range.code).not.toContainText('rangeLayout');
  expect(await noOverflow(page)).toBe(true);
});

test('a shared link restores one editor in a new tab and earlier section links still work', views, async ({page, context}) => {
  const range = await open(page, context, 'date-picker', 'DateRangePicker');
  await editor(page, 'DatePicker').choose('size', 'sm');
  await range.choose('rangeLayout', 'stacked');
  await range.toggle('readOnly');
  const link = await range.link();
  const tab = await context.newPage();
  await tab.goto(link);
  const shared = editor(tab, 'DateRangePicker');
  await expect(shared.option('rangeLayout', 'stacked')).toHaveAttribute('aria-pressed', 'true');
  await expect(shared.root.getByRole('switch', {name: 'readOnly', exact: true})).toBeChecked();
  await expect(shared.code).toContainText('rangeLayout="stacked" readOnly');
  await expect(editor(tab, 'DatePicker').option('size', 'md')).toHaveAttribute('aria-pressed', 'true');
  await shared.reset();
  await expect(shared.option('rangeLayout', 'auto')).toHaveAttribute('aria-pressed', 'true');
  await expect(range.option('rangeLayout', 'stacked')).toHaveAttribute('aria-pressed', 'true');
  await tab.close();

  for (const [route, section, title] of [
    ['date-picker', 'doc-components-date-picker-section-2', '기간 선택'],
    ['selection', 'doc-components-selection-section-2', '스위치 사이즈'],
  ]) {
    await page.goto(`/index.html#/components/${route}?section=${section}`);
    await expect(page.getByRole('heading', {name: title, exact: true, level: 2})).toBeFocused();
  }
});
