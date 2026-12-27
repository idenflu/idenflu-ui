const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

const button = (scope, name) => scope.getByRole('button', {name, exact: true});
const radio = (scope, name) => scope.getByRole('radio', {name, exact: true});
const strength = scope => scope.getByRole('group', {name: '그림자 강도', exact: true});
const all = {tag: ['@theme', '@mobile']};

test('surface choices update unpinned cards, restore after reload and reset', all, async ({page}) => {
  await page.goto('/index.html#/components/card');
  const dialog = page.getByRole('dialog', {name: '화면 조정', exact: true});
  const first = page.locator('#main article').filter({hasText: '디자인 시스템'}).first();
  const fixed = page.locator('#main article').filter({hasText: '브랜드 가이드'}).first();
  await expect(first).toHaveCSS('box-shadow', 'none');
  await button(page, '화면 조정').click();
  await expect(radio(dialog, '테두리형')).toBeChecked();
  await expect(strength(dialog)).toBeHidden();
  await radio(dialog, '테두리형').press('ArrowRight');
  await expect(radio(dialog, '그림자형')).toBeChecked();
  await expect(first).toHaveCSS('box-shadow', /6px 16px/);
  await button(strength(dialog), '강하게').click();
  await expect(first).toHaveCSS('box-shadow', /8px 20px/);
  await expect(fixed).toHaveCSS('box-shadow', 'none');
  const {unexpected} = await auditAxe(page, {include: '#site-settings-dialog .site-surface'});
  expect(unexpected).toEqual([]);
  expect(await dialog.locator('.site-surface').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.reload();
  await expect(first).toHaveCSS('box-shadow', /8px 20px/);
  await button(page, '화면 조정').click();
  await expect(button(strength(dialog), '강하게')).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByText('평면형', {exact: true}).click();
  await expect(strength(dialog)).toBeHidden();
  await expect(first).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
  await expect(first).toHaveCSS('box-shadow', 'none');
  await button(dialog, '초기화').click();
  await expect(radio(dialog, '테두리형')).toBeChecked();
  await expect(first).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
});

test('editor isolates both previews and carries the chosen shadow into the template', all, async ({page}) => {
  await page.goto('/index.html#/theme-editor');
  await page.evaluate(() => window.IdenfluPreferences.set({surfaceStyle: 'shadow', shadowStrength: 'strong'}));
  const preview = mode => page.getByRole('region', {name: mode + ' 미리보기', exact: true}).getByRole('article').first();
  await expect(preview('라이트')).toHaveCSS('box-shadow', 'none');
  await radio(page, '그림자형').check();
  await button(strength(page), '약하게').click();
  for (const mode of ['라이트', '다크']) await expect(preview(mode)).toHaveCSS('box-shadow', /1px 4px/);
  await page.reload();
  await expect(radio(page, '그림자형')).toBeChecked();
  await expect(preview('라이트')).toHaveCSS('box-shadow', /1px 4px/);
  const json = await page.evaluate(() => sessionStorage.getItem('idenflu-ui-theme-editor'));
  await page.goto('/index.html?template=dashboard&theme=' + encodeURIComponent(json));
  await expect(page.locator('.dash-chart').first()).toHaveCSS('box-shadow', /1px 4px/);
  await expect(page.locator('.app-panel').first()).toHaveCSS('box-shadow', /1px 4px/);
  await page.goto('/index.html?template=dashboard');
  await expect(page.locator('.dash-chart').first()).toHaveCSS('box-shadow', 'none');
});
