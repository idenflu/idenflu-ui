const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #178: display components report one onFocus and one onBlur per visit, although a pressed
// button can become disabled, disappear or open a popup.
const mount = (page, jsx, setup = '') => mountPackage(page, `
  window.events = [];
  const report = { onFocus: () => window.events.push('focus'), onBlur: () => window.events.push('blur') };
  export default function () {
    ${setup}
    return <>
      <button type="button">앞 버튼</button>
      ${jsx}
      <button type="button">뒤 버튼</button>
    </>;
  }
`, { strict: true });
const events = page => page.evaluate(() => window.events.splice(0));
const enter = async page => {
  await page.getByRole('button', { name: '앞 버튼' }).focus();
  await page.keyboard.press('Tab');
  expect(await events(page)).toEqual(['focus']);
};
const leave = async page => {
  expect(await events(page), 'moving inside does not leave').toEqual([]);
  await page.getByRole('button', { name: '뒤 버튼' }).focus();
  expect(await events(page)).toEqual(['blur']);
};

test('Tabs keep the visit across closing a tab, the list of all tabs and its panel', async ({ page }) => {
  expect(await mount(page, `
    <div style={{ width: 320 }}><ui.Tabs id="work" data-testid="work" data-orientation="custom" label="작업" items={items} {...report}
      onClose={value => setItems(current => current.filter(item => item.value !== value))} /></div>`, `
    const [items, setItems] = React.useState(() => Array.from({ length: 8 }, (_, index) => ({
      value: String(index), label: '작업 탭 ' + (index + 1), closable: true, content: <button type="button">내용 {index + 1}</button> })));`)).toEqual([]);
  const root = page.getByTestId('work');
  await expect(root).toHaveAttribute('id', 'work');
  await expect(root, 'attributes Tabs manages win').toHaveAttribute('data-orientation', 'horizontal');
  await enter(page);
  await page.keyboard.press('Delete');
  await expect(page.getByRole('tab', { name: '작업 탭 2' })).toBeFocused();
  await page.getByRole('button', { name: '전체 탭' }).press('Enter');
  await page.getByRole('button', { name: '작업 탭 8', exact: true }).press('Enter');
  await expect(page.getByRole('tab', { name: '작업 탭 8' })).toBeFocused();
  await page.getByRole('button', { name: '내용 8' }).focus();
  await leave(page);
});

test('Slides keep the visit when the pressed button becomes disabled', async ({ page }) => {
  expect(await mount(page, `<ui.Slides label="안내" slides={['가', '나']} index={index} onIndexChange={next => setTimeout(() => setIndex(next), 50)} {...report} />`,
    'const [index, setIndex] = React.useState(0);')).toEqual([]);
  await enter(page);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '이전' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: '다음' })).toBeFocused();
  await leave(page);
});

test('DataState reports paired events while its action is loading and keeps the visit after the search is cleared', async ({ page }) => {
  expect(await mount(page, `<ui.DataState load={load} matches={(item, query) => item.includes(query)} renderItem={item => item} getKey={item => item} {...report} />`,
    `const load = React.useCallback(() => new Promise(resolve => setTimeout(() => resolve(['가', '나']), 100)), []);`)).toEqual([]);
  await enter(page);
  await page.getByRole('button', { name: '불러오기' }).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: '2' })).toBeVisible();
  await expect(page.locator('.idsDataState-action')).toBeFocused();
  // The disabled action drops focus until the request settles. Browsers that report it send both events.
  expect([[], ['blur', 'focus']]).toContainEqual(await events(page));
  await page.getByRole('searchbox').fill('없음');
  await page.locator('.idsDataState-action').press('Enter');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await leave(page);
});

test('CommandPalette keeps the visit when its clear button disappears', async ({ page }) => {
  expect(await mount(page, `<ui.CommandPalette id="search" data-testid="search" label="빠른 검색" items={[{ id: 'a', label: '프로젝트' }, { id: 'b', label: '점검' }]} onSelect={() => {}} {...report} />`)).toEqual([]);
  await expect(page.getByTestId('search')).toHaveRole('combobox');
  await expect(page.locator('#search')).toHaveAccessibleName('빠른 검색');
  await enter(page);
  await page.keyboard.type('점검');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#search')).toBeFocused();
  await page.getByRole('option', { name: '점검' }).click();
  await leave(page);
});

test('Tree, CodeBlock and Splitter count the whole component as one visit', async ({ page }) => {
  expect(await mount(page, `
    <ui.Tree label="메뉴" items={[{ value: 'a', label: '설비', children: [{ value: 'b', label: '컨베이어' }] }]} {...report} />
    <button type="button">가운데 버튼</button>
    <ui.CodeBlock code="const a = 1;" language="ts" copy {...report} />
    <button type="button">다음 버튼</button>
    <ui.Splitter data-testid="handle" label="너비" start={<input aria-label="왼쪽" />} end={<input aria-label="오른쪽" />} {...report} />`)).toEqual([]);
  await expect(page.getByTestId('handle')).toHaveRole('separator');
  const next = async name => { await page.getByRole('button', { name }).focus(); };
  await enter(page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('treeitem', { name: '컨베이어' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  expect(await events(page)).toEqual([]);
  await next('가운데 버튼');
  expect(await events(page)).toEqual(['blur']);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  expect(await events(page)).toEqual(['focus']);
  await next('다음 버튼');
  expect(await events(page)).toEqual(['blur']);
  for (let step = 0; step < 3; step++) await page.keyboard.press('Tab');
  await expect(page.getByLabel('오른쪽')).toBeFocused();
  expect(await events(page)).toEqual(['focus']);
  await leave(page);
});
