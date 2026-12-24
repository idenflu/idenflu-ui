import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// #60: a custom Primary keeps selected dates, check marks, Segmented and Tree accents readable.
const source = await readFile(new URL('../site/preferences.js', import.meta.url), 'utf8');
const packageCss = name => readFile(new URL(`../packages/react/src/components/${name}`, import.meta.url), 'utf8');

function engine() {
  const styles = new Map(), head = [];
  let observer;
  const document = {
    documentElement: { dataset: { theme: 'light' }, style: { setProperty: (name, value) => styles.set(name, value), removeProperty: name => styles.delete(name) } },
    head: { append: node => head.push(node) },
    createElement: tagName => ({ tagName, id: '', textContent: '' }),
    dispatchEvent: () => true,
  };
  const window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  class MutationObserver { constructor(callback) { observer = callback; } observe() {} }
  vm.runInContext(source, vm.createContext({ window, document, localStorage, CustomEvent: class { constructor(type, options) { this.detail = options.detail; } }, MutationObserver }));
  return {
    api: window.IdenfluPreferences, styles,
    get rules() { return head.map(node => node.textContent).join(''); },
    theme(theme) { document.documentElement.dataset.theme = theme; observer(); },
  };
}

const blocks = css => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
  selector: selector.trim(),
  values: Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])),
}));
const scope = theme => theme === 'dark' ? ':root[data-theme="dark"]' : ':root[data-theme="light"]';
const rule = (css, theme, selector) => blocks(css).find(block => block.selector.split(',\n').includes(`${scope(theme)} ${selector}`))?.values;
const resolve = (styles, value) => value.startsWith('var(') ? resolve(styles, styles.get(value.slice(4, -1))) : value;
const ratio = (api, foreground, background) => api.contrastRatio(foreground, background);
const canvasOf = theme => theme === 'dark' ? '#1d1d1d' : '#ffffff';

const combinations = [['light', '#ffeb3b'], ['dark', '#134674'], ['light', '#767676'], ['dark', '#ffeb3b'], ['light', '#ffffff'], ['dark', '#000000'], ['light', '#4263cc']];

test('a custom Primary keeps fill marks, selected dates and selected accents readable in both themes', () => {
  for (const [theme, primary] of combinations) {
    const app = engine();
    app.theme(theme);
    app.api.set({ colors: { [theme]: { '--primary': primary } } });
    const label = `${theme} ${primary}`;
    const canvas = canvasOf(theme);
    const selected = resolve(app.styles, app.styles.get('--surface-selected'));
    const selectedHover = app.styles.get('--surface-selected-hover');
    const accent = app.styles.get('--text-accent');
    assert.equal(app.styles.get('--primary'), primary, `${label}: the chosen Primary stays exact`);
    // Selected and selected hover are tints of the same Primary on the page.
    // A Primary equal to the page has no tint; the accent text and start lines still mark the state.
    if (primary !== canvas) {
      assert.notEqual(selected, selectedHover, label);
      assert.ok(ratio(app.api, selectedHover, canvas) > ratio(app.api, selected, canvas), `${label}: hover is one step stronger`);
    }
    for (const background of [canvas, selected, selectedHover]) {
      assert.ok(ratio(app.api, accent, background) >= 4.5, `${label}: accent ${accent} on ${background} ${ratio(app.api, accent, background).toFixed(2)}`);
    }
    const checked = rule(app.rules, theme, '.idsSelection-input:checked + .idsSelection-indicator');
    const mixed = rule(app.rules, theme, '.idsSelection-input:indeterminate + .idsSelection-indicator');
    const day = rule(app.rules, theme, '.idsDatePicker-day[aria-pressed="true"]');
    assert.ok(checked && mixed && day, `${label}: rules exist`);
    for (const mark of [checked, mixed]) assert.ok(ratio(app.api, mark['--text-on-color'], primary) >= 3, `${label}: check and minus marks`);
    for (const fill of [primary, day['--primary-hover']]) {
      assert.ok(ratio(app.api, day['--text-on-color'], fill) >= 4.5, `${label}: selected date number on ${fill}`);
    }
  }
});

test('the copied CSS carries the same derived colors and rules, and reset restores the package palette', () => {
  const app = engine();
  app.api.set({ colors: { light: { '--primary': '#767676' }, dark: { '--primary': '#134674' } } });
  for (const theme of ['light', 'dark']) {
    app.theme(theme);
    const copied = blocks(app.api.cssText()).find(block => block.selector.split(',\n').includes(scope(theme)))?.values;
    for (const name of ['--surface-selected', '--surface-selected-hover', '--text-accent']) {
      assert.equal(copied[name], app.styles.get(name), `${theme} ${name} matches the live preview`);
    }
  }
  assert.ok(app.api.cssText().endsWith(app.rules), 'the copied CSS ends with the rules applied on screen');
  assert.match(app.rules, /:root\[data-theme="dark"\] \.idsDatePicker-day\[aria-pressed="true"\]/);
  app.api.reset();
  for (const name of ['--surface-selected', '--surface-selected-hover', '--text-accent']) assert.equal(app.styles.has(name), false, `reset removes ${name}`);
  assert.equal(app.rules, '');
  assert.doesNotMatch(app.api.cssText(), /surface-selected|text-accent|idsSelection|idsDatePicker/);
});

test('package styles read the tokens the preference rules set', async () => {
  const [selection, datePicker, segmented, tree] = await Promise.all(['selection/selection.css', 'date-picker/date-picker.css', 'segmented/segmented.css', 'tree/tree.css'].map(packageCss));
  assert.match(selection, /\.idsSelection-indicator :is\(\.idsSelection-checkIcon, \.idsSelection-minusIcon\) \{[^}]*color: var\(--text-on-color\);/);
  assert.match(selection, /background-color: var\(--text-on-color\);/, 'the switch thumb');
  assert.match(datePicker, /&\[aria-pressed="true"\] \{\s*background: var\(--primary\);\s*color: var\(--text-on-color\);\s*&:hover:not\(:disabled, \[aria-disabled="true"\]\) \{\s*background: var\(--primary-hover\);/);
  assert.match(datePicker, /&\[data-preview-end\] \{\s*background: var\(--surface-selected\);\s*color: var\(--text-accent\);/);
  assert.match(segmented, /&\[aria-pressed="true"\] \{\s*background-color: var\(--surface-selected\);\s*border-color: var\(--border-accent\);\s*color: var\(--text-accent\);/);
  assert.match(tree, /&\[aria-current\] \{[^}]*color: var\(--text-accent\);/);
});
