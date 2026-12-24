import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// #60: a custom Primary keeps selected dates, check marks, Segmented and Tree accents readable.
const source = await readFile(new URL('../site/preferences.js', import.meta.url), 'utf8');
const packageCss = name => readFile(new URL(`../packages/react/src/components/${name}`, import.meta.url), 'utf8');

function engine() {
  const styles = new Map();
  let observer;
  const document = {
    documentElement: { dataset: { theme: 'light' }, style: { setProperty: (name, value) => styles.set(name, value), removeProperty: name => styles.delete(name) } },
    dispatchEvent: () => true,
  };
  const window = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  class MutationObserver { constructor(callback) { observer = callback; } observe() {} }
  vm.runInContext(source, vm.createContext({ window, document, localStorage, CustomEvent: class { constructor(type, options) { this.detail = options.detail; } }, MutationObserver }));
  return {
    api: window.IdenfluPreferences, styles,
    theme(theme) { document.documentElement.dataset.theme = theme; observer(); },
  };
}

const blocks = css => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
  selector: selector.trim(),
  values: Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])),
}));
const scope = theme => theme === 'dark' ? ':root[data-theme="dark"]' : ':root[data-theme="light"]';
const resolve = (styles, value) => value.startsWith('var(') ? resolve(styles, styles.get(value.slice(4, -1))) : value;
const ratio = (api, foreground, background) => api.contrastRatio(foreground, background);
const canvasOf = theme => theme === 'dark' ? '#1d1d1d' : '#ffffff';

const combinations = [['light', '#ffeb3b'], ['dark', '#134674'], ['light', '#767676'], ['dark', '#ffeb3b'], ['light', '#ffffff'], ['dark', '#000000'], ['light', '#4263cc']];

test('a custom Primary keeps fill marks, selected dates and selected accents readable in both themes', () => {
  for (const [theme, primary] of combinations) {
    const app = engine();
    app.theme(theme);
    app.api.set({ colors: { [theme]: { '--ids-primary': primary } } });
    const label = `${theme} ${primary}`;
    const canvas = canvasOf(theme);
    const selected = resolve(app.styles, app.styles.get('--ids-surface-selected'));
    const selectedHover = app.styles.get('--ids-surface-selected-hover');
    const accent = app.styles.get('--ids-text-accent');
    assert.equal(app.styles.get('--ids-primary'), primary, `${label}: the chosen Primary stays exact`);
    // Selected and selected hover are tints of the same Primary on the page.
    // A Primary equal to the page has no tint; the accent text and start lines still mark the state.
    if (primary !== canvas) {
      assert.notEqual(selected, selectedHover, label);
      assert.ok(ratio(app.api, selectedHover, canvas) > ratio(app.api, selected, canvas), `${label}: hover is one step stronger`);
    }
    for (const background of [canvas, selected, selectedHover]) {
      assert.ok(ratio(app.api, accent, background) >= 4.5, `${label}: accent ${accent} on ${background} ${ratio(app.api, accent, background).toFixed(2)}`);
    }
    const mark = app.styles.get('--ids-selection-checked-mark');
    const date = app.styles.get('--ids-date-picker-selected-text');
    assert.ok(ratio(app.api, mark, primary) >= 3, `${label}: check and minus marks`);
    for (const fill of [primary, app.styles.get('--ids-date-picker-selected-bg-hover')]) {
      assert.ok(ratio(app.api, date, fill) >= 4.5, `${label}: selected date number on ${fill}`);
    }
  }
});

test('the copied CSS carries the same derived colors and rules, and reset restores the package palette', () => {
  const app = engine();
  app.api.set({ colors: { light: { '--ids-primary': '#767676' }, dark: { '--ids-primary': '#134674' } } });
  for (const theme of ['light', 'dark']) {
    app.theme(theme);
    const copied = blocks(app.api.cssText()).find(block => block.selector.split(',\n').includes(scope(theme)))?.values;
    for (const name of ['--ids-surface-selected', '--ids-surface-selected-hover', '--ids-text-accent']) {
      assert.equal(copied[name], app.styles.get(name), `${theme} ${name} matches the live preview`);
    }
  }
  assert.doesNotMatch(app.api.cssText(), /\.ids|--_/);
  app.api.reset();
  for (const name of ['--ids-surface-selected', '--ids-surface-selected-hover', '--ids-text-accent']) assert.equal(app.styles.has(name), false, `reset removes ${name}`);
  assert.doesNotMatch(app.api.cssText(), /surface-selected|text-accent|selection-checked|date-picker/);
});

test('package styles read the tokens the preferences set', async () => {
  const [selection, datePicker, segmented, tree] = await Promise.all(['selection/selection.css', 'date-picker/date-picker.css', 'segmented/segmented.css', 'tree/tree.css'].map(packageCss));
  assert.match(selection, /var\(--ids-selection-checked-mark, var\(--ids-text-on-color\)\)/);
  assert.match(datePicker, /var\(--ids-date-picker-selected-text, var\(--ids-text-on-color\)\)/);
  assert.match(datePicker, /var\(--ids-date-picker-selected-bg-hover, var\(--ids-primary-hover\)\)/);
  assert.match(datePicker, /&:where\(\[data-preview-end="true"\]\) \{\s*background: var\(--ids-surface-selected\);\s*color: var\(--ids-text-accent\);/);
  assert.match(segmented, /background-color: var\(--ids-surface-selected\);\s*border-color: var\(--ids-border-accent\);\s*color: var\(--ids-text-accent\);/);
  assert.match(tree, /&\[aria-current\] \{[^}]*color: var\(--ids-text-accent\);/);
});
