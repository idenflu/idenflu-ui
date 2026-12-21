const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

const { expectManyBoundaries, expectManySearchAndReset, expectDefaultRootFontSize, resizeBar } = require('./tests/filter-bar-layout.cjs');

const pkg = resolve(__dirname, '../packages/react');

// The app gets the clipboard contents and the installed stylesheet, no site styles.
async function copy(page, section) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async text => { window.copied = text; } },
    });
    window.copied = '';
  });
  await page.locator('#' + section + ' .idsCodeBlock-copy').click();
  const code = await page.evaluate(() => window.copied);
  expect(code).toContain("import '@idenflu/idf-ui-react/styles.css';");
  expect(code).not.toMatch(/from ['"]\./);
  return code;
}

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

test('copied component demos work with the public styles alone', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto('/index.html#/components/command-palette');
  const quick = await copy(page, 'command-palette-search');
  const dialog = await copy(page, 'command-palette-dialog');
  await render(page,quick);
  await page.locator('main').screenshot({path:info.outputPath('quick.png')});
  const search = page.getByRole('combobox');
  await search.fill('prj-002');
  await search.press('Enter');
  await expect(page.locator('output')).toContainText('모바일 앱 온보딩');
  await render(page,dialog);
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto('/index.html#/components/splitter');
  await render(page,await copy(page,'splitter-project'));
  const handle = page.getByRole('separator');
  await handle.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow','38');
  await page.locator('main').screenshot({path:info.outputPath('splitter.png')});
});

test('six copied FilterBar demos are self-contained', {tag:['@mobile','@theme']}, async ({page}, info) => {
  await page.goto('/index.html#/components/filter-bar');
  const examples = {};
  for (const key of ['period','width','surface','many','failure','summary']) {
    examples[key] = await copy(page,'filter-bar-' + key);
  }
  for (const [key, code] of Object.entries(examples)) {
    await render(page,code);
    await expect(page.getByRole('search')).toBeVisible();
    if (key === 'failure') {
      await page.getByRole('button',{name:'실패 재현'}).click();
      await expect(page.getByRole('alert')).toBeVisible();
    } else if (key === 'summary') {
      await page.getByRole('button',{name:'조건 설정'}).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    } else {
      await page.getByRole('button',{name:'조회',exact:true}).click();
      if (key === 'period') await expect(page.getByRole('list')).toContainText('2026-07-01 ~ 2026-12-31');
      if (key === 'many') {
        await expect(page.locator('output')).toContainText('결과 4건');
        expect(code).not.toMatch(/<style\b|@container|grid-template-columns/);
        await expectDefaultRootFontSize(page);
        const form = page.getByRole('search');
        await expectManyBoundaries(form, 'copied example');
        await resizeBar(form, '320px');
        await expectManySearchAndReset(page, form, page.locator('output'), 1, 'copied example');
        // Without normalize.css the inline status control keeps the input height inside its field.
        for (const width of [288, 640, 764]) {
          await page.getByRole('search').evaluate((form, value) => { form.style.width = value + 'px'; }, width);
          const [control, parent, input] = await page.locator('.idsSelect-inlineControl').evaluate(element => [
            element, element.parentElement, element.closest('form').querySelector('.idsField-group'),
          ].map(node => { const {left, right, height} = node.getBoundingClientRect(); return {left, right, height}; }));
          expect(control.left, width + 'px').toBeGreaterThanOrEqual(parent.left - 0.5);
          expect(control.right, width + 'px').toBeLessThanOrEqual(parent.right + 0.5);
          expect(control.height, width + 'px').toBeCloseTo(input.height, 0);
        }
        await page.getByRole('search').evaluate(form => form.style.removeProperty('width'));
      }
      if (key === 'many' || key === 'surface') {
        await page.locator('main').screenshot({path:info.outputPath(key + '.png')});
      }
      if (key === 'many') {
        // Tabbing straight from the start date to the end date keeps both dates.
        const start = page.getByRole('textbox', {name:'시작일', exact:true});
        const end = page.getByRole('textbox', {name:'종료일', exact:true});
        await start.fill('2026-07-01');
        await start.press('Tab');
        await expect(end).toBeFocused();
        await end.fill('2026-08-31');
        await page.getByRole('button',{name:'조회',exact:true}).click();
        await expect(start).toHaveValue('2026-07-01');
        await expect(end).toHaveValue('2026-08-31');
        await expect(page.locator('output')).toHaveText('결과 2건 · 디자인 시스템 v2, 파트너 포털');
      }
    }
  }
});

test('copied Grid example works with equal and twelve-column layouts', {tag:'@theme'}, async ({page}) => {
  await page.goto('/index.html#/components/grid');
  const code = await copy(page,'grid-container-columns');
  await render(page,code);
  const grids = page.locator('main > .idsGrid-container');
  await expect(grids).toHaveCount(2);
  for (const [width,count] of [[320,1],[416,2],[640,3]]) {
    await page.locator('main').evaluate((el,w)=>el.style.width=w+'px',width);
    await expect.poll(() => grids.first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(count);
    await expect(grids.last().locator(':scope > div').first()).toHaveCSS('grid-column-start',count===3?'span 6':'span 12');
  }
});
