import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluateToken, readStyleInputs, rootTokens } from '../scripts/css-tokens.mjs';
import { checkTokenJson, createTokenJson, diffTokenJson, renderTokenJson, schemaVersion, scopedRules } from '../scripts/generate-tokens.mjs';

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

const rootCategories = ['color', 'space', 'typography', 'control', 'elevation', 'motion', 'layer'];

test('root tokens come from their stylesheets with both themes', () => {
  const tokens = JSON.parse(committed);
  assert.equal(tokens.schemaVersion, schemaVersion);
  assert.deepEqual(Object.keys(tokens.themes), ['light', 'dark']);
  assert.deepEqual(tokens.units, { dimension: 'px', duration: 'ms', rootFontSize: 16 });
  // The first three categories keep their place and meaning; later ones are additions.
  assert.deepEqual(Object.keys(tokens).slice(4), [...rootCategories, 'scoped']);
  const declared = path => Object.keys(Object.fromEntries(rootTokens(inputs.find(input => input.path === path).css).light));
  // Every color of colors.css except elevation, then the shared.css control colors that alias them.
  assert.deepEqual(Object.keys(tokens.color), [
    ...declared('src/styles/colors.css').filter(name => !name.startsWith('--shadow-')),
    '--control-bg-hover', '--control-bg-pressed', '--control-border', '--control-border-hover',
  ]);
  assert.deepEqual(Object.keys(tokens.space), declared('src/styles/space.css'));
  assert.deepEqual(Object.keys(tokens.typography), declared('src/styles/fonts.css'));
  const shared = declared('src/styles/shared.css');
  assert.deepEqual(Object.keys(tokens.control), ['--control-radius', '--control-base-height']);
  assert.deepEqual(Object.keys(tokens.elevation), declared('src/styles/colors.css').filter(name => name.startsWith('--shadow-')));
  assert.deepEqual(Object.keys(tokens.motion), shared.filter(name => name.startsWith('--motion-')));
  assert.deepEqual(Object.keys(tokens.layer), shared.filter(name => name.startsWith('--z-')));
  // Every public root token has exactly one category; private --_ values stay out.
  const published = rootCategories.flatMap(category => Object.keys(tokens[category]));
  assert.equal(new Set(published).size, published.length);
  const publicRoot = Object.keys(Object.fromEntries(rootTokens(inputs.map(input => input.css).join('\n')).light)).filter(name => !name.startsWith('--_'));
  assert.deepEqual([...published].sort(), [...publicRoot].sort());
  assert.ok(!published.some(name => name.startsWith('--_')));
  for (const category of rootCategories) {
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
  // px, ms, unitless numbers and composite values are separate types.
  assert.deepEqual(tokens.control['--control-radius'].light, { value: 0, css: '0', references: [] });
  assert.equal(tokens.control['--control-radius'].type, 'dimension');
  assert.deepEqual(tokens.control['--control-base-height'].light, { value: 36, css: '36px', references: [] });
  assert.equal(tokens.motion['--motion-fast'].type, 'duration');
  assert.equal(tokens.motion['--motion-fast'].light.value, 120);
  assert.equal(tokens.motion['--motion-easing'].type, 'easing');
  assert.equal(tokens.motion['--motion-easing'].light.value, 'ease-in-out');
  assert.equal(tokens.layer['--z-toast'].type, 'number');
  assert.ok(tokens.layer['--z-dialog'].light.value < tokens.layer['--z-toast'].light.value);
  assert.equal(tokens.elevation['--shadow-popup'].type, 'shadow');
  assert.deepEqual(tokens.elevation['--shadow-popup'].light.value, [{ inset: false, offsetX: 0, offsetY: 4, blur: 16, spread: 0, color: 'rgba(0, 0, 0, 0.1)' }]);
  assert.notDeepEqual(tokens.elevation['--shadow-popup'].light.value, tokens.elevation['--shadow-popup'].dark.value);
});

test('selector-scoped control values record the component, state and the root inputs they read', () => {
  const tokens = JSON.parse(committed);
  const shared = inputs.find(input => input.path === 'src/styles/shared.css').css;
  const selectors = scopedRules(shared).map(rule => rule.selector);
  assert.deepEqual(selectors, ['sm', 'md', 'lg'].map(size => `.idsControl[data-size="${size}"]`));
  assert.deepEqual(Object.keys(tokens.scoped), ['--control-height', '--control-padding-inline']);
  const heights = tokens.scoped['--control-height'];
  assert.equal(heights.type, 'dimension');
  assert.deepEqual(heights.variants.map(variant => [variant.selector, variant.component, variant.state.size, variant.light.value]), [
    ['.idsControl[data-size="sm"]', 'idsControl', 'sm', 32],
    ['.idsControl[data-size="md"]', 'idsControl', 'md', 36],
    ['.idsControl[data-size="lg"]', 'idsControl', 'lg', 40],
  ]);
  // The control's own variable is computed; an app changes the root input in references.
  for (const variant of heights.variants) assert.deepEqual(variant.light.references, ['--control-base-height']);
  assert.deepEqual(tokens.scoped['--control-padding-inline'].variants[1].light, { value: 12, css: 'var(--space-03, 12px)', references: ['--space-03', '--space-unit'] });
  // Scoped values are not root tokens, and private values are not published.
  for (const name of Object.keys(tokens.scoped)) {
    assert.ok(!rootCategories.some(category => name in tokens[category]), name);
    assert.ok(!name.startsWith('--_'), name);
  }
  // A base height override moves every size, as the browser computes it.
  const taller = withCss('src/styles/shared.css', css => css.replace('--control-base-height: 36px;', '--control-base-height: 44px;'));
  assert.deepEqual(createTokenJson(taller).scoped['--control-height'].variants.map(variant => variant.dark.value), [40, 44, 48]);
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

test('page title roles add 10px to the base size and line height', () => {
  const { typography } = createTokenJson(inputs);
  for (const [name, base, value] of [
    ['--font-size-page-title', '--font-size-base', 24],
    ['--line-height-page-title', '--line-height-base', 32],
  ]) {
    assert.equal(typography[name].type, 'dimension');
    for (const theme of ['light', 'dark']) {
      assert.deepEqual(typography[name][theme], { value, css: `calc(var(${base}) + 10px)`, references: [base] });
    }
  }
  const larger = withCss('src/styles/fonts.css', css => css
    .replace('--font-size-base: 0.875rem;', '--font-size-base: 1rem;')
    .replace('--line-height-base: 1.375rem;', '--line-height-base: 26px;'));
  const adjusted = createTokenJson(larger).typography;
  assert.equal(adjusted['--font-size-page-title'].light.value, 26);
  assert.equal(adjusted['--line-height-page-title'].light.value, 36);
});

test('changing only a source reports the changed token names until regeneration', () => {
  const unit = withCss('src/styles/space.css', css => css.replace('--space-unit: 0.25rem;', '--space-unit: 5px;'));
  assert.throws(() => checkTokenJson(unit, committed), error => {
    assert.match(error.message, /packages\/react\/src\/tokens\.json이 공개 스타일과 다릅니다/);
    assert.match(error.message, /변경: --space-unit, --space-01, --space-02,/);
    assert.match(error.message, /--space-20, --control-padding-inline\)/);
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

  // The added categories and the scoped values report their names in the same way.
  const motion = withCss('src/styles/shared.css', css => css.replace('--motion-fast: 120ms;', '--motion-fast: 0.1s;'));
  assert.throws(() => checkTokenJson(motion, committed), /변경: --motion-fast\)/);
  assert.equal(createTokenJson(motion).motion['--motion-fast'].light.value, 100);
  const base = withCss('src/styles/shared.css', css => css.replace('--control-base-height: 36px;', '--control-base-height: 40px;'));
  assert.throws(() => checkTokenJson(base, committed), /변경: --control-base-height, --control-height\)/);
  const size = withCss('src/styles/shared.css', css => css.replace('--control-padding-inline: var(--space-04, 16px);', '--control-padding-inline: var(--space-05, 20px);'));
  assert.throws(() => checkTokenJson(size, committed), /변경: --control-padding-inline\)/);
  const shadow = withCss('src/styles/colors.css', css => css.replace('--shadow-toast: 0 4px 16px rgb(0 0 0 / 40%);', '--shadow-toast: 0 6px 20px rgb(0 0 0 / 48%);'));
  assert.throws(() => checkTokenJson(shadow, committed), /변경: --shadow-toast\)/);
  // A public root token that no category takes fails instead of staying CSS-only.
  const stray = withCss('src/styles/shared.css', css => `${css}\n:root { --focus-width: 2px; }`);
  assert.throws(() => createTokenJson(stray), /분류하지 않은 공개 토큰입니다: --focus-width/);
  const privateValue = withCss('src/styles/shared.css', css => `${css}\n:root { --_focus-width: 2px; }`);
  assert.doesNotThrow(() => createTokenJson(privateValue));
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
  // Durations, timing functions and shadows have their own types.
  const motion = `:root {
    --fast: 120ms; --seconds: 0.2s; --double: calc(var(--fast) * 2); --longest: max(var(--fast), 0.3s);
    --ease: ease-in-out; --curve: cubic-bezier(0.2, 0, 0, 1); --steps: steps(4, end); --bad-curve: cubic-bezier(2, 0, 0, 1);
    --unknown-ease: wobble; --not-time: 4px;
    --one: 0 4px 16px rgb(0 0 0 / 10%);
    --layers: inset 0 0 0 1px #ffffff, 0 2px 4px 1px rgba(0, 0, 0, 0.5);
    --no-shadow: none; --current: 0 1px 2px; --em-shadow: 0 1em 2px #000; --flat: 0 #000;
    --zero: 0; --three: 3;
  }`;
  assert.deepEqual(evaluate(motion, '--fast', 'duration'), { type: 'duration', value: 120, css: '120ms', references: [] });
  assert.equal(evaluate(motion, '--seconds', 'duration').value, 200);
  assert.equal(evaluate(motion, '--double', 'duration').value, 240);
  assert.equal(evaluate(motion, '--longest', 'duration').value, 300);
  assert.deepEqual(evaluate(motion, '--ease', 'easing'), { type: 'easing', value: 'ease-in-out', css: 'ease-in-out', references: [] });
  assert.equal(evaluate(motion, '--curve', 'easing').value, 'cubic-bezier(0.2, 0, 0, 1)');
  assert.deepEqual(evaluate(motion, '--one', 'shadow').value, [{ inset: false, offsetX: 0, offsetY: 4, blur: 16, spread: 0, color: 'rgba(0, 0, 0, 0.1)' }]);
  assert.deepEqual(evaluate(motion, '--layers', 'shadow').value, [
    { inset: true, offsetX: 0, offsetY: 0, blur: 0, spread: 1, color: '#FFFFFF' },
    { inset: false, offsetX: 0, offsetY: 2, blur: 4, spread: 1, color: 'rgba(0, 0, 0, 0.5)' },
  ]);
  assert.deepEqual(evaluate(motion, '--no-shadow', 'shadow').value, []);
  assert.deepEqual([evaluate(motion, '--zero', 'length').type, evaluate(motion, '--zero', 'length').value], ['dimension', 0]);
  assert.deepEqual([evaluate(motion, '--three', 'number').type, evaluate(motion, '--three', 'number').value], ['number', 3]);
  for (const [name, expect, reason] of [
    ['--steps', 'easing', /steps\(\)/], ['--bad-curve', 'easing', /x outside 0 to 1/], ['--unknown-ease', 'easing', /easing wobble/],
    ['--not-time', 'duration', /dimension is not a duration/], ['--fast', 'math', /duration is not a dimension or number/],
    ['--current', 'shadow', /currentcolor/], ['--em-shadow', 'shadow', /unit em/], ['--flat', 'shadow', /box-shadow lengths/],
    ['--three', 'length', /number is not a dimension/],
  ]) {
    const result = evaluate(motion, name, expect);
    assert.equal(result.value, null, name);
    assert.match(result.reason, reason, name);
    assert.equal(result.css, rootTokens(motion).light.get(name), `${name} keeps its CSS`);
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
