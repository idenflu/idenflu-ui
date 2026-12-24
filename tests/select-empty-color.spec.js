const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #160: an empty Select read like a chosen value, so people skipped it.
const source = `
  const options = [{value: 'review', label: '검토 중'}, {value: 'approved', label: '승인 완료'}];
  const items = [{value: 'hq', label: '본사', children: [{value: 'plan', label: '기획팀'}]}];
  const fields = (suffix, props) => <div key={suffix}>
    <ui.TextField {...props} label={'이름' + suffix} placeholder="선택하세요" />
    <ui.Select {...props} label={'상태' + suffix} options={options} clearable placeholder="선택하세요" />
    <ui.MultiSelect {...props} label={'분류' + suffix} options={options} clearable maxVisibleLabels={1} placeholder="선택하세요" />
    <ui.TreeSelect {...props} label={'조직' + suffix} items={items} clearable placeholder="선택하세요" />
    <ui.Select {...props} label={'우선순위' + suffix} options={options} clearable placeholder="선택하세요"
      renderValue={option => <strong>{option.label}</strong>} />
  </div>;
  export default function () {
    return <main style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16}}>
      {fields('', {})}
      {fields(' 채움', {variant: 'fill'})}
      {fields(' 오류', {error: '확인하세요.'})}
      {fields(' 읽기', {readOnly: true})}
      {fields(' 비활성', {disabled: true})}
    </main>;
  }
`;

const luminance = rgb => rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
const names = ['상태', '분류', '조직', '우선순위'];
const combobox = (page, name) => page.getByRole('combobox', { name: new RegExp(`^${name}: `) });
const shownColor = trigger => trigger.locator('.idsSelect-valueText').evaluate(node => getComputedStyle(node).color);
const token = (page, name) => page.evaluate(name => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(--ids-${name})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, name);

test('an empty Select, MultiSelect and TreeSelect use the placeholder color of other fields @theme', async ({ page }) => {
  await mountPackage(page, source);
  for (const suffix of ['', ' 채움', ' 오류', ' 읽기']) {
    const placeholder = await page.getByRole('textbox', { name: `이름${suffix}`, exact: true })
      .evaluate(node => getComputedStyle(node, '::placeholder').color);
    for (const name of names) {
      const trigger = combobox(page, name + suffix);
      const color = await shownColor(trigger);
      expect(color, `${name}${suffix}`).toBe(placeholder);
      if (suffix === ' 읽기') continue;
      const background = await trigger.evaluate(node => getComputedStyle(node).backgroundColor);
      expect(contrast(color, background), `${name}${suffix} 대비`).toBeGreaterThanOrEqual(4.5);
    }
  }
  for (const name of names)
    expect(await shownColor(combobox(page, `${name} 비활성`)), `${name} 비활성`).toBe(await token(page, 'text-disabled'));
});

test('the color follows a selection and returns after clearing @theme', async ({ page }) => {
  await mountPackage(page, source);
  const muted = await token(page, 'text-muted'), text = await token(page, 'text');
  expect(muted).not.toBe(text);
  for (const name of names) {
    const trigger = combobox(page, name);
    await trigger.click();
    if (name === '조직') {
      await page.getByRole('treeitem', { name: '본사' }).click();
      await page.getByRole('treeitem', { name: '기획팀' }).click();
    } else await page.getByRole('option', { name: '검토 중' }).click();
    if (name === '분류') await page.keyboard.press('Escape');
    expect(await shownColor(trigger), `${name} 선택`).toBe(text);
    const field = page.locator('.idsSelect-field').filter({ has: trigger });
    await field.getByRole('button', { name: /지우기$/ }).click();
    expect(await shownColor(trigger), `${name} 지움`).toBe(muted);
  }
});
