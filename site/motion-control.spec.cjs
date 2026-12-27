const {test, expect} = require('@playwright/test');
const {auditAxe} = require('../tests/axe.cjs');

const button = (scope, name) => scope.getByRole('button', {name, exact:true});
const motion = scope => scope.getByRole('group', {name:'모션', exact:true});
const all = {tag:['@theme','@mobile']};

test('motion preferences are shared by the settings and demo and respect reduced motion', all, async ({page}) => {
  await page.goto('/index.html#/foundations/motion');
  const example = page.locator('#motion-difference');
  const dot = example.locator('.foundation-motion-dot').last();
  const current = page.locator('[data-motion-token="--ids-motion-slow"] [data-cell="current"]');
  await expect(dot).toHaveCSS('transition-duration', '0.32s');
  await button(motion(example), '간결하게').click();
  await expect(dot).toHaveCSS('transition-duration', '0.16s');
  await expect(current).toHaveText('160ms');
  await page.reload();
  await expect(dot).toHaveCSS('transition-duration', '0.16s');
  await button(page, '화면 조정').click();
  const dialog = page.getByRole('dialog', {name:'화면 조정'});
  await expect(button(motion(dialog), '간결하게')).toHaveAttribute('aria-pressed', 'true');
  await button(motion(dialog), '없음').click();
  await expect(dot).toHaveCSS('transition-duration', '0s');
  await expect(dialog).toHaveCSS('opacity', '1');
  const field = dialog.locator('.site-motion');
  expect(await field.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect((await auditAxe(page, {include:'#site-settings-dialog .site-motion'})).unexpected).toEqual([]);
  await button(dialog, '초기화').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-motion');
  await page.keyboard.press('Escape');
  await expect(dot).toHaveCSS('transition-duration', '0.32s');
  await page.emulateMedia({reducedMotion:'reduce'});
  await button(motion(example), '간결하게').click();
  await expect(dot).toHaveCSS('transition-duration', '0s');
  await expect(current).toHaveText('0ms');
  await expect(example.getByText(/운영체제의 움직임 줄이기가 켜져/)).toBeVisible();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(current).toHaveText('160ms');
  await expect(dot).toHaveCSS('transition-duration', '0.16s');
});

test('editor motion is independent of site preferences and is restored in template previews', all, async ({page}) => {
  await page.goto('/index.html#/theme-editor');
  await page.evaluate(() => window.IdenfluPreferences.set({motion:'none'}));
  const preview = page.locator('.site-theme-scope').first();
  await expect(preview).toHaveAttribute('data-motion','smooth');
  await button(motion(page), '간결하게').click();
  await expect(preview).toHaveAttribute('data-motion','quick');
  const duration = element => element.evaluate(el => getComputedStyle(el).getPropertyValue('--ids-motion-normal').trim());
  expect(await duration(preview)).toBe('120ms');
  expect(await duration(page.locator('html'))).toBe('0ms');
  await page.reload();
  await expect(preview).toHaveAttribute('data-motion','quick');
  const json = await page.evaluate(() => sessionStorage.getItem('idenflu-ui-theme-editor'));
  await page.goto('/index.html?template=dashboard&theme=' + encodeURIComponent(json));
  await expect(page.locator('html')).toHaveAttribute('data-motion','quick');
  expect(await duration(page.locator('html'))).toBe('120ms');
});
