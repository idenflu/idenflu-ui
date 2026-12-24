const { test, expect } = require('@playwright/test');

// #63: the docs site documents keep the package's unchecked Checkbox and Radio outline with
// 3:1 against the face and the surface around it. tests/selection-border-contrast.spec.js
// checks the same controls with only the public styles.css.
const luminance = color => color.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

// Reads the indicator outline, its composited face and the composited surface around it.
const outline = input => input.evaluate(element => {
  const parse = value => {
    const numbers = value.match(/-?\d*\.?\d+/g).map(Number);
    const scale = value.startsWith('color(') ? 255 : 1;
    return [...numbers.slice(0, 3).map(channel => channel * scale), numbers[3] ?? 1];
  };
  const paint = node => {
    const layers = [];
    for (; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor));
    return layers.reduce((base, [r, g, b, a]) => [r, g, b].map((channel, index) => channel * a + base[index] * (1 - a)), [255, 255, 255]);
  };
  const indicator = element.nextElementSibling;
  const probe = document.createElement('span');
  probe.style.borderColor = 'var(--ids-border)';
  document.body.append(probe);
  const divider = getComputedStyle(probe).borderTopColor;
  probe.remove();
  const raw = getComputedStyle(indicator).borderTopColor;
  return { raw, divider, border: parse(raw).slice(0, 3), face: paint(indicator), around: paint(indicator.parentElement.parentElement) };
});
const expectOutline = async (input, label) => {
  const { raw, divider, border, face, around } = await outline(input);
  expect(raw, `${label}: uses the selection outline, not the divider`).not.toBe(divider);
  expect(contrast(border, face), `${label}: outline on its face`).toBeGreaterThanOrEqual(3);
  expect(contrast(border, around), `${label}: outline on the surface around it`).toBeGreaterThanOrEqual(3);
  return raw;
};

test('selection document keeps unchecked Checkbox and Radio outlines at 3:1', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/selection');
  const section = page.locator('#selection-controls');
  const checkbox = section.getByRole('checkbox', {name:'푸시 알림', exact:true});
  const radio = section.getByRole('radio', {name:'팀', exact:true});
  await expect(checkbox).not.toBeChecked();
  await expect(radio).not.toBeChecked();
  for (const [input, label] of [[checkbox, 'Checkbox'], [radio, 'Radio']]) {
    await page.mouse.move(0, 0);
    const rest = await expectOutline(input, label);
    await input.locator('xpath=ancestor::label[1]').hover();
    const hovered = await outline(input);
    expect(hovered.raw, `${label}: hover changes the outline`).not.toBe(rest);
    expect(contrast(hovered.border, hovered.face), `${label}: hover outline`).toBeGreaterThanOrEqual(3);
  }
  // The disabled box returns to the divider outline.
  const disabled = await outline(section.getByRole('checkbox', {name:'비활성 옵션', exact:true}));
  expect(disabled.raw).toBe(disabled.divider);
});

test('DataGrid rows and MultiSelect options keep the unchecked outline at 3:1', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/data-grid');
  const grid = page.getByRole('group', {name:'프로젝트 데이터그리드', exact:true});
  const rowCheckbox = grid.locator('tbody input[type="checkbox"]:not(:checked)').first();
  await page.mouse.move(0, 0);
  await expectOutline(rowCheckbox, 'DataGrid row');
  await rowCheckbox.locator('xpath=ancestor::tr[1]/td[2]').hover();
  await expectOutline(rowCheckbox, 'DataGrid hovered row');

  await page.goto('/index.html#/components/select');
  await page.getByRole('combobox', {name:/^검색 없는 복수 선택/}).click();
  const listbox = page.getByRole('listbox', {name:'검색 없는 복수 선택', exact:true});
  await expect(listbox).toBeVisible();
  const option = listbox.locator('.idsSelect-option:not([aria-selected="true"]):not([aria-disabled="true"])').first();
  await page.mouse.move(0, 0);
  await expectOutline(option.locator('input[type="checkbox"]'), 'MultiSelect option');
  await option.hover();
  await expectOutline(option.locator('input[type="checkbox"]'), 'MultiSelect hovered option');
});
