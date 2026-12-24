const { test, expect } = require('@playwright/test');
const { createRequire } = require('node:module');
const { dirname, resolve } = require('node:path');
const packageRoot = resolve(__dirname, '../../packages/react');
const requirePackage = createRequire(resolve(packageRoot, 'package.json'));
let script;

test.skip(process.platform === 'linux' && process.env.GITHUB_ACTIONS !== 'true',
  'Linux 화면 비교는 GitHub Actions의 visual 작업에서 실행합니다.');

test.beforeAll(async () => {
  // The sample is type checked by tests/visual-fixture.test.mjs. Here it is
  // bundled against the built public package with the package's own React.
  ({ outputFiles: [{ text: script }] } = await requirePackage('esbuild').build({
    entryPoints: [resolve(__dirname, 'components-fixture.tsx')],
    alias: {
      '@idenflu/idf-ui-react/icons/dynamic': resolve(packageRoot, 'dist/icons/dynamic.js'),
      '@idenflu/idf-ui-react/icons': resolve(packageRoot, 'dist/icons/index.js'),
      '@idenflu/idf-ui-react': resolve(packageRoot, 'dist/index.js'),
      react: dirname(requirePackage.resolve('react/package.json')),
      'react-dom': dirname(requirePackage.resolve('react-dom/package.json')),
    },
    jsx: 'automatic', bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
  }));
});

// Fixed data, the package font at two weights for every text including the sheet
// headings, a 1080 × 1000 viewport at DPR 1 (playwright.visual.config.cjs) and
// disabled animations keep runs comparable. No text falls back to system fonts,
// which differ between macOS and Linux.
async function mount(page, theme) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/tests/fixtures/blank.html');
  // Public package entries only: optional normalize.css and the recommended styles.css.
  await page.setContent(`<!doctype html><html lang="ko" data-theme="${theme}"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/packages/react/dist/normalize.css">
    <link rel="stylesheet" href="/packages/react/dist/styles.css">
    <style>
      @font-face {font-family:VisualPretendard;src:url('/packages/react/assets/fonts/PretendardVariable.woff2');font-weight:400}
      @font-face {font-family:VisualPretendard;src:url('/packages/react/assets/fonts/PretendardVariable.woff2');font-weight:600}
      :root {--ids-font-family-body:VisualPretendard,sans-serif}
      #sheet, #state-sheet, #lines-sheet, #icons {width:1000px;padding:28px;background:var(--ids-canvas);color:var(--ids-text);font-family:var(--ids-font-family-body)}
      h1 {font-size:24px;line-height:32px;margin:0 0 24px} h2 {font-size:16px;line-height:24px;margin:0 0 16px}
      .sheet-header {display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:24px}
      .sheet-header h1 {margin:0 0 8px} .sheet-header p {margin:0;color:var(--ids-text-secondary)}
      section+section {margin-top:28px} .row {display:flex;gap:12px;align-items:center;margin-bottom:12px}
      .fields {display:grid;grid-template-columns:1fr 1fr;gap:20px 24px}
      .stack {display:grid;gap:12px;margin-bottom:16px}
      .surface-row {display:flex;gap:24px;align-items:flex-start;min-height:180px} .surface-row > .idsCard-root {width:360px}
      .popover-copy {margin:0}
      .line-row {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:start}
    </style></head><body><div id="fixture"></div><div id="states"></div><div id="lines"></div><div id="icons"></div></body></html>`);
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('heading', {name:'컴포넌트 시각 기준'})).toBeVisible();
  await expect(page.getByRole('heading', {name:'상태 시각 기준'})).toBeVisible();
  await expect(page.getByRole('heading', {name:'표 구분선 시각 기준'})).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

test('representative components retain their reviewed appearance', async ({ page }, testInfo) => {
  const errors = await mount(page, testInfo.project.name);
  expect(errors).toEqual([]);
  await expect(page.locator('#sheet')).toHaveScreenshot('components.png');
});

test('semantic states, focus, errors and surfaces retain their reviewed appearance', async ({ page }, testInfo) => {
  const errors = await mount(page, testInfo.project.name);
  expect(errors).toEqual([]);
  await expect(page.locator('#status-cues')).toHaveScreenshot('status-cues.png');
  const controls = page.locator('#control-states');
  // Soft, so one run reports control-states and every focus image that a shared spacing change moves.
  await expect.soft(controls).toHaveScreenshot('control-states.png');

  // Keyboard focus, one control at a time.
  for (const [name, target] of [['focus-button', controls.getByRole('button', {name:'저장', exact:true})], ['focus-field', controls.getByRole('textbox', {name:'설비명'})], ['focus-error-field', controls.getByRole('textbox', {name:'점검 주기'})]]) {
    await target.focus();
    await expect(target).toBeFocused();
    expect(await target.evaluate(element => element.matches(':focus-visible'))).toBe(true);
    await expect.soft(controls).toHaveScreenshot(`${name}.png`);
  }
  await page.evaluate(() => document.activeElement.blur());

  // The popup is in the top layer, so the section keeps room for it below the trigger.
  const surfaces = page.locator('#surfaces');
  await surfaces.scrollIntoViewIfNeeded();
  await page.getByRole('button', {name:'점검 메모'}).click();
  await expect(page.getByText('센서 교체 후 다시 측정합니다.')).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(surfaces).toHaveScreenshot('surfaces.png');
});

test('Table and DataGrid line combinations retain their reviewed appearance', async ({ page }, testInfo) => {
  const errors = await mount(page, testInfo.project.name);
  expect(errors).toEqual([]);
  // A cropped last column would hide its edge and part of the budget.
  const tables = page.locator('#lines-sheet .idsTable-scroll');
  await expect(tables).toHaveCount(8);
  await expect.poll(() => tables.evaluateAll(nodes =>
    nodes.every(node => node.scrollWidth <= node.clientWidth)
  )).toBe(true);
  await expect(page.locator('#lines-sheet')).toHaveScreenshot('table-lines.png');
});

// Reads pixels of viewport regions from a screenshot with the page's own canvas.
async function regionPixels(page, rects) {
  const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  return page.evaluate(async ({ data, rects }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return rects.map(({ x, y, width, height }) => Array.from(context.getImageData(Math.round(x), Math.round(y), Math.round(width), Math.round(height)).data));
  }, { data: png.toString('base64'), rects });
}
// Pixels that differ from the region's top-left pixel, the surface behind the mark.
const markPixels = pixels => {
  let count = 0;
  for (let index = 0; index < pixels.length; index += 4)
    if (Math.abs(pixels[index] - pixels[0]) + Math.abs(pixels[index + 1] - pixels[1]) + Math.abs(pixels[index + 2] - pixels[2]) > 96) count++;
  return count;
};
const meanDifference = (a, b) => {
  let total = 0;
  for (let index = 0; index < a.length; index += 4) total += Math.abs(a[index] - b[index]) + Math.abs(a[index + 1] - b[index + 1]) + Math.abs(a[index + 2] - b[index + 2]);
  return total / (a.length / 4);
};

test('static and dynamic SVG icons match in the theme and in forced colors', async ({ page }, testInfo) => {
  expect(await mount(page, testInfo.project.name)).toEqual([]);
  const icons = page.locator('#icons svg[aria-hidden="true"]');
  await expect(icons).toHaveCount(4);
  const ids = await icons.locator('mask').evaluateAll(nodes => nodes.map(node => node.id));
  expect(new Set(ids).size).toBe(2);
  for (const forcedColors of ['none', 'active']) {
    await page.emulateMedia({ forcedColors });
    await page.locator('#icons').scrollIntoViewIfNeeded();
    const rects = await icons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    const pixels = await regionPixels(page, rects);
    for (const region of pixels) expect(markPixels(region), forcedColors).toBeGreaterThan(20);
    expect(pixels[0]).toEqual(pixels[1]);
    expect(pixels[2]).toEqual(pixels[3]);
  }
});

const visionModes = [
  { name: 'forced-colors', apply: page => page.emulateMedia({ forcedColors: 'active' }) },
  ...['achromatopsia', 'protanopia', 'deuteranopia', 'tritanopia'].map(type => ({
    name: type,
    apply: async page => (await page.context().newCDPSession(page)).send('Emulation.setEmulatedVisionDeficiency', { type }),
  })),
];

// Completion, warning, error and selection must not rely on hue alone: each keeps an icon,
// text or check mark that stays visible without color.
test('the in-progress status stays independent of the selected row and its brand action', async ({ page }, testInfo) => {
  expect(await mount(page, testInfo.project.name)).toEqual([]);
  const section = page.locator('#status-cues');
  const status = section.getByText('진행 중', { exact: true });
  const action = section.getByRole('button', { name: '설비 추가' });
  const colors = locator => locator.evaluate(element => {
    const style = getComputedStyle(element);
    return [style.color, style.backgroundColor];
  });
  const originalStatus = await colors(status);
  const originalAction = await colors(action);
  const brand = await page.addStyleTag({ content: `
    :root {
      --ids-color-brand-100: #f3edff;
      --ids-color-brand-300: #b79cf2;
      --ids-color-brand-500: #6d28d9;
      --ids-color-brand-900: #261050;
    }
  ` });
  await expect.poll(() => colors(action)).not.toEqual(originalAction);
  expect(await colors(status)).toEqual(originalStatus);
  await expect(section.getByRole('checkbox', { name: '컨베이어 B 라인 선택' })).toBeChecked();
  await brand.evaluate(element => element.remove());
  await expect.poll(() => colors(action)).toEqual(originalAction);
  expect(await colors(status)).toEqual(originalStatus);
});

for (const mode of visionModes) {
  test(`status cues stay distinguishable in ${mode.name}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'light', 'Forced colors and vision simulation replace the theme colors.');
    const errors = await mount(page, 'light');
    expect(errors).toEqual([]);
    const section = page.locator('#status-cues');
    await section.evaluate(element => element.scrollIntoView({ block: 'start' }));
    await mode.apply(page);

    const alerts = page.locator('#status-cues .idsAlert-root');
    await expect(alerts).toHaveCount(4);
    expect(await alerts.locator('.idsAlert-title').allTextContents()).toEqual(['안내', '완료', '주의', '오류']);
    const badges = page.locator('#status-cues > .row .idsBadge-root');
    expect(await badges.allTextContents()).toEqual(['대기', '진행 중', '완료', '주의', '오류']);
    const grid = page.getByRole('table', { name: '설비 점검' });
    await expect(grid.getByRole('checkbox', { name: '컨베이어 B 라인 선택' })).toBeChecked();
    await expect(grid.getByRole('checkbox', { name: '컨베이어 A 라인 선택' })).not.toBeChecked();
    await expect(grid.getByRole('cell', { name: '완료' })).toBeVisible();

    const indicators = alerts.locator('.idsAlert-icon > svg[aria-hidden="true"]');
    await expect(indicators).toHaveCount(4);
    const icons = await indicators.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    const checks = await Promise.all(['컨베이어 A 라인 선택', '컨베이어 B 라인 선택'].map(name =>
      grid.getByRole('checkbox', { name }).evaluate(input => input.closest('.idsSelection-control').getBoundingClientRect().toJSON())));
    const [info, success, warning, danger, unchecked, checked] = await regionPixels(page, [...icons, ...checks]);
    for (const icon of [info, success, warning, danger]) expect(markPixels(icon)).toBeGreaterThan(20);
    // Shapes differ, so the icons differ even where their colors do not.
    for (const [a, b] of [[success, warning], [warning, danger], [success, danger], [info, danger]]) expect(meanDifference(a, b)).toBeGreaterThan(20);
    expect(meanDifference(unchecked, checked)).toBeGreaterThan(20);
    // The pressed density toggle stays apart from the idle neutral tool next to it.
    const tools = page.locator('#status-cues .idsDataGrid-tools');
    const pressed = tools.locator('.idsButton-root[aria-pressed="true"]');
    await expect(pressed).toHaveAccessibleName('촘촘한 행 간격');
    const toolRects = await Promise.all([pressed, tools.locator('[data-grid-columns]')].map(button => button.evaluate(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x: x + 4, y: y + 4, width: width - 8, height: height - 8 };
    })));
    const [pressedPixels, idlePixels] = await regionPixels(page, toolRects);
    expect(meanDifference(pressedPixels, idlePixels)).toBeGreaterThan(60);
    if (mode.name === 'forced-colors') {
      // Box-shadow edges disappear in forced colors; every toolbar button keeps a drawn edge.
      const buttons = page.locator('#status-cues .idsDataGrid-root .idsButton-root');
      const edges = await buttons.evaluateAll(nodes => nodes.map(node => {
        const { x, y, height } = node.getBoundingClientRect();
        return { x, y: y + 4, width: 1, height: height - 8 };
      }));
      expect(edges.length).toBeGreaterThan(3);
      const strips = await regionPixels(page, edges.map(edge => ({ ...edge, x: edge.x - 2, width: 4 })));
      strips.forEach((strip, index) => expect(markPixels(strip)).toBeGreaterThan(edges[index].height / 2));
    }

    await testInfo.attach(`status-cues-${mode.name}.png`, { body: await section.screenshot({ animations: 'disabled', caret: 'hide' }), contentType: 'image/png' });
  });
}
