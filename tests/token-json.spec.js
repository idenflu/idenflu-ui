const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// The published tokens.json must hold what styles.css computes on the root in each theme.
const tokens = JSON.parse(readFileSync(resolve(__dirname, '../packages/react/dist/tokens.json'), 'utf8'));
const categories = ['color', 'space', 'typography', 'control', 'elevation', 'motion', 'layer'];

/**
 * Read each token through a CSS property of its type on a probe element. `scope` is the
 * element the probe is placed in, so a nested data-theme="dark" area resolves its own roles;
 * `selector` places the probe on a component selector such as .idsControl[data-size="sm"].
 */
async function computedTokens(page, theme, entries, { scope = 'root', variant } = {}) {
  return page.evaluate(([theme, entries, scope, variant]) => {
    const root = document.documentElement;
    if (theme === 'dark' && scope === 'root') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    const container = document.createElement('div');
    if (scope === 'nested') container.dataset.theme = theme;
    document.body.append(container);
    // An element without a box returns computed values, not values rounded by layout.
    const probe = document.createElement('span');
    if (variant) {
      probe.className = variant.className;
      for (const [key, value] of Object.entries(variant.data)) probe.dataset[key] = value;
    }
    container.append(probe);
    const read = (property, value) => {
      probe.style.cssText = `display: none; ${property}: ${value}`;
      return getComputedStyle(probe).getPropertyValue(property);
    };
    const channels = color => {
      const srgb = color.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)(?: \/ ([\d.e+-]+))?\)$/);
      if (srgb) return [...srgb.slice(1, 4).map(value => Number(value) * 255), srgb[4] === undefined ? 1 : Number(srgb[4])];
      const rgb = color.match(/^rgba?\((\d+(?:\.\d+)?), (\d+(?:\.\d+)?), (\d+(?:\.\d+)?)(?:, ([\d.]+))?\)$/);
      if (!rgb) throw new Error(`색상 형식을 읽을 수 없습니다: ${color}`);
      return [...rgb.slice(1, 4).map(Number), rgb[4] === undefined ? 1 : Number(rgb[4])];
    };
    const seconds = text => text.endsWith('ms') ? parseFloat(text) : parseFloat(text) * 1000;
    const result = Object.fromEntries(entries.map(([name, type, value]) => {
      if (type === 'color') return [name, channels(read('color', `var(${name})`))];
      // Lengths and unitless numbers both scale a pixel length; 1000 keeps decimals visible.
      if (type === 'dimension') return [name, parseFloat(read('margin-left', `var(${name})`))];
      if (type === 'number') return [name, parseFloat(read('margin-left', `calc(var(${name}) * 1000px)`)) / 1000];
      if (type === 'duration') return [name, seconds(read('transition-duration', `var(${name})`))];
      // The browser normalizes keywords and shadow lists; compare both computed texts.
      if (type === 'easing') return [name, { token: read('transition-timing-function', `var(${name})`), json: read('transition-timing-function', value) }];
      if (type === 'shadow') {
        const json = value.map(layer => `${layer.inset ? 'inset ' : ''}${layer.offsetX}px ${layer.offsetY}px ${layer.blur}px ${layer.spread}px ${layer.color}`).join(', ') || 'none';
        return [name, { token: read('box-shadow', `var(${name})`), json: read('box-shadow', json) }];
      }
      // The browser normalizes family names such as BlinkMacSystemFont, so compare both computed lists.
      return [name, { token: read('font-family', `var(${name})`), json: read('font-family', value) }];
    }));
    container.remove();
    delete root.dataset.theme;
    return result;
  }, [theme, entries, scope, variant]);
}

const expectedChannels = value => {
  const hex = value.match(/^#([\dA-F]{2})([\dA-F]{2})([\dA-F]{2})$/);
  if (hex) return [...hex.slice(1).map(pair => parseInt(pair, 16)), 1];
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (!rgba) throw new Error(`tokens.json 색상 형식을 확인하세요: ${value}`);
  return rgba.slice(1).map(Number);
};

function compare(name, label, type, value, actual) {
  if (type === 'color') {
    const expected = expectedChannels(value);
    // Opaque values are rounded to 8-bit channels; color-mix() results compute as floats.
    expected.slice(0, 3).forEach((channel, index) => expect.soft(Math.abs(actual[index] - channel), `${name} ${label} channel ${index}: ${actual}`).toBeLessThanOrEqual(0.5 + 1e-3));
    expect.soft(Math.abs(actual[3] - expected[3]), `${name} ${label} alpha`).toBeLessThanOrEqual(0.005);
  } else if (['fontFamily', 'easing', 'shadow'].includes(type)) {
    expect.soft(actual.json, `${name} ${label}`).toBe(actual.token);
    if (type === 'fontFamily') expect.soft(actual.token, `${name} ${label} is a family list`).toContain(',');
  } else {
    expect.soft(Math.abs(actual - value), `${name} ${label}: ${actual} vs ${value}`).toBeLessThanOrEqual(type === 'number' ? 1e-3 : 0.01);
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body><p>토큰 확인</p></body></html>');
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
});

test('tokens.json matches the values styles.css computes in both themes', async ({ page }) => {
  const entries = categories.flatMap(category => Object.entries(tokens[category]).map(([name, token]) => [name, token.type, category]));
  expect(entries.length).toBeGreaterThan(170);
  // Representative tokens of each category must be present and computed.
  for (const name of ['--canvas', '--text', '--primary', '--surface-selected-hover', '--overlay-backdrop']) expect(tokens.color[name]).toBeTruthy();
  for (const name of ['--space-unit', '--space-04']) expect(tokens.space[name]).toBeTruthy();
  for (const name of ['--font-family-body', '--font-size-body', '--line-height-body', '--line-height-sm', '--font-weight-semibold']) expect(tokens.typography[name]).toBeTruthy();
  for (const [category, names] of Object.entries({ control: ['--control-radius', '--control-base-height'], elevation: ['--shadow-popup', '--shadow-dialog'], motion: ['--motion-fast', '--motion-easing'], layer: ['--z-toast', '--z-tooltip'] })) {
    for (const name of names) expect(tokens[category][name], `${category} ${name}`).toBeTruthy();
  }
  // px, ms, unitless numbers and composite values are separate types.
  expect([...new Set(entries.map(([, type]) => type))].sort()).toEqual(['color', 'dimension', 'duration', 'easing', 'fontFamily', 'number', 'shadow']);
  for (const theme of ['light', 'dark']) {
    const computed = await computedTokens(page, theme, entries.map(([name, type, category]) => [name, type, tokens[category][name][theme].value]));
    for (const [name, type, category] of entries) {
      const { value, reason } = tokens[category][name][theme];
      expect.soft(value, `${name} ${theme} has a value (${reason})`).not.toBeNull();
      if (value === null) continue;
      compare(name, theme, type, value, computed[name]);
    }
  }
  // The themes differ where the root changes data-theme.
  expect(tokens.color['--canvas'].light.value).not.toBe(tokens.color['--canvas'].dark.value);
  expect(tokens.elevation['--shadow-popup'].light.value).not.toEqual(tokens.elevation['--shadow-popup'].dark.value);
});

test('a nested dark area computes the dark values of tokens.json under a light root', async ({ page }) => {
  // Colors and shadows are declared again for any data-theme="dark" area; other values inherit the root.
  const entries = categories.flatMap(category => Object.entries(tokens[category]).map(([name, token]) => [name, token.type, category]));
  for (const theme of ['light', 'dark']) {
    const computed = await computedTokens(page, theme, entries.map(([name, type, category]) => [name, type, tokens[category][name][theme].value]), { scope: 'nested' });
    for (const [name, type, category] of entries) compare(name, `nested ${theme}`, type, tokens[category][name][theme].value, computed[name]);
  }
  // A light root keeps its own values next to the nested area.
  const light = await computedTokens(page, 'light', [['--canvas', 'color', tokens.color['--canvas'].light.value]]);
  compare('--canvas', 'light root', 'color', tokens.color['--canvas'].light.value, light['--canvas']);
});

test('scoped control values match the browser on their component selector in both themes', async ({ page }) => {
  const scoped = Object.entries(tokens.scoped);
  expect(scoped.map(([name]) => name)).toEqual(['--control-height', '--control-padding-inline']);
  for (const [name, token] of scoped) {
    expect(token.variants.length, name).toBe(3);
    for (const variant of token.variants) {
      // The selector names the component class and its data-* state.
      expect(variant.selector).toBe(`.${variant.component}${Object.entries(variant.state).map(([key, value]) => `[data-${key}="${value}"]`).join('')}`);
      const probe = { className: variant.component, data: variant.state };
      for (const theme of ['light', 'dark']) {
        const computed = await computedTokens(page, theme, [[name, token.type, variant[theme].value]], { variant: probe });
        compare(name, `${variant.selector} ${theme}`, token.type, variant[theme].value, computed[name]);
      }
    }
  }
  // Outside the component selector the scoped value is not defined on the root.
  const outside = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--control-height'));
  expect(outside.trim()).toBe('');
});
