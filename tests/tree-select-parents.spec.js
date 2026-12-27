const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe } = require('./axe.cjs');

// selectableParents with the built package and styles.css alone. Values and keys are checked in packages/react/tests/tree-select.test.mjs.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      import {TreeSelect} from './dist/index.js';
      const items = [
        {value:'hq', label:'본사', children:[
          {value:'hq-support', label:'경영지원본부', children:[{value:'hq-hr', label:'인사팀'}]},
          {value:'hq-dev', label:'개발팀'},
        ]},
        {value:'lab', label:'연구소', disabled:true, children:[{value:'lab-ops', label:'운영팀'}]},
      ];
      createRoot(document.getElementById('field')).render(h(TreeSelect, {label:'부서', items, selectableParents:true, defaultExpanded:['hq']}));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
async function mount(page, testInfo, dir = 'ltr') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko" dir="${dir}"><head><title>부서 선택</title><meta name="viewport" content="width=device-width"><style>body { margin:0; padding:16px; background:var(--ids-canvas); color:var(--ids-text) }</style></head><body><main id="field"></main></body></html>`);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.getByRole('combobox', { name: /^부서/ }).click();
}
const item = (page, name) => page.getByRole('treeitem', { name, exact: true });

for (const dir of ['ltr', 'rtl']) {
  test(`the name selects a branch and the end of its row opens it (${dir})`, { tag: ['@theme', '@mobile'] }, async ({ page }, testInfo) => {
    await mount(page, testInfo, dir);
    const press = (locator, position) => testInfo.project.use.hasTouch ? locator.tap({ position }) : locator.click({ position });
    const branch = item(page, '경영지원본부');
    const box = await branch.boundingBox();
    // 6px from the outer edge and close to the bottom: outside the icon, inside its press area.
    await press(branch, { x: dir === 'rtl' ? 6 : box.width - 6, y: box.height - 4 });
    await expect(branch).toHaveAttribute('aria-expanded', 'true');
    await expect(item(page, '인사팀')).toBeVisible();
    const text = branch.locator('.idsTreeSelect-label');
    const before = await text.evaluate((node, rtl) => { const row = node.closest('[role="treeitem"]').getBoundingClientRect(), own = node.getBoundingClientRect(); return rtl ? row.right - own.right : own.left - row.left; }, dir === 'rtl');
    await press(text);
    await expect(page.getByRole('combobox', { name: '부서: 본사 › 경영지원본부' })).toBeFocused();

    await page.getByRole('combobox', { name: /^부서/ }).click();
    await expect(branch).toHaveAttribute('aria-current', 'true');
    const look = await branch.evaluate((node, rtl) => {
      const own = node.querySelector('.idsTreeSelect-label').getBoundingClientRect(), row = node.getBoundingClientRect();
      return { start: rtl ? row.right - own.right : own.left - row.left, height: row.height, filled: getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)' };
    }, dir === 'rtl');
    expect(look.filled).toBe(true);
    expect(look.start).toBeCloseTo(before, 0);
    expect(look.height).toBeCloseTo(box.height, 0);
    expect((await auditAxe(page, { include: '#field' })).unexpected).toEqual([]);
  });
}

test('a disabled branch neither opens nor closes the list', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await item(page, '연구소').click({ force: true });
  await expect(item(page, '연구소')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('combobox', { name: /^부서/ })).toHaveAttribute('aria-expanded', 'true');
});
