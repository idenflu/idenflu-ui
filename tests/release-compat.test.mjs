import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compareSnapshots, cssVariables, normalizeTypeText, packageEntries, snapshotPackage,
} from '../scripts/release-compat-analysis.mjs';
import { annotation, compareDeclarations, formatFailure, formatReport } from '../scripts/release-compat-report.mjs';
import { targetEvidence } from '../scripts/release-compat-targets.mjs';
import { latestReleaseTag, runCompatibility } from '../scripts/release-compat.mjs';

const script = fileURLToPath(new URL('../scripts/release-compat.mjs', import.meta.url));

function folder(t, prefix) {
  const path = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function writeFiles(root, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  }
  return root;
}

const pair = (value, css = String(value)) => ({ light: { value, css, references: [] }, dark: { value, css, references: [] } });
const token = (type, value, css) => ({ type, ...pair(value, css) });
const tuple = item => [item.section, item.impact, item.item, item.detail];
const sorted = list => list.map(entry => JSON.stringify(entry)).sort();

// Samples of a built package. The candidate removes a public path and an asset, adds a required
// prop, narrows a private alias, deletes a token, changes a value and drops a public CSS hook.
const mainEntry = {
  import: { types: './dist/index.d.ts', default: './dist/index.js' },
  require: { types: './dist/index.d.cts', default: './dist/index.cjs' },
};
const manifest = exports => ({ name: '@idenflu/idf-ui-react', version: '1.0.0', main: './dist/index.cjs', types: './dist/index.d.ts', exports });

const baseDeclarations = `import * as React from 'react';

type Size = 'sm' | 'md' | 'lg';
type Alignment = 'start' | 'end';
interface SlotClassNames {
    label?: string;
    input?: string;
}
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'default' | 'outline';
    size?: Size;
    classNames?: SlotClassNames;
}
declare const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>;
interface FieldProps {
    label?: React.ReactNode;
}
declare function Field(props: FieldProps): React.JSX.Element;
interface IconProps {
    tone?: 'neutral' | 'brand';
}
declare function CheckIcon(props: IconProps): null;
declare function CloseIcon(props: IconProps): null;
declare function formatValue(value: number): string;
declare const legacyHelper: () => void;

export { type Alignment, Button, type ButtonProps, CheckIcon, CloseIcon, Field, type FieldProps, formatValue, legacyHelper };
`;

// Only the order differs from baseDeclarations; the bundler also renamed the private alias.
const reorderedDeclarations = `import * as React from 'react';

declare const legacyHelper: () => void;
declare function formatValue(value: number): string;
interface IconProps {
    tone?: 'brand' | 'neutral';
}
declare function CloseIcon(props: IconProps): null;
declare function CheckIcon(props: IconProps): null;
interface FieldProps {
    label?: React.ReactNode;
}
declare function Field(props: FieldProps): React.JSX.Element;
type Size$1 = 'lg' | 'md' | 'sm';
interface SlotClassNames {
    input?: string;
    label?: string;
}
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    classNames?: SlotClassNames;
    size?: Size$1;
    variant?: 'outline' | 'default';
}
declare const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>;
type Alignment = 'end' | 'start';

export { legacyHelper, formatValue, type FieldProps, Field, CloseIcon, CheckIcon, type ButtonProps, Button, type Alignment };
`;

const nextDeclarations = `import * as React from 'react';

declare function formatValue(value: number, options: { locale: string }): string;
interface IconProps {
    tone?: 'brand';
}
declare function CloseIcon(props: IconProps): null;
declare function CheckIcon(props: IconProps): null;
type Size$1 = 'md' | 'sm';
type Alignment = 'end' | 'center' | 'start';
interface SlotClassNames {
    label?: string;
}
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    classNames?: SlotClassNames;
    size?: Size$1;
    variant?: 'outline' | 'ghost' | 'default';
}
declare const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>;
interface FieldProps {
    hint?: string;
    label: React.ReactNode;
    name: string;
}
declare function Field(props: FieldProps): React.JSX.Element;
declare function Tag(props: { children?: React.ReactNode }): React.JSX.Element;

export { Tag, formatValue, type FieldProps, Field, CloseIcon, CheckIcon, type ButtonProps, Button, type Alignment };
`;

const baseTokens = {
  schemaVersion: 1,
  themes: { light: ':root', dark: '[data-theme="dark"]' },
  color: { '--color-ink': token('color', '#111111'), '--color-old': token('color', '#222222') },
  space: { '--space-1': token('dimension', 4, '4px') },
  scoped: {
    '--control-height': {
      type: 'dimension',
      variants: [{ selector: '.idsControl[data-size="sm"]', component: 'idsControl', state: { size: 'sm' }, ...pair(28, '28px') }],
    },
  },
};

const baseStyles = `/* tokens */
:where(:root) {
  --color-ink: #111111;
  --color-old: #222222;
  --space-1: 4px;
  --_field-border: #333333;
}
.idsButton-root {
  --button-local: 1px;
  background: var(--button-bg, var(--color-ink));
  inline-size: var(--fill);
}
.idsField-root { border-color: var(--field-border, var(--_field-border)); }
`;

// Run-time variables in the shape of check-styles.mjs undeclaredTokens.
const internal = [{ kind: 'runtime', names: ['--fill', '--fill-position'] }];

const baseFiles = {
  'package.json': manifest({
    '.': mainEntry,
    './legacy.css': './dist/legacy.css',
    './styles.css': './dist/styles.css',
    './tokens.json': './dist/tokens.json',
    './assets/*': './dist/assets/*',
    './package.json': './package.json',
  }),
  'dist/index.d.ts': baseDeclarations,
  'dist/index.d.cts': baseDeclarations,
  'dist/index.js': '',
  'dist/index.cjs': '',
  'dist/legacy.css': ':root { --legacy-gap: 2px; }\n',
  'dist/styles.css': baseStyles,
  'dist/tokens.json': baseTokens,
  'dist/assets/icons/a.svg': '<svg/>',
  'dist/assets/icons/b.svg': '<svg/>',
};

const reorderedFiles = {
  ...baseFiles,
  'package.json': manifest({
    './package.json': './package.json',
    './assets/*': './dist/assets/*',
    './tokens.json': './dist/tokens.json',
    './styles.css': './dist/styles.css',
    './legacy.css': './dist/legacy.css',
    '.': { require: { default: './dist/index.cjs', types: './dist/index.d.cts' }, import: { default: './dist/index.js', types: './dist/index.d.ts' } },
  }),
  'dist/index.d.ts': reorderedDeclarations.replace(/\bReact\b/g, 'react'),
  'dist/index.d.cts': reorderedDeclarations.replace(/\bReact\b/g, 'react'),
  'dist/tokens.json': {
    scoped: baseTokens.scoped,
    space: baseTokens.space,
    color: { '--color-old': baseTokens.color['--color-old'], '--color-ink': baseTokens.color['--color-ink'] },
    themes: { dark: '[data-theme="dark"]', light: ':root' },
    schemaVersion: 1,
  },
  'dist/styles.css': `.idsField-root { border-color: var(--field-border, var(--_field-border)); }
.idsButton-root {
  inline-size: var(--fill);
  background: var(--button-bg, var(--color-ink));
  --button-local: 1px;
}
:where(:root) { --space-1: 4px; --_field-border: #333333; --color-old: #222222; --color-ink: #111111; }
`,
};

const nextFiles = {
  'package.json': manifest({
    './package.json': './package.json',
    './icons': { import: { types: './dist/icons/index.d.ts', default: './dist/icons/index.js' } },
    './assets/*': './dist/assets/*',
    './tokens.json': './dist/tokens.json',
    './styles.css': './dist/styles.css',
    '.': mainEntry,
  }),
  'dist/index.d.ts': nextDeclarations,
  'dist/index.d.cts': nextDeclarations,
  'dist/index.js': '',
  'dist/index.cjs': '',
  'dist/icons/index.d.ts': 'interface IconProps {\n    size?: number;\n}\ndeclare function StarIcon(props: IconProps): null;\n\nexport { type IconProps, StarIcon };\n',
  'dist/icons/index.js': '',
  'dist/styles.css': `.idsField-root { border-color: var(--field-border, var(--_field-border)); }
.idsButton-root { inline-size: var(--fill-position); background: var(--color-ink); }
:where(:root) { --space-1: 6px; --color-new: #444444; --color-ink: #111111; --_field-border: #555555; --_new-private: 1; }
`,
  'dist/tokens.json': {
    themes: baseTokens.themes,
    schemaVersion: 1,
    space: { '--space-1': token('dimension', 6, '6px') },
    color: { '--color-new': token('color', '#444444'), '--_private': token('color', '#555555'), '--color-ink': token('color', '#111111') },
    scoped: {
      '--control-height': {
        variants: [{ ...pair(28, '28px'), state: { size: 'sm' }, component: 'idsControl', selector: '.idsControl[data-size="sm"]' }],
        type: 'dimension',
      },
    },
  },
  'dist/assets/icons/a.svg': '<svg/>',
  'dist/assets/icons/c.svg': '<svg/>',
};

test('reports removed paths, required props, narrowed types, deleted tokens and value changes by file and item', t => {
  const root = folder(t, 'idf-ui-compat-sample-');
  const before = snapshotPackage(writeFiles(join(root, 'base'), baseFiles), { internal });
  const after = snapshotPackage(writeFiles(join(root, 'next'), nextFiles), { internal });
  const items = compareSnapshots(before, after);
  assert.deepEqual(sorted(items.map(tuple)), sorted([
    ['exports', 'breaking', './legacy.css', '공개 경로 제거'],
    ['exports', 'breaking', './assets/icons/b.svg', '파일 제거 (./assets/*)'],
    ['exports', 'compatible', './icons', '공개 경로 추가'],
    ['exports', 'compatible', './assets/icons/c.svg', '파일 추가 (./assets/*)'],
    ['types', 'breaking', 'Button.classNames.input', '속성 제거'],
    ['types', 'breaking', 'Button.size', '타입 축소: `"lg"` 제거'],
    ['types', 'breaking', 'CheckIcon.tone', '타입 축소: `"neutral"` 제거'],
    ['types', 'breaking', 'Field.label', '선택 → 필수'],
    ['types', 'breaking', 'Field.name', '필수 속성 추가'],
    ['types', 'breaking', 'formatValue', '필수 인수 증가: 1 → 2'],
    ['types', 'breaking', 'legacyHelper', '내보내기 제거'],
    ['types', 'compatible', './icons', '신규 진입점 (내보내기 2개)'],
    ['types', 'compatible', 'Alignment', '타입 확장: `"center"` 추가'],
    ['types', 'compatible', 'Button.variant', '타입 확장: `"ghost"` 추가'],
    ['types', 'compatible', 'Field.hint', '선택 속성 추가'],
    ['types', 'compatible', 'Tag', '내보내기 추가'],
    ['tokens', 'breaking', 'color › --color-old', '토큰 삭제'],
    ['tokens', 'compatible', 'color › --color-new', '토큰 추가'],
    ['tokens', 'compatible', 'space › --space-1', '값 변경: dark `4` → `6`, light `4` → `6`'],
    ['styles', 'breaking', '--button-bg', '재정의 변수 제거'],
    ['styles', 'breaking', '--color-old', '공개 변수 제거'],
    ['styles', 'review', '--button-local', '컴포넌트 변수 제거'],
    ['styles', 'compatible', '--color-new', '공개 변수 추가'],
  ]));
  const find = (section, item) => items.find(entry => entry.section === section && entry.item === item);
  // Every item names the file in the package where an app meets it.
  assert.equal(find('exports', './legacy.css').file, 'package.json');
  assert.equal(find('exports', './assets/icons/b.svg').file, 'dist/assets/icons/b.svg');
  assert.equal(find('types', 'Button.size').file, 'dist/index.d.ts');
  assert.equal(find('types', './icons').file, 'dist/icons/index.d.ts');
  assert.equal(find('tokens', 'color › --color-old').file, 'dist/tokens.json');
  assert.equal(find('styles', '--button-bg').file, 'dist/styles.css');
  // Components that share one props type report the change once.
  assert.deepEqual(find('types', 'CheckIcon.tone').more, ['CloseIcon']);
  // Breaking items come first in each section, so the summary leads with them.
  assert.deepEqual(items.filter(item => item.section === 'types').map(item => item.impact).slice(0, 7), Array(7).fill('breaking'));
  // Private --_ values and run-time variables never appear, even when they change.
  assert.ok(items.every(item => !/--_|--fill/.test(item.item)));
});

test('order differences and bundler renames are not changes', t => {
  const root = folder(t, 'idf-ui-compat-order-');
  const before = snapshotPackage(writeFiles(join(root, 'base'), baseFiles), { internal });
  const after = snapshotPackage(writeFiles(join(root, 'next'), reorderedFiles), { internal });
  assert.deepEqual(compareSnapshots(before, after), []);
  assert.equal(normalizeTypeText('import("./chunk").Size$1 |  Foo$12'), 'Size | Foo');
});

test('a baseline without tokens.json classifies it as a new path and a missing export target breaks', t => {
  const root = folder(t, 'idf-ui-compat-tokens-');
  const styles = ':root { --space-1: 4px; }\n';
  const entry = { 'dist/index.cjs': '', 'dist/index.d.ts': 'export {};' };
  const before = snapshotPackage(writeFiles(join(root, 'base'), {
    ...entry,
    'package.json': manifest({ './styles.css': './dist/styles.css' }),
    'dist/styles.css': styles,
  }));
  const after = snapshotPackage(writeFiles(join(root, 'next'), {
    ...entry,
    'package.json': manifest({ './styles.css': './dist/styles.css', './tokens.json': './dist/tokens.json', './normalize.css': './dist/normalize.css' }),
    'dist/styles.css': styles,
    'dist/tokens.json': { schemaVersion: 1, space: { '--space-1': token('dimension', 4, '4px'), '--space-2': token('dimension', 8, '8px') }, color: { '--ink': token('color', '#111111') } },
  }));
  assert.equal(before.tokens.present, false);
  const items = compareSnapshots(before, after);
  assert.deepEqual(sorted(items.map(tuple)), sorted([
    ['exports', 'compatible', './tokens.json', '공개 경로 추가'],
    ['exports', 'compatible', './normalize.css', '공개 경로 추가'],
    ['exports', 'breaking', './normalize.css', '대상 파일 없음 (default)'],
    ['tokens', 'compatible', 'tokens.json', '신규 경로 (토큰 3개, 기준 버전에 없음)'],
  ]));
  // Removing the file again is a breaking change of the path and of the tokens.
  const removed = compareSnapshots(after, before).filter(item => item.impact === 'breaking').map(tuple);
  assert.deepEqual(sorted(removed), sorted([
    ['exports', 'breaking', './tokens.json', '공개 경로 제거'],
    ['exports', 'breaking', './normalize.css', '공개 경로 제거'],
    ['tokens', 'breaking', 'tokens.json', '파일 삭제 (토큰 3개)'],
  ]));
});

test('package entries, CSS variable scopes and release tags read like the published package', () => {
  assert.deepEqual(packageEntries({ exports: './index.js', main: './index.cjs' }), [
    { subpath: '.', condition: 'default', target: './index.js' },
    { subpath: '(main)', condition: 'field', target: './index.cjs' },
  ]);
  assert.deepEqual(packageEntries({ exports: { import: './a.mjs', require: './a.cjs' } }).map(entry => entry.condition), ['import', 'require']);
  // A null target excludes the subpath, so it is not public.
  assert.deepEqual(packageEntries({ exports: { '.': './a.js', './internal/*': null } }).map(entry => entry.subpath), ['.']);
  assert.deepEqual(cssVariables(`
    :root, :where([data-theme="dark"]) { --focus: blue; }
    .idsChip-root { --chip-gap: 2px; color: var(--chip-text, var(--focus)); width: var(--_chip-width); }
    @media (min-width: 1px) { .idsChip-root { gap: var(--chip-gap); } }
  `), { '--focus': 'root', '--chip-gap': 'component', '--chip-text': 'hook' });
  assert.equal(latestReleaseTag(['idf-ui-react-v0.9.0', 'idf-ui-react-v0.10.0', 'other-v9.0.0', 'idf-ui-react-v1.0.0-beta']), 'idf-ui-react-v0.10.0');
  assert.equal(latestReleaseTag([]), undefined);
});

test('declarations are compared with the breaking differences without stopping the release', () => {
  const breaking = { impact: 'breaking' }, review = { impact: 'review' }, added = { impact: 'compatible', change: 'added' };
  const declared = [{ sha: 'a'.repeat(40), label: 'size의 lg를 제거한다' }];
  assert.equal(compareDeclarations([], [breaking, added]).status, 'undeclared');
  assert.match(compareDeclarations([], [breaking]).message, /호환성 변경 1건.*선언이 없습니다/);
  assert.equal(compareDeclarations(declared, [added]).status, 'unconfirmed');
  assert.equal(compareDeclarations(declared, [breaking, breaking]).status, 'matched');
  assert.equal(compareDeclarations([], [added]).status, 'none');
  assert.match(compareDeclarations([], [review]).message, /검토 필요 1건/);
});

test('the summary shows the evidence: versions, counts, declarations and escaped item tables', () => {
  const items = [
    { section: 'types', change: 'changed', impact: 'breaking', file: 'dist/index.d.ts', item: 'Button.size', detail: '타입 축소: `"lg" | "xl"` 제거', more: ['Chip', 'Tag'] },
    { section: 'tokens', change: 'changed', impact: 'compatible', file: 'dist/tokens.json', item: 'space › --space-1', detail: '값 변경: light `4` → `6`' },
    ...Array.from({ length: 3 }, (_, index) => ({ section: 'styles', change: 'added', impact: 'compatible', file: 'dist/styles.css', item: `--new-${index}`, detail: '공개 변수 추가' })),
  ];
  const declarations = {
    packageCommits: 2,
    changes: [{ sha: 'b'.repeat(40), label: 'size에서 lg와 xl을 제거한다' }],
    bump: { bump: 'minor', reason: '호환성 변경' },
  };
  const markdown = formatReport({
    baseline: { tag: 'idf-ui-react-v0.17.1', version: '0.17.1', source: 'c'.repeat(40) },
    candidate: { directory: 'packages/react', head: 'd'.repeat(40) },
    items, declarations, verdict: compareDeclarations(declarations.changes, items),
    notes: ['기준 원본이 HEAD의 조상이 아닙니다.'], limit: 2,
  });
  assert.match(markdown, /기준 `idf-ui-react-v0\.17\.1` \(0\.17\.1, 원본 `ccccccc`\) → 후보 `packages\/react` 빌드 \(HEAD `ddddddd`\)/);
  assert.match(markdown, /\| 타입·속성 \| 1 \| 0 \| 0 \| 0 \|/);
  assert.match(markdown, /\| CSS 변수 \| 0 \| 0 \| 3 \| 0 \|/);
  assert.match(markdown, /\*\*판정\*\* · 선언 1건과 실제 호환성 변경 1건/);
  assert.match(markdown, /패키지 변경 커밋 2개\): 호환성 변경 1건 · 커밋으로 정한 최소 버전 유형 `minor` \(호환성 변경\)/);
  assert.match(markdown, /  - size에서 lg와 xl을 제거한다 \(`bbbbbbb`\)/);
  assert.match(markdown, /- 참고: 기준 원본이 HEAD의 조상이 아닙니다\./);
  assert.match(markdown, /\| 타입·속성 \| `dist\/index\.d\.ts` \| `Button\.size` 외 2개 \(`Chip`, `Tag`\) \| 타입 축소: `"lg" \\\| "xl"` 제거 \|/);
  assert.match(markdown, /### 추가 \(3\)[\s\S]*외 1건은 생략했습니다/);
  assert.match(formatReport({
    baseline: { tag: 't', version: '1.0.0', source: 'e'.repeat(40) },
    candidate: { directory: '.', head: 'f'.repeat(40) },
    items: [], declarations: { ...declarations, changes: [] }, verdict: compareDeclarations([], []),
  }), /공개 API·스타일 차이가 없습니다/);
  assert.match(formatFailure('기준 태그를 찾을 수 없습니다.'), /\*\*비교 실패\*\* · 기준 태그를 찾을 수 없습니다\./);
  assert.equal(annotation('error', '비교: 실패, 확인', '첫 줄\n100%'), '::error title=비교%3A 실패%2C 확인::첫 줄%0A100%25');
});

// A repository with release commits off main, like the release branch, and a package
// whose own build script copies src to dist so the tagged version can be rebuilt.
function repository(t) {
  const root = folder(t, 'idf-ui-compat-repo-');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.org');
  git('config', 'user.name', 'Compatibility test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  const write = files => writeFiles(root, files);
  const commit = (subject, body) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', subject, ...(body ? ['-m', body] : []));
    return git('rev-parse', 'HEAD');
  };
  const release = (version, source) => {
    git('checkout', '-q', '--detach', source);
    write({ 'release.json': { status: 'ready', version, source } });
    git('tag', `idf-ui-react-v${version}`, commit(`chore(release): ${version} 게시를 준비한다`));
    git('checkout', '-q', 'main');
  };
  const build = () => execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: join(root, 'packages/react') });
  const worktrees = () => git('worktree', 'list', '--porcelain').split('\n').filter(line => line.startsWith('worktree ')).length;
  return { root, git, write, commit, release, build, worktrees };
}

const packageSource = ({ tone, tokens = false }) => ({
  'packages/react/package.json': manifest({
    '.': { types: './dist/index.d.ts', default: './dist/index.js' },
    './styles.css': './dist/styles.css',
    ...(tokens ? { './tokens.json': './dist/tokens.json' } : {}),
  }),
  'packages/react/scripts/build.mjs': "import { cpSync, rmSync } from 'node:fs';\nrmSync('dist', { recursive: true, force: true });\ncpSync('src', 'dist', { recursive: true });\n",
  'packages/react/src/index.js': 'export function Badge() { return ""; }\n',
  'packages/react/src/index.cjs': 'exports.Badge = () => "";\n',
  'packages/react/src/index.d.ts': `export declare function Badge(props: { tone?: ${tone} }): string;\n`,
  'packages/react/src/styles.css': ':root { --badge-gap: 4px; }\n',
  ...(tokens ? { 'packages/react/src/tokens.json': { schemaVersion: 1, space: { '--badge-gap': token('dimension', 4, '4px') } } } : {}),
});

function releasedRepository(t) {
  const repo = repository(t);
  repo.write(packageSource({ tone: "'info'" }));
  const first = repo.commit('feat(react): 배지를 추가한다');
  repo.release('0.9.0', first);
  repo.write(packageSource({ tone: "'info' | 'danger'" }));
  const second = repo.commit('feat(react): 위험 색을 추가한다');
  repo.release('0.10.0', second);
  repo.write({ 'site/guide.md': '# 안내\n' });
  repo.commit('docs(site): 안내를 추가한다');
  repo.write(packageSource({ tone: "'info'", tokens: true }));
  const head = repo.commit('feat(react)!: 위험 색을 제거한다', '배지 색을 정리한다.\n\nBREAKING CHANGE: tone에서 danger를 제거한다');
  return { ...repo, first, second, head };
}

test('the latest release tag is rebuilt in a disposable worktree and compared with the built candidate', async t => {
  const repo = releasedRepository(t);
  await assert.rejects(runCompatibility({ root: repo.root }), /후보 패키지의 빌드 결과가 없습니다/);
  repo.build();
  const result = await runCompatibility({ root: repo.root });
  assert.deepEqual(result.baseline, { tag: 'idf-ui-react-v0.10.0', version: '0.10.0', commit: repo.git('rev-parse', 'idf-ui-react-v0.10.0'), source: repo.second });
  assert.equal(result.candidate.head, repo.head);
  assert.deepEqual(sorted(result.items.map(tuple)), sorted([
    ['exports', 'compatible', './tokens.json', '공개 경로 추가'],
    ['types', 'breaking', 'Badge.tone', '타입 축소: `"danger"` 제거'],
    ['tokens', 'compatible', 'tokens.json', '신규 경로 (토큰 1개, 기준 버전에 없음)'],
  ]));
  // Only package commits count; the docs commit and the release commits stay out.
  assert.equal(result.declarations.packageCommits, 1);
  assert.deepEqual(result.declarations.changes.map(change => change.label), ['tone에서 danger를 제거한다']);
  assert.deepEqual(result.declarations.bump, { bump: 'minor', reason: '호환성 변경' });
  assert.equal(result.verdict.status, 'matched');
  assert.deepEqual(result.notes, []);
  assert.match(result.markdown, /기준 `idf-ui-react-v0\.10\.0`[\s\S]*### 호환성 변경 \(1\)[\s\S]*`Badge\.tone`/);
  assert.equal(repo.worktrees(), 1);
  assert.equal(repo.git('status', '--porcelain', '--untracked-files=no'), '');

  // An explicit older baseline widens the commit range; a declaration without a breaking difference is flagged.
  const older = await runCompatibility({ root: repo.root, base: '0.9.0' });
  assert.equal(older.baseline.source, repo.first);
  assert.equal(older.declarations.packageCommits, 2);
  assert.equal(older.verdict.status, 'unconfirmed');
  assert.ok(older.items.every(item => item.impact !== 'breaking'));
});

test('a baseline that cannot be read or built fails the comparison instead of reporting no change', async t => {
  const repo = releasedRepository(t);
  repo.build();
  await assert.rejects(runCompatibility({ root: repo.root, base: 'idf-ui-react-v9.9.9' }), /기준 태그 idf-ui-react-v9\.9\.9를 조회할 수 없습니다/);
  repo.git('tag', 'idf-ui-react-v2.0.0', repo.head);
  await assert.rejects(runCompatibility({ root: repo.root }), /기준 태그 idf-ui-react-v2\.0\.0의 release\.json을 읽을 수 없습니다/);
  await assert.rejects(runCompatibility({ root: repo.root, base: '0.10.0', build: () => { throw new Error('빌드 실패 표본'); } }), /빌드 실패 표본/);
  assert.equal(repo.worktrees(), 1);

  const empty = repository(t);
  empty.write(packageSource({ tone: "'info'" }));
  empty.commit('feat(react): 배지를 추가한다');
  await assert.rejects(runCompatibility({ root: empty.root }), /기준 태그\(idf-ui-react-vX\.Y\.Z\)를 찾을 수 없습니다/);
});

test('the command writes the report or the failure to the Actions summary', t => {
  const run = (cwd, summary) => spawnSync(process.execPath, [script], {
    cwd, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summary },
  });
  const summaries = folder(t, 'idf-ui-compat-summary-');
  const empty = repository(t);
  empty.write(packageSource({ tone: "'info'" }));
  empty.commit('feat(react): 배지를 추가한다');
  const failed = join(summaries, 'failed.md');
  const failure = run(empty.root, failed);
  assert.equal(failure.status, 1);
  assert.match(failure.stdout, /::error title=호환성 비교 실패::기준 태그/);
  assert.match(readFileSync(failed, 'utf8'), /\*\*비교 실패\*\*/);

  const repo = releasedRepository(t);
  repo.build();
  const reported = join(summaries, 'report.md');
  const success = run(repo.root, reported);
  assert.equal(success.status, 0, success.stderr);
  assert.match(success.stdout, /::notice title=공개 API·스타일 호환성::선언 1건과 실제 호환성 변경 1건/);
  assert.match(readFileSync(reported, 'utf8'), /## 공개 API·스타일 호환성[\s\S]*\*\*판정\*\*/);
});

test('v2 keeps control variables and size paths independent, including the last removed field', t => {
  const root = folder(t, 'idf-ui-compat-v2-');
  const version = control => snapshotPackage(writeFiles(root, {
    'package.json': { exports: { './tokens.json': './dist/tokens.json' } },
    'dist/tokens.json': { schemaVersion: 2, control },
  }));
  const height = token('dimension', 32);
  const variables = { '--ids-control-base-height': height, '--_ids-hidden': height };
  const before = version({ ...variables, sizes: { sm: { height } } });
  assert.deepEqual(compareSnapshots(before, version({ ...variables, sizes: { sm: {} } })).map(tuple), [
    ['tokens', 'breaking', 'control.sizes.sm.height', '토큰 삭제'],
  ]);
  const after = version({ sizes: { sm: { height: token('number', 32) } } });
  assert.deepEqual(sorted(compareSnapshots(before, after).map(tuple)), sorted([
    ['tokens', 'breaking', 'control › --ids-control-base-height', '토큰 삭제'],
    ['tokens', 'breaking', 'control.sizes.sm.height', '형식 변경: dimension → number'],
  ]));
});

// Keep the documentation and declarations fixed while actually moving the app
// marker or the selected state in a built React component.
function gridSnapshot(root, { moveSlot, moveState, removeSlot, internal = 'old', role = '데이터 행' } = {}) {
  const react = new URL('../packages/react/node_modules/react/index.js', import.meta.url).href;
  const directory = writeFiles(join(root, 'packages/react'), {
    'package.json': { type: 'module', exports: { '.': { types: './index.d.ts', default: './index.js' } } },
    'index.d.ts': `
      export interface Slots { row?: string; ${removeSlot ? '' : 'cell?: string;'} }
      export declare function DataGrid(props: { classNames?: Slots }): unknown;
    `,
    'index.js': `
      import { createElement as h } from '${react}';
      export function DataGrid({ classNames }) {
        const selected = { 'data-selected': 'true' };
        return h('table', null, h('tbody', null,
          h('tr', { className: ['${internal}', ${moveSlot ? "''" : 'classNames.row'}].join(' '), ...${moveState ? '{}' : 'selected'} },
            h('td', { className: [classNames.cell, ${moveSlot ? 'classNames.row' : "''"}].join(' '), ...${moveState ? 'selected' : '{}'} }))));
      }
    `,
    'scripts/public-states.json': [{
      component: 'DataGrid', part: 'row', role: '데이터 행', attribute: 'data-selected', values: ['true'], when: '선택 시',
    }],
  });
  writeFiles(root, {
    'site/pages/components/data-grid/api-reference.tsx': `<ClassNamesTable label="DataGrid classNames" rows={[
      ['row', '${role}', '행마다 1개'], ${removeSlot ? '' : "['cell', '셀', '열마다 1개']"}
    ]} />`,
  });
  return snapshotPackage(directory);
}

test('a shared classNames table describes each component named in its label', t => {
  const root = folder(t, 'idf-ui-compat-shared-slots-');
  gridSnapshot(root);
  writeFiles(root, {
    'site/pages/components/selection/api-reference.tsx': `<ClassNamesTable
      label="Checkbox / Radio / Switch classNames"
      rows={[[ 'control', '선택 표시', '1개' ]]} />`,
  });
  const snapshot = snapshotPackage(join(root, 'packages/react'));
  for (const name of ['Checkbox', 'Radio', 'Switch']) {
    assert.equal(snapshot.targets.slots[name + '.classNames.control'].role, '선택 표시');
  }
});

test('slot destinations and state owners come from the rendered build, independent of internal classes', t => {
  const root = folder(t, 'idf-ui-compat-render-');
  const base = gridSnapshot(root);
  assert.equal(base.targets.slots['DataGrid.classNames.row'].rendered, 'tr × 1');
  assert.equal(base.targets.slots['DataGrid.classNames.row'].role, '데이터 행');
  assert.deepEqual(compareSnapshots(base, gridSnapshot(root, { internal: 'renamed' })), []);
  const moved = compareSnapshots(base, gridSnapshot(root, { moveSlot: true, removeSlot: true }));
  const row = moved.find(item => item.section === 'slots' && item.item === 'DataGrid.classNames.row');
  assert.equal(row.impact, 'breaking');
  assert.match(row.detail, /tr × 1.*→.*td × 1/);
  assert.ok(moved.some(item => item.section === 'slots' && item.item === 'DataGrid.classNames.cell'
    && item.change === 'removed' && item.impact === 'breaking'));
  const [state] = compareSnapshots(base, gridSnapshot(root, { moveState: true }));
  assert.equal(state.item, 'DataGrid.row.data-selected');
  assert.equal(state.impact, 'breaking');
  assert.match(state.detail, /tr true.*→.*cell에서 확인/);
});

test('the state table reports rename, values, condition, target, removal and missing baselines separately', t => {
  const base = gridSnapshot(folder(t, 'idf-ui-compat-states-'));
  const original = base.targets.states[0];
  for (const [change, pattern] of [
    [{ attribute: 'data-checked' }, /data-selected.*→.*data-checked/],
    [{ values: ['yes'] }, /data-selected=true.*→.*data-selected=yes/],
    [{ when: '항상' }, /선택 시.*→.*항상/],
    [{ part: 'cell', role: '본문 셀' }, /row.*데이터 행.*→.*cell.*본문 셀/],
  ]) {
    const changed = { ...base, targets: { ...base.targets, states: [{ ...original, ...change }] } };
    const [entry] = compareSnapshots(base, changed);
    assert.equal(entry.section, 'states');
    assert.equal(entry.item, 'DataGrid.row.data-selected');
    assert.equal(entry.impact, 'breaking');
    assert.match(entry.detail, pattern);
  }
  const missing = { ...base, targets: { ...base.targets, states: undefined } };
  assert.deepEqual(compareSnapshots(missing, base), []);
  assert.equal(compareSnapshots(base, missing)[0].impact, 'breaking');
  assert.match(targetEvidence(missing.targets, base.targets).join('\n'), /공개 상태 표 · 최초 기준 생성/);
  assert.match(targetEvidence(missing.targets, missing.targets).join('\n'), /공개 상태 표 · 비교 불가/);
  assert.match(targetEvidence(base.targets, missing.targets).join('\n'), /후보 자료 누락/);
});

test('the summary distinguishes behavior review from breaking slot and state changes', t => {
  const before = gridSnapshot(folder(t, 'idf-ui-compat-evidence-'));
  before.targets.behavior = { initial: 'A', moved: 'B', closed: 'b', focused: true };
  const after = structuredClone(before);
  after.targets.behavior.focused = false;
  after.targets.slots['DataGrid.classNames.row'].rendered = 'td × 1';
  after.targets.states[0].attribute = 'data-checked';
  const items = compareSnapshots(before, after);
  const markdown = formatReport({
    baseline: { tag: 't', version: '1.0.0', source: 'a'.repeat(40) },
    candidate: { directory: 'packages/react', head: 'b'.repeat(40) },
    declarations: { packageCommits: 0, changes: [], bump: { bump: 'patch', reason: '수정' } },
    evidence: targetEvidence(before.targets, after.targets), items, verdict: compareDeclarations([], items),
  });
  assert.match(markdown, /호환성 변경 2건.*검토 필요 1건/);
  assert.match(markdown, /공개 슬롯 .*DataGrid\.classNames\.row.*tr × 1.*→.*td × 1/);
  assert.match(markdown, /공개 상태 .*DataGrid\.row\.data-selected.*→.*data-checked/);
  assert.match(markdown, /동작 예제 .*Tabs\.ArrowRight.*포커스 있음.*→.*포커스 없음/);
});
