import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkReleaseChangelog } from './check-release-changelog.mjs';

export const packagePath = 'packages/react';
export const packageName = '@idenflu/idf-ui-react';
export const baseline = { version: '0.16.0', source: '421ccb7564a55bad983d06bf7acb0dddf39c78cb' };
export const tagName = version => `idf-ui-react-v${version}`;
export const versions = ['package.json', 'package-lock.json', `${packagePath}/package.json`, `${packagePath}/package-lock.json`];
export const stateFile = 'release.json';
export const managed = [...versions, 'CHANGELOG.md', stateFile];

export function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

export function nextVersion(current, bump) {
  const index = ['major', 'minor', 'patch'].indexOf(bump);
  requireThat(index >= 0 && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(current), '잘못된 버전 또는 증가 유형입니다.');
  const parts = current.split('.').map(Number);
  parts[index]++;
  requireThat(parts.every(Number.isSafeInteger), '버전 숫자가 너무 큽니다.');
  return parts.fill(0, index + 1).join('.');
}

export function versionedFile(path, text, version) {
  const file = JSON.parse(text);
  const lock = path.endsWith('package-lock.json');
  if (path.startsWith(packagePath)) requireThat(file.name === packageName, '게시 패키지 이름이 다릅니다.');
  if (lock) {
    requireThat(file.packages?.['']?.version === file.version, `${path} 루트 버전 불일치`);
    file.packages[''].version = version;
  }
  file.version = version;
  return JSON.stringify(file, null, 2) + '\n';
}

export function prepareFiles(folder, version, changelog) {
  for (const file of versions) {
    const path = join(folder, file);
    writeFileSync(path, versionedFile(file, readFileSync(path, 'utf8'), version));
  }
  checkReleaseChangelog(version, changelog);
  writeFileSync(join(folder, 'CHANGELOG.md'), changelog);
}

// These changes already have hand-written entries in the first migration's
// unreleased section, including the grouped icon, field and docs site fixes.
const migrated = new Set(['912b2d4', '708dcb3', 'f23dd19', '392faa9', 'ed83ba3',
  'ed4f4c2', '0f78393', '8b91bff', '69b2d62', '9520f4f', '1557fa9', 'd53d669', '864c2e8']);

export function releaseNotes(commits, memo = '') {
  const groups = new Map(['호환성 변경', '추가', '수정', '문서', '기타'].map(key => [key, []]));
  const seen = new Set();
  let group = '기타';
  for (const line of memo.trim().split('\n')) {
    if (line.startsWith('### ') && groups.has(line.slice(4))) group = line.slice(4);
    else if (line.trim() && !seen.has(line)) {
      groups.get(group).push(line);
      seen.add(line);
    }
  }
  for (const { sha, subject, body } of commits) {
    if (/^(?:chore|docs)\(release\):|^Merge /.test(subject)) continue;
    const [, type, breaking, title] = /^(\w+)(?:\([^)]+\))?(!)?:\s*(.+)$/.exec(subject) ?? [];
    const change = /^BREAKING[ -]CHANGE:\s*(.+)$/m.exec(body)?.[1];
    if (memo && migrated.has(sha.slice(0, 7)) && !change && !breaking) continue;
    const category = breaking || change ? '호환성 변경' : type === 'feat' ? '추가'
      : type === 'fix' ? '수정' : type === 'docs' ? '문서' : '기타';
    const label = change || title || subject;
    if (seen.has('- ' + label)) continue;
    groups.get(category).push(`- ${label} (\`${sha.slice(0, 7)}\`)`);
  }
  return [...groups].filter(([, lines]) => lines.length)
    .map(([name, lines]) => `### ${name}\n\n${lines.join('\n')}`).join('\n\n');
}

export function changelogFor(history, commits, previous, version, first) {
  checkReleaseChangelog(previous, history);
  const index = history.indexOf(`\n## ${previous} `);
  requireThat(index >= 0, '이전 게시 이력을 찾을 수 없습니다.');
  const memo = first ? history.slice(0, index).split(/^## 미배포\s*$/m)[1]?.trim() : '';
  const notes = releaseNotes(commits, memo);
  requireThat(notes, '새로 게시할 변경이 없습니다.');
  return `# 변경 이력\n\n## ${version}\n\n${notes}\n${history.slice(index)}`;
}

export function publishedNotes(changelog, state, url) {
  const date = new Date(Date.parse(state.publishedAt) + 9 * 3600_000).toISOString().slice(0, 10);
  const link = sha => `[\`${sha.slice(0, 7)}\`](${url}/commit/${sha})`;
  const record = `게시일 ${date} (KST) · 원본 main ${link(state.source)} · 게시 커밋 ${link(state.commit)} · [실행 기록](${url}/actions/runs/${state.run})`;
  const heading = `## ${state.version}\n`;
  requireThat(changelog.startsWith('# 변경 이력\n\n' + heading), '릴리스 변경 이력의 버전을 확인하세요.');
  const notes = changelog.split(heading)[1].split('\n## ')[0].trim();
  return {
    body: `${record}\n\n${notes}`,
    changelog: changelog.replace(heading, () => `## ${state.version} — ${date}\n\n${record}\n`),
  };
}
