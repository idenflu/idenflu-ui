import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { managed, requireThat, stateFile, versionedFile, versions } from './release-plan.mjs';

const identity = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];
export const isSha = value => /^[0-9a-f]{40}$/.test(value);

export function releaseGit(root, token) {
  const execute = (cwd, args, extra = {}) => execFileSync('git', args, {
    cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...extra,
  });
  const git = (...args) => execute(root, args).trim();
  // Keep the write credential out of the checkout and the package scripts.
  const push = (sha, ref) => {
    const env = { ...process.env };
    if (token) {
      env.GIT_CONFIG_COUNT = '1';
      env.GIT_CONFIG_KEY_0 = 'http.https://github.com/.extraheader';
      env.GIT_CONFIG_VALUE_0 = 'AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + token).toString('base64');
    }
    execute(root, ['push', '--quiet', 'origin', `${sha}:${ref}`], { env });
  };
  const remote = (...names) => {
    const rows = git('ls-remote', '--refs', 'origin', ...names);
    return new Map(rows ? rows.split('\n').map(line => line.split('\t').reverse()) : []);
  };
  const show = (sha, path) => execute(root, ['show', `${sha}:${path}`]);
  const ancestors = sha => git('show', '-s', '--format=%P', sha).split(' ');
  // NUL-separated names keep non-ASCII paths unquoted.
  const changed = sha => execute(root, ['diff-tree', '--root', '--no-commit-id', '--no-renames', '-r', '-z', '--name-only', sha])
    .split('\0').filter(Boolean);
  const unchanged = (sha, source, allowed) => {
    const paths = git('diff', '--no-renames', '--name-only', source, sha).split('\n').filter(Boolean);
    requireThat(paths.every(path => allowed.includes(path)), 'release에 수동 변경이 있습니다. 병합을 중단합니다.');
  };
  return {
    show,
    ancestor(base, head) {
      requireThat(isSha(base) && isSha(head), '잘못된 원본 커밋입니다.');
      git('merge-base', '--is-ancestor', base, head);
    },
    branches() {
      const refs = remote('refs/heads/main', 'refs/heads/release');
      return { main: refs.get('refs/heads/main'), release: refs.get('refs/heads/release') };
    },
    tag: name => remote(`refs/tags/${name}`).get(`refs/tags/${name}`),
    priorRelease: candidate => ancestors(candidate).at(-2),
    pushRelease: sha => push(sha, 'refs/heads/release'),
    pushTag: (sha, tag) => push(sha, `refs/tags/${tag}`),
    commits(base, head) {
      const rows = git('log', '--no-merges', '--reverse', '--format=%H%x00%s%x00%b%x00', `${base}..${head}`);
      if (!rows) return [];
      const fields = rows.split('\0');
      const commits = [];
      for (let i = 0; i + 2 < fields.length; i += 3) {
        const sha = fields[i].trim();
        commits.push({ sha, subject: fields[i + 1], body: fields[i + 2], paths: changed(sha) });
      }
      return commits;
    },
    readState(tip) {
      const state = JSON.parse(show(tip, stateFile));
      const candidate = state.commit ?? tip;
      requireThat(isSha(state.source) && isSha(state.base) && isSha(candidate) && /^sha512-[A-Za-z0-9+/]+=*$/.test(state.integrity)
        && ['ready', 'published'].includes(state.status), '잘못된 release 메타데이터입니다.');
      if (state.status === 'published') {
        requireThat(ancestors(tip).join(' ') === state.commit, '게시 기록과 릴리스 커밋이 다릅니다.');
        unchanged(tip, candidate, ['CHANGELOG.md', stateFile]);
        const pending = JSON.parse(show(candidate, stateFile));
        requireThat(pending.status === 'ready' && ['source', 'base', 'version', 'previous', 'integrity', 'bump', 'run']
          .every(key => pending[key] === state[key]), '게시 버전과 준비 기록이 다릅니다.');
      } else requireThat(!state.commit, '준비 기록에 게시 커밋이 있습니다.');
      requireThat(ancestors(candidate).at(-1) === state.source, '릴리스 커밋의 원본이 다릅니다.');
      unchanged(candidate, state.source, managed);
      for (const path of versions) {
        requireThat(show(candidate, path) === versionedFile(path, show(state.source, path), state.version),
          `${path}에 예상하지 못한 변경이 있습니다.`);
      }
      return state;
    },
    worktree(path, ref, task) {
      git('worktree', 'add', '--quiet', '--detach', path, ref);
      try {
        // Validation and commit creation run in this disposable checkout only.
        return task();
      } finally {
        git('worktree', 'remove', '--force', path);
      }
    },
    commit(folder, parents, state, message) {
      writeFileSync(join(folder, stateFile), JSON.stringify(state, null, 2) + '\n');
      execute(folder, ['add', '--', ...managed]);
      const tree = execute(folder, ['write-tree']).trim();
      const commit = git(...identity, 'commit-tree', tree, ...parents.flatMap(p => ['-p', p]), '-m', message);
      requireThat(readFileSync(join(folder, stateFile), 'utf8') === show(commit, stateFile), '릴리스 메타데이터가 다릅니다.');
      return commit;
    },
  };
}
