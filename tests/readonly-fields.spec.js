const { test, expect } = require('@playwright/test');

const luminance = rgb => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

// Each row names the box that draws the field surface and the package values it reads for read-only text and its normal background.
// #44: grouped fields and SearchSelect read the public --field-bg token with the package default.
// Issue #31: read-only text uses its own readable token (4.5:1 on the field) instead of the disabled color.
for (const [route, label, container, textColor, background] of [
  ['text-fields', '읽기 전용', '.idsField-input', 'var(--text-readonly)', 'var(--surface-raised)'],
  ['number-fields', '읽기 전용', '.idsField-group', 'var(--text-readonly)', 'var(--field-bg, var(--surface-raised))'],
  ['date-picker', '읽기 전용 날짜', '.idsDatePicker-group', 'var(--text-readonly)', 'var(--surface-raised)'],
  ['time-picker', '읽기 전용 시간', '.idsDatePicker-group', 'var(--text-readonly)', 'var(--surface-raised)'],
  ['datetime-picker', '읽기 전용 일시', '.idsDatePicker-group', 'var(--text-readonly)', 'var(--surface-raised)'],
  ['select', '읽기 전용 검색 선택', '.idsSelect-searchControl', 'var(--text-readonly)', 'var(--field-bg, var(--surface-raised))'],
]) {
  test(`read-only ${route} keeps its normal background and readable text @mobile @theme`, async ({ page }) => {
    await page.goto(`/index.html#/components/${route}`);
    const field = page.getByRole(route === 'select' ? 'combobox' : route === 'number-fields' ? 'spinbutton' : 'textbox', { name: label, exact: true });
    await field.scrollIntoViewIfNeeded();
    await expect(field).toHaveAttribute('readonly', '');
    const actual = await field.evaluate((el, {selector, textColor, background}) => {
      const box = el.closest(selector);
      if (!box) throw new Error(`${selector} does not contain the read-only field`);
      const probe = document.createElement('span');
      probe.style.color = textColor;
      probe.style.backgroundColor = background;
      (box === el ? box.parentElement : box).appendChild(probe);
      const result = { color: getComputedStyle(el).color, background: getComputedStyle(box).backgroundColor, expectedColor: getComputedStyle(probe).color, expectedBackground: getComputedStyle(probe).backgroundColor };
      probe.style.color = 'var(--text-disabled)';
      result.disabledColor = getComputedStyle(probe).color;
      probe.remove();
      return result;
    }, {selector:container, textColor, background});
    expect(actual.color).toBe(actual.expectedColor);
    expect(actual.background).toBe(actual.expectedBackground);
    expect(actual.color, 'read-only text is distinct from disabled text').not.toBe(actual.disabledColor);
    expect(contrast(actual.color, actual.background)).toBeGreaterThanOrEqual(4.5);
    await field.focus();
    await expect(field).toBeFocused();
  });
}
