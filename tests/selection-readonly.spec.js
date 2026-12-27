const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('read-only selection and range values survive clicks and keys and submit with the form @mobile', async ({ page }) => {
  const errors = await mountPackage(page, `
    export default function () {
      const [readOnly, set] = React.useState(true);
      return <form>
        <ui.Checkbox label="동의" name="agree" defaultChecked readOnly={readOnly}/>
        <ui.Switch label="알림" name="notify" readOnly={readOnly}/>
        <ui.Radio label="매일" name="cycle" value="day" defaultChecked readOnly={readOnly}/>
        <ui.Radio label="매주" name="cycle" value="week" readOnly={readOnly}/>
        <ui.Slider label="진행률" name="progress" defaultValue={40} readOnly={readOnly}/>
        <button type="button" onClick={() => set(false)}>수정</button>
      </form>
    }
  `);
  const values = () => page.locator('form').evaluate(form => [...new FormData(form)]);
  const before = [['agree', 'on'], ['cycle', 'day'], ['progress', '40']];
  const edit = async () => {
    for (const name of ['동의', '알림', '매주']) await page.getByText(name, { exact: true }).click();
    await page.getByRole('slider').press('End');
  };
  await page.getByRole('radio', {name:'매일'}).press('ArrowRight');
  expect(await values()).toEqual(before);
  await edit();
  expect(await values()).toEqual(before);
  await page.getByRole('button', {name:'수정'}).click();
  await edit();
  expect(await values()).toEqual([['notify', 'on'], ['cycle', 'week'], ['progress', '100']]);
  expect(errors).toEqual([]);
});
