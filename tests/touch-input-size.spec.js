const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// iOS zooms the page in when a text field smaller than 16px takes focus and leaves it zoomed.
const source = `
  const options = [{ value:'a', label:'강남' }, { value:'b', label:'강북' }];
  const rows = [{ id:'1', name:'주문' }];
  export default () => <>
    <ui.TextField label="검색" suffix="지점" defaultValue="강남" />
    <ui.TextField label="작은 입력" size="sm" />
    <ui.TextArea label="메모" />
    <ui.NumberField label="수량" unit="개" defaultValue="3" />
    <ui.DatePicker label="날짜" />
    <ui.DateRangePicker label="기간" />
    <ui.TimePicker label="시간" />
    <ui.DateTimePicker label="일시" />
    <ui.Select label="지점" options={options} defaultValue="a" />
    <ui.SearchSelect label="지점 검색" options={options} />
    <ui.MultiSelect label="여러 지점" options={options} searchable />
    <ui.MultiSelect label="태그 지점" options={options} presentation="inline" placeholder="선택하세요" />
    <ui.TreeSelect label="조직" items={options} />
    <ui.CommandPalette label="명령" items={[]} onSelect={() => {}} />
    <ui.DataGrid label="목록" rows={rows} columns={[{ id:'name', header:'이름', accessor:row => row.name, filter:'text', editable:true }]}
      getRowId={row => row.id} onCellEdit={() => {}} />
  </>;
`;
/** Every place a value is typed or shown inside a field, with the popups' searches mounted. */
const sizes = page => page.evaluate(() => Object.fromEntries(
  [...document.querySelectorAll('input:not([type=checkbox], [type=hidden]), textarea, .idsSelect-trigger, .idsSelect-placeholder, .idsField-suffix, .idsNumberField-unit')]
    .map((node, index) => [`${index} ${node.className}`, parseFloat(getComputedStyle(node).fontSize)])));

test('text fields use at least 16px on touch screens and the body size elsewhere @mobile', async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  await mountPackage(page, source);
  for (const name of ['여러 지점', '조직']) await page.getByRole('combobox', { name:new RegExp(`^${name}`) }).click();
  await page.getByRole('button', { name:/이름.*(편집|수정)/ }).click();
  const measured = await sizes(page);
  expect(Object.keys(measured).length).toBeGreaterThanOrEqual(20);
  for (const [name, size] of Object.entries(measured)) expect(size, name).toBe(touch ? 16 : 14);

  // A larger body size from the app wins on touch screens too.
  await page.addStyleTag({ content:':root { --ids-font-size-body: 18px; }' });
  for (const [name, size] of Object.entries(await sizes(page))) expect(size, name).toBe(18);

  if (touch) {
    await page.addStyleTag({ content:':root { --ids-font-size-body: 14px; }' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, 'larger text does not widen the page').toBeLessThanOrEqual(0);
  }
});
