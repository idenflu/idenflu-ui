const { resolve } = require('node:path');
const { buildSync } = require('../../packages/react/node_modules/esbuild');

/**
 * Renders a JSX module with only the built package and its public styles.css.
 * The module exports the element to render as its default component; `ui` holds
 * the package exports and `React` is in scope. Returns console errors as they appear.
 */
async function mountPackage(page, source, { css = '', width = '', strict = false } = {}) {
  const script = buildSync({
    stdin: {
      resolveDir: resolve(__dirname, '../../packages/react'),
      loader: 'tsx',
      contents: `
        import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        import * as ui from './dist/index.js';
        ${source.replace('export default', 'const App =')}
        const root = createRoot(document.getElementById('root'));
        root.render(${strict ? '<React.StrictMode><App /></React.StrictMode>' : '<App />'});
        window.unmount = () => root.unmount();
      `,
    },
    bundle: true, write: false, logLevel: 'silent', define: { 'process.env.NODE_ENV': '"development"' },
  }).outputFiles[0].text;
  const errors = [];
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>패키지 예제</title><style>
    body { margin: 0; padding: 16px; background: var(--ids-canvas); color: var(--ids-text); }
    ${width && `#root { width: ${width}; }`} ${css}
  </style></head><body><div id="root"></div></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ content: script });
  // The font starts loading once text uses it. Widths measured before that would change.
  await page.evaluate(() => { void document.body.offsetWidth; return document.fonts.ready.then(() => {}); });
  return errors;
}

module.exports = { mountPackage };
