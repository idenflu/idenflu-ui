const { test, expect } = require('@playwright/test');
const { commonCases, addedCases } = require('./fixtures/style-policy-cases.cjs');
const { openMarkup, caseReader, colorProperties, radiusProperties, compareCases, report } = require('./fixtures/style-policy-page.cjs');

// #239, #242: names an app or another library already uses do not reach the package.
const declare = values => `:root { ${Object.entries(values).map(([name, value]) => `--${name}: ${value};`).join(' ')} }`;
const palettes = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose', 'slate', 'gray', 'zinc', 'neutral', 'stone'];
const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const from = (names, value) => Object.fromEntries(names.map(name => [name, value]));
const sets = {
  // The neutral template of shadcn/ui.
  shadcn: {
    background: '#ffffff', foreground: '#0a0a0a', card: '#ffffff', 'card-foreground': '#0a0a0a', popover: '#ffffff', 'popover-foreground': '#0a0a0a',
    primary: '#171717', 'primary-foreground': '#fafafa', secondary: '#f5f5f5', 'secondary-foreground': '#171717', muted: '#f5f5f5', 'muted-foreground': '#737373',
    accent: '#f5f5f5', 'accent-foreground': '#171717', destructive: '#e7000b', border: '#e5e5e5', input: '#e5e5e5', ring: '#a1a1a1', radius: '10px',
  },
  generic: { text: '#111827', surface: '#f3f4f6', danger: '#dc2626', focus: '#7c3aed' },
  // Theme variable names of Tailwind CSS 4. Only the names matter, so the values stand out on purpose.
  tailwind: {
    ...from([...palettes.flatMap(color => steps.map(step => `color-${color}-${step}`)), 'color-black', 'color-white'], '#ff00ff'),
    ...from(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'].map(size => `radius-${size}`), '23px'),
    ...from(['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'].map(size => `shadow-${size}`), '0 0 9px #ff00ff'),
    ...from(['thin', 'extralight', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold', 'black'].map(weight => `font-weight-${weight}`), '900'),
    spacing: '9px',
  },
};
const names = Object.keys(sets).flatMap(set => ['light', 'dark'].map(theme => `${set}:${theme}`));

for (const [kind, cases] of [['fixed', commonCases], ['svg', commonCases], ['added', addedCases]]) {
  test(`common app variables leave the ${kind} cases alone`, { tag: '@smoke' }, async ({ page }, testInfo) => {
    const properties = [...colorProperties, ...radiusProperties, 'font-weight'];
    const read = caseReader(page, kind, cases(), properties);
    await openMarkup(page);
    const plain = { light: await read(['light']), dark: await read(['dark']) };
    const results = {};
    for (const [set, values] of Object.entries(sets)) {
      const style = await page.addStyleTag({ content: declare(values) });
      const [first, value] = Object.entries(values)[0];
      expect(await page.locator('html').evaluate((html, name) => getComputedStyle(html).getPropertyValue(name).trim(), `--${first}`)).toBe(value);
      for (const theme of ['light', 'dark']) {
        const { changed, total, cases: changedCases } = compareCases(await read([theme]), plain[theme]);
        results[`${set}:${theme}`] = { '': changed ? `${changed}/${total} · ${JSON.stringify(changedCases)}` : null };
      }
      await style.evaluate(node => node.remove());
    }
    await report(testInfo, { check: 'variables', kind, samples: names, results, target: '6/6' });
  });
}
