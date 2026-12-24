const { test, expect } = require('@playwright/test');
const { PlusIcon } = require('../packages/react/dist/icons/index.cjs');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// Same public entry as package-style-contracts: only dist/styles.css, without docs site preferences or user colors.
const addPublicStyles = page => page.addStyleTag({url:'/packages/react/dist/styles.css'});

// The page draws the theme canvas and text the way a consumer would. Motion is removed so states are sampled at their final colors.
async function mount(page, testInfo, content) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
    *, *::before, *::after { transition:none !important; animation:none !important; }
    #cases { display:grid; justify-items:start; gap:12px; padding:16px; background:var(--ids-canvas); color:var(--ids-text); }
  </style></head><body><main id="cases">${renderToStaticMarkup(h(React.Fragment, null, ...content))}</main></body></html>`);
  await addPublicStyles(page);
  const theme = testInfo.project.use.colorScheme;
  await page.locator('html').evaluate((element, value) => { element.dataset.theme = value; }, theme);
  const canvas = await page.locator('html').evaluate(root => getComputedStyle(root).getPropertyValue('--ids-canvas').trim().toLowerCase());
  expect(canvas, 'the public stylesheet supplies the theme canvas').toBe(theme === 'dark' ? '#1d1d1d' : '#ffffff');
  return theme;
}

// Runs in the page: composites every background layer under the element, then the foreground over that result.
function sampleColors(element, part) {
  const parse = value => {
    const numbers = value.match(/-?\d*\.?\d+(?:e-?\d+)?/gi);
    if (!/^(rgba?\(|color\(srgb )/.test(value) || !numbers) throw new Error(`Unsupported color: ${value}`);
    const scale = value.startsWith('color(') ? 255 : 1;
    return [...numbers.slice(0, 3).map(channel => Number(channel) * scale), numbers[3] === undefined ? 1 : Number(numbers[3])];
  };
  const over = (top, bottom) => top.slice(0, 3).map((channel, index) => channel * top[3] + bottom[index] * (1 - top[3]));
  const layers = [];
  for (let node = element; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor));
  const background = layers.reduce((base, layer) => over(layer, base), [255, 255, 255]);
  const foreground = part === 'icon' ? getComputedStyle(element.querySelector('svg path')).stroke : getComputedStyle(element).color;
  return {foreground:over(parse(foreground), background), background};
}

const luminance = channels => channels.map(channel => channel / 255)
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (first, second) => {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

// Text needs 4.5:1 and icons 3:1, so a foreground that collapses into its background is reported with its label.
function contrastLog() {
  const results = [];
  return {
    async measure(locator, label, {part = 'text', min = part === 'icon' ? 3 : 4.5} = {}) {
      const {foreground, background} = await locator.evaluate(sampleColors, part);
      results.push({label, ratio:Number(contrast(foreground, background).toFixed(2)), min});
    },
    failures: () => results.filter(({ratio, min}) => ratio < min),
    count: () => results.length,
  };
}

test('field errors remain readable on the theme canvas and raised surfaces', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo, ['canvas', 'surface-raised'].map(surface =>
    h('div', {key:surface, style:{background:`var(--ids-${surface})`}},
      h(C.TextField, {label:surface, error:`${surface} 오류`}))));
  for (const surface of ['canvas', 'surface-raised']) {
    const error = page.getByText(`${surface} 오류`, {exact:true});
    const {foreground, background} = await error.evaluate(sampleColors);
    expect(contrast(foreground, background), surface).toBeGreaterThanOrEqual(4.5);
  }
});

test('Button and IconButton keep their hue, emphasis and contrast on hover and press', {tag:'@theme'}, async ({page}, testInfo) => {
  const colors = ['primary', 'secondary', 'danger'];
  const variants = ['default', 'soft', 'outline', 'ghost'];
  await mount(page, testInfo, colors.map(color =>
    h('div', {key:color}, ...variants.flatMap(variant => {
      const name = `${color} ${variant}`;
      return [
        h(C.Button, {key:name, color, variant}, name),
        h(C.IconButton, {key:name+' icon', color, variant, label:name+' icon', tooltip:false}, h(PlusIcon)),
      ];
    })),
  ));

  async function measure(name, part) {
    const button = page.getByRole('button', {name, exact:true});
    const read = async state => {
      const {foreground, background} = await button.evaluate(sampleColors, part);
      expect(contrast(foreground, background), `${name} ${state}`).toBeGreaterThanOrEqual(part === 'icon' ? 3 : 4.5);
      return background;
    };
    await page.mouse.move(0, 0);
    const rest = await read('rest');
    await button.hover();
    const hover = await read('hover');
    await page.mouse.down();
    const pressed = await read('pressed');
    await page.mouse.up();
    expect(hover, name).not.toEqual(rest);
    expect(pressed, name).not.toEqual(hover);
    return {rest, hover, pressed};
  }

  for (const color of colors) {
    const paints = {};
    for (const variant of variants) {
      const name = `${color} ${variant}`;
      const paint = await measure(name, 'text');
      paints[variant] = paint;
      expect(await measure(name+' icon', 'icon'), name).toEqual(paint);
      for (const [red, , blue] of [paint.hover, paint.pressed]) {
        expect(Math.sign(blue - red), name).toBe({primary:1, secondary:0, danger:-1}[color]);
      }
      expect(contrast(paint.rest, paint.pressed), name).toBeGreaterThan(contrast(paint.rest, paint.hover));
    }
    for (const state of ['hover', 'pressed']) {
      const canvas = paints.ghost.rest;
      expect(contrast(canvas, paints.ghost[state]), color).toBeLessThan(contrast(canvas, paints.outline[state]));
    }
  }
});

const chipColors = ['neutral', 'primary', 'secondary', 'success', 'warning', 'danger'];

test('secondary Button, Chip states and closable remove icons keep their foreground apart from the background', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo, [
    h(C.Button, {key:'button', color:'secondary'}, '취소'),
    ...chipColors.flatMap(color => [
      h(C.Chip, {key:`${color}-rest`, color, type:'button', 'data-case':`chip ${color}`}, '필터'),
      h(C.Chip, {key:`${color}-pressed`, color, 'aria-pressed':true, 'data-case':`chip ${color} pressed`}, '필터'),
      h(C.Chip, {key:`${color}-closable`, color, closable:true, closeLabel:`${color} 필터 제거`}, '필터'),
    ]),
  ]);
  const log = contrastLog();

  const button = page.getByRole('button', {name:'취소', exact:true});
  await expect(button).toHaveClass(/\bidsButton-secondary\b/);
  await log.measure(button, 'secondary Button');
  await button.hover();
  await log.measure(button, 'secondary Button hover');
  await page.mouse.down();
  await log.measure(button, 'secondary Button pressed');
  await page.mouse.up();
  await page.mouse.move(0, 0);

  for (const color of chipColors) {
    const pressed = page.locator(`[data-case="chip ${color} pressed"]`);
    await expect(pressed).toHaveAttribute('aria-pressed', 'true');
    await log.measure(page.locator(`[data-case="chip ${color}"]`), `${color} Chip`);
    await log.measure(pressed, `${color} Chip pressed`);
    const remove = page.getByRole('button', {name:`${color} 필터 제거`, exact:true});
    await log.measure(remove, `${color} closable Chip remove icon`, {part:'icon'});
    await remove.hover();
    await log.measure(remove, `${color} closable Chip remove icon hover`, {part:'icon'});
    await page.mouse.move(0, 0);
  }

  expect(log.count()).toBe(3 + chipColors.length * 4);
  expect(log.failures(), `${theme} pairs below their minimum contrast`).toEqual([]);
});

const severities = ['info', 'success', 'warning', 'danger'];
const badgeColors = ['neutral', 'primary', 'success', 'warning', 'danger'];

test('Alert, Badge and Avatar text stays readable in each default theme', {tag:'@theme'}, async ({page}, testInfo) => {
  const theme = await mount(page, testInfo, [
    ...severities.flatMap(severity => ['default', 'outline'].map(variant =>
      h(C.Alert, {key:`${severity}-${variant}`, severity, variant, 'data-case':`alert ${severity} ${variant}`},
        '연결 상태를 확인했습니다.',
        h(C.AlertTitle, null, '저장하지 못했습니다'),
        h(C.AlertDescription, null, '입력 내용을 확인해주세요.')))),
    ...badgeColors.flatMap(color => ['default', 'fill'].map(variant =>
      h(C.Badge, {key:`${color}-${variant}`, color, variant, 'data-case':`badge ${color} ${variant}`}, '상태'))),
    ...['primary', 'neutral'].map(color => h(C.Avatar, {key:color, color, 'data-case':`avatar ${color}`}, '김')),
  ]);
  const log = contrastLog();

  for (const severity of severities) {
    const fill = page.locator(`[data-case="alert ${severity} default"]`);
    const outline = page.locator(`[data-case="alert ${severity} outline"]`);
    await expect(outline).toHaveClass(/\bidsAlert-outline\b/);
    await log.measure(fill.locator('.idsAlert-body'), `${severity} Alert fill body`);
    await log.measure(fill.locator('.idsAlert-description'), `${severity} Alert fill description`);
    await log.measure(fill.locator('.idsAlert-title'), `${severity} Alert fill title`);
    await log.measure(outline.locator('.idsAlert-title'), `${severity} Alert outline title`);
  }
  for (const color of badgeColors) {
    for (const variant of ['default', 'fill']) {
      const badge = page.locator(`[data-case="badge ${color} ${variant}"]`);
      await expect(badge).toHaveClass(new RegExp(`\\bidsBadge-${variant}\\b`));
      await log.measure(badge, `${color} Badge ${variant}`);
    }
  }
  for (const color of ['primary', 'neutral']) {
    const avatar = page.locator(`[data-case="avatar ${color}"]`);
    if (color === 'neutral') await expect(avatar).toHaveClass(/\bidsAvatar-neutral\b/);
    else await expect(avatar).not.toHaveClass(/\bidsAvatar-neutral\b/);
    await log.measure(avatar, `${color} Avatar initial`);
  }

  expect(log.count()).toBe(severities.length * 4 + badgeColors.length * 2 + 2);
  expect(log.failures(), `${theme} pairs below their minimum contrast`).toEqual([]);
});

test('CodeBlock keeps the filename and copy button legible in a compact header', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const names = ['load-scene.ts', '프로젝트-' + 'very-long-filename'.repeat(6) + '.ts'];
  await mount(page, testInfo, names.map(filename =>
    h(C.CodeBlock, { key: filename, filename, language: 'ts', code: '// 예시\nconst a = 1;', copy: true })));
  const contrast = contrastLog();
  for (const name of names) {
    const body = page.getByRole('region', {name: name + ' 코드', exact: true});
    const block = page.locator('.idsCodeBlock-root').filter({has: body});
    const header = block.locator('.idsCodeBlock-header');
    const label = header.getByText(name, {exact: true});
    const copy = header.getByRole('button', {name: '코드 복사'});
    await expect(copy).toHaveText('복사');
    await contrast.measure(label, 'filename');
    await contrast.measure(copy, 'copy');
    // The code area shares the page canvas, so the frame has to outline it.
    const background = await block.evaluate(el => getComputedStyle(el).backgroundColor);
    await expect(page.locator('#cases')).toHaveCSS('background-color', background);
    await expect(block).not.toHaveCSS('border-top-color', background);
    await copy.hover();
    await contrast.measure(copy, 'copy hovered');
    await page.mouse.down();
    await contrast.measure(copy, 'copy pressed');
    await page.mouse.up();
    await expect(header).not.toHaveCSS('background-color', background);
    await expect(header).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(body).toHaveCSS('font-size', '13px');
    await expect(body).toHaveCSS('line-height', '20px');
    await expect(body).toHaveCSS('padding', '12px');
    await expect(body.locator('.idsCodeBlock-comment')).toHaveCSS('font-style', 'italic');
    const bounds = await header.boundingBox();
    const title = await label.boundingBox();
    const button = await copy.boundingBox();
    if (name === names[0]) expect(bounds.height).toBe(36);
    expect(title.x + title.width).toBeLessThanOrEqual(button.x);
    expect(button.x + button.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(await header.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  expect(contrast.failures()).toEqual([]);
});

test('CodeBlock syntax palettes are distinct and readable with public styles alone', {tag:['@theme','@mobile']}, async ({page},testInfo) => {
  const code = '// 선택한 항목\nconst count = 2;\n<Button color="primary">{count}</Button>';
  const styles = ['default', 'subtle', 'vivid'];
  await mount(page, testInfo, styles.map(highlight =>
    h(C.CodeBlock, { key: highlight, highlight, language: 'tsx', code, wrap: true })));
  const contrast = contrastLog();
  const keywords = new Set();
  for (const style of styles) {
    const sample = page.locator('.idsCodeBlock-' + style);
    await expect(sample.locator('code')).toHaveJSProperty('textContent', code);
    for (const role of ['keyword', 'function', 'property', 'string', 'number', 'comment', 'punctuation']) {
      const token = sample.locator('.idsCodeBlock-' + role).first();
      await expect(token).toBeAttached();
      await contrast.measure(token, style + ' ' + role);
      if (role === 'keyword') keywords.add(await token.evaluate(node => getComputedStyle(node).color));
    }
    if (style === 'default') {
      // Function and tag names stand out from plain code by color alone.
      const plain = await sample.locator('code').evaluate(node => getComputedStyle(node).color);
      await expect(sample.locator('.idsCodeBlock-function').first()).not.toHaveCSS('color', plain);
    }
    if (style === 'vivid') {
      const weight = role => sample.locator('.idsCodeBlock-' + role).first()
        .evaluate(node => Number(getComputedStyle(node).fontWeight));
      expect(await weight('function')).toBeGreaterThan(await weight('property'));
    }
  }
  expect(keywords.size).toBe(3);
  expect(contrast.failures()).toEqual([]);
});
