const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

const heights = page => page.locator('.idsSelection-root').evaluateAll(items => Object.fromEntries(items.map(item => [
  item.querySelector('input').name, item.querySelector('.idsSelection-label').getBoundingClientRect().height,
])));

const source = `
  const kinds = { checkbox: ui.Checkbox, radio: ui.Radio, switch: ui.Switch };
  export default function () {
    return <div style={{ width: 640 }}>
      {Object.entries(kinds).map(([kind, Control]) => ['sm', undefined, 'lg'].map(size =>
        <div key={kind + size}><Control name={kind + '-' + (size ?? 'md')} size={size} label="알림 받기" /></div>))}
      <ui.CheckboxGroup label="수신 방법" size="sm">
        <ui.Checkbox name="group" label="이메일" /><ui.Checkbox name="group-lg" size="lg" label="문자" />
      </ui.CheckboxGroup>
      <ui.Checkbox name="hidden" label="1번 선택" hideLabel />
      <ui.Table><ui.TableBody><ui.TableRow><ui.TableCell><ui.Checkbox name="table" label="점검" /></ui.TableCell></ui.TableRow></ui.TableBody></ui.Table>
      <ui.DataGrid label="설비" rows={[{ id: '1', name: '펌프' }]} columns={[{ id: 'name', header: '이름', accessor: row => row.name }]} getRowId={row => row.id} selectable />
    </div>;
  }
`;

test('a Checkbox, Radio or Switch on its own is as tall as a field of its size', async ({ page }) => {
  const errors = await mountPackage(page, source);
  const expected = { group: 32, 'group-lg': 40, hidden: 36, table: 22 };
  for (const kind of ['checkbox', 'radio', 'switch']) Object.assign(expected, { [`${kind}-sm`]: 32, [`${kind}-md`]: 36, [`${kind}-lg`]: 40 });
  expect(await heights(page)).toMatchObject(expected);
  // The row that selects a line of a DataGrid keeps its height.
  expect(await page.locator('.idsDataGrid-selectCell .idsSelection-label').first().evaluate(label => label.getBoundingClientRect().height)).toBe(18);
  // The added height reacts to a press, and it follows the control height of the app.
  const box = await page.locator('.idsSelection-label', { has: page.locator('[name="checkbox-md"]') }).boundingBox();
  await page.mouse.click(box.x + box.width - 4, box.y + 2);
  await expect(page.locator('[name="checkbox-md"]')).toBeChecked();
  await page.addStyleTag({ content: ':root { --ids-control-base-height: 48px; }' });
  expect(await heights(page)).toMatchObject({ 'checkbox-sm': 44, 'checkbox-md': 48, 'checkbox-lg': 52, table: 22 });
  expect(errors).toEqual([]);
});
