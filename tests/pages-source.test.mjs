import assert from 'node:assert/strict';
import test from 'node:test';
import { pagesSource } from '../scripts/pages-source.mjs';
import { githubServices } from '../scripts/release-services.mjs';

const main = 'a'.repeat(40), older = 'b'.repeat(40);
const services = run => ({
  mainSha: async () => main,
  async qualityRun(sha) {
    assert.equal(sha, main);
    return run;
  },
});

test('a successful quality run deploys its commit only while it is still the tip of main', async () => {
  const trigger = 'Design system quality';
  assert.deepEqual(await pagesSource({ services: services(), trigger, sha: main }), { deploy: true, sha: main });
  const skipped = await pagesSource({ services: services(), trigger, sha: older });
  assert.equal(skipped.deploy, false);
  assert.match(skipped.reason, /main이 aaaaaaa로 바뀌어/);
});

test('publication and manual runs deploy main only after its quality run succeeded', async () => {
  for (const trigger of ['Publish React package', '']) {
    const success = { status: 'completed', conclusion: 'success' };
    assert.deepEqual(await pagesSource({ services: services(success), trigger, sha: older }), { deploy: true, sha: main });
    for (const run of [undefined, { status: 'queued', conclusion: null }, { status: 'in_progress', conclusion: null }]) {
      const result = await pagesSource({ services: services(run), trigger });
      assert.equal(result.deploy, false);
      assert.match(result.reason, /품질 검사가 끝나지 않았습니다/);
    }
    await assert.rejects(pagesSource({ services: services({ status: 'completed', conclusion: 'failure' }), trigger }),
      /aaaaaaa의 품질 검사 결과가 failure/);
  }
});

test('the main tip comes from the branch reference', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://api.github.com/repos/test/repository/git/ref/heads/main');
    return Response.json({ ref: 'refs/heads/main', object: { sha: main, type: 'commit' } });
  });
  assert.equal(await githubServices('test/repository', 'test').mainSha(), main);
});
