const {test, expect} = require('@playwright/test');
const { expectIcon } = require('./tests/icon-shapes.cjs');
const {editor, open, noOverflow, views} = require('./tests/playground.cjs');

test('TextField and TextArea keep the typed value and are reset separately', views, async ({page, context}) => {
  const field = await open(page, context, 'text-fields', 'TextField');
  const area = editor(page, 'TextArea');
  const input = field.preview.getByRole('textbox', {name: /닉네임/});
  const textarea = area.preview.getByRole('textbox', {name: /자기소개/});
  await input.fill('새 이름');
  await field.choose('variant', 'fill');
  await field.choose('size', 'lg');
  await field.toggle('required');
  await field.toggle('readOnly');
  await field.toggle('error');
  await expect(input).toHaveValue('새 이름');
  await expect(input).toHaveAttribute('required', '');
  await expect(input).toHaveAttribute('readonly', '');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(field.code).toContainText('<TextField label="닉네임" variant="fill" size="lg" required readOnly error=');
  await field.copy();

  await textarea.fill('첫 줄');
  await area.choose('rows', '8');
  await area.toggle('error');
  await expect(textarea).toHaveValue('첫 줄');
  await expect(textarea).toHaveAttribute('rows', '8');
  await expect(textarea).toHaveAttribute('aria-invalid', 'true');
  await expect(area.code).toContainText('<TextArea label="자기소개" rows={8} error=');
  await area.copy();

  await field.reset();
  await expect(input).toHaveValue('민트');
  await expect(textarea).toHaveValue('첫 줄');
  await expect(textarea).toHaveAttribute('rows', '8');
  await area.reset();
  await expect(textarea).toHaveValue('반갑습니다.');
  expect(await noOverflow(page)).toBe(true);
});

test('sharing a field includes only its controls and leaves the neighboring editor alone', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/index.html?campaign=sample#/components/text-fields?section=text-area-playground-title');
  const field = editor(page, 'TextField');
  const area = editor(page, 'TextArea');
  await field.preview.getByRole('textbox').fill('private-input');
  await field.choose('variant', 'fill');
  await field.toggle('required');
  await area.choose('rows', '8');
  const link = new URL(await field.link());
  expect(link.search).toBe('');
  const query = new URLSearchParams(link.hash.split('?')[1]);
  expect(query.get('section')).toBe('text-field-playground-title');
  expect(Object.fromEntries(new URLSearchParams(query.get('props')))).toEqual({
    variant:'fill', size:'md', required:'true', readOnly:'false', error:'false',
  });
  expect(link.href).not.toContain('private-input');
  const tab = await context.newPage();
  await tab.goto(link.href);
  await expect(editor(tab, 'TextField').code).toHaveText(await field.code.textContent());
  await expect(editor(tab, 'TextField').preview.getByRole('textbox')).toHaveValue('민트');
  await expect(editor(tab, 'TextArea').code).not.toContainText('rows={8}');
  await tab.close();
});

test('Select and MultiSelect follow the clearable and disabled settings', views, async ({page, context}) => {
  const single = await open(page, context, 'select', 'Select');
  const multiple = editor(page, 'MultiSelect');
  const trigger = single.preview.getByRole('combobox');
  const status = single.preview.getByRole('status');
  const clear = single.preview.getByRole('button', {name: '근무 지역 선택 지우기', exact: true});
  await expect(clear).toHaveCount(0);
  await trigger.focus();
  await trigger.press('ArrowDown');
  await page.getByRole('option', {name: '부산', exact: true}).click();
  await single.choose('variant', 'fill');
  await single.choose('size', 'sm');
  await expect(status).toHaveText('선택값: busan');
  await single.toggle('clearable');
  await clear.focus();
  await clear.press('Enter');
  await expect(status).toHaveText('선택값: 없음');
  await expect(trigger).toBeFocused();
  await single.toggle('disabled');
  await expect(trigger).toBeDisabled();
  await expect(single.code).toContainText('<Select label="근무 지역" variant="fill" size="sm" clearable disabled options={options}');
  await single.copy();

  const many = multiple.preview.getByRole('combobox');
  const manyStatus = multiple.preview.getByRole('status');
  await many.focus();
  await many.press('ArrowDown');
  await page.getByRole('option', {name: '부산', exact: true}).click();
  await page.keyboard.press('Escape');
  await expect(manyStatus).toHaveText('선택값: seoul, busan');
  await multiple.toggle('clearable');
  await multiple.toggle('disabled');
  await expect(many).toBeDisabled();
  await expect(manyStatus).toHaveText('선택값: seoul, busan');
  await multiple.toggle('disabled', false);
  await multiple.preview.locator('.idsSelect-clear').click();
  await expect(manyStatus).toHaveText('선택값: 없음');
  await expect(multiple.code).toContainText('<MultiSelect label="방문 지역" clearable options={options}');
  await multiple.copy();

  await single.reset();
  await expect(status).toHaveText('선택값: seoul');
  await expect(manyStatus).toHaveText('선택값: 없음');
  await multiple.reset();
  await expect(manyStatus).toHaveText('선택값: seoul');
  expect(await noOverflow(page)).toBe(true);
});

test('Badge applies the count limit and the dot', views, async ({page, context}) => {
  const badge = await open(page, context, 'badge', 'Badge');
  await badge.choose('count', '124');
  await badge.choose('max', '99');
  await expect(badge.preview.locator('.idsBadge-count')).toHaveText('99+');
  await expect(badge.code).toContainText('<Badge count={124} max={99}>');
  await badge.copy();
  await badge.toggle('dot');
  await expect(badge.preview.locator('.idsBadge-dot')).toBeVisible();
  await expect(badge.preview.getByRole('button', {name: '결재함, 새 대기 있음', exact: true})).toBeVisible();
  await badge.choose('count', '0');
  await expect(badge.preview.locator('.idsBadge-overlay')).toHaveCount(0);
  await badge.reset();
  await expect(badge.preview.locator('.idsBadge-count')).toHaveText('3');
  expect(await noOverflow(page)).toBe(true);
});

test('Alert changes severity, variant and icon', views, async ({page, context}) => {
  const alert = await open(page, context, 'alert', 'Alert');
  const root = alert.preview.locator('.idsAlert-root');
  await alert.choose('severity', 'danger');
  await alert.choose('variant', 'outline');
  await alert.choose('icon', '숨김');
  await expect(root).toHaveClass(/\bidsAlert-danger\b/);
  await expect(root).toHaveClass(/\bidsAlert-outline\b/);
  await expect(root.locator('.idsAlert-icon')).toHaveCount(0);
  await expect(alert.code).toContainText('<Alert severity="danger" variant="outline" icon={null}>');
  await alert.copy();
  await alert.choose('icon', '교체');
  await expectIcon(root.locator('.idsAlert-icon'), 'bell');
  await expect(alert.code).toContainText('icon={<BellIcon />}');
  await alert.copy();
  await alert.reset();
  await expect(root).toHaveClass(/\bidsAlert-info\b/);
  expect(await noOverflow(page)).toBe(true);
});

test('IconButton names follow the chosen action and disabled blocks it', views, async ({page, context}) => {
  const icon = await open(page, context, 'icon-button', 'IconButton');
  const status = icon.preview.getByRole('status');
  await icon.choose('icon', 'trash');
  await icon.choose('color', 'danger');
  await icon.choose('variant', 'outline');
  const button = icon.preview.getByRole('button', {name: '임시 파일 삭제', exact: true});
  await button.focus();
  await button.press('Enter');
  await expect(status).toHaveText('1번 실행했습니다.');
  await icon.toggle('disabled');
  await expect(button).toBeDisabled();
  await expect(icon.code).toContainText('<IconButton label="임시 파일 삭제" color="danger" variant="outline" disabled onClick=');
  await icon.copy();
  await icon.reset();
  await expect(icon.preview.getByRole('button', {name: '환경설정 열기', exact: true})).toBeEnabled();
  await expect(status).toHaveText('아직 실행하지 않았습니다.');
  expect(await noOverflow(page)).toBe(true);
});
