// 일반 CSS를 토큰 단위로 읽어 사용자 정의 속성과 내부 클래스 선택자를 찾습니다.
// 값을 다시 출력하지 않고 바뀌는 이름의 범위만 편집하므로 주석과 서식이 그대로 남습니다.
import { decideToken, internalClassReason, lineOf } from './migrate-shared.mjs';

const identChar = /[-_a-zA-Z0-9]|[^\x00-\x7f]/;
const closers = { '{': '}', '(': ')', '[': ']' };

function tokenize(css) {
  const tokens = [];
  const fail = (message, at) => { throw new Error(`CSS 구문 오류 ${lineOf(css, at)}번째 줄: ${message}`); };
  let i = 0;
  while (i < css.length) {
    const start = i, char = css[i];
    if (char === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) fail('닫히지 않은 주석', start);
      i = end + 2;
      tokens.push({ type: 'space', start, end: i });
    } else if (char === '"' || char === "'") {
      for (i += 1; i < css.length && css[i] !== char; i += 1) {
        if (css[i] === '\\') i += 1;
        else if (css[i] === '\n') fail('닫히지 않은 문자열', start);
      }
      if (i >= css.length) fail('닫히지 않은 문자열', start);
      i += 1;
      tokens.push({ type: 'string', start, end: i });
    } else if (/\s/.test(char)) {
      while (i < css.length && /\s/.test(css[i])) i += 1;
      tokens.push({ type: 'space', start, end: i });
    } else if (identChar.test(char) || char === '\\') {
      while (i < css.length && (identChar.test(css[i]) || css[i] === '\\')) i += css[i] === '\\' ? 2 : 1;
      const value = css.slice(start, i);
      tokens.push({ type: 'ident', value, start, end: i });
      // 따옴표 없는 url()의 내용은 CSS 토큰이 아니므로 통째로 건너뜁니다.
      if (value.toLowerCase() === 'url' && css[i] === '(' && !/^\(\s*["']/.test(css.slice(i, i + 40))) {
        const end = css.indexOf(')', i);
        if (end === -1) fail('닫히지 않은 url()', start);
        i = end + 1;
        tokens.push({ type: 'string', start: start + 3, end: i });
      }
    } else {
      i += 1;
      tokens.push({ type: 'punct', value: char, start, end: i });
    }
  }
  return tokens;
}

export function migrateCss(css, options) {
  const tokens = tokenize(css).filter(token => token.type !== 'space');
  const edits = [], findings = [], stack = [];
  const fail = (message, at) => { throw new Error(`CSS 구문 오류 ${lineOf(css, at)}번째 줄: ${message}`); };
  const report = (token, reason) => findings.push({ line: lineOf(css, token.start), kind: 'manual', reason });
  // 선택자인지 선언인지는 다음에 '{'와 ';' 중 무엇이 먼저 나오는지로 구분합니다.
  const startsRule = index => {
    for (let depth = 0, i = index; i < tokens.length; i += 1) {
      const value = tokens[i].type === 'punct' ? tokens[i].value : '';
      if (value === '(' || value === '[') depth += 1;
      else if (value === ')' || value === ']') depth -= 1;
      else if (!depth && value === '{') return true;
      else if (!depth && (value === ';' || value === '}')) return false;
    }
    return false;
  };
  let statementStart = true, inSelector = false;
  tokens.forEach((token, index) => {
    const previous = tokens[index - 1], next = tokens[index + 1];
    if (statementStart) {
      inSelector = startsRule(index);
      statementStart = false;
    }
    if (token.type === 'punct') {
      if (closers[token.value]) stack.push(token);
      else if (Object.values(closers).includes(token.value)) {
        const open = stack.pop();
        if (!open || closers[open.value] !== token.value) fail(`짝이 없는 '${token.value}'`, token.start);
      }
      if (['{', '}', ';'].includes(token.value) && stack.every(open => open.value === '{')) statementStart = true;
      return;
    }
    if (inSelector && token.type === 'ident' && previous?.value === '.' && previous.end === token.start) {
      const reason = internalClassReason(token.value, options);
      if (reason) report(token, reason);
    }
    if (inSelector && token.type === 'string' && stack.at(-1)?.value === '[') {
      for (const [, name] of css.slice(token.start, token.end).matchAll(/\b(ids[A-Z][\w-]*|icon-[a-z0-9-]+)/g)) {
        const reason = internalClassReason(name, options);
        if (reason) report(token, reason);
      }
    }
    if (token.type !== 'ident' || !token.value.startsWith('--')) return;
    const decision = decideToken(token.value, options);
    if (!decision) return;
    const top = stack.at(-1);
    const reference = previous?.value === '(' && ['var', 'style'].includes(tokens[index - 2]?.value?.toLowerCase());
    const declaration = !inSelector && next?.value === ':' && (!previous || ['{', ';', '}'].includes(previous.value));
    const registration = previous?.value?.toLowerCase() === 'property' && tokens[index - 2]?.value === '@';
    // @supports (--name: value), style(--name: value) and similar conditions.
    const condition = top?.value === '(' && previous?.value === '(' && next?.value === ':';
    if (!(reference || declaration || registration || condition)) {
      report(token, `${token.value}: 선언이나 var()가 아닌 위치의 이름입니다. 직접 확인하세요.`);
    } else if (decision.to) edits.push({ start: token.start, end: token.end, text: decision.to });
    else report(token, decision.reason);
  });
  if (stack.length) fail(`닫히지 않은 '${stack.at(-1).value}'`, stack.at(-1).start);
  return { edits, findings };
}
