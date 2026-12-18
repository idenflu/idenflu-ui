const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

// The React reference lists the colors an app gets from the published stylesheets.
const markdown = readFileSync(resolve(__dirname, '../docs/reference/react-components.md'), 'utf8');
const rows = name => {
  const block = markdown.match(new RegExp(`<!-- generated:${name}:start -->\\n([\\s\\S]*?)\\n<!-- generated:${name}:end -->`));
  if (!block) throw new Error(`${name} 표가 없습니다.`);
  return block[1].split('\n').slice(2).map(row => {
    const [token, light, dark] = row.split('|').slice(1, 4).map(cell => cell.trim().replace(/^`|`$/g, ''));
    return { token, light, dark };
  });
};

async function computedColors(page, stylesheets, tokens) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body><p>색상 확인</p></body></html>');
  for (const name of stylesheets) await page.addStyleTag({ url: `/packages/react/dist/${name}` });
  const read = theme => page.evaluate(([theme, tokens]) => {
    const root = document.documentElement;
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    const probe = document.createElement('span');
    document.body.append(probe);
    const values = Object.fromEntries(tokens.map(token => {
      const raw = getComputedStyle(root).getPropertyValue(token).trim();
      probe.style.color = raw;
      const [r, g, b] = getComputedStyle(probe).color.match(/\d+/g).map(Number);
      return [token, raw ? `#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase()}` : ''];
    }));
    probe.remove();
    return values;
  }, [theme, tokens]);
  return { light: await read('light'), dark: await read('dark') };
}

test('the default color table matches styles.css in both themes', async ({ page }) => {
  const table = rows('style-colors');
  expect(table.length).toBeGreaterThan(10);
  const colors = await computedColors(page, ['styles.css'], table.map(row => row.token));
  for (const { token, light, dark } of table) {
    expect.soft(colors.light[token], `${token} light`).toBe(light);
    expect.soft(colors.dark[token], `${token} dark`).toBe(dark);
  }
});

test('the compatibility table matches apps that still import tokens.css with styles.css', async ({ page }) => {
  const table = rows('token-colors');
  const colors = await computedColors(page, ['styles.css', 'tokens.css'], table.map(row => row.token));
  for (const { token, light, dark } of table) {
    expect.soft(colors.light[token], `${token} light`).toBe(light);
    expect.soft(colors.dark[token], `${token} dark`).toBe(dark);
  }
});

test('the layer, motion and shadow table matches styles.css in both themes', async ({ page }) => {
  const table = rows('style-scales');
  expect(table.length).toBeGreaterThan(10);
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head></head><body><p>단계 확인</p></body></html>');
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  const read = theme => page.evaluate(([theme, tokens]) => {
    const root = document.documentElement;
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    return Object.fromEntries(tokens.map(token => [token, getComputedStyle(root).getPropertyValue(token).trim()]));
  }, [theme, table.map(row => row.token)]);
  const values = { light: await read('light'), dark: await read('dark') };
  for (const { token, light, dark } of table) {
    expect.soft(values.light[token], `${token} light`).toBe(light);
    expect.soft(values.dark[token], `${token} dark`).toBe(dark);
  }
});
