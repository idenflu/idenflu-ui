import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// #107: rendering is checked in site/forced-colors-selection.spec.cjs. These checks keep the
// generated rule and the Segmented source from drifting without a browser.
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const forcedBlock = (css, after) => {
  const start = css.indexOf('@media (forced-colors: active) {', css.indexOf(after));
  assert.ok(start >= 0, `forced-colors block after ${after}`);
  let depth = 0;
  for (let index = css.indexOf('{', start); index < css.length; index++) {
    if (css[index] === '{') depth++;
    if (css[index] === '}' && --depth === 0) return css.slice(start, index + 1);
  }
  throw new Error('unclosed forced-colors block');
};

test('inline SVGs follow the forced text color without a mask or color override', async () => {
  const css = await read('../src/icons/svg-icon.css');
  assert.doesNotMatch(css, /forced-color-adjust|mask|background-color/);
  assert.match(await read('../src/icons/generated/attributes.ts'), /"stroke":"currentColor"/);
});

test('the selected Segmented item keeps system selection colors in forced colors mode', async () => {
  const css = (await read('../src/components/segmented/segmented.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  const block = forcedBlock(css, '&:disabled {\n');
  assert.match(block, /&\[aria-pressed="true"\]:where\(:not\(:disabled\)\) \{\s*forced-color-adjust: none;\s*background-color: Highlight;\s*border-color: Highlight;\s*color: HighlightText;\s*box-shadow: none;\s*\}/);
  assert.match(block, /&\[aria-pressed="true"\]:where\(:focus-visible\) \{\s*outline-color: HighlightText;\s*outline-offset: -4px;\s*\}/);
  assert.match(block, /&\[aria-pressed="true"\]:where\(:disabled\) \{\s*outline: 2px solid GrayText;\s*outline-offset: -2px;\s*\}/);
});

// Browser rendering of these rules is checked with the built stylesheet; these keep them from drifting.
const source = async name => (await read(`../src/components/${name}.css`)).replace(/\/\*[\s\S]*?\*\//g, '');

test('selected tabs draw a system color bar in forced colors, also without the moving indicator', async () => {
  const css = await source('tabs/tabs');
  const block = css.slice(css.indexOf('@media (forced-colors: active) {\n  .idsTabs-indicator'));
  assert.match(block, /\.idsTabs-indicator \{\s*display: none;/);
  assert.match(block, /\.idsTabs-tab\[aria-selected="true"\]::after \{\s*content: "";\s*position: absolute;\s*background: Highlight;/);
  assert.match(block, /\.idsTabs-vertical > \.idsTabs-list/);
  assert.match(block, /:disabled::after \{\s*background: GrayText;/);
});

test('the selected time and the current Select option stay visible in forced colors', async () => {
  const time = await source('time-picker/time-picker');
  assert.match(time, /forced-color-adjust: none;\s*outline: 1px solid Highlight;/);
  assert.match(time, /\.idsTimePicker-option:where\(\[aria-selected="true"\]\):focus-visible \{\s*outline: var\(--_ids-focus-width\) solid HighlightText;/);
  assert.doesNotMatch(time, /outline: none/);
  assert.match(await source('select/select'), /&:where\(\[data-active="true"\]\) \{\s*@media \(forced-colors: active\) \{\s*outline: 2px solid Highlight;/);
});
