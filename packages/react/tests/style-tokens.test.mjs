import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// #44: apps restyle the package through public CSS variables. The package may
// only read them, so a value on an ancestor or on the element itself is never
// hidden behind a package default. Global tokens are declared on the root only.
const css = (await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');

/** Every custom property declaration with the chain of rules around it. */
function declarations(source) {
  const found = [];
  const stack = [];
  let buffer = '';
  for (const char of source) {
    if (char === '{') {
      stack.push(buffer.trim().split(';').at(-1).trim());
      buffer = '';
    } else if (char === ';' || char === '}') {
      // A final declaration may omit its semicolon before the closing brace.
      const match = /^\s*(--[\w-]+)\s*:/.exec(buffer);
      if (match) found.push({ name: match[1], rules: [...stack] });
      if (char === '}') stack.pop();
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return found;
}
const all = declarations(css);
const selectorsOf = name => all.filter(item => item.name === name).map(item => item.rules.filter(rule => !rule.startsWith('@')).join(' '));

const publicTokens = [
  '--ids-button-bg', '--ids-button-bg-hover', '--ids-button-bg-pressed', '--ids-button-text', '--ids-button-text-pressed',
  '--ids-button-border', '--ids-button-tint-hover', '--ids-button-tint-pressed',
  '--ids-field-bg', '--ids-field-fill-bg', '--ids-field-border', '--ids-field-border-hover', '--ids-field-text', '--ids-field-label-width',
  '--ids-badge-bg', '--ids-badge-text', '--ids-badge-fill-bg',
  '--ids-chip-background', '--ids-chip-border', '--ids-chip-border-hover', '--ids-chip-text', '--ids-chip-pressed-background',
  '--ids-chip-padding-inline', '--ids-chip-font-size', '--ids-dialog-shadow',
  '--ids-chart-surface', '--ids-chart-grid', '--ids-chart-baseline', '--ids-chart-selection', '--ids-chart-reference', '--ids-chart-area', '--ids-chart-line-width',
  '--ids-chart-series-1', '--ids-chart-series-2', '--ids-chart-series-3', '--ids-chart-series-4',
  '--ids-chart-bar-emphasis', '--ids-chart-bar-muted', '--ids-chart-bar-border', '--ids-chart-bar-radius',
];
const removed = ['--radius-control', '--focus-on-light', '--field-background', '--border-control', '--border-control-hover',
  '--disabled-text', '--control-px', '--field-group-background', '--field-group-radius', '--field-group-focus'];

test('styles.css has no replaced variable names, aliases or fallbacks', () => {
  for (const name of removed) {
    assert.equal(new RegExp(`${name}(?![\\w-])`).test(css), false, `${name} was replaced and must not be read or declared`);
  }
});

test('component tokens are read with defaults and never declared by the package', () => {
  for (const name of publicTokens) {
    assert.deepEqual(selectorsOf(name), [], `${name} is public, so package rules must not declare it`);
    assert.match(css, new RegExp(`var\\(${name},`), `${name} is read with a package default`);
  }
});

const themeRoots = [':where(:root), :where([data-theme="light"])', ':where([data-theme="dark"])'];

test('control dimensions are global and focus follows each theme boundary', () => {
  for (const name of ['--ids-control-radius', '--ids-control-base-height', '--ids-focus']) {
    assert.deepEqual(selectorsOf(name), name === '--ids-focus' ? themeRoots : [':where(:root)']);
    assert.ok(css.includes(`var(${name})`), `${name} is read by components`);
  }
});

test('Button, field and Select resolve private values where they are drawn', () => {
  // Private values use the --_ids- prefix and are not part of the public contract.
  const privateNames = new Set(all.map(item => item.name).filter(name => /^--_ids-(?:button|field|select)-/.test(name)));
  for (const name of ['--_ids-button-bg', '--_ids-button-text', '--_ids-button-label', '--_ids-field-ring', '--_ids-select-border', '--_ids-select-focus']) {
    assert.ok(privateNames.has(name), `${name} is declared`);
  }
  for (const role of ['primary', 'danger']) {
    for (const state of ['', '-hover', '-pressed']) {
      const fallback = `var(--ids-${role}-control${state}, var(--ids-${role}${state}))`;
      assert.ok(css.includes(`--_ids-button-bg${state}: var(--ids-button-bg${state}, ${fallback});`), fallback);
    }
  }
  // Select colors, radius and focus are resolved on the visible box, not on the outer wrapper.
  assert.ok(selectorsOf('--_ids-select-border').some(selector => selector.includes('.idsSelect-trigger')));
  assert.ok(selectorsOf('--_ids-select-focus').every(selector => !/^\.idsSelect-root\b/.test(selector)));
  // Inverse spinners on a fill follow the current label; other content keeps the inherited on-color.
  assert.deepEqual(selectorsOf('--ids-text-on-color').filter(selector => selector.includes('idsButton')), []);
  assert.deepEqual(selectorsOf('--_ids-inverse-ink'), ['.idsButton-default']);
  assert.ok(css.includes('--_ids-inverse-ink: currentColor;'));
  assert.match(css, /var\(--_ids-inverse-ink, var\(--ids-text-on-color/);
  // The fallback padding is the medium step.
  assert.match(css, /--_ids-select-padding: var\(--_ids-control-padding-inline, var\(--ids-space-03\)\);/);
  for (const removedValue of ['--_ids-select-background', '--_ids-select-radius']) {
    assert.deepEqual(selectorsOf(removedValue), [], `${removedValue} would freeze the value on the wrapper`);
  }
});

test('brand roles read the brand steps, and Info uses a blue independent of the brand', () => {
  for (const step of [100, 200, 400, 500, 600, 700]) {
    assert.match(css, new RegExp(`--ids-color-brand-${step}: var\\(--ids-color-blue-${step}\\);`), `brand ${step} aliases blue ${step}`);
  }
  assert.match(css, /--ids-color-brand-350: var\(--ids-color-blue-300\);/);
  for (const [step, hex] of [[300, '#76afff'], [800, '#264268'], [900, '#203857']]) {
    assert.ok(css.includes(`--ids-color-brand-${step}: ${hex};`));
  }
  const values = name => [...css.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, 'g'))].map(match => match[1]);
  const brand = ['--ids-primary', '--ids-primary-hover', '--ids-primary-pressed', '--ids-primary-light', '--ids-primary-lighter', '--ids-primary-lightest',
    '--ids-focus', '--ids-surface-selected', '--ids-surface-selected-hover'];
  for (const name of brand) {
    const palette = values(name).filter(value => value.includes('--ids-color-'));
    assert.ok(palette.length, `${name} reads the palette`);
    for (const value of palette) assert.doesNotMatch(value, /--ids-color-blue-/, `${name} reads brand steps, not ${value}`);
  }
  for (const name of ['--ids-info', '--ids-info-light', '--ids-info-lighter', '--ids-info-lightest', '--ids-info-dark']) {
    const [light, dark] = values(name);
    if (name === '--ids-info-lightest') {
      assert.equal(light, '#edf4ff');
      assert.equal(dark, '#222f3e');
    } else assert.match(light, /^var\(--ids-color-blue-\d+\)$/, name);
    assert.doesNotMatch(dark, /--ids-(?:primary|color-brand)/, name);
    if (name === '--ids-info') assert.equal(dark, '#76afff');
  }
});

const scaleTokens = [
  '--ids-z-focus', '--ids-z-sticky', '--ids-z-dropdown', '--ids-z-popover', '--ids-z-dialog', '--ids-z-toast', '--ids-z-tooltip',
  '--ids-motion-fast', '--ids-motion-normal', '--ids-motion-slow', '--ids-motion-easing', '--ids-motion-easing-out',
  '--ids-shadow-popup', '--ids-shadow-toast', '--ids-shadow-dialog',
];

test('layer, motion and shadow scales are root defaults, and shadows have a dark value', () => {
  // The three duration tokens also follow the closest motion setting and reduced motion.
  const motionScopes = [
    ':where(:root), :where([data-motion="smooth"])', ':where([data-motion="quick"])',
    ':where([data-motion="none"])', ':where(:root, [data-motion])',
  ];
  for (const name of scaleTokens) {
    // :where() lets an app :root value win regardless of import order.
    const expected = name.startsWith('--ids-shadow-') ? themeRoots :
      /^--ids-motion-(fast|normal|slow)$/.test(name) ? motionScopes : [':where(:root)'];
    assert.deepEqual(selectorsOf(name), expected, `${name} is scoped to its roots`);
  }
});

test('popups, toasts and dialogs stack and cast shadows from the scales', () => {
  const layers = {
    '.idsPopover-content': ['z-index: var(--ids-z-popover)', 'box-shadow: var(--ids-shadow-popup)'],
    '.idsDropdownMenu-popup': ['z-index: var(--ids-z-dropdown)', 'box-shadow: var(--ids-shadow-popup)'],
    '.idsSelect-popup': ['z-index: var(--ids-z-dropdown)', 'box-shadow: var(--ids-shadow-popup)'],
    '.idsField-pickerPopup': ['z-index: var(--ids-z-dropdown)', 'box-shadow: var(--ids-shadow-popup)'],
    '.idsTooltip-content': ['z-index: var(--ids-z-tooltip)'],
    '.idsToast-root': ['z-index: var(--ids-z-toast)', 'box-shadow: var(--ids-shadow-toast)'],
    '.idsToastRegion-root': ['z-index: var(--ids-z-toast)'],
    '.idsDialog-root': ['z-index: var(--ids-z-dialog)', 'box-shadow: var(--ids-dialog-shadow, var(--ids-shadow-dialog))'],
  };
  for (const [selector, expected] of Object.entries(layers)) {
    // The declarations precede any nested rule, so the first block segment holds them.
    const block = css.match(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')} \\{([^}]*)`))?.[1];
    assert.ok(block, `${selector} has a rule`);
    for (const declaration of expected) assert.ok(block.includes(`${declaration};`), `${selector} uses ${declaration}`);
  }
  for (const [, value] of css.matchAll(/(?<![\w-])box-shadow:\s*([^;}]+)/g)) {
    assert.doesNotMatch(value, /rgb\(|#[\da-f]{3,8}\b/i, `box-shadow ${value.trim()} uses a color token`);
  }
  for (const [, value] of css.matchAll(/(?<![\w-])transition:\s*([^;}]+)/g)) {
    assert.doesNotMatch(value, /\d(?:ms|s)\b|\bease(?:-in|-out|-in-out)?\b/, `transition ${value.trim()} uses the motion scale`);
  }
});

test('Badge size values are declared on badges, not on the root or every data-size element', () => {
  for (const name of ['--_ids-tag-height', '--_ids-tag-font-size', '--_ids-tag-line-height', '--_ids-tag-padding-inline', '--_ids-badge-gap', '--_ids-badge-dot-size', '--_ids-badge-icon-size', '--_ids-badge-step']) {
    const selectors = selectorsOf(name);
    assert.ok(selectors.length, `${name} is declared`);
    for (const selector of selectors) {
      // Read-only Select count buttons sit among badge tags and share their size.
      assert.match(selector, /^:is\(\.idsBadge-root, \[data-ids-tag-size="true"\]\)(?::where\([^)]*\)+)?$/, `${name} is scoped to badges, not ${selector}`);
    }
  }
  assert.ok(css.includes('--_ids-badge-step: var(--_ids-control-step, 0);'));
  assert.ok(css.includes('--_ids-chip-step: var(--_ids-control-step, 0);'));
  assert.doesNotMatch(css, /@scope\s*\(\[data-size/);
});

test('the variable font declares its weight axis and the body stack ends with a generic family', () => {
  // Without a range the face counts as weight 400 only, and browsers synthesize bold for 600 and 700.
  const face = css.match(/@font-face \{[^}]*font-family: "Pretendard Variable";[^}]*\}/)?.[0];
  assert.ok(face, 'Pretendard Variable is declared');
  assert.match(face, /font-weight: 45 930;/);
  assert.match(css, /--ids-font-family-body:[^;]*"Segoe UI", sans-serif;/);
});
