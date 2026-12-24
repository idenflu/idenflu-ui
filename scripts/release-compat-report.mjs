// Turns compatibility items into the release review summary and checks them
// against the breaking changes that commits declare.

const sectionLabels = {
  exports: '패키지 경로', types: '타입·속성', slots: '공개 슬롯', states: '공개 상태',
  behavior: '동작 예제', tokens: 'tokens.json', styles: 'CSS 변수',
};
const groups = [
  { title: '호환성 변경', match: item => item.impact === 'breaking' },
  { title: '검토 필요', match: item => item.impact === 'review' },
  { title: '추가', match: item => item.impact === 'compatible' && item.change === 'added' },
  { title: '호환 변경', match: item => item.impact === 'compatible' && item.change !== 'added' },
];
const short = sha => sha.slice(0, 7);

/**
 * Compare the breaking changes found in the packages with the commits that
 * declare one (`!` or a BREAKING CHANGE footer). The result never stops a
 * release; it tells the reviewer which side to check.
 */
export function compareDeclarations(declared, items) {
  const breaking = items.filter(item => item.impact === 'breaking').length;
  const review = items.filter(item => item.impact === 'review').length;
  const count = declared.length;
  let status, message;
  if (breaking && !count) {
    status = 'undeclared';
    message = `실제 차이에 호환성 변경 ${breaking}건이 있지만 커밋에 \`!\`나 \`BREAKING CHANGE\` 선언이 없습니다. `
      + '의도한 변경이면 게시 전에 선언한 커밋을 추가하고, 아니면 공개 API나 스타일을 되돌립니다.';
  } else if (!breaking && count) {
    status = 'unconfirmed';
    message = `커밋에 호환성 변경 선언 ${count}건이 있지만 공개 API·스타일 차이에서는 호환성 변경을 찾지 못했습니다. `
      + '선언이 동작 변경을 설명하는지 확인합니다.';
  } else if (breaking) {
    status = 'matched';
    message = `선언 ${count}건과 실제 호환성 변경 ${breaking}건이 모두 있습니다. 아래 항목이 선언 문장에 포함되는지 대조합니다.`;
  } else {
    status = 'none';
    message = '비교한 항목에서 호환성 변경이나 커밋 선언을 찾지 못했습니다.';
  }
  if (review) message += ` 검토 필요 ${review}건은 영향을 직접 판단합니다.`;
  return { status, breaking, review, declared: count, message };
}

// Pipes split GitHub table cells even inside code spans unless they are escaped.
const cell = text => String(text).replace(/\r?\n/g, ' ').replaceAll('|', '\\|');
const code = text => `\`${String(text).replaceAll('`', "'")}\``;

function itemCell(item) {
  if (!item.more?.length) return code(item.item);
  const shown = item.more.slice(0, 5).map(code).join(', ');
  return `${code(item.item)} 외 ${item.more.length}개 (${shown}${item.more.length > 5 ? ', …' : ''})`;
}

function countTable(items) {
  const rows = Object.entries(sectionLabels).map(([section, label]) => {
    const own = items.filter(item => item.section === section);
    return `| ${label} | ${groups.map(group => own.filter(group.match).length).join(' | ')} |`;
  });
  return [`| 구분 | ${groups.map(group => group.title).join(' | ')} |`, `| --- |${' ---: |'.repeat(groups.length)}`, ...rows].join('\n');
}

/**
 * Markdown for the Actions summary: the compared versions, counts per section,
 * the declaration check and one table per impact. Long tables stop at `limit`
 * rows and say how many were left out.
 */
export function formatReport({ baseline, candidate, items, declarations, verdict, notes = [], evidence, limit = 100 }) {
  const lines = ['## 공개 API·스타일 호환성', ''];
  lines.push(`기준 ${code(baseline.tag)} (${baseline.version}, 원본 ${code(short(baseline.source))}) → 후보 ${code(candidate.directory)} 빌드 (HEAD ${code(short(candidate.head))})`);
  lines.push('');
  lines.push('기준 태그의 소스를 후보와 같은 개발 도구로 다시 빌드해 같은 방법으로 분석합니다. 이 보고는 버전 결정, 태그와 게시에 영향을 주지 않습니다.');
  lines.push('', countTable(items), '', '### 선언 대조', '', `**판정** · ${verdict.message}`, '');
  const range = `${code(`${short(baseline.source)}..${short(candidate.head)}`)}`;
  lines.push(`- 커밋 선언 (${range}, 패키지 변경 커밋 ${declarations.packageCommits}개): 호환성 변경 ${declarations.changes.length}건 · 커밋으로 정한 최소 버전 유형 ${code(declarations.bump.bump)} (${declarations.bump.reason})`);
  for (const change of declarations.changes) lines.push(`  - ${cell(change.label)} (${code(short(change.sha))})`);
  lines.push(`- 실제 차이: 호환성 변경 ${verdict.breaking}건 · 검토 필요 ${verdict.review}건`);
  for (const note of notes) lines.push(`- 참고: ${note}`);
  if (evidence) {
    lines.push('', '### 공개 슬롯·상태와 동작 예제', '', ...evidence.map(item => '- ' + cell(item)));
    lines.push('', '표와 예제는 확인한 조건만 다룹니다. 미확인 항목과 기본값·키보드·포커스 변경은 대표 예제로 재현하고, 변경마다 선언 커밋과 앱 전환 방법을 연결합니다.');
  }
  if (!items.length) lines.push('', '비교 가능한 항목에서 공개 API·스타일 차이가 없습니다.');
  for (const group of groups) {
    const own = items.filter(group.match);
    if (!own.length) continue;
    lines.push('', `### ${group.title} (${own.length})`, '', '| 구분 | 파일 | 항목 | 내용 |', '| --- | --- | --- | --- |');
    for (const item of own.slice(0, limit)) {
      lines.push(`| ${sectionLabels[item.section]} | ${cell(code(item.file))} | ${cell(itemCell(item))} | ${cell(item.detail)} |`);
    }
    if (own.length > limit) lines.push('', `외 ${own.length - limit}건은 생략했습니다. 전체 목록은 로컬에서 \`node scripts/release-compat.mjs\`로 확인합니다.`);
  }
  return lines.join('\n') + '\n';
}

/** Failure text for the summary, so a missing baseline is never read as "no changes". */
export function formatFailure(message) {
  return `## 공개 API·스타일 호환성\n\n**비교 실패** · ${cell(message)}\n\n이 실행에서는 호환성 차이를 확인하지 못했습니다. 원인을 해결한 뒤 다시 실행합니다.\n`;
}

const escapeData = text => String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const escapeProperty = text => escapeData(text).replaceAll(':', '%3A').replaceAll(',', '%2C');

/** A GitHub Actions workflow command that shows a message on the run page. */
export const annotation = (level, title, message) => `::${level} title=${escapeProperty(title)}::${escapeData(message)}`;
