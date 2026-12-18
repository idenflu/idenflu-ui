const { test, expect } = require('@playwright/test');
const { createRequire } = require('node:module');
const { dirname, resolve } = require('node:path');
const packageRoot = resolve(__dirname, '../../packages/react');
const requirePackage = createRequire(resolve(packageRoot, 'package.json'));
let script;

test.beforeAll(async () => {
  // The sample is type checked by tests/visual-fixture.test.mjs. Here it is
  // bundled against the built public package with the package's own React.
  ({ outputFiles: [{ text: script }] } = await requirePackage('esbuild').build({
    entryPoints: [resolve(__dirname, 'components-fixture.tsx')],
    alias: {
      '@idenflu/idf-ui-react': resolve(packageRoot, 'dist/index.js'),
      react: dirname(requirePackage.resolve('react/package.json')),
      'react-dom': dirname(requirePackage.resolve('react-dom/package.json')),
    },
    jsx: 'automatic', bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
  }));
});

test('representative components retain their reviewed appearance', async ({ page }, testInfo) => {
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/tests/fixtures/blank.html');
  // Public package entries only: optional normalize.css and the recommended styles.css.
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${testInfo.project.name}"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/packages/react/dist/normalize.css">
    <link rel="stylesheet" href="/packages/react/dist/styles.css">
    <style>
      @font-face {font-family:VisualPretendard;src:url('/packages/react/assets/fonts/PretendardVariable.woff2');font-weight:400}
      @font-face {font-family:VisualPretendard;src:url('/packages/react/assets/fonts/PretendardVariable.woff2');font-weight:600}
      :root {--font-family-body:VisualPretendard,sans-serif}
      #sheet {width:1000px;padding:28px;background:var(--canvas);color:var(--text)}
      h1 {font-size:24px;line-height:32px;margin:0 0 24px} h2 {font-size:16px;line-height:24px;margin:0 0 16px}
      .sheet-header {display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:24px}
      .sheet-header h1 {margin:0 0 8px} .sheet-header p {margin:0;color:var(--text-secondary)}
      section+section {margin-top:28px} .row {display:flex;gap:12px;align-items:center;margin-bottom:12px}
      .fields {display:grid;grid-template-columns:1fr 1fr;gap:20px 24px}
    </style></head><body><div id="fixture"></div></body></html>`);
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('heading', {name:'컴포넌트 시각 기준'})).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
  await expect(page.locator('#sheet')).toHaveScreenshot('components.png');
});
