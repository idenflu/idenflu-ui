const { test, expect } = require('@playwright/test');
const { packageStyleLinks } = require('../tests/package-styles.cjs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');

const packageRoot = resolve(__dirname, '../packages/react');
const { build } = createRequire(resolve(packageRoot, 'package.json'))('esbuild');
// Positions are compared after the opening motion has finished.
const settle = dialog => dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));

let fixtureScript;
test.beforeAll(async () => {
  const fixture = await build({
    stdin: {
      resolveDir: packageRoot,
      loader: 'tsx',
      contents: `
        import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        import { Dialog, DialogContent, DialogActions, DialogTitle } from './src';

        function Fixture() {
          const [option, setOption] = React.useState(null);
          const options = [
            { label: 'Compact', contentWidth: 120 },
            { label: 'Wide', contentWidth: 180 },
            { label: 'Divided compact', contentWidth: 120, variant: 'divided' },
            { label: 'Divided wide', contentWidth: 180, variant: 'divided' },
            { label: 'Long text', longText: true },
            { label: 'Divided long text', longText: true, variant: 'divided' },
            { label: 'Small', size: 'sm' },
            { label: 'Medium', size: 'md' },
            { label: 'Large', size: 'lg' },
            { label: 'Custom', size: 720 },
            { label: 'Divided custom', size: 720, variant: 'divided' },
            { label: 'Default form', tall: true },
            { label: 'Divided form', variant: 'divided', tall: true },
          ];
          return <>
            {options.map(item => <button key={item.label} onClick={() => setOption(item)}>{item.label}</button>)}
            <Dialog open={option !== null} onOpenChange={open => { if (!open) setOption(null); }}
              size={option?.size} variant={option?.variant} aria-label={option?.label}
              style={option?.tall ? {maxHeight: 240} : undefined}>
              {option?.tall && <header>
                <DialogTitle as="h3">Form fields</DialogTitle>
                <button type="button">Close</button>
              </header>}
              <DialogContent>
                {option?.contentWidth ? <div style={{width: option.contentWidth}}>Sample</div> :
                  option?.longText ? <p>{'unbroken'.repeat(160)}</p> : <>
                    <p>Sample content</p>
                    <input aria-label="Sample field" />
                  </>}
                {option?.tall && Array.from({length: 12}, (_, index) => (
                  <label key={index} style={{display: 'block', paddingBlock: 4}}>
                    Field {index + 1} <input />
                  </label>
                ))}
              </DialogContent>
              <DialogActions><button type="button">Confirm</button></DialogActions>
            </Dialog>
          </>;
        }

        createRoot(document.getElementById('fixture')).render(<Fixture />);
      `,
    },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
  });
  fixtureScript = fixture.outputFiles[0].text;
});

// Every Dialog variant keeps the same 30px viewport gutter: max-width: calc(100% - 60px).
const gutter = 30;

async function mountFixture(page, areaStyle = '') {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
    ${packageStyleLinks}
    </head><body><div id="fixture" style="${areaStyle}"></div></body></html>`);
  await page.addScriptTag({ content: fixtureScript });
}

test('dialog presets and pixel widths fit the viewport with the shared margin', {tag:'@mobile'}, async ({page}) => {
  await mountFixture(page);
  const viewportWidth = page.viewportSize().width;
  for (const [label, size] of [['Small', 360], ['Medium', 640], ['Large', 800], ['Custom', 720], ['Divided custom', 720]]) {
    await page.getByRole('button', {name: label, exact: true}).click();
    const dialog = page.getByRole('dialog', {name: label, exact: true});
    await expect(dialog).toBeVisible();
    const field = dialog.getByRole('textbox', {name: 'Sample field'});
    await expect(field).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', {name: 'Confirm'})).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    const bounds = await dialog.boundingBox();
    expect(bounds.width).toBeCloseTo(Math.min(size, viewportWidth - gutter * 2), 0);
    expect(bounds.x).toBeGreaterThanOrEqual(gutter);
    expect(viewportWidth - bounds.x - bounds.width).toBeGreaterThanOrEqual(gutter);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
});

// #5: --ids-dialog-size is read, not declared, so an area value sizes the unsized dialogs inside it.
test('an area --ids-dialog-size sizes unsized dialogs while presets and pixel sizes keep their widths', {tag:'@mobile'}, async ({page}) => {
  await mountFixture(page, '--ids-dialog-size: 500px; --ids-dialog-shadow: none');
  const viewportWidth = page.viewportSize().width;
  for (const [label, size] of [['Compact', 500], ['Long text', 500], ['Small', 360], ['Large', 800], ['Custom', 720]]) {
    await page.getByRole('button', {name: label, exact: true}).click();
    const dialog = page.getByRole('dialog', {name: label, exact: true});
    await expect(dialog).toBeVisible();
    expect((await dialog.boundingBox()).width).toBeCloseTo(Math.min(size, viewportWidth - gutter * 2), 0);
    await expect(dialog).toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
});

test('unsized dialogs follow content width and wrap long text within viewport margins', {tag:'@mobile'}, async ({page}) => {
  await mountFixture(page);
  const viewportWidth = page.viewportSize().width;

  for (const prefix of ['', 'Divided ']) {
    const open = async label => {
      await page.getByRole('button', {name: label, exact: true}).click();
      const dialog = page.getByRole('dialog', {name: label, exact: true});
      await expect(dialog).toBeVisible();
      return dialog;
    };
    const compact = await open(prefix ? 'Divided compact' : 'Compact');
    const compactBounds = await compact.boundingBox();
    await page.keyboard.press('Escape');

    const wide = await open(prefix ? 'Divided wide' : 'Wide');
    const wideBounds = await wide.boundingBox();
    expect(wideBounds.width - compactBounds.width).toBeCloseTo(60, 0);
    await page.keyboard.press('Escape');

    const long = await open(prefix ? 'Divided long text' : 'Long text');
    const longBounds = await long.boundingBox();
    expect(longBounds.width).toBeCloseTo(viewportWidth - gutter * 2, 0);
    expect(await long.evaluate(element => element.scrollWidth)).toBe(await long.evaluate(element => element.clientWidth));
    await page.keyboard.press('Escape');
  }
});

for (const label of ['Default form', 'Divided form']) {
  test(`${label}: tabbing scrolls the content and keeps fixed sections visible`, {tag:'@mobile'}, async ({page}) => {
    await mountFixture(page);
    await page.getByRole('button', {name: label, exact: true}).click();
    const dialog = page.getByRole('dialog', {name: label, exact: true});
    await expect(dialog.getByRole('heading', {name: 'Form fields', level: 3})).toBeVisible();
    const close = dialog.getByRole('button', {name: 'Close'});
    const confirm = dialog.getByRole('button', {name: 'Confirm'});
    const content = dialog.locator('.idsDialog-content');
    const fields = await dialog.getByRole('textbox').all();
    await expect(close).toBeFocused();
    await settle(dialog);
    const closeBefore = await close.boundingBox();
    const confirmBefore = await confirm.boundingBox();

    for (const [key, controls, last] of [
      ['Tab', fields, confirm],
      ['Shift+Tab', fields.toReversed(), close],
    ]) {
      for (const field of controls) {
        await page.keyboard.press(key);
        await expect(field).toBeFocused();
        expect(await field.evaluate(element => {
          const bounds = element.getBoundingClientRect();
          const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
          return hit === element;
        })).toBe(true);
      }
      await page.keyboard.press(key);
      await expect(last).toBeFocused();
      if (key === 'Tab') expect(await content.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
      expect(await dialog.evaluate(element => element.scrollTop)).toBe(0);
      expect((await close.boundingBox()).y).toBeCloseTo(closeBefore.y, 1);
      expect((await confirm.boundingBox()).y).toBeCloseTo(confirmBefore.y, 1);
    }
  });
}

test('site preview changes the open dialog width with each selection', {tag:'@mobile'}, async ({page}) => {
  await page.goto('/index.html#/components/dialog');
  const opener = page.getByRole('button', {name: '너비 미리보기 열기'});
  await opener.click();
  const dialog = page.getByRole('dialog', {name: '다이얼로그 너비 비교'});
  const auto = dialog.getByRole('button', {name: '콘텐츠에 맞춤'});
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByText('size 생략', {exact: true})).toBeVisible();

  const viewportWidth = page.viewportSize().width;
  for (const [name, width, prop] of [
    ['MD · 640px', 640, 'size="md"'],
    ['SM · 360px', 360, 'size="sm"'],
    ['LG · 800px', 800, 'size="lg"'],
    ['직접 지정 · 720px', 720, 'size={720}'],
  ]) {
    const option = dialog.getByRole('button', {name});
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByText(prop, {exact: true})).toBeVisible();
    await expect(dialog).toHaveCSS('width', `${Math.min(width, viewportWidth - gutter * 2)}px`);
  }

  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByText('size 생략', {exact: true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});
