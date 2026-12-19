const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// The published tokens.json must hold what styles.css computes on the root in each theme.
const tokens = JSON.parse(readFileSync(resolve(__dirname, '../packages/react/dist/tokens.json'), 'utf8'));
const categories = ['color', 'space', 'typography'];

async function computedTokens(page, theme, entries) {
  return page.evaluate(([theme, entries]) => {
    const root = document.documentElement;
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    // An element without a box returns computed values, not values rounded by layout.
    const probe = document.createElement('span');
    probe.style.display = 'none';
    document.body.append(probe);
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
    const result = Object.fromEntries(entries.map(([name, type, value]) => {
      if (type === 'color') return [name, channels(read('color', `var(${name})`))];
      // Lengths and unitless numbers both scale a pixel length; 1000 keeps decimals visible.
      if (type === 'dimension') return [name, parseFloat(read('margin-left', `var(${name})`))];
      if (type === 'number') return [name, parseFloat(read('margin-left', `calc(var(${name}) * 1000px)`)) / 1000];
      // The browser normalizes family names such as BlinkMacSystemFont, so compare both computed lists.
      return [name, { token: read('font-family', `var(${name})`), json: read('font-family', value) }];
    }));
    probe.remove();
    return result;
  }, [theme, entries]);
}

const expectedChannels = value => {
  const hex = value.match(/^#([\dA-F]{2})([\dA-F]{2})([\dA-F]{2})$/);
  if (hex) return [...hex.slice(1).map(pair => parseInt(pair, 16)), 1];
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (!rgba) throw new Error(`tokens.json 색상 형식을 확인하세요: ${value}`);
  return rgba.slice(1).map(Number);
};

test('tokens.json matches the values styles.css computes in both themes', async ({ page }) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body><p>토큰 확인</p></body></html>');
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  const entries = categories.flatMap(category => Object.entries(tokens[category]).map(([name, token]) => [name, token.type, category]));
  expect(entries.length).toBeGreaterThan(150);
  // Representative tokens of each category must be present and computed.
  for (const name of ['--canvas', '--text', '--primary', '--surface-selected-hover', '--overlay-backdrop']) expect(tokens.color[name]).toBeTruthy();
  for (const name of ['--space-unit', '--space-04']) expect(tokens.space[name]).toBeTruthy();
  for (const name of ['--font-family-body', '--font-size-body', '--line-height-body', '--line-height-sm', '--font-weight-semibold']) expect(tokens.typography[name]).toBeTruthy();
  for (const theme of ['light', 'dark']) {
    const computed = await computedTokens(page, theme, entries.map(([name, type, category]) => [name, type, tokens[category][name][theme].value]));
    for (const [name, type, category] of entries) {
      const { value, reason } = tokens[category][name][theme];
      expect.soft(value, `${name} ${theme} has a value (${reason})`).not.toBeNull();
      if (value === null) continue;
      const actual = computed[name];
      if (type === 'color') {
        const expected = expectedChannels(value);
        // Opaque values are rounded to 8-bit channels; color-mix() results compute as floats.
        expected.slice(0, 3).forEach((channel, index) => expect.soft(Math.abs(actual[index] - channel), `${name} ${theme} channel ${index}: ${actual}`).toBeLessThanOrEqual(0.5 + 1e-3));
        expect.soft(Math.abs(actual[3] - expected[3]), `${name} ${theme} alpha`).toBeLessThanOrEqual(0.005);
      } else if (type === 'fontFamily') {
        expect.soft(actual.json, `${name} ${theme}`).toBe(actual.token);
        expect.soft(actual.token, `${name} ${theme} is a family list`).toContain(',');
      } else {
        expect.soft(Math.abs(actual - value), `${name} ${theme}: ${actual} vs ${value}`).toBeLessThanOrEqual(type === 'number' ? 1e-3 : 0.01);
      }
    }
  }
  // The themes differ where the root changes data-theme.
  expect(tokens.color['--canvas'].light.value).not.toBe(tokens.color['--canvas'].dark.value);
});
