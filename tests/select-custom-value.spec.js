const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const source = `
  window.changes = [];
  window.submitted = [];
  const options = Array.from({length: 30}, (_, index) => ({value: 'v' + index, label: '단위 ' + index}));
  export default () => <form onSubmit={event => { event.preventDefault(); window.submitted.push([...new FormData(event.currentTarget)].map(entry => entry.join('='))); }}>
    <ui.SearchSelect label="단위" name="unit" options={options} allowCustomValue emptyOptionLabel="지정 안 함" onValueChange={value => window.changes.push(value)} />
    <ui.MultiSelect label="태그" name="tag" options={options} searchable allowCustomValue />
    <button>저장</button>
  </form>;
`;
const activeText = input => input.evaluate(node => document.getElementById(node.getAttribute('aria-activedescendant'))?.textContent);
const changes = page => page.evaluate(() => window.changes);

test('typed text survives Tab and a press on the submit button, and the arrow keys reach its item', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '320px' });
  const unit = page.getByRole('combobox', { name: '단위', exact: true });
  const tag = page.getByRole('combobox', { name: /^태그: / });
  await unit.click();
  await page.keyboard.type('단위 2');
  await expect(page.getByRole('option')).toHaveCount(11);
  expect(await activeText(unit)).toBe('단위 2');
  await page.keyboard.type('x');
  expect(await activeText(unit)).toBe('‘단위 2x’ 직접 입력');
  await page.keyboard.press('Tab');
  await expect(tag).toBeFocused();
  await expect(unit).toHaveValue('단위 2x');
  expect(await changes(page)).toEqual(['단위 2x']);

  // The item stands after the matches, one step up from the first, and scrolls into view.
  await unit.click();
  await expect(page.getByRole('option', { name: '단위 2x' })).toBeInViewport({ ratio: 1 });
  await unit.fill('단위');
  await page.keyboard.press('ArrowUp');
  const item = page.getByRole('option', { name: '‘단위’ 직접 입력' });
  await expect(item).toBeInViewport({ ratio: 1 });
  expect(await activeText(unit)).toBe('‘단위’ 직접 입력');
  await item.click();
  await expect(unit).toBeFocused();
  await expect(unit).toHaveValue('단위');

  // The press that submits also leaves the field, so the submitted value is the typed one.
  await unit.fill('팔레트');
  await page.getByRole('button', { name: '저장' }).click();
  expect(await page.evaluate(() => window.submitted)).toEqual([['unit=팔레트']]);

  await unit.click();
  await page.keyboard.press('Home');
  await unit.fill('지정안함');
  await page.keyboard.press('Tab');
  await expect(unit).toHaveValue('지정 안 함');
  expect((await changes(page)).at(-1)).toBe('');
  expect(errors).toEqual([]);
});

test('MultiSelect adds typed text one after another without leaving its search', async ({ page }) => {
  await mountPackage(page, source, { width: '320px' });
  await page.getByRole('combobox', { name: /^태그: / }).click();
  const search = page.getByRole('combobox', { name: '태그 검색' });
  for (const text of ['가', '나']) {
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
  }
  await page.keyboard.type('다');
  await page.getByRole('option', { name: '‘다’ 직접 입력' }).click();
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox', { name: '태그: 가, 나, 다' })).toBeFocused();
});

test('text still being composed is kept when Tab ends the composition', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP drives the composition');
  await mountPackage(page, source, { width: '320px' });
  const client = await page.context().newCDPSession(page);
  const unit = page.getByRole('combobox', { name: '단위', exact: true });
  await unit.click();
  for (const text of ['ㄹ', '로', '롤']) await client.send('Input.imeSetComposition', { text, selectionStart: 1, selectionEnd: 1 });
  expect(await activeText(unit)).toBe('‘롤’ 직접 입력');
  await page.keyboard.press('Tab');
  await expect(unit).toHaveValue('롤');
  await expect(unit).toHaveAttribute('aria-expanded', 'false');
  expect(await changes(page)).toEqual(['롤']);
});
