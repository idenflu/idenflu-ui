import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const read = async path => (await readFile(new URL(path, import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');

test('the dark cell editor boundary keeps 3:1 on every row background', async () => {
  const colors = await read('../src/styles/colors.css');
  const grid = await read('../src/components/data-grid/data-grid.css');
  const palette = Object.fromEntries([...colors.matchAll(/--ids-color-([a-z]+-\d+):\s*(#[0-9a-f]{6})/gi)].map(match => [match[1], match[2]]));
  const boundary = grid.match(/\.idsDataGrid-editor:where\(:scope, :scope \*\) \{\s*--_ids-boundary-context: var\(--ids-color-([a-z]+-\d+)\)/)[1];
  const luminance = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  // Dark selected, selected hover and row hover.
  for (const background of ['brand-900', 'brand-800', 'neutral-800']) {
    const [light, dark] = [luminance(palette[boundary]), luminance(palette[background] ?? colors.match(new RegExp(`--ids-color-${background}:\\s*(#[0-9a-f]{6})`, 'i'))[1])].sort((a, b) => b - a);
    const ratio = (light + 0.05) / (dark + 0.05);
    assert.ok(ratio >= 3, `${boundary} on ${background} is ${ratio.toFixed(2)}:1`);
  }
});

test('the list text rule tracks siblings only inside list rows', async () => {
  const css = await read('../src/components/list/list.css');
  const selector = ':where(:where(.idsList-item, .idsList-root li, .idsSelectableList-item) > *):where(:not(.idsIcon-root) ~ *)';
  assert.ok(css.includes(`${selector} {`));
  const { document } = new JSDOM('<ul class="idsList-root"><li><i class="idsIcon-root"></i><span id="text"></span><time id="date"></time></li></ul><div><a></a><a id="outside"></a></div>').window;
  // nwsapi has no sibling selectors inside :where(), so the two halves are read apart.
  assert.deepEqual([...document.querySelectorAll('li > *')].filter(node => node.matches(':not(.idsIcon-root) ~ *')).map(node => node.id), ['date']);
});

test('a disabled checked radio is neutral and the dot keeps showing the choice', async () => {
  const css = await read('../src/components/selection/selection.css');
  assert.match(css, /:where\(& \.idsSelection-input:disabled\):checked \+ \.idsSelection-indicator \{\s*border-color: var\(--ids-border\);\s*&::after \{\s*background-color: var\(--ids-text-disabled\);/);
});

test('inline Select tags and their control grow with larger text', async () => {
  const tags = await read('../src/components/select/inline-select-tags.css');
  assert.match(tags, /\.idsSelect-tagMetric \{[^}]*line-height: 1\.25;/);
  assert.doesNotMatch(tags, /(?<![-\w])height: (24px|var\(--_ids-tag-height\)|calc\(var\(--_ids-select-height\))/);
  assert.match(await read('../src/components/select/select.css'), /\.idsSelect-inlineControl \{[^}]*height: auto;\s*min-height: var\(--_ids-select-height\);/);
});
