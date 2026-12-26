import { createHash } from 'node:crypto';
import { appendFileSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseGit, isSha } from './release-git.mjs';
import { githubServices } from './release-services.mjs';
import {
  baseline, changelogFor, chooseBump, nextVersion, packageUrl, prepareFiles, publishedNotes, requireThat, tagName,
} from './release-plan.mjs';

const checksum = archive => 'sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64');
const delay = () => new Promise(resolve => setTimeout(resolve, 5000));

function confirmed(registry, state) {
  requireThat(registry.latest === state.version && registry.integrity === state.integrity,
    '레지스트리 버전 또는 검증한 패키지의 SHA-512가 다릅니다.');
}

function checkBranches(git, main, release) {
  const refs = git.branches();
  requireThat(refs.main === main && refs.release === release, '검증 중 원격 main 또는 release가 변경되었습니다.');
}

// Until the first release the new name has no registry entry, so the baseline published under the previous name is current.
const latestOf = (registry, first) => registry.versions.length ? registry.latest : first.version;

function ensureAvailable(registry, previous, version, first) {
  requireThat(latestOf(registry, first) === previous && !registry.versions.includes(version),
    '기준 버전이 달라졌거나 같은 버전이 이미 게시되었습니다.');
}

// Without new notes the pending candidate is validated again as it is.
function prepare(git, services, temp, oldTip, state, notes) {
  const resume = !notes;
  const archive = join(temp, 'idf-ui-react.tgz');
  const folder = join(temp, 'candidate');
  const { source, version } = state;
  const commit = git.worktree(folder, resume ? oldTip : source, () => {
    if (!resume) prepareFiles(folder, version, notes);
    services.validate(folder, archive);
    const integrity = checksum(archive);
    if (resume) {
      requireThat(state.integrity === integrity, '재검증 결과가 최초 패키지와 다릅니다.');
      return oldTip;
    }
    state.integrity = integrity;
    return git.commit(folder, oldTip ? [oldTip, source] : [source], state,
      `chore(release): ${version} 게시를 준비한다\n\n검증한 소스와 패키지를 고정한다.\n\n- 원본 ${source.slice(0, 7)}의 변경과 버전을 기록한다`);
  });
  return { archive, commit };
}

export function releaseCheckSource(git, sha, tip) {
  const state = tip && git.readState(tip);
  if (state?.status !== 'ready') return sha;
  git.ancestor(state.source, sha);
  return state.source;
}

export async function runRelease({ git, services, repo, sha, checkedSha, ref, bump, run, first = baseline, log = console.log, wait = delay, summary = {} }) {
  requireThat(ref === 'refs/heads/main' && isSha(sha), 'main에서만 실행할 수 있습니다.');
  requireThat(['auto', 'major', 'minor', 'patch'].includes(bump), '버전 유형을 선택하세요.');
  const url = `https://github.com/${repo}`;
  const { main, release: tip } = git.branches();
  const old = tip && git.readState(tip);
  const resume = old?.status === 'ready';
  const current = services.registry();
  let state, notes;
  if (resume) {
    // A new dispatch may point at a newer main. Never substitute it for a pending source.
    state = old;
    git.ancestor(state.base, state.source);
    git.ancestor(state.source, main);
    if (latestOf(current, first) === state.previous) {
      const parent = git.priorRelease(tip);
      if (parent) {
        const previous = git.readState(parent);
        confirmed(current, previous);
        requireThat(previous.source === state.base && git.tag(tagName(previous.version)) === previous.commit,
          '복구 기준 태그와 기존 게시 기록이 다릅니다.');
      } else {
        requireThat(!current.versions.length && first.source === state.base && first.version === state.previous,
          '복구 기준과 최초 게시 버전이 다릅니다.');
      }
    }
    log(`이전 작업 복구 · 원래 선택한 \`${state.bump}\`와 커밋을 유지합니다.`);
  } else {
    requireThat(main === sha, '실행 이후 main이 변경되었습니다. 최신 main에서 다시 실행하세요.');
    const previous = old ?? first;
    if (old) {
      confirmed(current, old);
      requireThat(git.tag(tagName(old.version)) === old.commit, '직전 패키지 태그와 게시 커밋이 다릅니다.');
    } else {
      requireThat(!current.versions.length, '새 패키지 이름으로 이미 게시된 버전이 있어 최초 게시 기준을 사용할 수 없습니다.');
    }
    git.ancestor(previous.source, sha);
    requireThat(previous.source !== sha, '새로 게시할 변경이 없습니다.');
    // Check the bump and the notes before quality, validation or any push.
    const commits = git.commits(previous.source, sha);
    const chosen = chooseBump(bump, commits, previous.version);
    const version = nextVersion(previous.version, chosen);
    notes = changelogFor(git.show(tip ?? sha, 'CHANGELOG.md'), commits, previous.version, version, !tip);
    state = { status: 'ready', version, bump: chosen, previous: previous.version, base: previous.source, source: sha, run };
  }
  const { version, previous, source } = state;
  requireThat(checkedSha === source, '전체 브라우저 검사 커밋과 게시 원본이 다릅니다.');
  requireThat(version === nextVersion(previous, state.bump), '준비된 버전이 올바르지 않습니다.');
  // A resumed release may have a different source and version from this dispatch.
  Object.assign(summary, { version, previous, source });
  const tag = tagName(version);
  const picked = resume || bump !== 'auto' ? '' : ' 자동 선택';
  log(`[${previous} → ${version}](${packageUrl}) · \`${state.bump}\`${picked} · [원본 main](${url}/commit/${source})`);
  const temp = mkdtempSync(join(tmpdir(), 'idf-ui-release-'));
  let published = current.latest === version;
  let sent = false;
  try {
    let commit = tip;
    let receipt = current;
    if (!published) {
      ensureAvailable(current, previous, version, first);
      requireThat(!git.tag(tag) && !await services.release(tag), '버전 태그나 GitHub Release가 이미 존재합니다.');
      await services.quality(source);
      log('원본 커밋의 품질 검사 통과');
      const candidate = prepare(git, services, temp, tip, state, notes);
      commit = candidate.commit;
      const verified = git.readState(commit);
      requireThat(verified.status === 'ready' && verified.integrity === state.integrity, '게시 후보 검증 실패');
      log('버전·변경 이력, 격리 빌드와 React 18·19 앱 설치 검증 통과');
      ensureAvailable(services.registry(), previous, version, first);
      checkBranches(git, main, tip);
      requireThat(!git.tag(tag), '검증 중 태그가 생성되었습니다.');
      if (!resume) git.pushRelease(commit);
      log(`[게시 커밋](${url}/commit/${commit}) 준비 완료`);
      checkBranches(git, main, commit);
      requireThat(checksum(candidate.archive) === state.integrity, '검증 후 게시 파일이 변경되었습니다.');
      summary.stage = 'requested';
      services.publish(candidate.archive);
      sent = true;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (attempt) await wait();
        receipt = services.registry();
        if (receipt.latest === version) break;
      }
    }
    confirmed(receipt, state);
    published = true;
    summary.stage = 'confirmed';
    log('GitHub Packages 게시 버전과 SHA-512 확인 완료');
    const complete = { ...state, status: 'published', commit, publishedAt: receipt.publishedAt, completedRun: run };
    const { body, changelog } = publishedNotes(git.show(commit, 'CHANGELOG.md'), complete, url);
    summary.changes = body.split('\n').filter(line => line.startsWith('- ')).slice(0, 5)
      .map(line => line.slice(2, 202));
    const target = git.tag(tag);
    requireThat(!target || target === commit, '동일 태그가 다른 커밋에 있습니다.');
    if (!target) git.pushTag(commit, tag);
    const release = await services.release(tag) ?? await services.createRelease(tag, body);
    requireThat(release.tag_name === tag && !release.draft && !release.prerelease
      && release.body?.replaceAll('\r\n', '\n').trim() === body, 'GitHub Release의 버전이나 변경 이력이 다릅니다.');
    log(`[태그와 GitHub Release 확인](${url}/releases/tag/${tag})`);
    const folder = join(temp, 'receipt');
    const final = git.worktree(folder, commit, () => {
      const recorded = run === state.run ? changelog : changelog.replace(
        `/actions/runs/${state.run})`, `/actions/runs/${state.run}) · [복구 실행](${url}/actions/runs/${run})`);
      writeFileSync(join(folder, 'CHANGELOG.md'), recorded);
      return git.commit(folder, [commit], complete,
        `docs(release): ${version} 게시 결과를 기록한다\n\n실제 패키지 게시일을 남긴다.\n\n- 게시 커밋과 실행 링크를 연결한다`);
    });
    requireThat(git.branches().release === commit, '게시 후 release가 변경되었습니다.');
    git.pushRelease(final);
    log(`[게시 기록](${url}/commit/${final}) 저장 완료 · 문서 사이트 배포는 별도 Pages 실행에서 확인하세요.`);
    return complete;
  } catch (error) {
    if (published) log('패키지 게시 후 기록 단계 실패 · 같은 워크플로를 다시 실행하면 미완료 기록을 복구합니다.');
    else if (sent) log('게시 요청 후 레지스트리 확인 실패 · 다시 실행하여 게시 여부를 확인하세요.');
    else log('준비 또는 게시 실패 · 다시 실행하면 release의 준비 커밋과 레지스트리를 먼저 확인합니다.');
    throw error;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function main() {
  const { GITHUB_REPOSITORY: repo, GITHUB_REF: ref, GITHUB_SHA: sha, GITHUB_RUN_ID: run, GITHUB_TOKEN: token } = process.env;
  requireThat(process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    && repo === 'idenflu/idenflu-ui' && token, '공식 저장소의 수동 실행만 허용합니다.');
  // No publication credentials in package install/build/test subprocesses.
  const pushToken = process.env.RELEASE_PUSH_TOKEN || token;
  delete process.env.RELEASE_PUSH_TOKEN;
  delete process.env.GITHUB_TOKEN;
  delete process.env.NODE_AUTH_TOKEN;
  const log = message => {
    console.log(message);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${message}\n`);
  };
  const summary = {};
  try {
    await runRelease({ git: releaseGit(process.cwd(), pushToken), services: githubServices(repo, token),
      repo, ref, run, sha, checkedSha: process.env.RELEASE_CHECKED_SHA, bump: process.env.RELEASE_BUMP, log, summary });
  } finally {
    // Keep notification metadata separate from the release receipt and any error output.
    if (process.env.GITHUB_OUTPUT) {
      try {
        appendFileSync(process.env.GITHUB_OUTPUT, `summary=${JSON.stringify(summary)}\n`);
      } catch {
        console.warn('::warning::패키지 게시 알림에 사용할 요약을 저장하지 못했습니다.');
      }
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n작업 중단 · 실패 단계의 로그를 확인하세요.\n');
    process.exitCode = 1;
  });
}
