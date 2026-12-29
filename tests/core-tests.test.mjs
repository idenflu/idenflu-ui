import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { changedPaths, coreTests } from '../scripts/core-tests.mjs';

const checker = 'site/tests/api-docs-checker.test.mjs';
const list = dir => readdirSync(dir).filter(name => name.endsWith('.test.mjs')).map(name => dir + '/' + name);
const releaseTests = list('tests').filter(file => file.startsWith('tests/release'));

test('even docs-only changes keep every package test and the live API, examples, search and tokens', () => {
  const expected = [
    ...list('tests').filter(file => !releaseTests.includes(file) && file !== 'tests/tooling.test.mjs'),
    ...list('packages/react/tests'),
    'site/tests/api-docs.test.mjs', 'site/tests/complete-examples.test.mjs',
    'site/tests/document-search.test.mjs', 'site/tests/token-usages.test.mjs',
  ];
  for (const file of ['README.md', 'packages/react/src/components/button/Button.tsx',
    'site/pages/components/buttons/api-reference.tsx', 'site/public-api.generated.json']) {
    assert.deepEqual(coreTests([file]).files.sort(), expected.sort(), file);
  }
});

test('release and API checker regression suites are selected independently', () => {
  const check = (paths, release, api) => {
    const { files } = coreTests(paths);
    for (const test of releaseTests) assert.equal(files.includes(test), release, paths?.join());
    assert.equal(files.includes(checker), api, paths?.join());
    assert.equal(files.length, new Set(files).size);
  };
  for (const path of ['scripts/release.mjs', 'scripts/release-compat-analysis.mjs', 'scripts/notify-google-chat.mjs',
    'scripts/check-release-changelog.mjs', 'packages/react/scripts/css-tokens.mjs', '.github/workflows/publish-react.yml',
    ...releaseTests]) check([path], true, false);
  for (const path of ['site/scripts/runtime.mjs', 'site/scripts/check-api-docs.mjs', 'site/tests/api-docs.test.mjs', checker]) {
    check([path], false, true);
  }
  for (const path of ['scripts/core-tests.mjs', '.github/workflows/quality.yml', '.nvmrc', 'package-lock.json',
    'packages/react/package.json']) check([path], true, true);
  check(['scripts/release-plan.mjs', checker], true, true);
  for (const base of [undefined, '', '0'.repeat(40), 'f'.repeat(40)]) check(changedPaths(base), true, true);
});

test('a multi-commit push includes the old names of removed or renamed files', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'ids-core-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.org');
  git('config', 'commit.gpgsign', 'false');
  writeFileSync(join(cwd, 'package.json'), '{}');
  git('add', '.');
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  renameSync(join(cwd, 'package.json'), join(cwd, 'old package.json'));
  git('add', '-A');
  git('commit', '-qm', 'move');
  writeFileSync(join(cwd, 'other'), 'next');
  git('add', '.');
  git('commit', '-qm', 'second');
  assert.deepEqual(changedPaths(base, cwd).sort(), ['old package.json', 'other', 'package.json']);
});
