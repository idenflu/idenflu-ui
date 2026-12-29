const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #179: a form with labels on the left mixes fields, so each one shares TextField's columns.
const source = `
  const options = [{value: 'a', label: '플랫폼 개발'}, {value: 'b', label: '브랜드 디자인'}];
  const long = '여러 줄로 표시되는 아주 긴 라벨이 도움말을 밀지 않는지 확인하는 문장';
  const fields = {
    TextField: props => <ui.TextField {...props} />,
    Select: props => <ui.Select {...props} options={options} />,
    SearchSelect: props => <ui.SearchSelect {...props} options={options} />,
    MultiSelect: props => <ui.MultiSelect {...props} options={options} />,
    'inline MultiSelect': props => <ui.MultiSelect {...props} options={options} presentation="inline" defaultValue={['a']} />,
    TreeSelect: props => <ui.TreeSelect {...props} items={[{value: 'hq', label: '본부', children: options}]} />,
    TextArea: props => <ui.TextArea {...props} rows={1} />,
    CheckboxGroup: props => <ui.CheckboxGroup {...props}><ui.Checkbox label="메일" value="mail" /></ui.CheckboxGroup>,
    RadioGroup: props => <ui.RadioGroup {...props} orientation="horizontal"><ui.Radio label="매일" value="day" /><ui.Radio label="매주" value="week" /></ui.RadioGroup>,
  };
  const states = {
    plain: {}, messages: {helperText: '도움말', error: '오류', required: true}, long: {helperText: '도움말', label: long},
    sm: {size: 'sm'}, lg: {size: 'lg'}, hidden: {hideLabel: true}, top: {labelPosition: 'top'},
  };
  export default () => <form>
    {Object.entries(fields).map(([name, render]) => Object.entries(states).map(([state, props]) =>
      <div key={name + state} data-case={name + ':' + state}>{render({label: name, labelPosition: 'left', ...props})}</div>))}
  </form>;
`;
const css = 'form { display: grid; gap: 16px; max-width: 560px; }';
/** Start offsets and tops relative to the field, measured from the inline start edge. */
const measure = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-case]')].map(node => {
  const field = node.firstElementChild, outer = field.getBoundingClientRect(), rtl = getComputedStyle(field).direction === 'rtl';
  const box = element => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      start: Math.round(rtl ? outer.right - rect.right : rect.left - outer.left), top: Math.round(rect.top - outer.top),
      bottom: Math.round(rect.bottom - outer.top), width: Math.round(rect.width),
    };
  };
  const label = field.querySelector('.idsField-label'), text = document.createRange();
  text.selectNodeContents(label);
  return [node.dataset.case, {
    label: box(label), text: box(text),
    labelColumn: label.tagName === 'LEGEND' ? box(label).width : parseFloat(getComputedStyle(field).gridTemplateColumns),
    control: box(field.querySelector('.idsField-body > .idsControl, .idsSelect-root, textarea, .idsSelectionGroup-items')),
    messages: [...field.querySelectorAll('.idsField-helper')].map(box), height: Math.round(outer.height),
  }];
})));
const names = ['TextField', 'Select', 'SearchSelect', 'MultiSelect', 'inline MultiSelect', 'TreeSelect', 'TextArea', 'CheckboxGroup', 'RadioGroup'];

for (const dir of ['ltr', 'rtl']) {
  test(`left labels and controls share their columns with TextField (${dir})`, async ({ page }) => {
    const errors = await mountPackage(page, source, { css });
    await page.locator('html').evaluate((node, value) => { node.dir = value; }, dir);
    const result = await measure(page);
    for (const name of names) {
      const at = state => result[`${name}:${state}`], field = state => result[`TextField:${state}`];
      for (const state of ['plain', 'messages', 'long', 'sm', 'lg']) {
        expect.soft([at(state).label.start, at(state).labelColumn, at(state).text.top], `${name} ${state} label`)
          .toEqual([0, 120, field(state).text.top]);
        expect.soft(at(state).label.width, `${name} ${state} fits column`).toBeLessThanOrEqual(120);
        expect.soft([at(state).control.start, at(state).control.width, at(state).control.top], `${name} ${state} control`).toEqual([136, 424, 0]);
        // Help and error follow the control, even when the label needs more lines than both.
        const gaps = at(state).messages.map((message, index, all) => [message.start, message.top - (index ? all[index - 1] : at(state).control).bottom]);
        expect.soft(gaps, `${name} ${state} messages`).toEqual(field(state).messages.map(() => [136, 4]));
        expect.soft(at(state).height, `${name} ${state} holds its label`).toBeGreaterThanOrEqual(at(state).label.bottom);
      }
      // Without a visible label there is no label column.
      expect.soft([at('hidden').control.start, at('hidden').control.width, at('hidden').height], `${name} hidden label`)
        .toEqual([0, 560, at('hidden').control.bottom]);
      expect.soft([at('top').control.start, at('top').control.top >= at('top').label.bottom], `${name} top label`).toEqual([0, true]);
    }
    expect(errors).toEqual([]);
  });
}

test('--ids-field-label-width sets one label column and narrow screens put labels on top', async ({ page }) => {
  await mountPackage(page, source, { css });
  await page.locator('form').evaluate(node => node.style.setProperty('--ids-field-label-width', '200px'));
  let result = await measure(page);
  for (const name of names) {
    const { label, labelColumn, control } = result[`${name}:messages`];
    expect.soft([labelColumn, control.start, control.width], name).toEqual([200, 216, 344]);
    expect.soft(label.width, name).toBeLessThanOrEqual(labelColumn);
  }
  await page.setViewportSize({ width: 600, height: 800 });
  result = await measure(page);
  for (const name of names) {
    const left = result[`${name}:plain`], top = result[`${name}:top`];
    expect.soft(left, `${name} matches the top layout`).toEqual(top);
  }
});

test('a legend beside the items still names its group', async ({ page }) => {
  await mountPackage(page, source, { css });
  const group = page.locator('[data-case="CheckboxGroup:messages"]').getByRole('group', { name: 'CheckboxGroup', exact: true });
  await expect(group).toHaveAccessibleDescription('필수 도움말 오류');
  await expect(page.locator('[data-case="RadioGroup:messages"]').getByRole('radiogroup', { name: 'RadioGroup', exact: true })).toBeVisible();
  await expect(page.locator('[data-case="RadioGroup:hidden"]').getByRole('radiogroup', { name: 'RadioGroup', exact: true })).toBeVisible();
});
