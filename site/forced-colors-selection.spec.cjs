const { test, expect } = require('@playwright/test');
const { packageStyleLinks } = require('../tests/package-styles.cjs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');

// #107: forced colors keep IconButton drawings and the selected Segmented item visible.
const packageRoot = resolve(__dirname, '../packages/react');
const { build } = createRequire(resolve(packageRoot, 'package.json'))('esbuild');
const variants = ['default', 'outline', 'ghost'];
const schemes = ['light', 'dark'];

const luminance = ([r, g, b]) => [r, g, b].map(value => {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
const rgb = value => value.match(/[\d.]+/g).slice(0, 3).map(Number);
// Emulated system colors such as Highlight can be translucent, so the painted pixel is the color over the canvas.
const over = (value, base) => {
  const alpha = Number(value.match(/[\d.]+/g)[3] ?? 1);
  return rgb(value).map((channel, index) => Math.round(channel * alpha + rgb(base)[index] * (1 - alpha)));
};
const near = (pixel, color) => pixel.every((channel, index) => Math.abs(channel - color[index]) <= 3);

/** Decodes a screenshot so tests read the rendered pixels instead of computed styles. */
async function capture(locator) {
  const png = await locator.screenshot({ animations: 'disabled' });
  const box = await locator.boundingBox();
  const image = await locator.page().evaluate(async base64 => {
    const element = new Image();
    element.src = `data:image/png;base64,${base64}`;
    await element.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: element.width, height: element.height });
    const context = canvas.getContext('2d');
    context.drawImage(element, 0, 0);
    return { width: canvas.width, height: canvas.height, data: [...context.getImageData(0, 0, canvas.width, canvas.height).data] };
  }, png.toString('base64'));
  const scale = image.width / box.width;
  const at = (x, y) => {
    const offset = (Math.round(y * scale) * image.width + Math.round(x * scale)) * 4;
    return image.data.slice(offset, offset + 3);
  };
  return { png, image, box, at };
}

/** Share of pixels that stand apart from the corner and the strongest contrast among them. */
function ink({ image, at }) {
  const background = at(0, 0);
  let count = 0, strongest = 1;
  for (let offset = 0; offset < image.data.length; offset += 4) {
    const pixel = image.data.slice(offset, offset + 3);
    const ratio = contrast(pixel, background);
    if (ratio >= 1.5) count++;
    strongest = Math.max(strongest, ratio);
  }
  return { share: count / (image.width * image.height), strongest };
}

async function systemColors(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.forcedColorAdjust = 'none';
    document.body.append(probe);
    const color = value => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const values = Object.fromEntries(['Canvas', 'CanvasText', 'ButtonText', 'Highlight', 'HighlightText', 'GrayText'].map(name => [name, color(name)]));
    probe.remove();
    return values;
  });
}

async function mountFixture(page) {
  const fixture = await build({
    stdin: {
      resolveDir: packageRoot,
      loader: 'tsx',
      contents: `
        import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        import { IconButton, Segmented } from '@idenflu/idf-ui-react';
        import { BookmarkIcon, BookmarkFillIcon } from '@idenflu/idf-ui-react/icons';

        const variants = ${JSON.stringify(variants)};
        function App() {
          return <>
            <div id="icon-buttons">
              {variants.map(variant => ['outline', 'fill'].map(form => (
                <IconButton key={variant + form} color="primary" variant={variant} label={variant + ' ' + form + ' 북마크'}>
                  {form === 'fill' ? <BookmarkFillIcon /> : <BookmarkIcon />}
                </IconButton>
              )))}
            </div>
            <Segmented label="보기 방식" defaultValue="grid" options={[
              { value: 'list', label: '목록' },
              { value: 'grid', label: '격자' },
              { value: 'table', label: '표' },
            ]} />
            <Segmented label="비활성 보기" disabled defaultValue="grid" options={[
              { value: 'list', label: '목록' },
              { value: 'grid', label: '격자' },
            ]} />
            <button type="button">다른 곳</button>
          </>;
        }
        createRoot(document.getElementById('fixture')).render(<App />);
      `,
    },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
  });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width, initial-scale=1">
    ${packageStyleLinks}<style>body{margin:16px} #fixture{display:grid;gap:16px;justify-items:start} #icon-buttons{display:flex;gap:8px}</style>
    </head><body><div id="fixture"></div></body></html>`);
  await page.addScriptTag({ content: fixture.outputFiles[0].text });
  await expect(page.getByRole('group', { name: '보기 방식', exact: true })).toBeVisible();
}

const setTheme = (page, scheme) => page.locator('html').evaluate((element, value) => { element.dataset.theme = value; }, scheme);

for (const scheme of schemes) {
  test(`forced ${scheme} colors keep Outline and Fill drawings in default, outline and ghost IconButtons`, async ({ page }) => {
    await mountFixture(page);
    await setTheme(page, scheme);
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' });
    const system = await systemColors(page);
    for (const variant of variants) for (const form of ['outline', 'fill']) {
      const name = `${variant} ${form} 북마크`;
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toHaveAccessibleName(name);
      const icon = button.locator('.idsIcon-root');
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
      // The drawing takes the button's forced text color instead of the unforced theme color.
      const painted = await icon.evaluate(node => ({ ink: getComputedStyle(node).stroke, text: getComputedStyle(node.closest('button')).color }));
      expect(painted.ink, name).toBe(painted.text);
      expect(painted.ink, name).toBe(system.ButtonText);
      const drawn = ink(await capture(icon));
      expect(drawn.share, name).toBeGreaterThan(0.08);
      expect(drawn.strongest, name).toBeGreaterThanOrEqual(4.5);
    }
    // Outline and Fill remain two different drawings.
    for (const variant of variants) {
      const [outline, fill] = await Promise.all(['outline', 'fill'].map(form => capture(page.getByRole('button', { name: `${variant} ${form} 북마크`, exact: true }).locator('.idsIcon-root'))));
      expect(Buffer.compare(outline.png, fill.png), variant).not.toBe(0);
    }
  });

  test(`forced ${scheme} colors keep the selected Segmented item apart from focus and after focus leaves`, async ({ page }) => {
    await mountFixture(page);
    await setTheme(page, scheme);
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' });
    const system = await systemColors(page);
    const group = page.getByRole('group', { name: '보기 방식', exact: true });
    const item = name => group.getByRole('button', { name, exact: true });
    // Samples the item edge, the inset ring of a selected item 2px to 4px inside it, and the fill past that ring.
    const paint = async name => {
      const shot = await capture(group);
      const box = await item(name).boundingBox();
      const x = box.x - shot.box.x, y = box.y - shot.box.y;
      return { inside: shot.at(x + 5, y + box.height / 2), edge: shot.at(x + 1, y + box.height / 2), ring: shot.at(x + 3, y + box.height / 2) };
    };
    const highlight = over(system.Highlight, system.Canvas), canvas = rgb(system.Canvas);

    await expect(item('격자')).toHaveAttribute('aria-pressed', 'true');
    await expect(item('목록')).toHaveAttribute('aria-pressed', 'false');
    await expect(item('격자')).toHaveCSS('background-color', system.Highlight);
    await expect(item('격자')).toHaveCSS('color', system.HighlightText);
    // Unselected items stay transparent over the canvas-colored track.
    await expect(item('목록')).not.toHaveCSS('background-color', system.Highlight);

    // Keyboard focus on an unselected item while another is selected.
    await page.getByRole('button', { name: 'ghost fill 북마크', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(item('목록')).toBeFocused();
    const focused = await paint('목록'), selected = await paint('격자'), plain = await paint('표');
    expect(near(focused.edge, highlight)).toBe(true);
    expect(near(focused.inside, canvas)).toBe(true);
    expect(near(selected.inside, highlight)).toBe(true);
    expect(near(plain.edge, canvas)).toBe(true);
    expect(near(plain.inside, canvas)).toBe(true);

    // Selecting the focused item fills it and draws its ring inside the fill, where a scrolling parent cannot cut it.
    await page.keyboard.press('Space');
    await expect(item('목록')).toHaveAttribute('aria-pressed', 'true');
    await expect(item('격자')).toHaveAttribute('aria-pressed', 'false');
    await expect(item('목록')).toHaveCSS('outline-color', system.HighlightText);
    await expect(item('목록')).toHaveCSS('outline-offset', '-4px');
    const both = await paint('목록');
    expect(near(both.inside, highlight)).toBe(true);
    expect(near(both.edge, highlight)).toBe(true);
    expect(near(both.ring, over(system.HighlightText, system.Canvas))).toBe(true);
    expect(near((await paint('격자')).inside, canvas)).toBe(true);

    // Once focus leaves the group, only the selection remains and it is still filled.
    const withFocus = await capture(group);
    await page.getByRole('button', { name: '다른 곳', exact: true }).focus();
    await expect(item('목록')).toHaveCSS('outline-style', 'none');
    const left = await paint('목록');
    expect(near(left.inside, highlight)).toBe(true);
    expect(near(left.ring, highlight)).toBe(true);
    expect(near((await paint('격자')).inside, canvas)).toBe(true);
    expect(Buffer.compare(withFocus.png, (await capture(group)).png)).not.toBe(0);

    // A disabled group keeps its selected item with a wider GrayText edge.
    const disabled = page.getByRole('group', { name: '비활성 보기', exact: true });
    await expect(disabled.getByRole('button', { name: '격자', exact: true })).toHaveCSS('outline', `${system.GrayText} solid 2px`);
    await expect(disabled.getByRole('button', { name: '목록', exact: true })).toHaveCSS('outline-style', 'none');
  });

  test(`regular ${scheme} theme keeps the IconButton ink and the selected Segmented item`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await mountFixture(page);
    await setTheme(page, scheme);
    for (const variant of variants) for (const form of ['outline', 'fill']) {
      const button = page.getByRole('button', { name: `${variant} ${form} 북마크`, exact: true });
      const painted = await button.locator('.idsIcon-root').evaluate(node => ({ ink: getComputedStyle(node).stroke, text: getComputedStyle(node.closest('button')).color }));
      expect(painted.ink).toBe(painted.text);
    }
    const group = page.getByRole('group', { name: '보기 방식', exact: true });
    const tokens = await group.evaluate(node => {
      const probe = document.createElement('span');
      node.append(probe);
      const read = value => { probe.style.color = value; return getComputedStyle(probe).color; };
      const values = { selected: read('var(--ids-surface-selected)'), accent: read('var(--ids-text-accent)'), border: read('var(--ids-border-accent)') };
      probe.remove();
      return values;
    });
    const selected = group.getByRole('button', { name: '격자', exact: true });
    await expect(selected).toHaveAttribute('aria-pressed', 'true');
    await expect(selected).toHaveCSS('background-color', tokens.selected);
    await expect(selected).toHaveCSS('color', tokens.accent);
    await expect(selected).toHaveCSS('border-color', tokens.border);
    await expect(selected).toHaveCSS('border-width', '1px');
    await expect(selected).toHaveCSS('forced-color-adjust', 'auto');
    await expect(group.getByRole('button', { name: '목록', exact: true })).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });
}

test('the icon form control in the docs shows which form is selected after focus leaves in forced colors', { tag: '@theme' }, async ({ page }, testInfo) => {
  const scheme = testInfo.project.use.colorScheme;
  await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' });
  await page.goto('/index.html#/foundations/icons');
  const system = await systemColors(page);
  const form = page.getByRole('group', { name: '아이콘 형태', exact: true });
  const search = page.getByRole('searchbox', { name: '아이콘 검색', exact: true });
  const outline = form.getByRole('button', { name: 'Outline', exact: true });
  const fill = form.getByRole('button', { name: 'Fill', exact: true });

  await fill.click();
  await search.focus();
  await expect(fill).toHaveAttribute('aria-pressed', 'true');
  await expect(fill).toHaveCSS('background-color', system.Highlight);
  await expect(outline).not.toHaveCSS('background-color', system.Highlight);
  const fillShot = await capture(form);

  await outline.click();
  await search.focus();
  await expect(outline).toHaveAttribute('aria-pressed', 'true');
  await expect(fill).toHaveAttribute('aria-pressed', 'false');
  await expect(outline).toHaveCSS('background-color', system.Highlight);
  await expect(fill).not.toHaveCSS('background-color', system.Highlight);
  const outlineShot = await capture(form);
  // The two selections no longer produce the same capture.
  expect(Buffer.compare(fillShot.png, outlineShot.png)).not.toBe(0);
  await expect(outline).toHaveAccessibleName('Outline');
  await expect(fill).toHaveAccessibleName('Fill');

  // Icon cards keep visible drawings in the forced colors list.
  const card = page.getByRole('button', { name: 'bookmark 사용 코드', exact: true });
  const drawn = ink(await capture(card.locator('.idsIcon-root')));
  expect(drawn.share).toBeGreaterThan(0.08);
  expect(drawn.strongest).toBeGreaterThanOrEqual(4.5);
});
