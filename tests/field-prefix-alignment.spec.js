const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('values start at the same place after a leading icon in every field', async ({ page }) => {
  const errors = await mountPackage(page, `
    import { SearchIcon } from './dist/icons/index.js';
    const icon = <SearchIcon />;
    const options = [{ value: 'a', label: '가산' }];
    export default () => <div style={{ width: 320 }}>{['sm', 'md', 'lg'].map(size => <section key={size} data-testid={size}>
      <ui.TextField size={size} label="이름" prefix={icon} defaultValue="가산" />
      <ui.NumberField size={size} label="수량" prefix={icon} defaultValue="1" />
      <ui.Select size={size} label="지역" prefixIcon={icon} options={options} defaultValue="a" />
      <ui.SearchSelect size={size} label="지점" prefixIcon={icon} options={options} defaultValue="a" />
      <ui.MultiSelect size={size} label="담당" prefixIcon={icon} options={options} defaultValue={['a']} />
    </section>)}</div>;
  `);
  for (const [size, start] of [['sm', 33], ['md', 37], ['lg', 41]]) {
    const starts = await page.getByTestId(size).evaluate(section => [...section.querySelectorAll('.idsField-input, .idsSelect-trigger')].map(control => {
      const frame = control.closest('.idsField-group') ?? control;
      const value = control.matches('input') ? control : control.querySelector('.idsSelect-valueText');
      return value.getBoundingClientRect().left + parseFloat(getComputedStyle(value).paddingLeft) - frame.getBoundingClientRect().left;
    }));
    expect(starts, size).toEqual(Array(5).fill(start));
  }
  expect(errors).toEqual([]);
});
