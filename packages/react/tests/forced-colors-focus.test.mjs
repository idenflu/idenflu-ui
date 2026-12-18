import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { componentStyles } from '../scripts/styles.mjs';

// #4: forced colors drop box-shadow. A focus ring drawn only with box-shadow after
// `outline: none` disappears there, so the same rule needs a transparent outline
// (which forced colors paint) or its own forced-colors outline.
// The picker styles are being merged into shared picker components; they are
// checked again when that work lands.
const pending = new Set([
  'src/components/date-picker/date-picker.css',
  'src/components/time-picker/time-picker.css',
  'src/components/datetime-picker/datetime-picker.css',
]);
const packageRoot = fileURLToPath(new URL('..', import.meta.url));

/** Rules whose own declarations remove the outline and paint a box-shadow ring. */
function shadowOnlyRings(source) {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  const stack = [];
  let buffer = '';
  for (const char of css) {
    if (char === '{') {
      stack.push({ selector: buffer.trim().split(';').at(-1).trim(), declarations: [], forced: false });
      buffer = '';
    } else if (char === ';' || char === '}') {
      const declaration = buffer.trim();
      if (declaration && stack.length) stack.at(-1).declarations.push(declaration);
      buffer = '';
      if (char === '}') {
        const rule = stack.pop();
        if (rule.selector.includes('forced-colors')) {
          if (stack.length) stack.at(-1).forced = true;
          continue;
        }
        const value = name => rule.declarations.filter(item => item.startsWith(`${name}:`)).map(item => item.slice(name.length + 1).trim()).at(-1);
        const outline = value('outline'), shadow = value('box-shadow');
        if (/^(none|0)$/.test(outline ?? '') && shadow && shadow !== 'none' && !rule.forced)
          found.push(`${stack.map(item => item.selector).join(' ')} ${rule.selector}`.trim());
      }
    } else {
      buffer += char;
    }
  }
  return found;
}

test('box-shadow focus rings keep an outline in forced colors mode', async () => {
  const violations = [];
  for (const file of componentStyles.filter(path => path.endsWith('.css') && !pending.has(path))) {
    const source = await readFile(new URL(file, `file://${packageRoot}/`), 'utf8');
    for (const selector of shadowOnlyRings(source)) violations.push(`${file}: ${selector}`);
  }
  assert.deepEqual(violations, []);
});

test('the check finds a shadow-only ring and accepts both fallbacks', () => {
  assert.deepEqual(shadowOnlyRings('.a { &:focus-visible { outline: none; box-shadow: inset 0 0 0 2px red; } }'), ['.a &:focus-visible']);
  assert.deepEqual(shadowOnlyRings('.a:focus-visible { outline: 2px solid transparent; box-shadow: inset 0 0 0 2px red; }'), []);
  assert.deepEqual(shadowOnlyRings('.a:focus-visible { outline: none; box-shadow: 0 0 0 2px red; @media (forced-colors: active) { outline: 2px solid Highlight; } }'), []);
  assert.deepEqual(shadowOnlyRings('.a:focus { outline: none; box-shadow: none; }'), []);
});
