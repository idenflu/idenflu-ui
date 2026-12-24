// migrate.mjs가 쓰는 순수 함수입니다. TypeScript를 불러오지 않습니다.

export const PACKAGE = '@idenflu/idf-ui-react';

/** 변수 하나를 어떻게 처리할지 정합니다. 대응표에 없는 이름은 앱 소유이므로 null입니다. */
export function decideToken(name, { map, confirm }) {
  if (!Object.hasOwn(map.tokens, name)) return null;
  const { to, mode } = map.tokens[name];
  if (to && (mode === 'auto' || (mode === 'confirm' && (confirm.all || confirm.names.has(name))))) return { to };
  if (to && mode === 'confirm') {
    return { reason: `${name}: 앱이나 다른 라이브러리의 변수일 수 있어 그대로 둡니다. 디자인 시스템 변수라면 --confirm ${name} 로 ${to} 변환을 지정하세요.` };
  }
  return {
    reason: to
      ? `${name}: 사용 맥락을 확인해 직접 바꾸세요(후보: ${to}).`
      : `${name}: 대응하는 공개 변수가 없습니다. 문서의 공개 --ids-* 변수나 classNames로 바꾸세요.`,
  };
}

/** 클래스 선택자나 클래스 문자열에 남은 패키지 내부 클래스를 찾습니다. */
export function internalClassReason(className, { map }) {
  if (/^ids[A-Z]/.test(className)) {
    return className.startsWith('idsTable')
      ? `.${className}: 내부 클래스입니다. Table 컴포넌트를 사용하세요.`
      : `.${className}: 내부 클래스입니다. className, classNames와 문서의 상태 속성으로 바꾸세요.`;
  }
  if (className.startsWith('icon-') && Object.hasOwn(map.icons, className.slice(5))) {
    return `.${className}: 아이콘 클래스가 없어졌습니다. ${map.icons[className.slice(5)]} 컴포넌트를 사용하세요.`;
  }
  return null;
}

export function lineOf(text, offset) {
  let line = 1;
  for (let i = text.indexOf('\n'); i !== -1 && i < offset; i = text.indexOf('\n', i + 1)) line += 1;
  return line;
}

export function applyEdits(text, edits) {
  let result = '', cursor = 0;
  for (const edit of [...edits].sort((a, b) => a.start - b.start || a.end - b.end)) {
    if (edit.start < cursor) throw new Error(`Overlapping edits at line ${lineOf(text, edit.start)}`);
    result += text.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  return result + text.slice(cursor);
}

/** 편집 범위에서 바로 만드는 줄 단위 diff입니다. */
export function formatDiff(text, edits, label) {
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  const hunks = [];
  for (const edit of sorted) {
    const start = text.lastIndexOf('\n', edit.start - 1) + 1;
    const newline = text.indexOf('\n', Math.max(edit.end - 1, edit.start));
    const end = newline === -1 ? text.length : newline;
    const last = hunks.at(-1);
    if (last && start <= last.end + 1) {
      last.end = Math.max(last.end, end);
      last.edits.push(edit);
    } else hunks.push({ start: edit.start === 0 ? 0 : start, end, edits: [edit] });
  }
  const output = [`--- ${label}`, `+++ ${label}`];
  let shift = 0;
  for (const hunk of hunks) {
    const before = text.slice(hunk.start, hunk.end);
    const after = applyEdits(before, hunk.edits.map(e => ({ start: e.start - hunk.start, end: e.end - hunk.start, text: e.text })));
    const oldLines = before.split('\n'), newLines = after.split('\n');
    const line = lineOf(text, hunk.start);
    output.push(`@@ -${line},${oldLines.length} +${line + shift},${newLines.length} @@`);
    output.push(...oldLines.map(l => `-${l.replace(/\r$/, '')}`), ...newLines.map(l => `+${l.replace(/\r$/, '')}`));
    shift += newLines.length - oldLines.length;
  }
  return output.join('\n');
}
