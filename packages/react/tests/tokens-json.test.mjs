import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluateToken, readStyleInputs, rootTokens, topLevelRules } from '../scripts/css-tokens.mjs';
import { checkTokenJson, controlSizePaths, createTokenJson, diffTokenJson, renderTokenJson, schemaVersion, tokenEntries, tokenJsonProblems } from '../scripts/generate-tokens.mjs';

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
  assert.equal(schemaVersion, 2);
  assert.deepEqual(tokens.themes, { light: ':root, [data-theme="light"]', dark: '[data-theme="dark"]' });
  assert.deepEqual(Object.keys(tokens).slice(4), rootCategories);
  const declared = path => Object.keys(Object.fromEntries(rootTokens(inputs.find(input => input.path === path).css).light));
  // Every color of colors.css except elevation, then the shared.css control colors that alias them.
  assert.deepEqual(Object.keys(tokens.color), [
    ...declared('src/styles/colors.css').filter(name => !name.startsWith('--ids-shadow-')),
    '--ids-control-bg-hover', '--ids-control-bg-pressed', '--ids-control-border', '--ids-control-border-hover',
  ]);
  assert.deepEqual(Object.keys(tokens.space), declared('src/styles/space.css'));
  assert.deepEqual(Object.keys(tokens.typography), declared('src/styles/fonts.css'));
  const shared = declared('src/styles/shared.css');
  assert.deepEqual(Object.keys(tokens.control), ['--ids-control-radius', '--ids-control-base-height', 'sizes']);
  assert.deepEqual(Object.keys(tokens.elevation), declared('src/styles/colors.css').filter(name => name.startsWith('--ids-shadow-')));
  assert.deepEqual(Object.keys(tokens.motion), shared.filter(name => name.startsWith('--ids-motion-')));
  assert.deepEqual(Object.keys(tokens.layer), shared.filter(name => name.startsWith('--ids-z-')));
  // Every public root token has exactly one category; private --_ values stay out.
  const published = rootCategories.flatMap(category => Object.keys(tokens[category])).filter(name => name !== 'sizes');
  assert.equal(new Set(published).size, published.length);
  const publicRoot = Object.keys(Object.fromEntries(rootTokens(inputs.map(input => input.css).join('\n')).light)).filter(name => !name.startsWith('--_'));
  assert.deepEqual([...published].sort(), [...publicRoot].sort());
  assert.ok(published.every(name => name.startsWith('--ids-')));
  assert.doesNotMatch(committed, /--_|\.ids[A-Z]/, 'no private variable or internal selector is published');
  for (const category of rootCategories) {
    for (const [name, token] of Object.entries(tokens[category])) {
      if (name === 'sizes') continue;
      for (const theme of ['light', 'dark']) {
        assert.notEqual(token[theme].value, null, `${name} ${theme}: ${token[theme].reason}`);
        assert.equal(typeof token[theme].css, 'string');
        assert.ok(Array.isArray(token[theme].references));
      }
    }
  }
  assert.equal(tokens.color['--ids-canvas'].type, 'color');
  assert.match(tokens.color['--ids-canvas'].light.value, /^#[\dA-F]{6}$/);
  assert.notEqual(tokens.color['--ids-canvas'].light.value, tokens.color['--ids-canvas'].dark.value);
  assert.equal(tokens.space['--ids-space-04'].type, 'dimension');
  assert.equal(tokens.typography['--ids-font-family-body'].type, 'fontFamily');
  assert.equal(tokens.typography['--ids-font-weight-bold'].type, 'number');
  assert.equal(tokens.typography['--ids-line-height-sm'].type, 'number');
  assert.equal(tokens.typography['--ids-line-height-base'].type, 'dimension');
  // px, ms, unitless numbers and composite values are separate types.
  assert.deepEqual(tokens.control['--ids-control-radius'].light, { value: 0, css: '0', references: [] });
  assert.equal(tokens.control['--ids-control-radius'].type, 'dimension');
  assert.deepEqual(tokens.control['--ids-control-base-height'].light, { value: 36, css: '36px', references: [] });
  assert.equal(tokens.motion['--ids-motion-fast'].type, 'duration');
  assert.equal(tokens.motion['--ids-motion-fast'].light.value, 120);
  assert.equal(tokens.motion['--ids-motion-easing'].type, 'easing');
  assert.equal(tokens.motion['--ids-motion-easing'].light.value, 'ease-in-out');
  assert.equal(tokens.layer['--ids-z-toast'].type, 'number');
  assert.ok(tokens.layer['--ids-z-dialog'].light.value < tokens.layer['--ids-z-toast'].light.value);
  assert.equal(tokens.elevation['--ids-shadow-popup'].type, 'shadow');
  assert.deepEqual(tokens.elevation['--ids-shadow-popup'].light.value, [{ inset: false, offsetX: 0, offsetY: 4, blur: 16, spread: 0, color: 'rgba(0, 0, 0, 0.1)' }]);
  assert.notDeepEqual(tokens.elevation['--ids-shadow-popup'].light.value, tokens.elevation['--ids-shadow-popup'].dark.value);
});

test('theme areas redeclare the same roles, and the scales stay on the root', () => {
  const declaredOn = selector => new Set(inputs.flatMap(input => topLevelRules(input.css))
    .filter(rule => rule.selectors.includes(selector)).flatMap(rule => [...rule.declarations.keys()]));
  const light = declaredOn(':where([data-theme="light"])'), dark = declaredOn(':where([data-theme="dark"])');
  // A role that only the dark area declares would keep its dark value in a light area inside it.
  assert.deepEqual([...dark].filter(name => !light.has(name)), []);
  assert.deepEqual([...light].filter(name => !dark.has(name)), []);
  const { space, typography, control, motion, layer } = JSON.parse(committed);
  for (const name of [space, typography, control, motion, layer].flatMap(Object.keys)) assert.ok(!light.has(name), name);
});

test('root rules are read whole: selector lists over several lines, nested blocks and at-rules', () => {
  const css = `
    @media print { :root { --ids-a: 9px; } }
    :where(:root),
    :where([data-theme="light"]) { --ids-a: 1px; --ids-b: url("data:;{}"); @media (pointer: coarse) { --ids-a: 8px; } --ids-c: 3px }
    :where([data-theme="dark"]) { --ids-a: 2px; }
    :is(.a, .b) { --_ids-d: 4px; }`;
  assert.deepEqual(Object.fromEntries(rootTokens(css).light), { '--ids-a': '1px', '--ids-b': 'url("data:;{}")', '--ids-c': '3px' });
  assert.deepEqual(Object.fromEntries(rootTokens(css).dark), { '--ids-a': '2px', '--ids-b': 'url("data:;{}")', '--ids-c': '3px' });
  assert.deepEqual(topLevelRules(css).map(rule => rule.selectors), [[':where(:root)', ':where([data-theme="light"])'], [':where([data-theme="dark"])'], [':is(.a, .b)']]);
});

test('control sizes are read by size name, with the root inputs they are computed from', () => {
  const { control } = JSON.parse(committed);
  const size = (height, heightCss, padding, step) => ({
    height: both('dimension', { value: height, css: heightCss, references: ['--ids-control-base-height'] }),
    paddingInline: both('dimension', { value: padding, css: `var(${step}, ${padding}px)`, references: [step, '--ids-space-unit'] }),
  });
  const both = (type, entry) => ({ type, light: entry, dark: entry });
  assert.deepEqual(control.sizes, {
    sm: size(32, 'calc(var(--ids-control-base-height, 36px) - 4px)', 8, '--ids-space-02'),
    md: size(36, 'var(--ids-control-base-height, 36px)', 12, '--ids-space-03'),
    lg: size(40, 'calc(var(--ids-control-base-height, 36px) + 4px)', 16, '--ids-space-04'),
  });
  // A base height override moves every size, as the browser computes it.
  const taller = withCss('src/styles/shared.css', css => css.replace('--ids-control-base-height: 36px;', '--ids-control-base-height: 44px;'));
  assert.deepEqual(Object.values(createTokenJson(taller).control.sizes).map(item => item.height.dark.value), [40, 44, 48]);
});

test('a control size path that is missing or malformed is named', () => {
  const valid = JSON.parse(committed);
  assert.deepEqual(controlSizePaths, ['sm', 'md', 'lg'].flatMap(size => [`control.sizes.${size}.height`, `control.sizes.${size}.paddingInline`]));
  assert.deepEqual([...tokenEntries(valid).keys()].filter(name => name.startsWith('control.')), controlSizePaths);
  assert.deepEqual(tokenJsonProblems(valid), []);
  const edited = edit => { const copy = structuredClone(valid); edit(copy.control.sizes); return copy; };
  // One path at a time, so a removal is told apart from a changed value.
  for (const path of controlSizePaths) {
    const [, , size, field] = path.split('.');
    const missing = edited(sizes => { delete sizes[size][field]; });
    assert.deepEqual(tokenJsonProblems(missing), [`${path}: 값이 없습니다`]);
    assert.deepEqual(diffTokenJson(valid, missing), { added: [], removed: [path], changed: [] });
  }
  for (const [edit, problem] of [
    [sizes => { sizes.xl = sizes.lg; }, /^control\.sizes\.xl\.height: 공개하지 않는 이름입니다$/],
    [sizes => { delete sizes.sm.height.dark; }, /^control\.sizes\.sm\.height: type, light, dark가 필요합니다$/],
    [sizes => { sizes.sm.height.type = 'number'; }, /^control\.sizes\.sm\.height: type은 dimension이어야 합니다$/],
    [sizes => { sizes.md.height.light.value = '36px'; }, /^control\.sizes\.md\.height\.light: value는 px 숫자여야 합니다$/],
    [sizes => { sizes.md.height.light.references = ['--ids-control-missing']; }, /공개 토큰이 아닌 참조입니다 \(--ids-control-missing\)$/],
    [sizes => { sizes.sm.paddingInline.dark.references.pop(); }, /CSS 식과 references가 다릅니다$/],
    [sizes => { sizes.sm.height.light.references = [null]; }, /공개 토큰이 아닌 참조입니다/],
    [sizes => { sizes.lg.height.light.value = 36; }, /CSS 식과 px 값이 다릅니다$/],
    [sizes => { sizes.lg.height.dark.css = 'var(--ids-missing, 40px)'; }, /정의하지 않은 토큰입니다/],
    [sizes => { sizes.md.height.selector = '.control'; }, /공개하지 않는 필드입니다/],
    [sizes => { sizes.md.height.light.css = 'var(--_ids-control-step)'; }, /내부 변수를 읽습니다 \(--_ids-control-step\)$/],
  ]) assert.match(tokenJsonProblems(edited(edit))[0], problem);

  // The generator stops on the same problems instead of writing an incomplete file.
  const shared = edit => () => createTokenJson(withCss('src/styles/shared.css', edit));
  assert.throws(shared(css => css.replace('--_ids-control-height: var(--ids-control-base-height, 36px);', '')), /control\.sizes\.md\.height: 값이 없습니다/);
  assert.throws(shared(css => css.replace('--_ids-control-height: var(--ids-control-base-height, 36px);', '--_ids-control-height: calc(36px + var(--_ids-control-step) * 4px);')), /내부 변수를 읽습니다 \(--_ids-control-step\)/);
  assert.throws(shared(css => css + '\n:where([data-motion="none"]) { --ids-control-radius: 2px; }'), /루트와 테마 영역에만 선언합니다/);
  assert.throws(shared(css => css.replace('[data-size="lg"]', '[data-size="xl"]')), /tokens\.json에 없는 컨트롤 크기입니다: \.idsControl:where\(\[data-size="xl"\]\)/);
  assert.throws(shared(css => `${css}\n.idsControl { --ids-control-gap: 4px; }`), /루트와 테마 영역에만 선언합니다: src\/styles\/shared\.css의 \.idsControl → --ids-control-gap/);
  assert.throws(shared(css => `${css}\n:root { --control-radius: var(--ids-canvas); }`), /control-radius: 공개하지 않는 이름입니다/);
});

test('schema v2 validates public references against CSS including indirect inputs', () => {
  const document = JSON.parse(committed);
  assert.deepEqual(tokenJsonProblems({ ...document, schemaVersion: 1, scoped: {} }), [
    'schemaVersion: 2이어야 합니다', 'scoped 대신 control.sizes를 사용합니다',
  ]);
  const primary = document.color['--ids-primary'].dark;
  primary.references.pop();
  assert.deepEqual(tokenJsonProblems(document), ['--ids-primary.dark: CSS 식과 references가 다릅니다']);
  primary.css = 'var(--ids-primary-hover)';
  assert.ok(tokenJsonProblems(document).some(message => message.includes('순환 토큰 참조')));
});

test('aliases and calculations keep their CSS and the tokens an app override would change', () => {
  const tokens = JSON.parse(committed);
  const space = tokens.space['--ids-space-04'].light;
  assert.deepEqual(space, { value: 16, css: 'calc(var(--ids-space-unit) * 4)', references: ['--ids-space-unit'] });
  assert.deepEqual(tokens.space['--ids-space-unit'].light.references, [], 'an input declared with a literal value');
  assert.deepEqual(tokens.color['--ids-primary'].light.references, ['--ids-color-brand-500', '--ids-color-blue-500']);
  assert.deepEqual(tokens.color['--ids-primary-hover'].dark.references, ['--ids-primary', '--ids-color-brand-300', '--ids-color-white']);
  assert.deepEqual(tokens.typography['--ids-font-size-caption'].light, {
    value: 12, css: 'max(10px, calc(var(--ids-font-size-base) - 2px))', references: ['--ids-font-size-base'],
  });
});

test('page title roles add 10px to the base size and line height', () => {
  const { typography } = createTokenJson(inputs);
  for (const [name, base, value] of [
    ['--ids-font-size-page-title', '--ids-font-size-base', 24],
    ['--ids-line-height-page-title', '--ids-line-height-base', 32],
  ]) {
    assert.equal(typography[name].type, 'dimension');
    for (const theme of ['light', 'dark']) {
      assert.deepEqual(typography[name][theme], { value, css: `calc(var(${base}) + 10px)`, references: [base] });
    }
  }
  const larger = withCss('src/styles/fonts.css', css => css
    .replace('--ids-font-size-base: 0.875rem;', '--ids-font-size-base: 1rem;')
    .replace('--ids-line-height-base: 1.375rem;', '--ids-line-height-base: 26px;'));
  const adjusted = createTokenJson(larger).typography;
  assert.equal(adjusted['--ids-font-size-page-title'].light.value, 26);
  assert.equal(adjusted['--ids-line-height-page-title'].light.value, 36);
});

test('changing only a source reports the changed token names until regeneration', () => {
  const unit = withCss('src/styles/space.css', css => css.replace('--ids-space-unit: 0.25rem;', '--ids-space-unit: 5px;'));
  assert.throws(() => checkTokenJson(unit, committed), error => {
    assert.match(error.message, /packages\/react\/src\/tokens\.json이 공개 스타일과 다릅니다/);
    assert.match(error.message, /변경: --ids-space-unit, --ids-space-01, --ids-space-02,/);
    assert.match(error.message, /--ids-space-20, control\.sizes\.sm\.paddingInline, control\.sizes\.md\.paddingInline, control\.sizes\.lg\.paddingInline\)/);
    assert.match(error.message, /npm run docs:tokens/);
    return true;
  });
  assert.doesNotThrow(() => checkTokenJson(unit, renderTokenJson(unit)));

  const brand = withCss('src/styles/colors.css', css => css.replace('--ids-color-blue-300: #7fabee;', '--ids-color-blue-300: #7fabef;'));
  const changes = diffTokenJson(JSON.parse(committed), createTokenJson(brand));
  for (const name of ['--ids-color-blue-300', '--ids-color-brand-350', '--ids-primary-light', '--ids-info-light']) {
    assert.ok(changes.changed.includes(name), name);
  }
  assert.ok(!changes.changed.includes('--ids-info'));
  const darkBrand = withCss('src/styles/colors.css', css => css.replace('--ids-color-brand-300: #76afff;', '--ids-color-brand-300: #8fbdfe;'));
  const darkChanges = diffTokenJson(JSON.parse(committed), createTokenJson(darkBrand));
  for (const name of ['--ids-color-brand-300', '--ids-primary', '--ids-primary-hover', '--ids-focus']) {
    assert.ok(darkChanges.changed.includes(name), name);
    assert.ok(!changes.changed.includes(name), name);
  }
  assert.ok(!darkChanges.changed.includes('--ids-info'));
  assert.ok(!changes.changed.includes('--ids-canvas'));

  const added = withCss('src/styles/colors.css', css => `${css}\n:where(:root) { --ids-chart-grid: var(--ids-border-subtle); }`);
  const removed = withCss('src/styles/fonts.css', css => css.replace(/^\s*--ids-font-weight-light:.*$/m, ''));
  assert.throws(() => checkTokenJson(added, committed), /추가: --ids-chart-grid/);
  assert.throws(() => checkTokenJson(removed, committed), /삭제: --ids-font-weight-light/);

  // The other categories and the control sizes report their names in the same way.
  const motion = withCss('src/styles/shared.css', css => css.replace('--ids-motion-fast: 120ms;', '--ids-motion-fast: 0.1s;'));
  assert.throws(() => checkTokenJson(motion, committed), /변경: --ids-motion-fast\)/);
  assert.equal(createTokenJson(motion).motion['--ids-motion-fast'].light.value, 100);
  const base = withCss('src/styles/shared.css', css => css.replace('--ids-control-base-height: 36px;', '--ids-control-base-height: 40px;'));
  assert.throws(() => checkTokenJson(base, committed), /변경: --ids-control-base-height, control\.sizes\.sm\.height, control\.sizes\.md\.height, control\.sizes\.lg\.height\)/);
  const size = withCss('src/styles/shared.css', css => css.replace('--_ids-control-padding-inline: var(--ids-space-04, 16px);', '--_ids-control-padding-inline: var(--ids-space-05, 20px);'));
  assert.throws(() => checkTokenJson(size, committed), /변경: control\.sizes\.lg\.paddingInline\)/);
  const shadow = withCss('src/styles/colors.css', css => css.replace('--ids-shadow-toast: 0 4px 16px rgb(0 0 0 / 40%);', '--ids-shadow-toast: 0 6px 20px rgb(0 0 0 / 48%);'));
  assert.throws(() => checkTokenJson(shadow, committed), /변경: --ids-shadow-toast\)/);
  // A public root token that no category takes fails instead of staying CSS-only.
  const stray = withCss('src/styles/shared.css', css => `${css}\n:root { --ids-focus-width: 2px; }`);
  assert.throws(() => createTokenJson(stray), /분류하지 않은 공개 토큰입니다: --ids-focus-width/);
  const privateValue = withCss('src/styles/shared.css', css => `${css}\n:root { --_ids-focus-width: 2px; }`);
  assert.doesNotThrow(() => createTokenJson(privateValue));
  assert.throws(() => checkTokenJson(inputs, committed.replace('"schemaVersion": 2', '"schemaVersion": 1')), /변경: schemaVersion/);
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
  const lightOnly = withCss('src/styles/colors.css', css => `${css}\n:where([data-theme="light"]) { --ids-chart-light: #ffffff; }`);
  assert.throws(() => createTokenJson(lightOnly), /다크 테마에 없는 토큰입니다: --ids-chart-light/);
  const darkOnly = withCss('src/styles/colors.css', css => `${css}\n:where([data-theme="dark"]) { --ids-chart-dark: #000000; }`);
  assert.throws(() => createTokenJson(darkOnly), /라이트 테마에 없는 토큰입니다: --ids-chart-dark/);
});
