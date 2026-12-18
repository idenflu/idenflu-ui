import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPackageStyles, checkStyleTokens, checkUndeclaredTokenUse, undeclaredTokens } from '../packages/react/scripts/check-styles.mjs';
import { componentStyleAddons, componentStyles } from '../packages/react/scripts/styles.mjs';

test('the standalone package cannot rely on document-only tokens', () => {
  const component = { file: 'button.css', text: '.button { color: var(--site-color); }' };
  const document = { file: 'site.css', text: ':root { --site-color: blue; }' };
  assert.doesNotThrow(() => checkStyleTokens([component, document]));
  assert.throws(() => checkStyleTokens([component]), /button.css: --site-color/);
  // A fallback does not exempt a reference: it must be declared or explained.
  const fallback = { file: 'button.css', text: '.button { color: var(--custom-color, blue); }' };
  assert.throws(() => checkStyleTokens([fallback]), /button.css: --custom-color/);
  assert.doesNotThrow(() => checkStyleTokens([fallback], { allow: [{ reason: 'App hook', names: ['--custom-color'] }] }));
  assert.throws(() => checkStyleTokens([fallback], { allow: [{ names: ['--custom-color'] }] }), /reason/);
  assert.doesNotThrow(() => checkStyleTokens([{ file: 'grid.css', text: '.grid { gap: var(--grid-row-gap-md, 0); }' }]));
  assert.throws(() => checkStyleTokens([{ file: 'grid.css', text: '.grid { gap: var(--grid-row-gap-2xl, 0); }' }]), /--grid-row-gap-2xl/);
  assert.throws(() => checkStyleTokens([{ file: 'button.css', text: '/* --missing: blue; */ .button { color: var(--missing); }' }]), /--missing/);
});

test('unlisted component CSS and missing published assets fail before packaging', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'idf-ui-styles-'));
  const styles = join(folder, 'src/styles');
  const component = join(folder, 'src/components/button');
  const inputs = ['src/styles/space.css', 'src/styles/colors.css', 'src/components/button/button.css'];
  const check = () => checkPackageStyles({ root: folder, assets: folder, inputs });
  try {
    await mkdir(styles, { recursive: true });
    await mkdir(component, { recursive: true });
    await writeFile(join(styles, 'tokens.css'), ':root { --color-blue-500: blue; }');
    for (const file of ['base.css', 'fields.css', 'theme.css']) await writeFile(join(styles, file), '');
    await writeFile(join(styles, 'reset.css'), 'body { margin: 0; }');
    await writeFile(join(styles, 'normalize.css'), 'html { line-height: 1.15; }');
    await writeFile(join(styles, 'space.css'), ':root { --space-unit: 0.25rem; }');
    await writeFile(join(component, 'button.css'), '.button { color: var(--primary); }');
    await writeFile(join(styles, 'colors.css'), ':root { --primary: var(--color-blue-500); }');
    await assert.rejects(check(), /Undefined token.*--color-blue-500/);
    await writeFile(join(styles, 'colors.css'), ':root { --primary: blue; }');
    assert.equal((await check()).length, 9);
    await assert.rejects(checkPackageStyles({
      root: folder, assets: folder, inputs: [...inputs, componentStyleAddons['tokens.css']],
    }), /Duplicate style input/);
    await writeFile(join(component, 'unlisted.css'), '.button { padding: 8px; }');
    await assert.rejects(check(), /CSS source missing from bundle inputs/);
    await rm(join(component, 'unlisted.css'));
    await writeFile(join(component, 'button.css'), '.button { background-image: url(./assets/missing.svg); }');
    await assert.rejects(check(), /Missing CSS asset.*missing.svg/);
    await mkdir(join(folder, 'assets'));
    await writeFile(join(folder, 'assets/missing.svg'), '<svg/>');
    assert.equal((await check()).length, 9);
    await writeFile(join(styles, 'reset.css'), ':root { --document-only: blue; }');
    await writeFile(join(component, 'button.css'), '.button { color: var(--document-only); }');
    await assert.rejects(check(), /Undefined token.*--document-only/);
  } finally { await rm(folder, { recursive: true, force: true }); }
});

const root = fileURLToPath(new URL('..', import.meta.url));
const packageRoot = resolve(root, 'packages/react');

test('every allowance for an undeclared package token is still read and has a reason', async () => {
  const sheets = await Promise.all(componentStyles.map(async path => ({ file: path, text: await readFile(resolve(packageRoot, path), 'utf8') })));
  assert.doesNotThrow(() => checkUndeclaredTokenUse(sheets));
  assert.throws(() => checkUndeclaredTokenUse([...sheets, { file: 'extra.css', text: ':root { --icon-size: 16px; }' }]), /declared by the package: --icon-size/);
  assert.throws(() => checkUndeclaredTokenUse(sheets.filter(sheet => !sheet.file.endsWith('slider.css'))), /Unused undeclared token: --fill/);
  for (const entry of undeclaredTokens) {
    assert.ok(['public', 'runtime', 'compatibility'].includes(entry.kind), `${entry.reason} has a known kind`);
    assert.ok(entry.reason.length > 20, `${entry.names ?? entry.pattern} states why it is undeclared`);
  }
});

test('public hooks that the package reads without declaring are documented', async () => {
  const pages = await readdir(resolve(root, 'site/pages'), { recursive: true });
  const files = [
    'docs/guides/consumer-guide.md',
    'docs/reference/react-components.md',
    ...pages.filter(name => name.endsWith('.tsx')).map(name => `site/pages/${name}`),
  ];
  const documentation = (await Promise.all(files.map(file => readFile(resolve(root, file), 'utf8')))).join('\n');
  for (const name of undeclaredTokens.filter(entry => entry.kind === 'public').flatMap(entry => entry.names)) {
    assert.match(documentation, new RegExp(`${name}(?![\\w-])`), `${name} is a public hook, so the docs describe it`);
  }
});
