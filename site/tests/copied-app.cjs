const { expect } = require('@playwright/test');
const { buildSync } = require('../../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

const pkg = resolve(__dirname, '../../packages/react');

// Renders copied code the way an app does: the public package and its stylesheet, no site styles.
async function render(page, code) {
  const name = code.match(/export function (\w+)/)[1];
  const contents = code.replace("import '@idenflu/idf-ui-react/styles.css';", '') +
    '\nimport { createRoot } from "react-dom/client";\ncreateRoot(document.querySelector("main")).render(<' + name + ' />);';
  const app = buildSync({
    stdin: {contents, loader:'tsx', resolveDir:pkg}, jsx:'automatic',
    bundle:true, write:false, alias:{'@idenflu/idf-ui-react':resolve(pkg,'dist/index.js')},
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
