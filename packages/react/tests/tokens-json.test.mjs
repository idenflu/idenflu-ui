import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluateToken, readStyleInputs, rootTokens } from '../scripts/css-tokens.mjs';
import { checkTokenJson, createTokenJson, diffTokenJson, renderTokenJson, schemaVersion } from '../scripts/generate-tokens.mjs';

const root = new URL('../', import.meta.url);
const inputs = await readStyleInputs(fileURLToPath(root));
const committed = await readFile(new URL('src/tokens.json', root), 'utf8');
const withCss = (path, edit) => inputs.map(input => input.path === path ? { ...input, css: edit(input.css) } : input);
const evaluate = (css, name, expect = 'math') => evaluateToken(rootTokens(css).light, name, expect);

test('tokens.json is generated from the styles.css inputs, identically on every run', () => {
  assert.equal(renderTokenJson(inputs), committed);
  assert.equal(renderTokenJson(inputs), renderTokenJson(inputs));
  assert.deepEqual(JSON.parse(committed), createTokenJson(inputs));
  assert.doesNotThrow(() => checkTokenJson(inputs, committed));
});

test('the build publishes the committed file as dist/tokens.json', async () => {
  assert.equal(await readFile(new URL('dist/tokens.json', root), 'utf8'), committed);
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  assert.equal(pkg.exports['./tokens.json'], './dist/tokens.json');
});

test('color, space and typography tokens come from their stylesheets with both themes', () => {
  const tokens = JSON.parse(committed);
  assert.equal(tokens.schemaVersion, schemaVersion);
  assert.deepEqual(Object.keys(tokens.themes), ['light', 'dark']);
  assert.deepEqual(tokens.units, { dimension: 'px', rootFontSize: 16 });
  const declared = path => Object.keys(Object.fromEntries(rootTokens(inputs.find(input => input.path === path).css).light));
  // Every color of colors.css except elevation, then the shared.css control colors that alias them.
  assert.deepEqual(Object.keys(tokens.color), [
    ...declared('src/styles/colors.css').filter(name => !name.startsWith('--shadow-')),
    '--control-bg-hover', '--control-bg-pressed', '--control-border', '--control-border-hover',
  ]);
  assert.deepEqual(Object.keys(tokens.space), declared('src/styles/space.css'));
  assert.deepEqual(Object.keys(tokens.typography), declared('src/styles/fonts.css'));
  for (const name of ['--shadow-popup', '--z-toast', '--motion-fast', '--control-radius', '--control-base-height']) {
    assert.ok(!Object.values(tokens).some(group => group && typeof group === 'object' && name in group), `${name} stays CSS-only`);
  }
  for (const category of ['color', 'space', 'typography']) {
    for (const [name, token] of Object.entries(tokens[category])) {
      for (const theme of ['light', 'dark']) {
        assert.notEqual(token[theme].value, null, `${name} ${theme}: ${token[theme].reason}`);
        assert.equal(typeof token[theme].css, 'string');
        assert.ok(Array.isArray(token[theme].references));
      }
    }
  }
  assert.equal(tokens.color['--canvas'].type, 'color');
  assert.match(tokens.color['--canvas'].light.value, /^#[\dA-F]{6}$/);
  assert.notEqual(tokens.color['--canvas'].light.value, tokens.color['--canvas'].dark.value);
  assert.equal(tokens.space['--space-04'].type, 'dimension');
  assert.equal(tokens.typography['--font-family-body'].type, 'fontFamily');
  assert.equal(tokens.typography['--font-weight-bold'].type, 'number');
  assert.equal(tokens.typography['--line-height-sm'].type, 'number');
  assert.equal(tokens.typography['--line-height-base'].type, 'dimension');
});

test('aliases and calculations keep their CSS and the tokens an app override would change', () => {
  const tokens = JSON.parse(committed);
  const space = tokens.space['--space-04'].light;
  assert.deepEqual(space, { value: 16, css: 'calc(var(--space-unit) * 4)', references: ['--space-unit'] });
  assert.deepEqual(tokens.space['--space-unit'].light.references, [], 'an input declared with a literal value');
  assert.deepEqual(tokens.color['--primary'].light.references, ['--color-brand-500', '--color-blue-500']);
  assert.deepEqual(tokens.color['--primary-hover'].dark.references, ['--primary', '--color-brand-300', '--color-blue-300', '--color-white']);
  assert.deepEqual(tokens.typography['--font-size-caption'].light, {
    value: 12, css: 'max(10px, calc(var(--font-size-base) - 2px))', references: ['--font-size-base'],
  });
});

test('changing only a source reports the changed token names until regeneration', () => {
  const unit = withCss('src/styles/space.css', css => css.replace('--space-unit: 0.25rem;', '--space-unit: 5px;'));
  assert.throws(() => checkTokenJson(unit, committed), error => {
    assert.match(error.message, /packages\/react\/src\/tokens\.json이 공개 스타일과 다릅니다/);
    assert.match(error.message, /변경: --space-unit, --space-01, --space-02,/);
    assert.match(error.message, /--space-20\)/);
    assert.match(error.message, /npm run docs:tokens/);
    return true;
  });
  assert.doesNotThrow(() => checkTokenJson(unit, renderTokenJson(unit)));

  const brand = withCss('src/styles/colors.css', css => css.replace('--color-blue-300: #7fabee;', '--color-blue-300: #7fabef;'));
  const changes = diffTokenJson(JSON.parse(committed), createTokenJson(brand));
  for (const name of ['--color-blue-300', '--color-brand-300', '--primary', '--primary-hover', '--focus', '--info-light']) {
    assert.ok(changes.changed.includes(name), name);
  }
  assert.ok(!changes.changed.includes('--canvas'));

  const added = withCss('src/styles/colors.css', css => `${css}\n:where(:root) { --chart-grid: var(--border-subtle); }`);
  const removed = withCss('src/styles/fonts.css', css => css.replace(/^\s*--font-weight-light:.*$/m, ''));
  assert.throws(() => checkTokenJson(added, committed), /추가: --chart-grid/);
  assert.throws(() => checkTokenJson(removed, committed), /삭제: --font-weight-light/);
  assert.throws(() => checkTokenJson(inputs, committed.replace('"schemaVersion": 1', '"schemaVersion": 0')), /변경: schemaVersion/);
  assert.throws(() => checkTokenJson(inputs, '{'), /공개 스타일과 다릅니다\. /);
});

test('supported expressions compute the browser default and the rest stay unresolved', () => {
  const css = `:root {
    --a: #1062d3; --b: #ffffff; --base: 0.875rem; --line: 1.375rem;
    --mix: color-mix(in srgb, var(--a) 80%, var(--b));
    --mix-even: color-mix(in srgb, var(--a), var(--b));
    --mix-alpha: color-mix(in srgb, rgb(0 0 0 / 50%) 40%, var(--b) 40%);
    --translucent: rgb(28 28 28 / 32%);
    --legacy: rgba(255, 0, 0, 0.5);
    --short: #0f08;
    --caption: max(10px, calc(var(--base) - 2px));
    --clamped: clamp(12px, calc(var(--line) * 2), 40px);
    --ratio: calc(1.25 / 0.875);
    --nested: calc((var(--base) + 2px) * 2 - 1rem / 4);
    --fallback: var(--missing, 3px);
    --oklch: oklch(60% 0.1 250);
    --percent: calc(100% - 4px);
    --em: 2em;
    --mixed: max(10px, 2);
    --family: "Pretendard Variable", -apple-system, Segoe UI, sans-serif;
  }`;
  // 0.8 × #1062D3 + 0.2 × white and an even mix, channel by channel, rounded to 8 bits.
  assert.equal(evaluate(css, '--mix', 'color').value, '#4081DC');
  assert.equal(evaluate(css, '--mix-even', 'color').value, '#88B1E9');
  // Premultiplied: equal weights of 50% black and white, then the 80% total scales alpha.
  assert.equal(evaluate(css, '--mix-alpha', 'color').value, 'rgba(170, 170, 170, 0.6)');
  assert.equal(evaluate(css, '--translucent', 'color').value, 'rgba(28, 28, 28, 0.32)');
  assert.equal(evaluate(css, '--legacy', 'color').value, 'rgba(255, 0, 0, 0.5)');
  assert.equal(evaluate(css, '--short', 'color').value, 'rgba(0, 255, 0, 0.533333)');
  assert.deepEqual(evaluate(css, '--caption'), { type: 'dimension', value: 12, css: 'max(10px, calc(var(--base) - 2px))', references: ['--base'] });
  assert.equal(evaluate(css, '--clamped').value, 40);
  assert.deepEqual([evaluate(css, '--ratio').type, evaluate(css, '--ratio').value], ['number', 1.428571]);
  assert.equal(evaluate(css, '--nested').value, 28);
  assert.equal(evaluate(css, '--fallback').value, 3);
  assert.equal(evaluate(css, '--family', 'fontFamily').value, '"Pretendard Variable", -apple-system, Segoe UI, sans-serif');
  for (const [name, expect, reason] of [
    ['--oklch', 'color', /oklch\(\)/], ['--percent', 'math', /percentage - dimension/], ['--em', 'math', /unit em/],
    ['--mixed', 'math', /max\(\) with mixed values/], ['--a', 'math', /color is not a dimension/], ['--base', 'color', /dimension is not a color/],
  ]) {
    const result = evaluate(css, name, expect);
    assert.equal(result.value, null, name);
    assert.equal(result.type, null, name);
    assert.match(result.reason, reason, name);
    assert.equal(result.css, rootTokens(css).light.get(name), `${name} keeps its CSS`);
  }
  assert.throws(() => evaluate(':root { --a: var(--b); }', '--a'), /정의하지 않은 토큰/);
  assert.throws(() => evaluate(':root { --a: var(--b); --b: calc(var(--a) + 1px); }', '--a'), /순환 토큰 참조: --a → --b → --a/);
  // Substitution does not glue a value to the following text.
  assert.equal(evaluate(':root { --n: 4; --a: calc(var(--n)px); }', '--a').value, null);
});

test('a token declared for one theme only is rejected', () => {
  const darkOnly = withCss('src/styles/colors.css', css => `${css}\n:where([data-theme="dark"]) { --chart-dark: #000000; }`);
  assert.throws(() => createTokenJson(darkOnly), /라이트 테마에 없는 토큰입니다: --chart-dark/);
});
