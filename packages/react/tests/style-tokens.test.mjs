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
      assert.match(selector, /^(?::root|:where\(:root(?:\[data-theme="dark"\])?\))$/, `${name} is declared only on the root, not on ${selector}`);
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
    '.idsButton-default & :where(.idsSpinner-inverse, .idsNovaSpinner-inverse)',
    ':where(:root[data-theme="dark"]) .idsButton-danger:where(.idsButton-default):active:not(:disabled)',
  ]);
  assert.match(css, /:where\(\.idsSpinner-inverse, \.idsNovaSpinner-inverse\) \{\s*--text-on-color: currentColor;/);
  // Select without size has no data-size, so its padding keeps the md default.
  assert.match(css, /--_select-padding: var\(--control-padding-inline, var\(--space-03\)\);/);
  for (const removedValue of ['--_select-background', '--_select-radius']) {
    assert.deepEqual(selectorsOf(removedValue), [], `${removedValue} would freeze the value on the wrapper`);
  }
});
