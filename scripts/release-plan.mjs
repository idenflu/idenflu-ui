import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkReleaseChangelog } from './check-release-changelog.mjs';

export const packagePath = 'packages/react';
export const packageName = '@idenflu/idf-ui-react';
export const packageUrl = 'https://github.com/orgs/idenflu/packages/npm/package/idf-ui-react';
// The last version before the rename, published as @idenflu/mono-react from idenflu/idenflu-design-system-studio.
// The first release here continues from it while the new name has nothing in the registry yet.
export const baseline = { version: '0.16.1', source: '5805713f737394dd259881d8b42775cd84e4e506' };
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

// Package tests are not published, so commits that only change them stay out of the release.
export const affectsPackage = paths => paths.some(path => path.startsWith(`${packagePath}/`)
  && !path.startsWith(`${packagePath}/tests/`));

// Release notes and the minimum bump read the same commits that reach package consumers.
export function packageChanges(commits) {
  const changes = [];
  for (const { sha, subject, body, paths } of commits) {
    if (/^(?:chore|docs)\(release\):|^Merge /.test(subject) || !affectsPackage(paths)) continue;
    const [, type, breaking, title] = /^(\w+)(?:\([^)]+\))?(!)?:\s*(.+)$/.exec(subject) ?? [];
    // A wrapped footer continues until a blank line or the next trailer such as Co-Authored-By.
    const change = /^BREAKING[ -]CHANGE:[ \t]*(.+(?:\n(?![\w-]+:[ \t]).+)*)/m.exec(body)?.[1].split('\n').map(line => line.trim()).join(' ');
    const category = breaking || change ? '호환성 변경' : type === 'feat' ? '추가'
      : type === 'fix' ? '수정' : type === 'docs' ? '문서' : '기타';
    changes.push({ sha, category, label: change || title || subject });
  }
  return changes;
}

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
  for (const { sha, category, label } of packageChanges(commits)) {
    if (seen.has('- ' + label)) continue;
    groups.get(category).push(`- ${label} (\`${sha.slice(0, 7)}\`)`);
  }
  return [...groups].filter(([, lines]) => lines.length)
    .map(([name, lines]) => `### ${name}\n\n${lines.join('\n')}`).join('\n\n');
}

const bumps = ['patch', 'minor', 'major'];

// A breaking change raises the minor version while the package is still 0.x.
export function requiredBump(commits, version) {
  const categories = new Set(packageChanges(commits).map(change => change.category));
  if (categories.has('호환성 변경')) return { bump: version.startsWith('0.') ? 'minor' : 'major', reason: '호환성 변경' };
  if (categories.has('추가')) return { bump: 'minor', reason: '기능 추가' };
  return { bump: 'patch', reason: '수정·기타 변경' };
}

export function chooseBump(requested, commits, version) {
  requireThat(requested === 'auto' || bumps.includes(requested), '버전 유형을 선택하세요.');
  const { bump, reason } = requiredBump(commits, version);
  if (requested === 'auto') return bump;
  requireThat(bumps.indexOf(requested) >= bumps.indexOf(bump),
    `${reason} 커밋이 있어 \`${bump}\` 이상으로 게시해야 합니다. 선택한 버전 유형은 \`${requested}\`입니다.`);
  return requested;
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
