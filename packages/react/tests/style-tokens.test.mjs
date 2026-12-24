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
  '--button-bg', '--button-bg-hover', '--button-bg-pressed', '--button-text', '--button-text-pressed',
  '--button-border', '--button-tint-hover', '--button-tint-pressed',
  '--field-bg', '--field-fill-bg', '--field-border', '--field-border-hover', '--field-text', '--field-label-width',
  '--badge-bg', '--badge-text', '--badge-fill-bg',
  '--chip-background', '--chip-border', '--chip-border-hover', '--chip-text', '--chip-pressed-background',
  '--chip-padding-inline', '--chip-font-size', '--dialog-shadow',
  '--chart-surface', '--chart-grid', '--chart-baseline', '--chart-selection', '--chart-reference', '--chart-area', '--chart-line-width',
  '--chart-series-1', '--chart-series-2', '--chart-series-3', '--chart-series-4',
  '--chart-bar-emphasis', '--chart-bar-muted', '--chart-bar-border', '--chart-bar-radius',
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

test('shared control tokens are declared on the document root only', () => {
  for (const name of ['--control-radius', '--control-base-height', '--focus']) {
    const selectors = selectorsOf(name);
    assert.ok(selectors.length, `${name} has a package default`);
    for (const selector of selectors) {
      assert.match(selector, /^(?::root|:where\(:root\)|:where\(\[data-theme="dark"\]\))$/, `${name} is declared only on the root or a dark area, not on ${selector}`);
    }
    assert.match(css, new RegExp(`var\\(${name}\\)`), `${name} is read by components`);
  }
});

test('Button, field and Select resolve private values where they are drawn', () => {
  // Private values use the --_ prefix and are not part of the public contract.
  const privateNames = new Set(all.map(item => item.name).filter(name => /^--_(?:button|field|select)-/.test(name)));
  for (const name of ['--_button-bg', '--_button-text', '--_button-label', '--_field-ring', '--_select-border', '--_select-focus']) {
    assert.ok(privateNames.has(name), `${name} is declared`);
  }
  assert.match(css, /\.idsButton-primary \{[^}]*--_button-bg: var\(--button-bg, var\(--primary\)\);/);
  assert.match(css, /\.idsButton-danger \{[^}]*--_button-bg: var\(--button-bg, var\(--danger\)\);/);
  // Select colors, radius and focus are resolved on the visible box, not on the outer wrapper.
  assert.ok(selectorsOf('--_select-border').some(selector => selector.includes('.idsSelect-trigger')));
  assert.ok(selectorsOf('--_select-focus').every(selector => !/^\.idsSelect-root\b/.test(selector)));
  // Inverse spinners on a fill follow the current label; other content keeps the inherited on-color.
  const onColor = selectorsOf('--text-on-color').filter(selector => selector.includes('idsButton')).map(selector => selector.replace(/\s+/g, ' ')).sort();
  assert.deepEqual(onColor, [
    '.idsButton-default & :where(.idsSpinner-inverse)',
    ':where([data-theme="dark"]) .idsButton-danger:where(.idsButton-default):active:not(:disabled)',
  ]);
  assert.match(css, /:where\(\.idsSpinner-inverse\) \{\s*--text-on-color: currentColor;/);
  // Select without size has no data-size, so its padding keeps the md default.
  assert.match(css, /--_select-padding: var\(--control-padding-inline, var\(--space-03\)\);/);
  for (const removedValue of ['--_select-background', '--_select-radius']) {
    assert.deepEqual(selectorsOf(removedValue), [], `${removedValue} would freeze the value on the wrapper`);
  }
});

test('brand roles read the brand steps, and Info keeps the blue steps', () => {
  for (let step = 100; step <= 900; step += 100) {
    assert.match(css, new RegExp(`--color-brand-${step}: var\\(--color-blue-${step}\\);`), `brand ${step} aliases blue ${step}`);
  }
  const values = name => [...css.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, 'g'))].map(match => match[1]);
  const brand = ['--primary', '--primary-hover', '--primary-pressed', '--primary-light', '--primary-lighter', '--primary-lightest',
    '--focus', '--surface-selected', '--surface-selected-hover'];
  for (const name of brand) {
    const palette = values(name).filter(value => value.includes('--color-'));
    assert.ok(palette.length, `${name} reads the palette`);
    for (const value of palette) assert.doesNotMatch(value, /--color-blue-/, `${name} reads brand steps, not ${value}`);
  }
  for (const name of ['--info', '--info-light', '--info-lighter', '--info-lightest', '--info-dark']) {
    for (const value of values(name)) assert.match(value, /^var\(--color-blue-\d+\)$/, `${name} keeps the blue status color`);
  }
});

const scaleTokens = [
  '--z-focus', '--z-sticky', '--z-dropdown', '--z-popover', '--z-dialog', '--z-toast', '--z-tooltip',
  '--motion-fast', '--motion-normal', '--motion-slow', '--motion-easing', '--motion-easing-out',
  '--shadow-popup', '--shadow-toast', '--shadow-dialog',
];

test('layer, motion and shadow scales are root defaults, and shadows have a dark value', () => {
  for (const name of scaleTokens) {
    const selectors = selectorsOf(name);
    assert.ok(selectors.length, `${name} has a package default`);
    for (const selector of selectors) {
      // :where() lets an app :root value win regardless of import order.
      assert.match(selector, /^:where\((?::root|\[data-theme="dark"\])\)$/, `${name} is declared only on the root or a dark area, not on ${selector}`);
    }
  }
  for (const name of ['--shadow-popup', '--shadow-toast', '--shadow-dialog']) {
    assert.deepEqual(selectorsOf(name), [':where(:root)', ':where([data-theme="dark"])'], `${name} is tuned for the dark canvas`);
  }
});

test('popups, toasts and dialogs stack and cast shadows from the scales', () => {
  const layers = {
    '.idsPopover-content': ['z-index: var(--z-popover)', 'box-shadow: var(--shadow-popup)'],
    '.idsDropdownMenu-popup': ['z-index: var(--z-dropdown)', 'box-shadow: var(--shadow-popup)'],
    '.idsSelect-popup': ['z-index: var(--z-dropdown)', 'box-shadow: var(--shadow-popup)'],
    '.idsDatePicker-popup': ['z-index: var(--z-dropdown)', 'box-shadow: var(--shadow-popup)'],
    '.idsTooltip-content': ['z-index: var(--z-tooltip)'],
    '.idsToast-root': ['z-index: var(--z-toast)', 'box-shadow: var(--shadow-toast)'],
    '.idsToastRegion-root': ['z-index: var(--z-toast)'],
    '.idsDialog-root': ['z-index: var(--z-dialog)', 'box-shadow: var(--dialog-shadow, var(--shadow-dialog))'],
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
  for (const name of ['--_badge-height', '--_badge-font-size', '--_badge-line-height', '--_badge-padding-inline', '--_badge-gap', '--_badge-dot-size', '--_badge-icon-size', '--_badge-step']) {
    const selectors = selectorsOf(name);
    assert.ok(selectors.length, `${name} is declared`);
    for (const selector of selectors) {
      // Read-only Select count buttons sit among badge tags and share their size.
      assert.match(selector, /^(?::where\(\[data-size="(?:sm|md|lg)"\]\) )?:is\(\.idsBadge-root, \.idsSelect-more, \.idsSelect-moreMetric\)(?::where\([^)]*\)+)?$/, `${name} is scoped to badges, not ${selector}`);
    }
  }
  // Inherited sizes follow the nearest ancestor through @scope, with a source-order fallback.
  for (const size of ['sm', 'md', 'lg']) {
    assert.match(css, new RegExp(`@scope \\(\\[data-size="${size}"\\]\\) \\{\\s*:is\\(\\.idsBadge-root, [^)]*\\):where\\(:not\\(\\[data-size\\]\\)\\) \\{`));
  }
});

test('the variable font declares its weight axis and the body stack ends with a generic family', () => {
  // Without a range the face counts as weight 400 only, and browsers synthesize bold for 600 and 700.
  const face = css.match(/@font-face \{[^}]*font-family: "Pretendard Variable";[^}]*\}/)?.[0];
  assert.ok(face, 'Pretendard Variable is declared');
  assert.match(face, /font-weight: 45 930;/);
  assert.match(css, /--font-family-body:[^;]*"Segoe UI", sans-serif;/);
});
