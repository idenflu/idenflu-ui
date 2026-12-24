const { expect } = require('@playwright/test');

// Renders copied code the way an app does: the public package and its stylesheet, no site styles.
async function render(page, code) {
  const { browserAliases, packageRequire, packageRoot } = await import('../scripts/runtime.mjs');
  const { buildSync } = packageRequire('esbuild');
  const name = code.match(/export function (\w+)/)[1];
  const contents = code.replace(/^import\s+['"]@idenflu\/idf-ui-react\/styles\.css['"];?/m, '') +
    '\nimport { createRoot } from "react-dom/client";\ncreateRoot(document.querySelector("main")).render(<' + name + ' />);';
  const app = buildSync({
    stdin: {contents, loader:'tsx', resolveDir:packageRoot}, jsx:'automatic',
    bundle:true, write:false, alias:browserAliases,
  }).outputFiles[0];
  await page.goto('/tests/fixtures/blank.html');
  await page.evaluate(() => {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.body.append(document.createElement('main'));
  });
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.addScriptTag({content:app.text});
  await expect(page.locator('main > :not(style)').first()).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

module.exports = { render };
