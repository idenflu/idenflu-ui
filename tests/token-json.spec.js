const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// The published tokens.json must hold what styles.css computes on the root in each theme.
const tokens = JSON.parse(readFileSync(resolve(__dirname, '../packages/react/dist/tokens.json'), 'utf8'));
const categories = ['color', 'space', 'typography', 'control', 'elevation', 'motion', 'layer'];

/** Root tokens of every category; control.sizes is compared on a control below. */
const rootEntries = categories.flatMap(category => Object.entries(tokens[category])
  .filter(([name]) => name.startsWith('--')).map(([name, token]) => [name, token.type, category]));

/**
 * Read each token through a CSS property of its type on a probe element. `areas` nests
 * data-theme areas around the probe, outermost first; without them the root takes the theme.
 * `size` places the probe on a control of that size, where the package computes its values.
 */
async function computedTokens(page, theme, entries, { areas = [], size } = {}) {
  return page.evaluate(([theme, entries, areas, size]) => {
    const root = document.documentElement;
    if (theme === 'dark' && !areas.length) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    const container = document.createElement('div');
    document.body.append(container);
    let area = container;
    for (const name of areas) {
      const child = document.createElement('div');
      child.dataset.theme = name;
      area.append(child);
      area = child;
    }
    // An element without a box returns computed values, not values rounded by layout.
    const probe = document.createElement('span');
    if (size) {
      probe.className = 'idsControl';
      probe.dataset.size = size;
    }
    area.append(probe);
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
  }, [theme, entries, areas, size]);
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
  const entries = rootEntries;
  expect(entries.length).toBeGreaterThan(170);
  // Representative tokens of each category must be present and computed.
  for (const name of ['--ids-canvas', '--ids-text', '--ids-primary', '--ids-surface-selected-hover', '--ids-overlay-backdrop']) expect(tokens.color[name]).toBeTruthy();
  for (const name of ['--ids-space-unit', '--ids-space-04']) expect(tokens.space[name]).toBeTruthy();
  for (const name of ['--ids-font-family-body', '--ids-font-size-body', '--ids-line-height-body', '--ids-line-height-sm', '--ids-font-weight-semibold']) expect(tokens.typography[name]).toBeTruthy();
  for (const [category, names] of Object.entries({ control: ['--ids-control-radius', '--ids-control-base-height'], elevation: ['--ids-shadow-popup', '--ids-shadow-dialog'], motion: ['--ids-motion-fast', '--ids-motion-easing'], layer: ['--ids-z-toast', '--ids-z-tooltip'] })) {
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
  expect(tokens.color['--ids-canvas'].light.value).not.toBe(tokens.color['--ids-canvas'].dark.value);
  expect(tokens.elevation['--ids-shadow-popup'].light.value).not.toEqual(tokens.elevation['--ids-shadow-popup'].dark.value);
});

test('nested areas compute the tokens.json values of the nearest theme', async ({ page }) => {
  // Theme areas declare colors and shadows again; other values inherit the root in both directions.
  for (const areas of [['dark'], ['light'], ['dark', 'light'], ['light', 'dark'], ['dark', 'light', 'dark'], ['light', 'dark', 'light']]) {
    const theme = areas.at(-1);
    const computed = await computedTokens(page, theme, rootEntries.map(([name, type, category]) => [name, type, tokens[category][name][theme].value]), { areas });
    for (const [name, type, category] of rootEntries) compare(name, areas.join(' > '), type, tokens[category][name][theme].value, computed[name]);
  }
  // A light root keeps its own values next to the nested area.
  const light = await computedTokens(page, 'light', [['--ids-canvas', 'color', tokens.color['--ids-canvas'].light.value]]);
  compare('--ids-canvas', 'light root', 'color', tokens.color['--ids-canvas'].light.value, light['--ids-canvas']);
});

test('control.sizes matches what a control of each size computes in both themes', async ({ page }) => {
  // The JSON names sizes only; these private values are where the package computes them.
  const variables = { height: '--_ids-control-height', paddingInline: '--_ids-control-padding-inline' };
  expect(Object.keys(tokens.control.sizes)).toEqual(['sm', 'md', 'lg']);
  const read = async (size, theme) => {
    const fields = Object.entries(tokens.control.sizes[size]);
    expect(fields.map(([field]) => field)).toEqual(Object.keys(variables));
    const computed = await computedTokens(page, theme, fields.map(([field, token]) => [variables[field], token.type, token[theme].value]), { size });
    return fields.map(([field, token]) => [field, token, computed[variables[field]]]);
  };
  for (const size of Object.keys(tokens.control.sizes)) {
    for (const theme of ['light', 'dark']) {
      for (const [field, token, actual] of await read(size, theme)) compare(`control.sizes.${size}.${field}`, theme, token.type, token[theme].value, actual);
    }
  }
  // The expression alone follows an app override, so code without a control reads the same value.
  await page.addStyleTag({ content: ':root { --ids-control-base-height: 44px; --ids-space-unit: 5px; }' });
  for (const size of Object.keys(tokens.control.sizes)) {
    for (const [field, token, actual] of await read(size, 'light')) {
      const expression = await page.evaluate(css => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.cssText = `display: none; margin-left: ${css}`;
        const value = parseFloat(getComputedStyle(probe).marginLeft);
        probe.remove();
        return value;
      }, token.light.css);
      expect(actual, `${size} ${field}`).toBeGreaterThan(token.light.value);
      expect(expression, `${size} ${field}`).toBeCloseTo(actual, 2);
    }
  }
  // Outside a control the size values are not defined.
  const outside = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--_ids-control-height'));
  expect(outside.trim()).toBe('');
});
