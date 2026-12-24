import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generateIcons } from '../scripts/generate-icons.mjs';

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

test('icons follow the parent forced text color and keep none as the fallback', async () => {
  const sprite = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="dot" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></symbol></svg>';
  const css = generateIcons(sprite).get('../../components/icon/icon.css');
  const block = forcedBlock(css, '.idsIcon-root {');
  const declarations = [...block.matchAll(/forced-color-adjust:\s*([\w-]+);/g)].map(match => match[1]);
  // Order matters: browsers that do not know preserve-parent-color keep the earlier none.
  assert.deepEqual(declarations, ['none', 'preserve-parent-color']);
  assert.equal(await read('../src/components/icon/icon.css').then(source => forcedBlock(source, '.idsIcon-root {')), block);
});

test('the selected Segmented item keeps system selection colors in forced colors mode', async () => {
  const css = (await read('../src/components/segmented/segmented.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  const block = forcedBlock(css, '&:disabled {\n');
  assert.match(block, /&\[aria-pressed="true"\]:not\(:disabled\),\s*&\[aria-pressed="true"\]:not\(:disabled\):is\(:hover, :active\) \{\s*forced-color-adjust: none;\s*background-color: Highlight;\s*border-color: Highlight;\s*color: HighlightText;\s*box-shadow: none;\s*\}/);
  assert.match(block, /&\[aria-pressed="true"\]:focus-visible \{\s*outline-color: HighlightText;\s*outline-offset: -4px;\s*\}/);
  assert.match(block, /&\[aria-pressed="true"\]:disabled \{\s*outline: 2px solid GrayText;\s*outline-offset: -2px;\s*\}/);
});
