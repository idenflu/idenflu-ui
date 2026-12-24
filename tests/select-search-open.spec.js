const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const mount = page => mountPackage(page, `
  const options = [{ value: 'seoul', label: '서울 물류센터' }, { value: 'busan', label: '부산 물류센터' }, { value: 'daegu', label: '대구 물류센터' }];
  export default () => <div style={{ display: 'grid', gap: 16 }}>
    <ui.TextField label="이름" />
    <ui.SearchSelect label="물류센터" options={options} defaultValue="seoul" placeholder="물류센터 검색" clearable />
    <ui.Select label="보관 위치" options={options} defaultValue="seoul" clearable />
    <ui.TextField label="비고" />
  </div>;
`, { width: '280px' });

test('Tab passes SearchSelect without opening it and typing starts a new search', { tag: '@mobile' }, async ({ page }) => {
  expect(await mount(page)).toEqual([]);
  const field = page.getByRole('combobox', { name: '물류센터', exact: true });
  const list = page.getByRole('listbox', { name: '물류센터' });
  await page.getByRole('textbox', { name: '이름' }).focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(list).toBeHidden();
  await expect(field).toHaveValue('서울 물류센터');

  await page.keyboard.type('부산');
  await expect(list).toBeVisible();
  await expect(field).toHaveValue('부산');
  await expect(list.getByRole('option')).toHaveText(['부산 물류센터']);
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(field).toHaveValue('부산 물류센터');

  // The chosen label is selected again, so the next letters search instead of extending it.
  await page.keyboard.type('대구');
  await expect(field).toHaveValue('대구');
  await expect(list.getByRole('option')).toHaveText(['대구 물류센터']);
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('부산 물류센터');
  await expect(field).toBeFocused();
});

test('SearchSelect shows the arrow of Select and opens from it', { tag: '@mobile' }, async ({ page }) => {
  await mount(page);
  const field = page.getByRole('combobox', { name: '물류센터', exact: true });
  const list = page.getByRole('listbox', { name: '물류센터' });
  const right = selector => page.locator(selector).evaluate(element => element.getBoundingClientRect().right);
  // Both fields sit in one column, so their arrows and clear buttons line up.
  expect(Math.abs(await right('.idsSelect-searchOpen > .idsSelect-chevron') - await right('.idsSelect-trigger > .idsSelect-chevron'))).toBeLessThan(1);
  expect(Math.abs(await right('.idsSelect-searchControl > .idsSelect-valueClear') - await right('.idsSelect-root > .idsSelect-valueClear'))).toBeLessThanOrEqual(1);

  const arrow = page.locator('.idsSelect-searchOpen');
  await arrow.click();
  await expect(field).toBeFocused();
  await expect(list).toBeVisible();
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('placeholder', '서울 물류센터');
  await expect(list.getByRole('option')).toHaveCount(3);
  await arrow.click();
  await expect(list).toBeHidden();
  await expect(field).toBeFocused();
  await field.click();
  await expect(list).toBeVisible();
});
