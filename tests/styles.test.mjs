import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPackageStyles, checkStyleTokens, checkUndeclaredTokenUse, undeclaredTokens } from '../packages/react/scripts/check-styles.mjs';
import { componentStyles, documentStyleFiles } from '../packages/react/scripts/styles.mjs';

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
  assert.doesNotThrow(() => checkStyleTokens([{ file: 'grid.css', text: '.grid { --_ids-grid-md: var(--ids-grid-breakpoint-md, auto); }' }]));
  assert.throws(() => checkStyleTokens([{ file: 'grid.css', text: '.grid { --_ids-grid-2xl: var(--grid-breakpoint-2xl, auto); }' }]), /--grid-breakpoint-2xl/);
  assert.throws(() => checkStyleTokens([{ file: 'grid.css', text: '.grid { gap: var(--grid-row-gap-md, 0); }' }]), /--grid-row-gap-md/);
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
    await writeFile(join(styles, 'normalize.css'), ':root { --ids-color-blue-500: blue; }');
    await writeFile(join(styles, 'space.css'), ':root { --ids-space-unit: 0.25rem; }');
    await writeFile(join(component, 'button.css'), '.button { color: var(--ids-primary); }');
    await writeFile(join(styles, 'colors.css'), ':root { --ids-primary: var(--ids-color-blue-500); }');
    // A token declared only by the optional normalize.css does not count for styles.css.
    await assert.rejects(check(), /Undefined token.*--ids-color-blue-500/);
    await writeFile(join(styles, 'colors.css'), ':root { --ids-primary: blue; }');
    assert.equal((await check()).length, 4);
    await assert.rejects(checkPackageStyles({
      root: folder, assets: folder, inputs: [...inputs, documentStyleFiles['normalize.css']],
    }), /Duplicate style input/);
    await writeFile(join(component, 'unlisted.css'), '.button { padding: 8px; }');
    await assert.rejects(check(), /CSS source missing from bundle inputs/);
    await rm(join(component, 'unlisted.css'));
    await writeFile(join(component, 'button.css'), '.button { background-image: url(./assets/missing.svg); }');
    await assert.rejects(check(), /Missing CSS asset.*missing.svg/);
    await mkdir(join(folder, 'assets'));
    await writeFile(join(folder, 'assets/missing.svg'), '<svg/>');
    assert.equal((await check()).length, 4);
  } finally { await rm(folder, { recursive: true, force: true }); }
});

const root = fileURLToPath(new URL('..', import.meta.url));
const packageRoot = resolve(root, 'packages/react');

test('every allowance for an undeclared package token is still read and has a reason', async () => {
  const sheets = await Promise.all(componentStyles.map(async path => ({ file: path, text: await readFile(resolve(packageRoot, path), 'utf8') })));
  assert.doesNotThrow(() => checkUndeclaredTokenUse(sheets));
  assert.throws(() => checkUndeclaredTokenUse([...sheets, { file: 'extra.css', text: ':root { --ids-icon-size: 16px; }' }]), /declared by the package: --ids-icon-size/);
  assert.throws(() => checkUndeclaredTokenUse(sheets.filter(sheet => !sheet.file.endsWith('slider.css'))), /Unused undeclared token: --_ids-slider-fill/);
  for (const entry of undeclaredTokens) {
    assert.ok(['public', 'runtime', 'compatibility'].includes(entry.kind), `${entry.reason} has a known kind`);
    assert.ok(entry.reason.length > 20, `${entry.names ?? entry.pattern} states why it is undeclared`);
  }
});

test('public hooks that the package reads without declaring are documented', async () => {
  const pages = await readdir(resolve(root, 'site/pages'), { recursive: true });
  // The docs site states each name and default. site/tests/css-variables.test.mjs compares the defaults with the CSS.
  const files = pages.filter(name => /\.tsx?$/.test(name)).map(name => `site/pages/${name}`);
  const documentation = (await Promise.all(files.map(file => readFile(resolve(root, file), 'utf8')))).join('\n');
  for (const name of undeclaredTokens.filter(entry => entry.kind === 'public').flatMap(entry => entry.names)) {
    assert.match(documentation, new RegExp(`${name}(?![\\w-])`), `${name} is a public hook, so the docs describe it`);
  }
});

test('consumer examples and nested site styles flag package internals at the usage line', async () => {
  const { inspectStyleDocs } = await import('../scripts/check-style-docs.mjs');
  const issues = inspectStyleDocs([
    { file: 'docs/guides/example.md', text: '.app[aria-selected="true"] {}\n.idsButton-root {}' },
    { file: 'site/pages/demo.tsx', text: '// .idsButton-root\n<div className="idsCard-title" />' },
    { file: 'site/styles/demo.css', text: '.demo {\n  &:is(.idsTable-cell, .example) {\n    color: var(--_ids-table-color);\n  }\n}' },
  ]);
  assert.deepEqual(issues.map(({file, line, rule}) => [file, line, rule]), [
    ['docs/guides/example.md', 2, 'document-class'], ['site/pages/demo.tsx', 2, 'document-class'],
    ['site/styles/demo.css', 2, 'site-selector'], ['site/styles/demo.css', 3, 'document-variable'],
  ]);
});

test('documented public states match the release comparison data', async () => {
  const read = path => readFile(new URL(path, import.meta.url), 'utf8');
  const states = JSON.parse(await read('../packages/react/scripts/public-states.json'));
  const guide = await read('../docs/reference/public-states.md');
  const rows = guide.split('\n').filter(line => /^\| [A-Z]/.test(line));
  const code = text => `\`${text}\``;
  assert.deepEqual(rows, states.map(({ component, part, role, attribute, values, when }) =>
    `| ${component} | ${code(part)} | ${role} | ${code(attribute)} | ${values.map(code).join(', ')} | ${when} |`));
});
