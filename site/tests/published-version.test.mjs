import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { publicationHead, sourceSurface, tagSurface, unpublishedSurface } from '../../scripts/publication.mjs';
import { surfaceAtVersion0171 } from '../../tests/fixtures/published-release.mjs';

const react = '@idenflu/idf-ui-react';
const sha = '20d0feb6a6bb6fa9ad024142875d3240d022f8b3';
const selectionGroups = ['CheckboxGroup', 'CheckboxGroupProps', 'RadioGroup', 'RadioGroupProps', 'SelectionGroupClassNames'];

test('0.17.1 lacks tokens.json and the selection groups but has the components it already published', async () => {
  const source = await sourceSurface();
  const release = await surfaceAtVersion0171();
  assert.deepEqual(unpublishedSurface(source, release), {
    paths: [`${react}/tokens.json`],
    names: { [react]: selectionGroups },
  });
  for (const name of ['Checkbox', 'Radio', 'Switch', 'Button', 'TextField', 'LocaleProvider', 'ToastProvider', 'Box', 'Grid']) {
    assert.ok(release.exports['.'].includes(name), `${name} is published in 0.17.1`);
  }
  assert.ok(release.exports['./icons'].length > 0, 'icon components are read from the icons entry');
  assert.deepEqual(release.exports['./styles.css'], []);
});

test('a release with the same API lacks nothing even when its commit is older than the documentation', async () => {
  const source = await sourceSurface();
  assert.deepEqual(unpublishedSurface(source, structuredClone(source)), { paths: [], names: {} });
});

test('the release surface is read from its tag, not from later commits or the working tree', async () => {
  const folder = await mkdtemp(resolve(tmpdir(), 'idenflu-release-tag-'));
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Idenflu test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgSign=false', '-c', 'tag.gpgSign=false', ...args,
  ], { cwd: folder, stdio: 'pipe' });
  const write = async (file, text) => {
    await mkdir(dirname(resolve(folder, file)), { recursive: true });
    await writeFile(resolve(folder, file), text);
  };
  const manifest = (exports) => JSON.stringify({ name: react, exports });
  const code = { import: { types: './dist/index.d.ts', default: './dist/index.js' }, require: { types: './dist/index.d.cts', default: './dist/index.cjs' } };
  try {
    await write('packages/react/package.json', manifest({ '.': code, './styles.css': './dist/styles.css' }));
    await write('packages/react/src/index.ts', '"use client";\nexport * from "./components/selection";\nexport type { Placement } from "./shared/types";\n');
    await write('packages/react/src/components/selection/index.ts', 'export { Checkbox, type CheckboxProps } from "./Checkbox";\n');
    await write('packages/react/src/components/selection/Checkbox.tsx', 'export const Checkbox = () => null;\nexport interface CheckboxProps { label?: string }\nexport default Checkbox;\n');
    await write('packages/react/src/shared/types.ts', 'export type Placement = "top" | "bottom";\n');
    git('init', '-q');
    git('add', '.');
    git('commit', '-q', '--no-verify', '-m', 'release');
    git('tag', 'idf-ui-react-v1.4.0');
    await write('README.md', '문서만 바꿉니다.\n');
    git('add', '.');
    git('commit', '-q', '--no-verify', '-m', 'docs');

    const release = await tagSurface('1.4.0', folder);
    assert.deepEqual(release, { name: react, exports: { '.': ['Checkbox', 'CheckboxProps', 'Placement'], './styles.css': [] } });
    assert.deepEqual(unpublishedSurface(await sourceSurface(folder), release), { paths: [], names: {} });

    // Work after the tag adds a group and tokens.json; only the documentation source has them.
    await write('packages/react/package.json', manifest({ '.': code, './styles.css': './dist/styles.css', './tokens.json': './dist/tokens.json' }));
    await write('packages/react/src/components/selection/index.ts', 'export { Checkbox, type CheckboxProps } from "./Checkbox";\nexport * from "./SelectionGroup";\n');
    await write('packages/react/src/components/selection/SelectionGroup.tsx', 'export function CheckboxGroup() { return null; }\nexport default CheckboxGroup;\n');
    git('add', '.');
    git('commit', '-q', '--no-verify', '-m', 'feat: group');
    assert.deepEqual(await tagSurface('1.4.0', folder), release);
    assert.deepEqual(unpublishedSurface(await sourceSurface(folder), release), {
      paths: [`${react}/tokens.json`],
      names: { [react]: ['CheckboxGroup'] },
    });

    await assert.rejects(tagSurface('9.9.9', folder), /게시 태그\(idf-ui-react-v9\.9\.9\)를 찾을 수 없습니다/);
    await assert.rejects(tagSurface('1.4', folder), /게시 버전 형식/);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('the head records the release and the documentation commit, and nothing for a bare development build', () => {
  const script = (record) => `<script type="application/json" id="idenflu-ui-publication">${JSON.stringify(record)}</script>`;
  const unpublished = { paths: [`${react}/tokens.json`], names: { [react]: ['CheckboxGroup', 'RadioGroup'] } };
  assert.equal(publicationHead(), '');
  // A development build has no release, so it never records a comparison.
  assert.equal(publicationHead({ source: sha, unpublished }), script({ source: sha }));
  assert.equal(
    publicationHead({ version: '0.17.1', source: sha, unpublished }),
    `<meta name="idenflu-ui-published-version" content="0.17.1" />${script({ source: sha, unpublished })}`,
  );
  const hostile = publicationHead({ version: '1.0.0', unpublished: { paths: ['</script><script>alert(1)</script>'], names: {} } });
  assert.equal(hostile.match(/<\/script>/g).length, 1, 'the record cannot close its script element');
  assert.throws(() => publicationHead({ version: '0.17.1"><script>' }), /게시 버전 형식/);
  assert.throws(() => publicationHead({ source: 'main' }), /문서 기준 커밋 형식/);
});
