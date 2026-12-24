const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  const options = Array.from({length: 1000}, (_, index) => ({value: 'v' + index, label: '항목 ' + index + (index === 700 ? ' 줄바꿈이 필요할 만큼 이름이 길어서 두 줄로 표시하는 항목입니다' : '')}));
  window.rendered = [];
  const renderOption = option => { window.rendered.push(option.value); return option.label; };
  export default () => <main>
    <ui.MultiSelect label="많은 항목" options={options} defaultValue={['v3', 'v900']} searchable />
    <ui.MultiSelect label="직접 그린 항목" options={options} defaultValue={['v3']} renderOption={renderOption} />
  </main>;
`;
const field = (page, name) => page.getByRole('combobox', { name: new RegExp(`^${name}: `) });

test('a long multiple selection skips the checkboxes outside the view without moving its rows', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '200px' });
  await field(page, '많은 항목').click();
  const list = page.getByRole('listbox', { name: '많은 항목' });
  const drawn = index => list.getByRole('option').nth(index).locator('input').evaluate(input => input.checkVisibility({ contentVisibilityAuto: true }));
  const size = () => list.evaluate(node => [node.offsetWidth, node.scrollHeight, node.children[950].offsetTop]);
  const before = await size();
  await expect.poll(() => drawn(3)).toBe(true);
  expect(await drawn(900)).toBe(false);

  // Rows keep their real sizes, so the scroll position and the list width stay as they were.
  await list.evaluate(node => { node.children[900].scrollIntoView({ block: 'center' }); });
  await expect.poll(() => drawn(900)).toBe(true);
  expect(await size()).toEqual(before);
  await expect(list.getByRole('option').nth(900)).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('moving through a long list renders only the options that change', async ({ page }) => {
  await mountPackage(page, source, { width: '320px' });
  const control = field(page, '직접 그린 항목');
  await control.click();
  await expect(page.locator('[role=option][data-active]')).toHaveText('항목 3');
  const during = async action => {
    await page.evaluate(() => { window.rendered = []; });
    await action();
    return page.evaluate(() => [...new Set(window.rendered)].sort());
  };
  expect(await during(() => page.keyboard.press('ArrowDown'))).toEqual(['v3', 'v4']);
  expect(await during(() => page.keyboard.press('Enter'))).toEqual(['v4']);
  await expect(control).toHaveText('항목 3, 항목 4');
});
