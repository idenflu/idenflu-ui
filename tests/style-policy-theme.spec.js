const { test, expect } = require('@playwright/test');
const { commonCases, addedCases } = require('./fixtures/style-policy-cases.cjs');
const { openMarkup, caseReader, colorProperties, spaceProperties, readCases, compareCases, report } = require('./fixtures/style-policy-page.cjs');

// #239, #240: the nearest data-theme decides every color, and the app's own spacing and type inputs
// on :root survive the areas. The same markup in a single area is the reference.
// Sizes inside nested areas after normalize.css are in control-inheritance.spec.js.
const nestings = [['dark', 'light'], ['light', 'dark'], ['light', 'dark', 'light'], ['dark', 'light', 'dark']];
const names = nestings.map(themes => themes.join('>'));

for (const [kind, cases] of [['fixed', commonCases], ['svg', commonCases], ['added', addedCases]]) {
  test(`nested areas use the nearest theme in the ${kind} cases`, { tag: '@smoke' }, async ({ page }, testInfo) => {
    const read = caseReader(page, kind, cases(), colorProperties);
    await openMarkup(page);
    const single = { light: await read(['light']), dark: await read(['dark']) };
    // The two themes must differ, or every comparison below would pass.
    expect(compareCases(single.dark, single.light).changed).toBeGreaterThan(0);
    const results = {};
    for (const [index, themes] of nestings.entries()) {
      const { changed, total, cases: changedCases } = compareCases(await read(themes), single[themes.at(-1)]);
      results[names[index]] = { '': changed ? `${changed}/${total} · ${JSON.stringify(changedCases)}` : null };
    }
    await report(testInfo, { check: 'theme', kind, samples: names, results, target: '4/4' });
  });
}

test('spacing and type set on :root reach every nested area', { tag: '@smoke' }, async ({ page }) => {
  const { markup } = commonCases();
  await openMarkup(page);
  const before = await readCases(page, markup, spaceProperties, ['light']);
  await page.addStyleTag({ content: ':root { --ids-space-unit: 10px; --ids-font-size-base: 17px; }' });
  const single = await readCases(page, markup, spaceProperties);
  expect(compareCases(single, before).changed, '앱이 정한 값이 화면에 적용되어야 합니다.').toBeGreaterThan(0);
  for (const themes of [['light'], ['dark'], ...nestings])
    expect(compareCases(await readCases(page, markup, spaceProperties, themes), single).cases, themes.join('>')).toEqual({});
});
