// Release review report: compares the built candidate with the previous release tag.
// It reads Git and builds the tagged source in a disposable worktree; it never
// changes versions, branches, tags or packages.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, lstatSync, mkdtempSync, realpathSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isSha, releaseGit } from './release-git.mjs';
import { packageChanges, packagePath, requireThat, requiredBump, stateFile, tagName } from './release-plan.mjs';
import { compareSnapshots, snapshotPackage } from './release-compat-analysis.mjs';
import { targetEvidence } from './release-compat-targets.mjs';
import { annotation, compareDeclarations, formatFailure, formatReport } from './release-compat-report.mjs';

const tagPrefix = tagName('');
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const short = sha => sha.slice(0, 7);
const outputOf = error => `${error.stdout ?? ''}${error.stderr ?? ''}`.trim() || error.message;

/** The highest released version among tag names, compared as numbers so 0.10.0 follows 0.9.0. */
export function latestReleaseTag(names) {
  const [latest] = names
    .filter(name => name.startsWith(tagPrefix) && versionPattern.test(name.slice(tagPrefix.length)))
    .map(name => ({ name, parts: name.slice(tagPrefix.length).split('.').map(Number) }))
    .sort((left, right) => right.parts[0] - left.parts[0] || right.parts[1] - left.parts[1] || right.parts[2] - left.parts[2]);
  return latest?.name;
}

function gitIn(root) {
  return (...args) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** The tag, its release commit and the main commit it was prepared from. Any gap stops the comparison. */
function resolveBaseline(git, requested) {
  let tag = requested;
  if (tag && versionPattern.test(tag)) tag = tagName(tag);
  tag ??= latestReleaseTag(git('tag', '--list', `${tagPrefix}*`).split('\n').filter(Boolean));
  requireThat(tag, `기준 태그(${tagPrefix}X.Y.Z)를 찾을 수 없습니다. 태그를 가져왔는지 확인하세요 (actions/checkout의 fetch-depth: 0과 fetch-tags: true).`);
  let commit = '';
  try {
    commit = git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}^{commit}`);
  } catch {
    // Reported below with the tag name.
  }
  requireThat(isSha(commit), `기준 태그 ${tag}를 조회할 수 없습니다. 태그 이름과 원격 태그를 가져왔는지 확인하세요.`);
  let state;
  try {
    state = JSON.parse(git('show', `${commit}:${stateFile}`));
  } catch (error) {
    throw new Error(`기준 태그 ${tag}의 ${stateFile}을 읽을 수 없습니다. ${outputOf(error)}`);
  }
  const version = tag.slice(tagPrefix.length);
  requireThat(state.version === version && isSha(state.source),
    `기준 태그 ${tag}의 ${stateFile}에 기록한 버전이나 원본 커밋이 올바르지 않습니다.`);
  return { tag, version, commit, source: state.source };
}

/** Breaking changes that the package commits since the baseline source declare, read like the release notes. */
function declaredChanges(root, git, baseline, head) {
  let commits;
  try {
    commits = releaseGit(root).commits(baseline.source, head);
  } catch (error) {
    throw new Error(`기준 원본 ${short(baseline.source)} 이후의 커밋을 읽을 수 없습니다. 전체 기록을 가져왔는지 확인하세요 (fetch-depth: 0). ${outputOf(error)}`);
  }
  const changes = packageChanges(commits);
  let ancestor = true;
  try {
    git('merge-base', '--is-ancestor', baseline.source, head);
  } catch (error) {
    if (error.status !== 1) throw new Error(`기준 원본 ${short(baseline.source)}과 HEAD의 관계를 확인할 수 없습니다. ${outputOf(error)}`);
    ancestor = false;
  }
  return {
    packageCommits: changes.length,
    changes: changes.filter(change => change.category === '호환성 변경'),
    bump: requiredBump(commits, baseline.version),
    ancestor,
  };
}

/** Build a package folder with its own build script, as the release did for that version. */
export function buildPackage(directory) {
  try {
    execFileSync(process.execPath, ['scripts/build.mjs'], {
      cwd: directory, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    throw new Error(`기준 버전을 빌드하지 못했습니다.\n${outputOf(error).split('\n').slice(-20).join('\n')}`);
  }
}

/** Variables that components write at run time, as each version's style check lists them. */
async function runtimeVariables(directory) {
  const file = join(directory, 'scripts/check-styles.mjs');
  if (!existsSync(file)) return [];
  const { undeclaredTokens = [] } = await import(pathToFileURL(file).href);
  return undeclaredTokens.filter(entry => entry.kind === 'runtime');
}

const isLink = path => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};

/**
 * Compare the built candidate (`candidate`, relative to `root`) with the release
 * tag `base`, or the latest release tag. `build` builds the tagged package folder.
 * Returns the items, the declaration check and the summary markdown; throws when
 * the baseline or the candidate cannot be read so a failure never looks like no change.
 */
export async function runCompatibility({ root = process.cwd(), candidate = packagePath, base, head = 'HEAD', build = buildPackage, log = () => {} } = {}) {
  const git = gitIn(root);
  const baseline = resolveBaseline(git, base);
  const headSha = git('rev-parse', '--verify', `${head}^{commit}`);
  const candidateDir = resolve(root, candidate);
  const path = relative(root, candidateDir);
  requireThat(!isAbsolute(candidate) && path && !/^\.\.(?:[\\/]|$)/.test(path),
    '후보 패키지는 저장소 안에 있는 하위 폴더를 지정하세요.');
  requireThat(existsSync(join(candidateDir, 'package.json')) && existsSync(join(candidateDir, 'dist')),
    `후보 패키지의 빌드 결과가 없습니다. 먼저 ${candidate}에서 npm run build를 실행하세요.`);
  const declarations = declaredChanges(root, git, baseline, headSha);
  const notes = declarations.ancestor ? [] : [`기준 원본 ${short(baseline.source)}이 HEAD의 조상이 아닙니다. 기준 이후 게시한 변경이 후보에 없거나 선언 대조 범위가 다를 수 있습니다.`];

  log(`기준 ${baseline.tag}을 임시 작업 폴더에서 빌드합니다.`);
  const temp = realpathSync(mkdtempSync(join(tmpdir(), 'idf-ui-compat-')));
  const worktree = join(temp, 'baseline');
  let before, after;
  try {
    try {
      git('worktree', 'add', '--quiet', '--detach', worktree, baseline.commit);
    } catch (error) {
      throw new Error(`기준 태그 ${baseline.tag}를 임시 작업 폴더로 꺼내지 못했습니다. ${outputOf(error)}`);
    }
    const baseDir = join(worktree, candidate);
    const modules = join(baseDir, 'node_modules');
    try {
      // The tagged source builds with the candidate's installed tools, so a tool upgrade never shows up as a difference.
      if (existsSync(join(candidateDir, 'node_modules')) && !existsSync(modules)) {
        symlinkSync(join(candidateDir, 'node_modules'), modules, process.platform === 'win32' ? 'junction' : 'dir');
      }
      build(baseDir);
      const internal = [...await runtimeVariables(candidateDir), ...await runtimeVariables(baseDir)];
      before = snapshotPackage(baseDir, { internal, root: worktree });
      after = snapshotPackage(candidateDir, { internal, root });
    } finally {
      if (isLink(modules)) unlinkSync(modules);
      try {
        git('worktree', 'remove', '--force', worktree);
      } catch {
        // The outer finally removes this folder. Leave unrelated worktrees alone.
        log(`임시 작업 폴더 등록을 해제하지 못했습니다. git worktree list에서 ${worktree}를 확인하세요.`);
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  const items = compareSnapshots(before, after);
  const verdict = compareDeclarations(declarations.changes, items);
  const report = {
    baseline,
    candidate: { directory: relative(root, candidateDir).split('\\').join('/') || '.', head: headSha, version: after.version },
    items, declarations, verdict, notes, evidence: targetEvidence(before.targets, after.targets),
  };
  return { ...report, markdown: formatReport(report) };
}

async function main() {
  const { GITHUB_ACTIONS: actions, GITHUB_STEP_SUMMARY: summary } = process.env;
  const record = text => summary && appendFileSync(summary, `${text}\n`);
  try {
    const { values } = parseArgs({ options: { base: { type: 'string' }, candidate: { type: 'string' }, head: { type: 'string' } } });
    const result = await runCompatibility({ ...values, log: message => console.error(message) });
    console.log(formatReport({ ...result, limit: Infinity }));
    record(result.markdown);
    if (actions === 'true') {
      console.log(annotation(result.verdict.status === 'undeclared' ? 'warning' : 'notice', '공개 API·스타일 호환성', result.verdict.message));
    }
  } catch (error) {
    console.error(error.message);
    record(formatFailure(error.message));
    if (actions === 'true') console.log(annotation('error', '호환성 비교 실패', error.message));
    process.exitCode = 1;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
