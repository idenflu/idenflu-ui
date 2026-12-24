const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  window.changes = [];
  export default function () {
    return <div style={{ width: 320 }}>
      <ui.NumberField label="금액" grouping decimals={2} defaultValue={window.initial ?? null} onValueChange={value => window.changes.push(value)} />
      <ui.NumberField label="수량" onValueChange={value => window.changes.push(value)} />
      <button type="button">다음</button>
    </div>;
  }
`;
const mount = (page, initial) => mountPackage(page, `window.initial = ${JSON.stringify(initial)}; ${source}`);
/** The text with | at the caret, or around the selection. */
const text = input => input.evaluate(({ value, selectionStart: start, selectionEnd: end }) =>
  value.slice(0, start) + '|' + (start === end ? '' : value.slice(start, end) + '|') + value.slice(end));
const caret = (input, start, end = start) => input.evaluate((node, range) => { node.focus(); node.setSelectionRange(...range); }, [start, end]);

test('commas follow the digits while an amount is typed and the value waits for the commit', async ({ page }) => {
  const errors = await mount(page);
  const input = page.getByRole('spinbutton', { name: '금액' });
  await input.focus();
  const seen = [];
  for (const key of '3000005.50') { await page.keyboard.press(key); seen.push(await text(input)); }
  expect(seen).toEqual(['3|', '30|', '300|', '3,000|', '30,000|', '300,000|', '3,000,005|', '3,000,005.|', '3,000,005.5|', '3,000,005.50|']);
  expect(await page.evaluate(() => window.changes)).toEqual([]);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => window.changes)).toEqual(['3000005.5']);
  await expect(input).toHaveValue('3,000,005.50');

  // A comma typed by habit, a sign and the zeros left after deleting the first digit stay out of the way.
  for (const [keys, shown] of [['1,000', '1,000|'], ['-1234', '-1,234|'], ['0050', '0,050|']]) {
    await input.fill('');
    for (const key of keys) await page.keyboard.press(key);
    expect(await text(input), keys).toBe(shown);
  }

  const plain = page.getByRole('spinbutton', { name: '수량' });
  await plain.focus();
  for (const key of '12345') await page.keyboard.press(key);
  expect(await text(plain)).toBe('12345|');
  expect(errors).toEqual([]);
});

test('editing inside an amount keeps the caret at its digit', async ({ page }) => {
  await mount(page, '1234567');
  const input = page.getByRole('spinbutton', { name: '금액' });
  const from = async (start, key, end = start) => {
    await input.fill('1,234,567');
    await caret(input, start, end);
    await page.keyboard.press(key);
    return text(input);
  };
  expect(await from(1, '9')).toBe('19|,234,567');
  expect(await from(4, '9')).toBe('12,39|4,567');
  expect(await from(9, 'Backspace')).toBe('123,456|');
  expect(await from(1, 'Backspace')).toBe('|234,567');
  // A comma alone cannot be deleted, so the digit beyond it goes.
  expect(await from(6, 'Backspace')).toBe('123|,567');
  expect(await from(1, 'Delete')).toBe('1|34,567');
  // A selection goes as it is: three digits, and nothing for a comma alone.
  expect(await from(2, 'Backspace', 5)).toBe('1|,567');
  expect(await from(1, 'Backspace', 2)).toBe('1|,234,567');
  expect(await from(0, '5', 9)).toBe('5|');
});

test('undo and redo go through the typed amounts', async ({ page }) => {
  await mount(page);
  const input = page.getByRole('spinbutton', { name: '금액' });
  await input.focus();
  for (const key of '12345') await page.keyboard.press(key);
  const undone = [], redone = [];
  for (let step = 0; step < 6; step++) { await page.keyboard.press('ControlOrMeta+z'); undone.push(await text(input)); }
  expect(undone).toEqual(['1,234|', '123|', '12|', '1|', '|', '|']);
  for (let step = 0; step < 6; step++) { await page.keyboard.press('ControlOrMeta+Shift+z'); redone.push(await text(input)); }
  expect(redone).toEqual(['1|', '12|', '123|', '1,234|', '12,345|', '12,345|']);
  // The next digit goes where the caret was, not in front of the amount.
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('9');
  expect(await text(input)).toBe('12,349|');
  await page.keyboard.press('ControlOrMeta+Shift+z');
  expect(await text(input)).toBe('12,349|');
  // A step is not an edit, so undo does not jump over it.
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(input).toHaveValue('12,350');
});

test('pasted text is grouped at once when it is one amount, and kept for the commit otherwise', async ({ page }) => {
  await mount(page);
  const input = page.getByRole('spinbutton', { name: '금액' });
  const paste = async pasted => {
    await input.fill('');
    await input.focus();
    await input.evaluate((node, value) => {
      node.value = '';
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, value);
      node.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: value }));
    }, pasted);
    const shown = await input.inputValue();
    await input.blur();
    return [shown, await input.inputValue(), await page.locator('.idsField-error').count()];
  };
  expect(await paste('12,5000')).toEqual(['125,000', '125,000', 0]);
  expect(await paste('₩25000')).toEqual(['₩25000', '₩25000', 1]);
  expect(await paste('1,,2')).toEqual(['1,,2', '1,,2', 1]);
});
