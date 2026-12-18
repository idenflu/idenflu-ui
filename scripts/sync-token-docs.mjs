import { readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentStyles } from '../packages/react/scripts/styles.mjs';
import { updateSiteGuide } from './sync-site-guide.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = resolve(root, 'packages/react');

// Colors an app receives from @idenflu/idf-ui-react/styles.css. This table comes first.
const styleMarkers = ['<!-- generated:style-colors:start -->', '<!-- generated:style-colors:end -->'];
export const styleRoles = [
  ['--canvas', '페이지 배경'],
  ['--surface-raised', '카드·패널·입력 배경'],
  ['--surface', '보조 영역'],
  ['--surface-hover', '중립 영역 호버'],
  ['--surface-pressed', '중립 영역 눌림'],
  ['--surface-selected', '선택 항목 배경'],
  ['--surface-disabled', '비활성 컨트롤 배경'],
  ['--surface-inverse', '반전 영역 배경'],
  ['--text', '본문·제목'],
  ['--text-secondary', '보조 문구'],
  ['--text-muted', '부가 문구'],
  ['--text-readonly', '읽기 전용 값'],
  ['--text-disabled', '비활성 문구'],
  ['--text-danger', '오류·위험 문구'],
  ['--text-on-color', '채움색·반전 영역 위의 문구'],
  ['--border', '카드·패널의 구조 경계'],
  ['--border-subtle', '약한 경계'],
  ['--border-disabled', '비활성 컨트롤 경계'],
  ['--control-border', '입력창 경계'],
  ['--control-border-hover', '입력 경계 호버'],
  ['--primary', '링크·선택·주요 버튼 배경'],
  ['--focus', '키보드 포커스'],
];

// Every public semantic color, by role. The check fails when colors.css declares a role
// that is not listed here, or when a listed role is missing from styles.css.
const colorRoleMarkers = ['<!-- generated:color-roles:start -->', '<!-- generated:color-roles:end -->'];
const statusRoles = role => [`--${role}`, `--${role}-light`, `--${role}-lighter`, `--${role}-lightest`, `--${role}-dark`];
export const colorGroups = [
  ['배경·표면', ['--canvas', '--surface', '--surface-raised', '--surface-hover', '--surface-pressed', '--surface-selected',
    '--surface-selected-hover', '--surface-disabled', '--surface-inverse', '--overlay-backdrop']],
  ['글자', ['--text', '--text-secondary', '--text-muted', '--text-readonly', '--text-disabled', '--text-accent', '--text-danger',
    '--text-on-color']],
  ['경계', ['--border', '--border-strong', '--border-hover', '--border-subtle', '--border-accent', '--border-danger',
    '--border-disabled', '--border-dark']],
  ['컨트롤', ['--control-border', '--control-border-hover', '--control-bg-hover', '--control-bg-pressed']],
  ['포커스', ['--focus', '--focus-on-danger']],
  ['주요 동작', ['--primary', '--primary-hover', '--primary-pressed', '--primary-light', '--primary-lighter', '--primary-lightest']],
  ['보조 동작', ['--secondary', '--secondary-hover', '--secondary-pressed', '--secondary-darkest']],
  ['정보', statusRoles('info')],
  ['성공', statusRoles('success')],
  ['경고', statusRoles('warning')],
  ['위험', [...statusRoles('danger'), '--danger-hover', '--danger-pressed']],
];

// Layer, motion and elevation scales an app receives from styles.css, in table order.
const scaleMarkers = ['<!-- generated:style-scales:start -->', '<!-- generated:style-scales:end -->'];
export const scaleRoles = [
  ['--z-focus', '겹친 이웃 위의 포커스 표시'],
  ['--z-sticky', '앱의 고정 헤더·툴바'],
  ['--z-dropdown', 'Select·DropdownMenu·날짜 팝업'],
  ['--z-popover', 'Popover'],
  ['--z-dialog', '모달이 아닌 Dialog·Drawer'],
  ['--z-toast', 'Toast'],
  ['--z-tooltip', 'Tooltip'],
  ['--motion-fast', '호버·포커스·선택 상태 전환'],
  ['--motion-normal', 'Dialog·Drawer 등장, 진행률 변화'],
  ['--motion-slow', '넓은 영역의 이동'],
  ['--motion-easing', '상태 전환 곡선'],
  ['--motion-easing-out', '등장·값 변화 곡선'],
  ['--shadow-popup', 'Popover·DropdownMenu·날짜 팝업'],
  ['--shadow-toast', 'Toast'],
  ['--shadow-dialog', 'Dialog·Drawer'],
];

const themes = ['light', 'dark'];
const rootSelectors = new Map([
  [':root', { themes, specificity: 10 }],
  [':where(:root)', { themes, specificity: 0 }],
  [':root[data-theme="dark"]', { themes: ['dark'], specificity: 20 }],
  // Dark roles also apply to areas marked data-theme="dark"; the tables document the root.
  [':where([data-theme="dark"])', { themes: ['dark'], specificity: 0 }],
]);

/**
 * Collect custom properties from top-level root rules and apply the cascade per theme:
 * a :where() default loses to :root, and a later rule wins at equal specificity.
 */
export function rootTokens(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const winners = { light: new Map(), dark: new Map() };
  let order = 0;
  for (const match of source.matchAll(/^([^{}\n]+?)\s*\{([^{}]*)\}/gm)) {
    const selectors = match[1].split(',').map(selector => selector.trim());
    for (const selector of selectors) {
      const rule = rootSelectors.get(selector);
      if (!rule) continue;
      for (const declaration of match[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
        order += 1;
        for (const theme of rule.themes) {
          const current = winners[theme].get(declaration[1]);
          if (!current || rule.specificity >= current.specificity) {
            winners[theme].set(declaration[1], { value: declaration[2].trim(), specificity: rule.specificity, order });
          }
        }
      }
    }
  }
  return Object.fromEntries(themes.map(theme => [theme, new Map([...winners[theme]].map(([name, entry]) => [name, entry.value]))]));
}

/** Resolve a static color through var() aliases, or undefined when the theme omits it. */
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
  if (!/^#[\da-f]{6}$/i.test(value)) throw new Error(`문서 색상 토큰 형식을 확인하세요: ${name} = ${value}`);
  return value.toUpperCase();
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
  return new Set([...tokens.light.keys(), ...tokens.dark.keys()].filter(name => !/^--(?:color|shadow)-/.test(name)));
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

/** Root tokens of the styles.css inputs, in bundle order. Component rules are excluded. */
export async function readPublicStyleTokens(packageDirectory = packageRoot) {
  const inputs = componentStyles.filter(path => path.startsWith('src/styles/'));
  return (await Promise.all(inputs.map(path => readFile(resolve(packageDirectory, path), 'utf8')))).join('\n');
}

export async function readColorSources(packageDirectory = packageRoot) {
  return {
    styleCss: await readPublicStyleTokens(packageDirectory),
    colorCss: await readFile(resolve(packageDirectory, 'src/styles/colors.css'), 'utf8'),
  };
}

/** Generated reference values: color tables and the docs site guide's document count. */
async function main() {
  const check = process.argv.includes('--check');
  const sources = await readColorSources();
  const path = resolve(root, 'docs/reference/react-components.md');
  const markdown = await readFile(path, 'utf8');
  if (check) checkTokenDocumentation(sources, markdown);
  else await writeFile(path, syncTokenDocumentation(sources, markdown));
  await updateSiteGuide({ check });
  console.log(`공개 스타일 색상·단계와 문서 사이트 안내의 문서 수를 ${check ? '확인' : '갱신'}했습니다.`);
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
