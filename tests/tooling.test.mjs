import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { build, project } from '../scripts/build.mjs';
import { sourceSurface } from '../scripts/publication.mjs';

test('distribution is deterministic and contains React documentation and licenses', async () => {
  const folder = await mkdtemp(resolve(tmpdir(), 'idenflu-build-'));
  try {
    // A release tag with every documented import, deployed from a later documentation commit.
    const release = await sourceSurface();
    const source = '20d0feb6a6bb6fa9ad024142875d3240d022f8b3';
    const first = await build(resolve(folder, 'first'), '1.2.3', { release, source });
    const second = await build(resolve(folder, 'second'), '1.2.3', { release, source });
    assert.deepEqual(first, second);
    assert.equal(first.version, '1.2.3');
    assert.equal(first.source, source);
    assert.deepEqual(first.unpublished, { paths: [], names: {} });
    await assert.rejects(build(resolve(folder, 'invalid'), '1.2.3"><script>'), /게시 버전/);
    await assert.rejects(build(resolve(folder, 'unversioned'), undefined, { release }), /게시 버전 없이/);
    const target = resolve(folder, 'first');
    for (const file of Object.values(first.files)) await access(resolve(target, file));
    assert(!('runtime' in first.files), 'legacy runtime must not be distributed');
    assert(!('styles' in first.files), 'legacy standalone stylesheet must not be distributed');
    assert(!(await readdir(target)).some(file => /^idenflu-mono\./.test(file)), 'legacy bundles must not be distributed');
    const html = await readFile(resolve(target, 'index.html'), 'utf8');
    assert.ok(html.includes('<meta name="idenflu-ui-published-version" content="1.2.3"'));
    assert.ok(html.includes(`<script type="application/json" id="idenflu-ui-publication">${JSON.stringify({ source, unpublished: first.unpublished })}</script></head>`));
    assert(html.includes(first.files.docs));
    assert(html.includes(first.files.preferences));
    assert(html.indexOf(first.files.preferences) < html.indexOf(first.files.docsStyles), 'preferences apply before styles');
    assert(!html.includes('?v='));
    assert(html.includes('<div id="root"></div>'));
    assert(html.includes('type="module"'));
    assert(!html.includes('data-route='), 'legacy documentation markup must be removed');
    const styles = await readFile(resolve(target, first.files.docsComponents), 'utf8');
    assert(styles.includes('../assets/fonts/'), 'bundled fonts resolve beside canonical documentation');
    await assert.rejects(access(resolve(folder, 'first/packages/react')), {code:'ENOENT'});
    for (const file of ['systems', 'site', 'gallery-entry.js', 'styles.css']) {
      await assert.rejects(access(resolve(target, file)), {code:'ENOENT'}, `${file} must not be distributed`);
    }
    assert((await readFile(resolve(target, 'assets/fonts/LICENSE.txt'), 'utf8')).length > 0);
    assert((await readFile(resolve(target, 'assets/fonts/wanted-sans/OFL.txt'), 'utf8')).includes('SIL OPEN FONT LICENSE Version 1.1'));
    assert.equal((await readFile(resolve(target, 'assets/fonts/wanted-sans/WantedSansVariable.woff2'))).subarray(0, 4).toString(), 'wOF2');
    // The package ships Pretendard Variable only; Wanted Sans belongs to the documentation font preference.
    assert(!styles.includes('Wanted Sans') && !/Pretendard-(?:Regular|Medium|SemiBold|Bold)/.test(styles));
    await assert.rejects(access(resolve(target, 'assets/fonts/Pretendard-Regular.woff2')), {code:'ENOENT'});
    const documentStyles = await readFile(resolve(target, first.files.docsStyles), 'utf8');
    assert(documentStyles.includes('Wanted Sans Variable') && documentStyles.includes('../assets/fonts/wanted-sans/WantedSansVariable.woff2'));
    assert((await readFile(resolve(target, 'assets/icons/idenflu/SOURCE.md'), 'utf8')).length > 0);
    assert.equal(await readFile(resolve(target, 'assets/nova-workspace.svg'), 'utf8'), await readFile(resolve(project, 'site/assets/nova-workspace.svg'), 'utf8'));
    assert.equal(await readFile(resolve(target, 'assets/icons/icons.svg'), 'utf8'), await readFile(resolve(project, 'packages/react/assets/icons/icons.svg'), 'utf8'));
    await assert.rejects(access(resolve(project, 'packages/react/dist/assets/nova-workspace.svg')), {code:'ENOENT'});
    const notices = await readFile(resolve(target, 'docs-dist/THIRD_PARTY_NOTICES.txt'), 'utf8');
    assert(notices.includes('@tanstack/react-virtual') && notices.includes('@tanstack/virtual-core'));
    assert(notices.includes('MIT License') && notices.includes('Tanner Linsley'));
    for (const name of ['react', 'react-dom', 'scheduler']) {
      const folder = resolve(project, 'packages/react/node_modules', name);
      const pkg = JSON.parse(await readFile(resolve(folder, 'package.json'), 'utf8'));
      const license = await readFile(resolve(folder, 'LICENSE'), 'utf8');
      assert(notices.includes(`${name} ${pkg.version}\n\n${license}`), `${name} version and full license must be distributed`);
    }
    assert(notices.includes('Meta Platforms, Inc. and affiliates.'));
    // Bundled only by the playground code editor of the documentation.
    for (const name of ['sucrase', '@codemirror/view', '@lezer/javascript']) {
      const { version } = JSON.parse(await readFile(resolve(project, 'node_modules', name, 'package.json'), 'utf8'));
      assert(notices.includes(`${name} ${version}\n\n`), `${name} notice must be distributed`);
    }
  } finally { await rm(folder, { recursive: true, force: true }); }
});
