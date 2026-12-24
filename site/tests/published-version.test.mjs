import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { packageChanged, publicationHead } from '../../scripts/publication.mjs';

const sha = '20d0feb6a6bb6fa9ad024142875d3240d022f8b3';

test('the documentation differs from a release only when what the package ships changed after its tag', async () => {
  const folder = await mkdtemp(resolve(tmpdir(), 'idenflu-release-tag-'));
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Idenflu test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgSign=false', '-c', 'tag.gpgSign=false', ...args,
  ], { cwd: folder, stdio: 'pipe', encoding: 'utf8' });
  const commit = async (message, files) => {
    for (const [file, text] of Object.entries(files)) {
      await mkdir(dirname(resolve(folder, file)), { recursive: true });
      await writeFile(resolve(folder, file), text);
    }
    git('add', '.');
    git('commit', '-q', '--no-verify', '-m', message);
    return git('rev-parse', 'HEAD').trim();
  };
  const manifest = (version, exports = { '.': './dist/index.js' }) => JSON.stringify({ name: '@idenflu/idf-ui-react', version, exports });
  const differs = source => packageChanged('1.4.0', source, folder);
  try {
    git('init', '-q');
    const start = await commit('source', {
      'packages/react/package.json': manifest('0.16.0'),
      'packages/react/src/Button.tsx': 'export const Button = () => null;\n',
    });
    // The release commit sets the version on its own branch, so main keeps the older number.
    git('checkout', '-q', '-b', 'release');
    await commit('release', { 'packages/react/package.json': manifest('1.4.0'), 'CHANGELOG.md': '## 1.4.0\n' });
    git('tag', 'idf-ui-react-v1.4.0');
    git('checkout', '-q', '-B', 'main', start);
    assert.equal(await differs(start), false, 'the version number alone is not a change');

    const docs = await commit('docs', {
      'site/page.tsx': 'export {};\n', 'docs/guide.md': '안내\n',
      'packages/react/README.md': '설치\n', 'packages/react/tests/button.test.mjs': '\n',
    });
    assert.equal(await differs(docs), false, 'documentation and tests do not change the package');

    // A new prop adds no export, which comparing names alone would miss.
    const prop = await commit('feat', { 'packages/react/src/Button.tsx': 'export const Button = ({ variant }) => variant;\n' });
    assert.equal(await differs(prop), true);
    assert.equal(await differs(docs), false, 'the documentation commit is compared, not the checkout');
    assert.equal(await differs(undefined), true, 'the checked out commit is the default');

    git('checkout', '-q', '-B', 'path', docs);
    const path = await commit('feat: path', { 'packages/react/package.json': manifest('0.16.0', { '.': './dist/index.js', './tokens.json': './dist/tokens.json' }) });
    assert.equal(await differs(path), true, 'a new public path is a change');

    await assert.rejects(packageChanged('9.9.9', path, folder), /게시 태그\(idf-ui-react-v9\.9\.9\)를 찾을 수 없습니다/);
    await assert.rejects(packageChanged('1.4', path, folder), /게시 버전 형식/);
    await assert.rejects(packageChanged('1.4.0', 'main', folder), /문서 기준 커밋 형식/);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('the head records the release and the comparison, and nothing for a bare development build', () => {
  const script = (record) => `<script type="application/json" id="idenflu-ui-publication">${JSON.stringify(record)}</script>`;
  const meta = '<meta name="idenflu-ui-published-version" content="1.2.3" />';
  assert.equal(publicationHead(), '');
  // A development build has no release, so it never records a comparison.
  assert.equal(publicationHead({ source: sha, changed: true }), script({ source: sha }));
  assert.equal(publicationHead({ version: '1.2.3', source: sha, changed: true }), meta + script({ source: sha, changed: true }));
  assert.equal(publicationHead({ version: '1.2.3', source: sha, changed: false }), meta + script({ source: sha, changed: false }));
  assert.equal(publicationHead({ version: '1.2.3', source: sha }), meta + script({ source: sha }));
  assert.throws(() => publicationHead({ version: '1.2.3"><script>' }), /게시 버전 형식/);
  assert.throws(() => publicationHead({ source: 'main' }), /문서 기준 커밋 형식/);
});
