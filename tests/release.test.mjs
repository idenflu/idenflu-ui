import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { releaseCheckSource, runRelease } from '../scripts/release.mjs';
import { releaseGit } from '../scripts/release-git.mjs';
import {
  chooseBump, nextVersion, packageName, packagePath, releaseNotes, requiredBump, tagName, versions,
} from '../scripts/release-plan.mjs';

// Only the registry, GitHub API and expensive package validation are simulated.
// Commits, worktrees, non-forced pushes, branch checks and tags use real Git.
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'idf-ui-release-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cmd = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  cmd('init', '--bare', 'remote.git');
  cmd('init', '-b', 'main', 'source');
  const root = join(dir, 'source');
  const local = (...args) => cmd('-C', root, ...args);
  local('config', 'user.email', 'test@example.org');
  local('config', 'user.name', 'Release test');
  local('config', 'commit.gpgsign', 'false');
  local('remote', 'add', 'origin', join(dir, 'remote.git'));
  const file = (path, value) => writeFileSync(join(root, path), value);
  const save = (subject, body = '') => {
    local('add', '-A');
    local('commit', '--allow-empty', '-qm', subject, '-m', body);
    local('push', '-q', 'origin', 'HEAD:main', 'HEAD:dev');
    return local('rev-parse', 'HEAD');
  };
  // Only commits that change the published package reach the release notes.
  let edits = 0;
  const change = (subject, body = '', path = `${packagePath}/src/index.ts`) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    file(path, String(++edits));
    return save(subject, body);
  };
  mkdirSync(join(root, packagePath), { recursive: true });
  const version = '0.16.0';
  for (const path of versions) {
    const name = path.startsWith(packagePath) ? packageName : 'site';
    const meta = { name, version };
    if (path.endsWith('lock.json')) meta.packages = { '': { name, version } };
    file(path, JSON.stringify(meta));
  }
  const history = '# 변경 이력\n\n## 미배포\n\n### 추가\n\n- 이전 메모\n\n## 0.16.0 — 2026-12-16\n\n- 이전 배포\n';
  file('CHANGELOG.md', history);
  const source = save('chore(release): 이전 배포');
  const sha = change('fix(input): 새 입력');
  const git = releaseGit(root);
  // The baseline was published under the previous package name, so the new name starts with no versions.
  const registry = { latest: undefined, versions: [] };
  const releases = new Map(), events = [];
  const services = {
    quality: async ref => events.push(['quality', ref]),
    registry: () => structuredClone(registry),
    validate(folder, archive) {
      const result = versions.map(path => JSON.parse(readFileSync(join(folder, path))));
      assert.ok(result.every(meta => meta.version === result[0].version));
      assert.ok(result.filter(meta => meta.packages).every(meta => meta.packages[''].version === meta.version));
      events.push(['validate', result[0].version]);
      writeFileSync(archive, JSON.stringify(result));
    },
    publish(archive) {
      const bytes = readFileSync(archive);
      const [{ version }] = JSON.parse(bytes);
      assert.ok(!registry.versions.includes(version));
      registry.versions.push(version);
      Object.assign(registry, { latest: version, publishedAt: '2026-12-17T16:20:00Z',
        integrity: 'sha512-' + createHash('sha512').update(bytes).digest('base64') });
      events.push(['publish', version]);
    },
    release: async tag => releases.get(tag),
    async createRelease(tag, body) {
      assert.ok(!releases.has(tag));
      const release = { tag_name: tag, body };
      releases.set(tag, release);
      return release;
    },
  };
  const args = { repo: 'test/idenflu-ui', run: '123', sha, ref: 'refs/heads/main', bump: 'minor',
    git, services, first: { version, source }, log: () => {}, wait: async () => {} };
  return { local, file, save, change, git, services, registry, releases, events, args,
    run: (changes = {}) => runRelease({ ...args, checkedSha: changes.sha ?? sha, ...changes }) };
}

test('publication requires full browser checks on exactly the release source', async t => {
  const { run, events, args, git } = fixture(t);
  assert.equal(releaseCheckSource(git, args.sha), args.sha);
  for (const checkedSha of [undefined, '', args.first.source]) {
    await assert.rejects(run({ checkedSha }), /전체 브라우저 검사 커밋/);
  }
  assert.deepEqual(events, []);
  assert.equal(git.branches().release, undefined);
});

for (const [bump, version] of [['patch','0.16.1'],['minor','0.17.0'],['major','1.0.0']]) {
  test(`${bump} updates all four versions, releases the tested commit and preserves main/dev`, async t => {
    const { run, git, local, registry, releases, args } = fixture(t);
    const summary = {};
    const state = await run({ bump, summary });
    assert.equal(summary.version, version);
    assert.equal(summary.source, args.sha);
    assert.equal(summary.stage, 'confirmed');
    assert.ok(summary.changes.some(line => line.startsWith('새 입력')));
    assert.ok(!summary.changes.some(line => line.includes('이전 배포')));
    const tag = tagName(version);
    assert.equal(registry.latest, version);
    assert.equal(git.tag(tag), state.commit);
    assert.equal(state.version, version);
    assert.equal(git.readState(git.branches().release).commit, state.commit);
    assert.match(releases.get(tag).body, /2026-12-18 \(KST\)/);
    assert.ok(releases.get(tag).body.includes(state.commit));
    const text = git.show(git.branches().release, 'CHANGELOG.md');
    assert.ok(text.includes(`## ${version} — 2026-12-18`));
    assert.match(text, /이전 메모[\s\S]*새 입력[\s\S]*이전 배포/);
    assert.equal(git.branches().main, args.sha);
    assert.equal(local('ls-remote', 'origin', 'refs/heads/dev').split('\t')[0], args.sha);
    assert.equal(local('status', '--porcelain'), '');
    await assert.rejects(run({ bump }), /새로 게시할 변경/);
  });
}

test('second release keeps history once, applies new dependencies and excludes release bookkeeping', async t => {
  const { run, file, save, change, git, releases } = fixture(t);
  const first = await run();
  file('package-lock.json', JSON.stringify({ name: 'site', version: '0.16.0', packages: { '': {version:'0.16.0'}, 'node_modules/lib': { version: '2.0.0' } } }));
  save('chore(release): 자동 게시 커밋');
  change('fix(field): 테두리 수정');
  change('docs(commit): 커밋 작성 기준', '', 'docs/development/commit-messages.md');
  change('test(react): 단위 검사 보강', '', `${packagePath}/tests/field.test.mjs`);
  const sha = change('feat(api)!: 변경', 'BREAKING CHANGE: 이전 속성 제거');
  const second = await run({ sha, bump: 'minor' });
  assert.equal(second.version, '0.18.0');
  assert.equal(second.base, first.source);
  const text = git.show(git.branches().release, 'CHANGELOG.md');
  for (const word of ['이전 메모', '이전 배포', '새 입력', '테두리 수정', '이전 속성 제거']) {
    assert.equal(text.split(word).length, 2, word);
  }
  const body = releases.get(tagName(second.version)).body;
  assert.match(body, /호환성 변경[\s\S]*이전 속성 제거[\s\S]*수정/);
  assert.doesNotMatch(body, /자동 게시 커밋|새 입력|이전 메모|커밋 작성 기준|단위 검사 보강/);
  assert.match(git.show(second.commit, 'package-lock.json'), /node_modules\/lib/);
  assert.equal(git.tag(tagName(first.version)), first.commit);
});

test('pending publish is pinned even if main advances and the user selects a different bump', async t => {
  const { git, change, services, events, run, args } = fixture(t);
  const publish = services.publish;
  services.publish = () => { throw Error('offline'); };
  await assert.rejects(run(), /offline/);
  const commit = git.branches().release;
  assert.equal(git.readState(commit).status, 'ready');
  assert.equal(git.tag(tagName('0.17.0')), undefined);
  const sha = change('fix(field): 다음 릴리스에 포함');
  services.publish = publish;
  const checkedSha = releaseCheckSource(git, sha, commit);
  assert.equal(checkedSha, args.sha);
  await assert.rejects(run({ sha, checkedSha, first: { ...args.first, version: '0.15.0' } }), /기준/);
  await assert.rejects(run({ sha, checkedSha: sha }), /전체 브라우저 검사 커밋/);
  const result = await run({ sha, checkedSha, bump: 'major' });
  assert.equal(result.commit, commit);
  assert.equal(result.source, args.sha);
  assert.equal(result.version, '0.17.0');
  assert.deepEqual(events.filter(([k]) => k === 'quality'), [['quality', args.sha], ['quality', args.sha]]);
  assert.doesNotMatch(git.show(commit, 'CHANGELOG.md'), /다음 릴리스/);
});

for (const failure of ['publish', 'createRelease', 'receipt']) {
  test(`already published, resume after ${failure} without a second publish`, async t => {
    const { run, services, git, events, releases } = fixture(t);
    const saved = { ...services };
    const push = git.pushRelease;
    if (failure === 'publish') services.publish = file => { saved.publish(file); throw Error('lost response'); };
    if (failure === 'createRelease') services.createRelease = () => { throw Error('lost response'); };
    if (failure === 'receipt') git.pushRelease = sha => {
      if (git.branches().release) throw Error('lost response');
      push(sha);
    };
    const summary = {};
    await assert.rejects(run({ summary }), /lost response/);
    assert.equal(summary.stage, failure === 'publish' ? 'requested' : 'confirmed');
    const commit = git.branches().release;
    const resumed = {};
    const state = await run({ git: { ...git, pushRelease: push }, services: saved, summary: resumed });
    assert.equal(resumed.version, summary.version);
    assert.equal(resumed.source, summary.source);
    assert.equal(resumed.stage, 'confirmed');
    assert.ok(resumed.changes.some(line => line.startsWith('새 입력')));
    assert.equal(commit, state.commit);
    assert.equal(events.filter(([k]) => k === 'publish').length, 1);
    assert.equal(events.filter(([k]) => k === 'validate').length, 1);
    assert.equal(releases.size, 1);
  });
}

test('ref, quality, baseline, registry and validation errors stop before release changes', async t => {
  const { run, args, registry, git, services } = fixture(t);
  await assert.rejects(run({ref:'refs/heads/dev'}), /main/);
  await assert.rejects(run({sha:args.first.source}), /main/);
  await assert.rejects(run({bump:'bogus'}), /유형/);
  await assert.rejects(run({first:{...args.first, version:'0.15.0'}}), /0\.15\.0/);
  await assert.rejects(run({ services:{...services, quality:()=>{throw Error('failed quality');}} }), /failed quality/);
  await assert.rejects(run({ services:{...services, validate:()=>{throw Error('failed build');}} }), /failed build/);
  registry.versions.push('0.17.0');
  await assert.rejects(run(), /이미 게시/);
  assert.equal(git.branches().release, undefined);
  assert.equal(registry.latest, undefined);
});

test('new commits on main during verification stop the publish', async t => {
  const { run, git, save, services } = fixture(t);
  const validate = services.validate;
  services.validate = (...args) => { validate(...args); save('fix(docs): 다른 작업'); };
  await assert.rejects(run(), /원격 main/);
  assert.equal(git.branches().release, undefined);
});

test('refuses unmanaged release changes and conflicting registry integrity', async t => {
  const { run, git, local, change, registry } = fixture(t);
  const state = await run();
  const sha = change('fix(a): 다른 수정');
  registry.integrity = 'wrong';
  await assert.rejects(run({ sha }), /SHA-512/);
  registry.integrity = state.integrity;
  const drift = local('commit-tree', `${sha}^{tree}`, '-p', git.branches().release, '-m', 'unmanaged');
  local('push', 'origin', `${drift}:refs/heads/release`);
  await assert.rejects(run({ sha }));
});

test('version validation, release memo and duplicate release notes', () => {
  assert.throws(() => nextVersion('0.16', 'minor'));
  const paths = [`${packagePath}/src/index.ts`];
  const note = releaseNotes([
    {sha:'abcd123', subject:'feat(ui): 메모', body:'', paths},
    {sha:'fe67890', subject:'Merge branch feature', body:'', paths},
    {sha:'bbbaaac', subject:'docs(release): 기록', body:'', paths},
  ], '### 추가\n\n- 메모\n- 메모\n- 아이콘 32종');
  assert.equal(note, '### 추가\n\n- 메모\n- 아이콘 32종');
});

test('a wrapped BREAKING CHANGE footer becomes one entry without the following trailers', () => {
  const body = '변경 이유.\n\nBREAKING CHANGE: import 경로를 이전 이름에서\n새 이름으로 바꿔야 한다.\nCo-Authored-By: Test <test@example.org>\n';
  assert.equal(releaseNotes([{sha:'abcd123', subject:'refactor(react)!: 이름 변경', body, paths:[`${packagePath}/package.json`]}]),
    '### 호환성 변경\n\n- import 경로를 이전 이름에서 새 이름으로 바꿔야 한다. (`abcd123`)');
});

test('a never-published package reads as an empty registry and other registry errors still stop', async t => {
  const { readRegistry } = await import('../scripts/release-services.mjs');
  const bin = mkdtempSync(join(tmpdir(), 'idf-ui-registry-test-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  const npm = code => writeFileSync(join(bin, 'npm'),
    `#!/bin/sh\necho '{"error":{"code":"${code}","summary":"${code} from fake registry"}}'\nexit 1\n`, { mode: 0o755 });
  const PATH = process.env.PATH;
  process.env.PATH = `${bin}:${PATH}`;
  t.after(() => { process.env.PATH = PATH; });
  npm('E404');
  assert.deepEqual(readRegistry('test'), { latest: undefined, versions: [] });
  npm('E403');
  assert.throws(() => readRegistry('test'));
});

test('a racing release update and an existing tag each stop before publishing', async t => {
  const { args, git, local, services, registry, run } = fixture(t);
  const validate = services.validate;
  await assert.rejects(run({services: {...services, validate: (...files) => {
    validate(...files);
    local('push', 'origin', 'HEAD:release');
  }}}), /원격 main 또는 release/);
  assert.equal(git.branches().release, args.sha);
  assert.equal(registry.latest, undefined);
  const other = fixture(t);
  other.git.pushTag(other.args.sha, tagName('0.17.0'));
  await assert.rejects(other.run(), /태그/);
  assert.equal(other.git.branches().release, undefined);
});

test('a second release retry checks the parent tag and refuses a changed tarball', async t => {
  const { git, services, registry, run, change } = fixture(t);
  const initial = await run();
  const sha = change('fix(field): 다음 수정');
  await assert.rejects(run({sha, services:{...services, publish:()=>{throw Error('offline');}}}), /offline/);
  const ready = git.branches().release;
  await assert.rejects(run({sha, git:{...git, tag:()=>undefined}}), /기준 태그/);
  await assert.rejects(run({sha, services:{...services, validate:(_, file)=>writeFileSync(file,'different')}}), /재검증 결과/);
  assert.equal(registry.latest, initial.version);
  const final = await run({sha, run:'456'});
  assert.equal(final.commit, ready);
  assert.equal(final.completedRun, '456');
  assert.match(git.show(git.branches().release,'CHANGELOG.md'), /복구 실행.*runs\/456/);
});

test('only the successful quality run for the pinned main SHA is accepted', async t => {
  const { githubServices } = await import('../scripts/release-services.mjs');
  const api = githubServices('test/repository', 'test');
  const sha = 'a'.repeat(40);
  const latest = { head_sha: sha, event: 'push', head_branch: 'main', conclusion: 'success' };
  let runs = [latest];
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(url.includes('quality.yml/runs?branch=main&head_sha=' + sha));
    return Response.json({workflow_runs:runs});
  });
  await api.quality(sha);
  for (const override of [{head_sha:'b'.repeat(40)}, {event:'pull_request'}, {head_branch:'dev'}, {conclusion:null}]) {
    runs = [{ ...latest, ...override }];
    await assert.rejects(api.quality(sha), /품질 검사/);
  }
  runs = [{ ...latest, conclusion:'failure' }, latest];
  await assert.rejects(api.quality(sha), /품질 검사/);
});

test('release notes count only commits that change the published package', () => {
  const commit = (sha, subject, paths) => ({ sha, subject, body: '', paths });
  assert.equal(releaseNotes([
    commit('a000001', 'docs(commit): 커밋 작성 기준', ['docs/development/commit-messages.md']),
    commit('a000002', 'test(site): 검사 안정화', ['site/badge.spec.cjs', 'tests/browser.spec.js']),
    commit('a000003', 'test(react): 단위 검사 보강', [`${packagePath}/tests/a.test.mjs`]),
    commit('a000004', 'feat(react): 스킬 포함', ['.agents/skills/ds-use', `${packagePath}/skills/ds-use/SKILL.md`]),
    commit('a000005', 'fix(react): 검사와 함께 수정', [`${packagePath}/tests/b.test.mjs`, `${packagePath}/src/b.tsx`]),
    commit('a000006', 'refactor(react)!: 빈 커밋', []),
    commit('a000007', 'docs(react): 전환 안내', [`${packagePath}/README.md`]),
    commit('a000008', 'feat(native): 다른 패키지', [`${packagePath}-native/index.ts`]),
  ]), '### 추가\n\n- 스킬 포함 (`a000004`)\n\n### 수정\n\n- 검사와 함께 수정 (`a000005`)\n\n### 문서\n\n- 전환 안내 (`a000007`)');
});

test('the minimum bump follows the package commits and a lower request fails', () => {
  const commit = (subject, body = '', paths = [`${packagePath}/src/index.ts`]) => ({ sha: 'abcd123', subject, body, paths });
  const fix = commit('fix(react): 수정'), docs = commit('docs(react): 안내');
  const feat = commit('feat(react): 기능'), breaking = commit('refactor(react)!: 이름 변경');
  const footer = commit('fix(react): 수정', 'BREAKING CHANGE: 속성을 바꿔야 한다');
  assert.equal(requiredBump([fix, docs], '0.17.1').bump, 'patch');
  assert.equal(requiredBump([fix, feat], '0.17.1').bump, 'minor');
  assert.equal(requiredBump([commit('feat(site): 문서 기능', '', ['site/shell.tsx']), fix], '0.17.1').bump, 'patch');
  assert.equal(requiredBump([breaking], '0.17.1').bump, 'minor');
  assert.equal(requiredBump([footer], '1.2.3').bump, 'major');
  assert.equal(chooseBump('auto', [fix], '0.17.1'), 'patch');
  assert.equal(chooseBump('auto', [feat, fix], '0.17.1'), 'minor');
  assert.equal(chooseBump('auto', [breaking], '1.2.3'), 'major');
  assert.equal(chooseBump('major', [feat], '0.17.1'), 'major');
  assert.equal(chooseBump('minor', [breaking], '0.17.1'), 'minor');
  assert.throws(() => chooseBump('patch', [feat], '0.17.1'), /기능 추가 커밋이 있어 `minor` 이상으로 게시해야 합니다. 선택한 버전 유형은 `patch`/);
  assert.throws(() => chooseBump('minor', [footer], '1.2.3'), /호환성 변경 커밋이 있어 `major` 이상/);
  assert.throws(() => chooseBump('bogus', [fix], '0.17.1'), /유형/);
});

test('a lower bump or no package change stops before quality, validation or any push', async t => {
  const { run, change, events, git, registry, args } = fixture(t);
  const sha = change('feat(react): 새 기능');
  await assert.rejects(run({ sha, bump: 'patch' }), /기능 추가 커밋이 있어 `minor` 이상/);
  assert.deepEqual(events, []);
  assert.equal(git.branches().release, undefined);
  const logs = [];
  const state = await run({ sha, bump: 'auto', log: message => logs.push(message) });
  assert.equal(state.version, '0.17.0');
  assert.equal(state.bump, 'minor');
  assert.match(logs[0], /0\.16\.0 → 0\.17\.0.*`minor` 자동 선택/);
  assert.match(git.show(state.commit, 'CHANGELOG.md'), /### 추가\n\n- 이전 메모\n- 새 기능[\s\S]*### 수정\n\n- 새 입력/);
  const count = events.length;
  change('docs(commit): 커밋 작성 기준', '', 'docs/development/commit-messages.md');
  const next = change('test(react): 단위 검사 보강', '', `${packagePath}/tests/a.test.mjs`);
  await assert.rejects(run({ sha: next, bump: 'auto' }), /새로 게시할 변경/);
  assert.equal(events.length, count);
  assert.equal(registry.latest, '0.17.0');
  assert.notEqual(args.sha, next);
});

test('GitHub API retries network errors, 5xx and rate limits but not other client errors', async t => {
  const { githubServices } = await import('../scripts/release-services.mjs');
  const waits = [], logs = [];
  const api = githubServices('test/repository', 'test', { wait: async ms => waits.push(ms), log: message => logs.push(message) });
  const sha = 'a'.repeat(40);
  const runs = { workflow_runs: [{ head_sha: sha, event: 'push', head_branch: 'main', conclusion: 'success' }] };
  const network = () => {
    throw new TypeError('fetch failed', { cause: Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' }) });
  };
  const status = (code, headers) => () => new Response(null, { status: code, headers });
  let replies = [network, status(502), status(429, { 'retry-after': '3' }), () => Response.json(runs)];
  const fetch = t.mock.method(globalThis, 'fetch', async () => replies.shift()());
  await api.quality(sha);
  assert.equal(fetch.mock.callCount(), 4);
  assert.deepEqual(waits, [2000, 4000, 3000]);
  assert.match(logs[0], /GitHub API 요청 실패 — actions\/workflows\/quality\.yml.*fetch failed \(UND_ERR_SOCKET: other side closed\).*2초 후/);
  assert.match(logs[1], /GitHub API 502/);
  replies = [status(403, { 'retry-after': '1' }), () => Response.json(runs)];
  await api.quality(sha);
  assert.equal(waits.at(-1), 1000);
  for (const code of [401, 403, 404, 422]) {
    const calls = fetch.mock.callCount();
    replies = [status(code), () => Response.json(runs)];
    await assert.rejects(api.quality(sha), new RegExp(`GitHub API ${code}`));
    assert.equal(fetch.mock.callCount(), calls + 1, `${code} is not retried`);
  }
  const calls = fetch.mock.callCount();
  replies = [network, network, network, network];
  await assert.rejects(api.release('idf-ui-react-v1.0.0'), error =>
    /fetch failed \(UND_ERR_SOCKET: other side closed\)/.test(error.message) && error.cause.message === 'fetch failed');
  assert.equal(fetch.mock.callCount(), calls + 4);
});

test('a lost release response is looked up before creating it again', async t => {
  const { githubServices } = await import('../scripts/release-services.mjs');
  const api = githubServices('test/repository', 'test', { wait: async () => {}, log: () => {} });
  let created, posts = 0, failure;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (init.method === 'GET') {
      assert.ok(url.endsWith('/releases/tags/idf-ui-react-v1.0.0'));
      return created ? Response.json(created) : new Response(null, { status: 404 });
    }
    posts++;
    const reply = failure(JSON.parse(init.body));
    if (reply.status === 201) created = { tag_name: 'idf-ui-react-v1.0.0', body: 'notes' };
    return reply;
  });
  // The first request created the release but its response was lost.
  failure = () => {
    failure = () => assert.fail('the release must not be created twice');
    created = { tag_name: 'idf-ui-react-v1.0.0', body: 'notes' };
    throw new TypeError('fetch failed');
  };
  assert.deepEqual(await api.createRelease('idf-ui-react-v1.0.0', 'notes'), created);
  assert.equal(posts, 1);
  // A 5xx before creation sends the request again; a validation error is final.
  created = undefined;
  posts = 0;
  failure = body => {
    failure = next => Response.json(next, { status: 201 });
    assert.equal(body.tag_name, 'idf-ui-react-v1.0.0');
    return new Response(null, { status: 502 });
  };
  assert.equal((await api.createRelease('idf-ui-react-v1.0.0', 'notes')).tag_name, 'idf-ui-react-v1.0.0');
  assert.equal(posts, 2);
  created = undefined;
  posts = 0;
  failure = () => new Response(null, { status: 422 });
  await assert.rejects(api.createRelease('idf-ui-react-v1.0.0', 'notes'), /GitHub API 422/);
  assert.equal(posts, 1);
});
