const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const note = '앞쪽 20건만 표시합니다. 더 입력해 찾는 항목을 좁혀 보세요.';
const source = `
  const options = Array.from({length: 40}, (_, index) => ({value: 'v' + index, label: '항목 ' + index}));
  export default function () {
    const [props, setProps] = React.useState({listNote: ${JSON.stringify(note)}});
    window.setProps = setProps;
    return <main>
      <ui.Select label="단일" options={options} helperText="도움말" {...props} />
      <ui.SearchSelect label="검색" options={options} {...props} />
      <ui.MultiSelect label="여러 값" options={options} searchable {...props} />
      <ui.Select label="안내 없음" options={options} />
    </main>;
  }
`;

test('listNote stays below the scrolling list, describes the focused control and never widens the list', async ({ page }) => {
  const errors = await mountPackage(page, source, { width: '180px' });
  const text = page.locator('.idsSelect-note');
  for (const [name, focused] of [['단일: 선택하세요', '단일: 선택하세요'], ['검색', '검색'], ['여러 값: 선택하세요', '여러 값 검색']]) {
    await page.getByRole('combobox', { name, exact: true }).click();
    const input = page.getByRole('combobox', { name: focused, exact: true });
    await expect(input).toBeFocused();
    await expect(text).toHaveText(note);
    await expect(input).toHaveAccessibleDescription(name.startsWith('단일') ? `도움말 ${note}` : note);
    const popup = page.locator('.idsSelect-popup:visible');
    const width = await popup.evaluate(node => node.offsetWidth);
    await page.evaluate(() => window.setProps({}));
    await expect(text).toHaveCount(0);
    expect(await popup.evaluate(node => node.offsetWidth), 'width without the note').toBe(width);
    await page.evaluate(listNote => window.setProps({ listNote }), note);
    await popup.locator('.idsSelect-options').evaluate(node => { node.scrollTop = node.scrollHeight; });
    const [list, below, frame] = await Promise.all([popup.locator('.idsSelect-options'), text, popup].map(node => node.boundingBox()));
    expect(below.y).toBeGreaterThanOrEqual(list.y + list.height - 0.5);
    expect(below.y + below.height).toBeLessThanOrEqual(frame.y + frame.height + 0.5);
    // Pressing the note is not a choice and keeps the list and the focus.
    await text.click();
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(text).toHaveCount(0);
  }
  await expect(page.getByRole('combobox', { name: '단일: 선택하세요', exact: true })).toHaveAccessibleDescription('도움말');
  expect(errors).toEqual([]);
});

test('listNote waits for the results it describes and disappears with an empty value', async ({ page }) => {
  await mountPackage(page, source, { width: '320px' });
  const text = page.locator('.idsSelect-note');
  const input = page.getByRole('combobox', { name: '검색', exact: true });
  await input.click();
  await expect(text).toBeVisible();
  await input.fill('없는 항목');
  await expect(page.getByText('검색 결과가 없습니다.')).toBeVisible();
  await expect(text).toBeVisible();
  for (const searchStatus of ['loading', 'error']) {
    await page.evaluate(props => window.setProps(props), { listNote: note, searchStatus });
    await expect(text).toHaveCount(0);
    await expect(input).toHaveAccessibleDescription('');
  }
  for (const listNote of [false, null, '']) {
    await page.evaluate(props => window.setProps(props), { listNote });
    await expect(text).toHaveCount(0);
  }
  await page.evaluate(() => window.setProps({ listNote: 0 }));
  await expect(text).toHaveText('0');
});
