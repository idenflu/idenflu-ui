import { readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateToken, readPublicStyleTokens, rootTokens } from '../packages/react/scripts/css-tokens.mjs';
import { describeTokenChanges, syncTokenJson } from '../packages/react/scripts/generate-tokens.mjs';
import { updateSiteGuide } from './sync-site-guide.mjs';

// The root cascade and the styles.css inputs are shared with the package's tokens.json generator.
export { readPublicStyleTokens, rootTokens };

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = resolve(root, 'packages/react');

// Colors an app receives from @idenflu/idf-ui-react/styles.css. This table comes first.
const styleMarkers = ['<!-- generated:style-colors:start -->', '<!-- generated:style-colors:end -->'];
export const styleRoles = [
  ['--ids-canvas', '페이지 배경'],
  ['--ids-surface-raised', '카드·패널·입력 배경'],
  ['--ids-surface', '보조 영역'],
  ['--ids-surface-hover', '중립 영역 호버'],
  ['--ids-surface-pressed', '중립 영역 눌림'],
  ['--ids-surface-selected', '선택 항목 배경'],
  ['--ids-surface-readonly', '읽기 전용 필드 배경'],
  ['--ids-surface-disabled', '비활성 컨트롤 배경'],
  ['--ids-surface-inverse', '반전 영역 배경'],
  ['--ids-text', '본문·제목'],
  ['--ids-text-secondary', '보조 문구'],
  ['--ids-text-muted', '부가 문구'],
  ['--ids-text-readonly', '읽기 전용 값'],
  ['--ids-text-disabled', '비활성 문구'],
  ['--ids-text-danger', '오류·위험 문구'],
  ['--ids-text-on-color', '채움색·반전 영역 위의 문구'],
  ['--ids-border', '카드·패널의 구조 경계'],
  ['--ids-border-subtle', '약한 경계'],
  ['--ids-border-disabled', '비활성 컨트롤 경계'],
  ['--ids-control-border', '슬라이더 트랙·달력의 오늘 표시 등 컨트롤 경계'],
  ['--ids-control-border-hover', '컨트롤 경계 호버'],
  ['--ids-primary', '링크·선택·라이트 주요 버튼 배경'],
  ['--ids-focus', '키보드 포커스'],
];

// Every public semantic color, by role. The check fails when colors.css declares a role
// that is not listed here, or when a listed role is missing from styles.css.
const colorRoleMarkers = ['<!-- generated:color-roles:start -->', '<!-- generated:color-roles:end -->'];
const statusRoles = role => [`--ids-${role}`, ...(role === 'info' ? [] : [`--ids-${role}-graphic`]), `--ids-${role}-light`, `--ids-${role}-lighter`, `--ids-${role}-lightest`, `--ids-${role}-dark`];
export const colorGroups = [
  ['배경·표면', ['--ids-canvas', '--ids-surface', '--ids-surface-raised', '--ids-surface-hover', '--ids-surface-pressed', '--ids-surface-selected',
    '--ids-surface-selected-hover', '--ids-surface-readonly', '--ids-surface-disabled', '--ids-surface-inverse', '--ids-overlay-backdrop']],
  ['글자', ['--ids-text', '--ids-text-secondary', '--ids-text-muted', '--ids-text-readonly', '--ids-text-disabled', '--ids-text-accent', '--ids-text-danger',
    '--ids-text-on-color']],
  ['경계', ['--ids-border', '--ids-border-strong', '--ids-border-hover', '--ids-border-subtle', '--ids-border-accent', '--ids-border-danger',
    '--ids-border-disabled', '--ids-border-dark']],
  ['컨트롤', ['--ids-control-border', '--ids-control-border-hover', '--ids-control-bg-hover', '--ids-control-bg-pressed']],
  ['포커스', ['--ids-focus', '--ids-focus-on-danger']],
  ['주요 동작', ['--ids-primary', '--ids-primary-hover', '--ids-primary-pressed', '--ids-primary-light', '--ids-primary-lighter', '--ids-primary-lightest']],
  ['보조 동작', ['--ids-secondary', '--ids-secondary-hover', '--ids-secondary-pressed', '--ids-secondary-darkest']],
  ['정보', statusRoles('info')],
  ['성공', statusRoles('success')],
  ['경고', statusRoles('warning')],
  ['위험', [...statusRoles('danger'), '--ids-danger-hover', '--ids-danger-pressed']],
];

// Layer, motion and elevation scales an app receives from styles.css, in table order.
const scaleMarkers = ['<!-- generated:style-scales:start -->', '<!-- generated:style-scales:end -->'];
export const scaleRoles = [
  ['--ids-z-focus', '겹친 이웃 위의 포커스 표시'],
  ['--ids-z-sticky', '앱의 고정 헤더·툴바'],
  ['--ids-z-dropdown', 'Select·DropdownMenu·날짜 팝업'],
  ['--ids-z-popover', 'Popover'],
  ['--ids-z-dialog', '모달이 아닌 Dialog·Drawer'],
  ['--ids-z-toast', 'Toast'],
  ['--ids-z-tooltip', 'Tooltip'],
  ['--ids-motion-fast', '호버·포커스·선택 상태 전환, Dialog·Drawer 닫기, 스파크라인 전환'],
  ['--ids-motion-normal', 'Dialog·Drawer 열기, 진행률과 차트 값 변화'],
  ['--ids-motion-slow', '넓은 영역의 이동, 차트 첫 표시'],
  ['--ids-motion-easing', '상태 전환 곡선'],
  ['--ids-motion-easing-out', '열기·닫기·값 변화 곡선'],
  ['--ids-shadow-popup', 'Select·Popover·DropdownMenu·날짜 팝업'],
  ['--ids-shadow-toast', 'Toast'],
  ['--ids-shadow-dialog', 'Dialog·Drawer'],
];

/**
 * Resolve a static color through var() aliases, or undefined when the theme omits it.
 * An opaque sRGB color-mix() of tokens, such as the dark --ids-surface, uses the tokens.json evaluator.
 */
export function resolveColor(tokens, name, visited = new Set()) {
  if (visited.has(name)) throw new Error(`순환 토큰 참조: ${name}`);
  const value = tokens.get(name);
  if (value === undefined) return undefined;
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (alias) {
    const resolved = resolveColor(tokens, alias[1], new Set([...visited, name]));
    if (resolved === undefined) throw new Error(`문서 색상 토큰이 없습니다: ${alias[1]}`);
    return resolved;
  }
  if (/^#[\da-f]{6}$/i.test(value)) return value.toUpperCase();
  const mixed = value.startsWith('color-mix(') ? evaluateToken(tokens, name, 'color').value : null;
  if (typeof mixed !== 'string' || !/^#[\da-f]{6}$/i.test(mixed)) throw new Error(`문서 색상 토큰 형식을 확인하세요: ${name} = ${value}`);
  return mixed.toUpperCase();
}

const requiredColor = (tokens, name) => {
  const value = resolveColor(tokens, name);
  if (value === undefined) throw new Error(`문서 색상 토큰이 없습니다: ${name}`);
  return value;
};

/** The first table: styles.css, the stylesheet every installation imports. */
export function renderStyleColorTable(css) {
  const tokens = rootTokens(css);
  return [
    '| 토큰 | Light | Dark | 용도 |',
    '| --- | --- | --- | --- |',
    ...styleRoles.map(([name, description]) =>
      `| \`${name}\` | \`${requiredColor(tokens.light, name)}\` | \`${requiredColor(tokens.dark, name)}\` | ${description} |`),
  ].join('\n');
}

/** Semantic color roles of colors.css: every root token except the palette and shadows. */
export function colorRoleNames(colorCss) {
  const tokens = rootTokens(colorCss);
  return new Set([...tokens.light.keys(), ...tokens.dark.keys()].filter(name => !/^--ids-(?:color|shadow)-/.test(name)));
}

/** The public color role list, checked against the roles styles.css declares. */
export function renderColorRoleTable({ styleCss, colorCss }) {
  const listed = colorGroups.flatMap(([, names]) => names);
  if (new Set(listed).size !== listed.length) throw new Error('공개 색 토큰 목록에 중복이 있습니다.');
  const declared = rootTokens(styleCss).light;
  for (const name of listed) if (!declared.has(name)) throw new Error(`공개 색 토큰이 styles.css에 없습니다: ${name}`);
  for (const name of colorRoleNames(colorCss)) if (!listed.includes(name)) throw new Error(`공개 색 토큰 목록에 없습니다: ${name}`);
  return [
    '| 분류 | 토큰 |',
    '| --- | --- |',
    ...colorGroups.map(([group, names]) => `| ${group} | ${names.map(name => `\`${name}\``).join(' · ')} |`),
  ].join('\n');
}

/** Resolve a scale value through whole-value var() aliases without changing its text. */
export function resolveScale(tokens, name, visited = new Set()) {
  if (visited.has(name)) throw new Error(`순환 토큰 참조: ${name}`);
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`문서 단계 토큰이 없습니다: ${name}`);
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (alias) return resolveScale(tokens, alias[1], new Set([...visited, name]));
  if (value.includes('var(')) throw new Error(`문서 단계 토큰 형식을 확인하세요: ${name} = ${value}`);
  return value.replace(/\s+/g, ' ');
}

/** The z-index, motion and shadow scales of styles.css in both themes. */
export function renderStyleScaleTable(css) {
  const tokens = rootTokens(css);
  return [
    '| 토큰 | Light | Dark | 용도 |',
    '| --- | --- | --- | --- |',
    ...scaleRoles.map(([name, description]) =>
      `| \`${name}\` | \`${resolveScale(tokens.light, name)}\` | \`${resolveScale(tokens.dark, name)}\` | ${description} |`),
  ].join('\n');
}

function replaceBlock(markdown, [start, end], content) {
  const first = markdown.indexOf(start), last = markdown.indexOf(end);
  if (first < 0 || last < first || markdown.indexOf(start, first + start.length) >= 0 || markdown.indexOf(end, last + end.length) >= 0) {
    throw new Error('토큰 문서의 생성 구간 마커를 확인하세요.');
  }
  return `${markdown.slice(0, first + start.length)}\n${content}\n${markdown.slice(last)}`;
}

/** Replace only the owned tables so handwritten API examples remain untouched. */
export function syncTokenDocumentation({ styleCss, colorCss }, markdown) {
  const withStyles = replaceBlock(markdown, styleMarkers, renderStyleColorTable(styleCss));
  const withRoles = replaceBlock(withStyles, colorRoleMarkers, renderColorRoleTable({ styleCss, colorCss }));
  return replaceBlock(withRoles, scaleMarkers, renderStyleScaleTable(styleCss));
}

export function checkTokenDocumentation(sources, markdown) {
  if (syncTokenDocumentation(sources, markdown) !== markdown) {
    throw new Error('토큰 문서가 공개 스타일과 다릅니다. npm run docs:tokens를 실행하세요.');
  }
}

export async function readColorSources(packageDirectory = packageRoot) {
  return {
    styleCss: await readPublicStyleTokens(packageDirectory),
    colorCss: await readFile(resolve(packageDirectory, 'src/styles/colors.css'), 'utf8'),
  };
}

/** Generated reference values: color tables, the package tokens.json and the docs site guide's document count. */
async function main() {
  const check = process.argv.includes('--check');
  const sources = await readColorSources();
  const path = resolve(root, 'docs/reference/react-components.md');
  const markdown = await readFile(path, 'utf8');
  if (check) checkTokenDocumentation(sources, markdown);
  else await writeFile(path, syncTokenDocumentation(sources, markdown));
  const tokenChanges = describeTokenChanges(await syncTokenJson({ check, packageDirectory: packageRoot }));
  if (tokenChanges) console.log(`packages/react/src/tokens.json: ${tokenChanges}`);
  await updateSiteGuide({ check });
  console.log(`공개 스타일 색상·단계, 패키지 토큰 JSON과 문서 사이트 안내의 문서 수를 ${check ? '확인' : '갱신'}했습니다.`);
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
