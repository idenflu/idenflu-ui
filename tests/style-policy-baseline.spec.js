const { test, expect } = require('@playwright/test');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { samples, commonCases, addedCases } = require('./fixtures/style-policy-cases.cjs');
const { openMarkup, openLooks, show, enter, leave, colorProperties, radiusProperties, spaceProperties } = require('./fixtures/style-policy-page.cjs');

// #239: without app styles the package looks the same before and after #240 to #246.
// Elements are found by their place in a case, not by class, so renaming classes and variables keeps
// the baseline. Icons are left out because #243 replaces how they are drawn. Text widths depend on
// the platform, so only declared values are read and one file serves macOS and Linux.
//   STYLE_POLICY_BASELINE=write npx playwright test tests/style-policy-baseline.spec.js
const properties = [...colorProperties, ...radiusProperties, ...spaceProperties, 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'outline-style', 'outline-width', 'outline-offset', 'font-family', 'font-weight', 'min-height', 'opacity', 'text-decoration-line', 'text-align', 'cursor'];

const readElements = (page, root) => page.evaluate(([root, properties]) => {
  const icons = 'svg, svg *, .idsIcon-root';
  const place = (node, scope) => { const path = []; for (let item = node; item !== scope; item = item.parentElement) path.unshift([...item.parentElement.children].indexOf(item)); return path.join('.'); };
  return [...document.querySelectorAll(root)].flatMap(scope => [...scope.querySelectorAll('*')].filter(node => !node.matches(icons)).map(node => {
    const read = pseudo => { const style = getComputedStyle(node, pseudo); return pseudo && ['none', 'normal'].includes(style.content) ? '' : properties.map(name => style.getPropertyValue(name)).join(';;'); };
    return [`${scope.dataset.case ?? ''}/${place(node, scope)}`, [read(null), read('::before'), read('::after')].join('||')];
  }));
}, [root, properties]);

test('package looks match the recorded baseline without app styles', async ({ page, browserName }, testInfo) => {
  test.setTimeout(180000);
  const current = {};
  for (const mode of ['light', 'dark', 'forced']) {
    await page.emulateMedia({ forcedColors: mode === 'forced' ? 'active' : 'none' });
    const theme = mode === 'dark' ? 'dark' : 'light';
    for (const [kind, cases] of [['fixed', commonCases], ['added', addedCases]]) {
      await openMarkup(page, { theme });
      await page.evaluate(markup => { document.getElementById('root').innerHTML = markup; }, cases().markup);
      for (const [name, value] of await readElements(page, '[data-case]')) current[`${mode} rest ${kind} ${name}`] = value;
    }
    const errors = await openLooks(page, { theme });
    for (const { id, focusable } of [...samples.looks.fixed, ...samples.looks.added]) for (const state of ['hover', 'pressed', 'focus']) {
      const entered = await enter(page, await show(page, id), state);
      if (state === 'focus') expect(entered, id).toBe(focusable);
      if (!entered) continue;
      const values = await readElements(page, '#root');
      await leave(page, state);
      for (const [name, value] of values) current[`${mode} ${state} ${id}${name}`] = value;
    }
    expect(errors).toEqual([]);
  }

  const file = resolve(__dirname, `fixtures/style-policy-baseline-${browserName}.json`);
  if (process.env.STYLE_POLICY_BASELINE === 'write') {
    const styles = [...new Set(Object.values(current))];
    const index = new Map(styles.map((style, position) => [style, position]));
    writeFileSync(file, `${JSON.stringify({ properties, styles, elements: Object.fromEntries(Object.entries(current).map(([name, style]) => [name, index.get(style)])) }, null, 1)}\n`);
    testInfo.annotations.push({ type: 'style-policy', description: `baseline 기록 ${Object.keys(current).length}개` });
    return;
  }
  expect(existsSync(file), `${file}이 없습니다. 변경 전 빌드에서 STYLE_POLICY_BASELINE=write로 만듭니다.`).toBe(true);
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  expect(saved.properties, '비교할 속성이 바뀌었으니 기준을 다시 만듭니다.').toEqual(properties);
  const explain = (before, after) => before.split('||').flatMap((part, side) => {
    const [first, second] = [part, after.split('||')[side]].map(text => text.split(';;'));
    return properties.flatMap((name, position) => first[position] === second[position] ? [] : `${['', '::before ', '::after '][side]}${name}: ${first[position]} → ${second[position]}`);
  });
  const differences = [
    ...Object.entries(saved.elements).flatMap(([name, style]) => !(name in current) ? `${name} · 요소가 없어짐` : current[name] === saved.styles[style] ? [] : `${name} · ${explain(saved.styles[style], current[name]).join(', ')}`),
    ...Object.keys(current).filter(name => !(name in saved.elements)).map(name => `${name} · 새 요소`),
  ];
  testInfo.annotations.push({ type: 'style-policy', description: `baseline ${Object.keys(current).length}개 중 ${differences.length}개 다름` });
  await testInfo.attach('style-policy-baseline.txt', { body: differences.join('\n'), contentType: 'text/plain' });
  expect(differences).toEqual([]);
});
