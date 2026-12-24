const { test, expect } = require('@playwright/test');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// #174: the primary Avatar background follows the brand steps, as the initials already did.
const image = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="8" height="8"%3E%3Crect width="8" height="8" fill="teal"/%3E%3C/svg%3E';
const source = `
  export default function () {
    return <div style={{ display: 'flex', gap: 8 }}>
      <ui.Avatar data-case="primary">김</ui.Avatar>
      <ui.Avatar data-case="neutral" color="neutral">이</ui.Avatar>
      <ui.Avatar data-case="image"><img alt="" src={${JSON.stringify(image)}} /></ui.Avatar>
      <ui.Avatar data-case="moved" className="team-avatar">박</ui.Avatar>
      <ui.Button>저장</ui.Button>
    </div>;
  }
`;
const brand = {
  100: '#f3edff', 200: '#d9c8fb', 300: '#b79cf2', 400: '#9370e4', 500: '#6d28d9',
  600: '#5b21b6', 700: '#4c1d95', 800: '#3b1773', 900: '#261050',
};
const rgb = hex => `rgb(${hex.match(/[\da-f]{2}/g).map(value => parseInt(value, 16)).join(', ')})`;
const luminance = value => value.match(/[\d.]+/g).slice(0, 3).map(channel => channel / 255)
  .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = ({ background, color }) => {
  const [light, dark] = [luminance(background), luminance(color)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};
const read = page => page.locator('[data-case]').evaluateAll(elements => Object.fromEntries(elements.map(element => {
  const { backgroundColor, color } = getComputedStyle(element);
  return [element.dataset.case, { background: backgroundColor, color }];
})));

test('primary Avatar follows the brand steps and keeps 4.5:1', { tag: ['@theme'] }, async ({ page }, testInfo) => {
  expect(await mountPackage(page, source)).toEqual([]);
  const dark = testInfo.project.use.colorScheme === 'dark';
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, dark ? 'dark' : 'light');
  await page.addStyleTag({ content: '.team-avatar { background: rgb(1, 2, 3); }' });

  // The default brand keeps the blue the Avatar had from the Info steps.
  const initial = await read(page);
  expect(initial.primary.background).toBe(await page.evaluate(step => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(--ids-color-blue-${step})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, dark ? 900 : 100));
  expect(contrast(initial.primary)).toBeGreaterThanOrEqual(4.5);
  await expect(page.locator('[data-case=image] img')).toHaveJSProperty('offsetWidth', 38);

  await page.addStyleTag({ content: `:root { ${Object.entries(brand).map(([step, color]) => `--ids-color-brand-${step}: ${color};`).join(' ')} }` });
  const changed = await read(page);
  expect(changed.primary).toEqual({ background: rgb(brand[dark ? 900 : 100]), color: rgb(brand[dark ? 300 : 500]) });
  expect(contrast(changed.primary)).toBeGreaterThanOrEqual(4.5);
  expect(changed.neutral).toEqual(initial.neutral);
  expect(changed.moved.background).toBe('rgb(1, 2, 3)');
  await expect(page.locator('[data-case=image] img')).toHaveJSProperty('offsetWidth', 38);
});
