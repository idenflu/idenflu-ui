// Run from the design system root. The page only loads the built public package.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const require = createRequire(resolve('package.json'));
const { chromium } = require('@playwright/test');
const { measureControls } = require('./tests/fixtures/control-heights.cjs');
const styles = readFileSync('packages/react/dist/styles.css', 'utf8');
const fontPath = 'assets/fonts/PretendardVariable.woff2';
const browser = await chromium.launch();
try {
  const samples = [];
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({ baseURL:'http://controls.test', colorScheme:theme,
      viewport:{width:1600,height:900}, reducedMotion:'reduce' });
    await page.route('**/*', route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/tests/fixtures/blank.html') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
      if (path === '/packages/react/dist/styles.css') return route.fulfill({contentType:'text/css',body:styles});
      if (path === '/packages/react/dist/' + fontPath) return route.fulfill({path:'packages/react/dist/' + fontPath});
      return route.abort();
    });
    samples.push(...await measureControls(page, theme));
    await page.close();
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(samples,null,2));
  else console.table(samples);
} finally {
  await browser.close();
}
