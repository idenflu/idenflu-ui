const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #178: a form library marks a field as visited on blur, so opening its list, pressing
// its buttons or clicking an item's label must not count as leaving the field.
const source = `
  window.visits = {};
  const options = [{value: 'a', label: '디자인'}, {value: 'b', label: '개발'}, {value: 'c', label: '운영'}];
  const field = id => ({
    id, 'data-testid': id, label: id, helperText: '도움말', error: '오류',
    onFocus: () => (window.visits[id] ??= []).push('focus'),
    onBlur: () => (window.visits[id] ??= []).push('blur'),
  });
  export default function () {
    const [filters, setFilters] = React.useState([{id: 'team', label: '팀', value: '개발'}, {id: 'state', label: '상태', value: '완료'}]);
    const {label, helperText, error, ...bar} = field('bar');
    return <main>
      <ui.Select {...field('single')} options={options} defaultValue="a" clearable />
      <ui.SearchSelect {...field('search')} options={options} defaultValue="a" clearable />
      <ui.MultiSelect {...field('multi')} options={options} defaultValue={['a']} searchable showSelectAll clearable />
      <ui.MultiSelect {...field('inline')} options={options} defaultValue={['a', 'b']} presentation="inline" searchable clearable />
      <ui.TreeSelect {...field('tree')} items={[{value: 'hq', label: '본부', children: options}]} defaultValue="a" clearable />
      <ui.CheckboxGroup {...field('checks')}><ui.Checkbox label="메일" value="mail" /><ui.Checkbox label="문자" value="sms" /></ui.CheckboxGroup>
      <ui.RadioGroup {...field('radios')}><ui.Radio label="매일" value="day" /><ui.Radio label="매주" value="week" /></ui.RadioGroup>
      <ui.Segmented id="segments" data-testid="segments" label="보기" options={options} onFocus={field('segments').onFocus} onBlur={field('segments').onBlur} />
      <ui.FilterBar {...bar} label="검색" filters={filters} filtersLabel="적용된 조건" onFilterRemove={filter => setFilters(list => list.filter(item => item !== filter))}>
        <ui.TextField label="이름" />
      </ui.FilterBar>
      <p>바깥</p>
    </main>;
  }
`;
const css = 'main { display: grid; gap: 72px; width: 320px; }';
const visits = async (page, id) => {
  await page.getByText('바깥', { exact: true }).click();
  return page.evaluate(name => { const result = window.visits[name]; window.visits = {}; return result; }, id);
};
const option = (page, name) => page.locator('[role=option]:visible, [role=treeitem]:visible').filter({ hasText: name });

test('a visit with the list, its buttons and messages reports one focus and one blur', async ({ page }) => {
  const errors = await mountPackage(page, source, { css });
  const once = ['focus', 'blur'];
  const field = id => page.getByTestId(id);
  const root = id => page.locator('.idsSelect-root', { has: field(id) });

  await field('single').click();
  await option(page, '개발').click();
  expect(await visits(page, 'single'), 'choosing an option').toEqual(once);
  await field('single').click();
  expect(await visits(page, 'single'), 'pressing outside an open list').toEqual(once);
  await field('single').focus();
  await root('single').locator('.idsSelect-valueClear').click();
  await expect(field('single')).toBeFocused();
  expect(await visits(page, 'single'), 'a clear button that hides').toEqual(once);

  await field('search').click();
  await page.keyboard.type('없음');
  await page.locator('.idsSelect-empty:visible').click();
  await expect(field('search')).toBeFocused();
  await expect(field('search')).toHaveValue('없음');
  expect(await visits(page, 'search'), 'pressing the empty message').toEqual(once);

  await field('multi').click();
  await page.keyboard.type('개');
  await option(page, '개발').click();
  await root('multi').locator('.idsSelect-popupSearch .idsField-action').click();
  await root('multi').locator('.idsSelect-bulkAction').click();
  await page.keyboard.press('Escape');
  await root('multi').locator('.idsSelect-clear').click();
  await expect(field('multi')).toBeFocused();
  expect(await visits(page, 'multi'), 'search, options, bulk and clear buttons').toEqual(once);
  await field('multi').focus();
  await page.keyboard.press('ArrowDown');
  await expect(root('multi').locator('.idsSelect-popupInput')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(root('multi').locator('.idsSelect-popup')).toBeHidden();
  expect(await visits(page, 'multi'), 'leaving the popup with Tab').toEqual(once);

  await field('inline').click();
  await root('inline').locator('.idsSelect-tag button').first().click();
  expect(await visits(page, 'inline'), 'removing a tag while the list is open').toEqual(once);

  await field('tree').click();
  await page.keyboard.type('개');
  await root('tree').locator('.idsSelect-popupSearch .idsField-action').click();
  await option(page, '운영').click();
  await expect(field('tree')).toHaveText('본부›운영');
  expect(await visits(page, 'tree'), 'searching and choosing a leaf').toEqual(once);
  await field('tree').click();
  await page.getByRole('textbox', { name: '이름' }).focus();
  await expect(root('tree').locator('.idsSelect-popup')).toBeHidden();
  expect(await visits(page, 'tree'), 'the popup still closes when focus leaves').toEqual(once);

  await page.getByText('메일', { exact: true }).click();
  await page.getByText('문자', { exact: true }).click();
  await expect(page.getByRole('checkbox', { name: '문자' })).toBeFocused();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2);
  expect(await visits(page, 'checks'), 'item labels').toEqual(once);
  await page.getByText('매일', { exact: true }).click();
  await page.getByText('매주', { exact: true }).click();
  await expect(page.getByRole('radio', { name: '매주' })).toBeChecked();
  expect(await visits(page, 'radios'), 'item labels').toEqual(once);

  await field('segments').getByRole('button', { name: '개발' }).click();
  await field('segments').getByRole('button', { name: '운영' }).click();
  expect(await visits(page, 'segments'), 'segments').toEqual(once);

  await field('bar').getByRole('textbox').focus();
  await field('bar').getByRole('button').first().click();
  await expect(field('bar').getByRole('button')).toBeFocused();
  expect(await visits(page, 'bar'), 'removing a filter').toEqual(once);
  expect(errors).toEqual([]);
});

test('id names the control and its label, messages and list', async ({ page }) => {
  await mountPackage(page, source, { css });
  for (const id of ['single', 'search', 'multi', 'inline', 'tree']) {
    const control = page.locator(`#${id}`);
    await expect(control).toHaveAttribute('role', 'combobox');
    await expect(control).toHaveAccessibleDescription('도움말 오류');
    await page.locator('label', { hasText: new RegExp(`^${id}$`) }).click();
    await expect(control).toHaveAttribute('aria-expanded', 'true');
    // The list is linked while it is open and data-testid still finds one element.
    expect(await control.evaluate(node => document.getElementById(node.getAttribute('aria-controls')).checkVisibility()), id).toBe(true);
    await expect(page.getByTestId(id)).toHaveCount(1);
    // Without a tabindex Safari does not focus a pressed button, so the field looks left or never visited.
    await expect(page.locator('.idsSelect-root', { has: control }).locator('button:not([tabindex])')).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('fieldset#checks')).toHaveAccessibleName('checks');
  await expect(page.locator('fieldset#checks')).toHaveAccessibleDescription('도움말 오류');
  await expect(page.getByRole('radiogroup', { name: 'radios' })).toHaveAttribute('id', 'radios');
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map(node => node.id));
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});
