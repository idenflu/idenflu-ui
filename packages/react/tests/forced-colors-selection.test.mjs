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
