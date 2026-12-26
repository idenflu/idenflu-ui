import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { packageName, packageUrl, tagName } from './release-plan.mjs';

const repo = 'https://github.com/idenflu/idenflu-ui';
const site = 'https://idenflu.github.io/idenflu-ui/';
const isSha = value => /^[a-f0-9]{40}$/.test(value);
const button = (text, url) => ({ text, onClick: { openLink: { url } } });
const success = { icon: '✅', color: '#188038', label: '성공' };
const failure = label => ({ icon: '❌', color: '#d93025', label });
const warning = label => ({ icon: '⚠️', color: '#b06000', label });
const commitLink = sha => `<a href="${repo}/commit/${sha}">${sha.slice(0, 7)}</a>`;

function escape(value, limit = 120) {
  const chars = Array.from(value);
  const short = chars.length > limit ? chars.slice(0, limit - 1).join('') + '…' : value;
  return short.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

// workflow_run carries no push range. Read the history at the selected Pages source.
export function history(sha) {
  if (!isSha(sha)) return [];
  try {
    return execFileSync('git', ['log', '-5', '--format=%H%x00%an%x00%s', sha],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .trimEnd().split('\n').map(line => line.split('\0'));
  } catch {
    return [];
  }
}

function quality(env) {
  const failed = [];
  if (env.VERIFY_RESULT === 'failure') failed.push('코드·동작 검사 (verify)');
  if (env.VISUAL_RESULT === 'failure') failed.push('화면 비교 (visual)');
  if (!failed.length) return;
  return {
    title: '품질 검사', topLabel: '검사 상태', status: failure('실패 · GitHub Pages 배포 중단'),
    source: env.GITHUB_SHA, detail: failed.join(', '),
    widgets: [], links: [],
  };
}

function pages(env, log) {
  const failed = [
    ['배포 대상 확인', env.SOURCE_RESULT], ['문서 빌드', env.BUILD_RESULT], ['Pages 배포', env.DEPLOY_RESULT],
  ].find(([, result]) => result === 'failure');
  if (!failed && env.DEPLOY_RESULT !== 'success') return;
  const sha = env.DEPLOY_SHA;
  const links = [button('문서 열기', site)];
  const commits = isSha(sha) ? log(sha) : [];
  if (isSha(sha)) links.push(button('커밋 이력', `${repo}/commits/${sha}`));
  return {
    title: 'GitHub Pages 배포', topLabel: '배포 상태', status: failed ? failure(`${failed[0]} 실패`) : success,
    detail: isSha(sha) ? sha.slice(0, 7) : undefined,
    header: commits.length ? `배포 기준 최근 커밋 · ${commits.length}개` : undefined,
    widgets: commits.map(([id, author, subject], index) => ({
      decoratedText: {
        text: `커밋 ${index + 1} · ${commitLink(id)} · ${escape(author, 60)}`,
        bottomLabel: escape(subject),
        wrapText: true,
      },
    })),
    links,
  };
}

function react(env) {
  if (!['success', 'failure'].includes(env.PUBLISH_RESULT)) return;
  const published = env.PUBLISH_RESULT === 'success';
  const { version, previous, source, stage, changes = [] } = JSON.parse(env.RELEASE_SUMMARY || '{}');
  const links = [button('패키지 열기', packageUrl)];
  let status = published ? success : failure('실패');
  if (!published && stage === 'confirmed') status = warning('게시 완료 · 후속 기록 실패');
  if (!published && stage === 'requested') status = warning('게시 결과 미확인');
  const detail = version ? `${packageName} · ${previous} → ${version}` : packageName;
  if (published && version) links.push(button('전체 변경 이력', `${repo}/releases/tag/${tagName(version)}`));
  return {
    title: 'React 패키지 게시', topLabel: '게시 상태', status, detail, source,
    header: changes.length ? '주요 변경' : undefined,
    widgets: changes.map(line => ({ decoratedText: { text: '• ' + escape(line), wrapText: true } })),
    links,
  };
}

const builders = { quality, pages, react };

export function message(kind, env, log = history) {
  if (!Object.hasOwn(builders, kind)) return;
  const card = builders[kind](env, log);
  if (!card) return;
  const { title, status, detail, source, header, widgets, links } = card;
  const heading = `${status.icon} Idenflu UI · ${title}`;
  const subtitle = `idenflu/idenflu-ui · main · 실행 #${env.GITHUB_RUN_NUMBER}`;
  const result = {
    topLabel: card.topLabel,
    text: `<font color="${status.color}"><b>${status.label}</b></font>`,
    wrapText: true,
  };
  if (isSha(source)) result.text += ` · 원본 main ${commitLink(source)}`;
  if (detail && (kind === 'react' || !widgets.length)) result.bottomLabel = escape(detail);
  links.push(button('실행 로그', `${repo}/actions/runs/${env.GITHUB_RUN_ID}`));
  return {
    fallbackText: [heading, status.label, detail].filter(Boolean).join(' · '),
    cardsV2: [{
      cardId: `${kind}-${env.GITHUB_RUN_ID}`,
      card: {
        header: { title: heading, subtitle },
        sectionDividerStyle: 'SOLID_DIVIDER',
        sections: [
          { widgets: [{ decoratedText: result }] },
          { header, widgets: [...widgets, { buttonList: { buttons: links } }] },
        ],
      },
    }],
  };
}

export async function notify(kind, env, send = fetch, wait = sleep) {
  if (!env.GOOGLE_CHAT_WEBHOOK_URL) return;
  const payload = message(kind, env);
  if (!payload) return;
  const url = new URL(env.GOOGLE_CHAT_WEBHOOK_URL);
  if (url.origin !== 'https://chat.googleapis.com' || !/^\/v1\/spaces\/[^/]+\/messages$/.test(url.pathname)
      || !url.searchParams.get('key') || !url.searchParams.get('token')) {
    throw new Error('Google Chat 웹훅 주소를 확인하세요.');
  }

  const body = JSON.stringify(payload);
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await wait(1000 * 2 ** (attempt - 1));
    const response = await send(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body,
    }).catch(() => null);
    if (response?.ok) return true;
    if (response && response.status !== 429 && response.status < 500) break;
  }
  throw new Error('Google Chat 전송 실패');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  notify(process.argv[2], process.env).then(sent => {
    if (!process.env.GOOGLE_CHAT_WEBHOOK_URL) {
      console.warn('::warning::GOOGLE_CHAT_WEBHOOK_URL이 없어 Google Chat 알림을 건너뛰었습니다.');
      return;
    }
    console.log(sent ? 'Google Chat 알림 전송 완료' : 'Google Chat 알림을 건너뛰었습니다.');
  }).catch(() => {
    // Network errors can include the secret URL. Never print the exception or response.
    console.warn('::warning::Google Chat 알림을 보내지 못했습니다. 웹훅 설정과 연결을 확인하세요.');
    process.exitCode = 1;
  });
}
