import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareSizeBudget, iconPickerLimit, measureSizeSamples, readSizeBudget, sizeBudgetHint } from '../packages/react/tests/bundle-size.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = join(root, 'packages/react');
const packageRequire = createRequire(join(packageRoot, 'package.json'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const consumerStyles = ['normalize.css', 'styles.css'];
const styleImports = consumerStyles.map(name => `import '@idenflu/idf-ui-react/${name}';`).join('\n');

export async function verifyInstalledPackage({ reactVersions, packFrom = packageRoot, build = false, saveTarball } = {}) {
  const metadata = JSON.parse(await readFile(join(packFrom, 'package.json'), 'utf8'));
  const versions = reactVersions ?? [metadata.devDependencies.react];
  if (!versions.length || versions.some(version => !/^\d+\.\d+\.\d+$/.test(version))) throw new Error('React 버전은 18.3.1처럼 지정하세요.');
  const temporary = await realpath(await mkdtemp(join(tmpdir(), 'idf-ui-react-package-')));
  const env = { ...process.env, NODE_ENV: 'development', npm_config_cache: join(temporary, '.npm-cache'), npm_config_registry: 'https://registry.npmjs.org' };
  // Do not let an inherited NODE_PATH resolve the workspace's React or runtime dependencies.
  delete env.NODE_PATH;
  const run = (command, args, { cwd, capture = false }) => {
    const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, timeout: 300_000 });
    if (!capture && result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${command} 검증 실패 (${result.status})`);
    return result.stdout;
  };
  try {
    if (build) run(process.execPath, [join(packFrom, 'scripts/build.mjs')], { cwd: packFrom });
    const [packed] = JSON.parse(run(npm, ['pack', '--json', '--ignore-scripts', '--pack-destination', temporary], { cwd: packFrom, capture: true }));
    assert.equal(packed.version, metadata.version);
    assert.equal(packed.name, metadata.name);
    for (const name of consumerStyles) {
      assert.ok(packed.files.some(file => file.path === `dist/${name}`), `tarball includes ${name}`);
    }
    for (const name of ['base.css', 'tokens.css', 'fields.css', 'theme.css', 'reset.css']) {
      assert.ok(!packed.files.some(file => file.path === `dist/${name}`), `tarball no longer includes ${name}`);
    }
    assert.ok(packed.files.every(file => !/^(?:src|site|node_modules)\//.test(file.path)), 'tarball excludes implementation and docs site sources');
    for (const path of ['skills/ds-use/SKILL.md', 'skills/ds-use/scripts/inspect-package.mjs']) {
      assert.ok(packed.files.some(file => file.path === path), `tarball includes ${path}`);
    }
    // Pack once. Every React version installs these exact bytes in its own project.
    const archive = join(temporary, packed.filename);
    for (const version of versions) {
      const consumer = join(temporary, 'consumer-' + version);
      await mkdir(consumer);
      await verifyConsumer(consumer, archive, packed.version, version, (command, args) => run(command, args, { cwd: consumer }));
    }
    const digest = createHash('sha512').update(await readFile(archive)).digest('base64');
    assert.equal('sha512-' + digest, packed.integrity, 'the tested archive must match npm pack');
    if (saveTarball) await copyFile(archive, saveTarball);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

async function verifyConsumer(consumer, archive, packageVersion, version, run) {
  const typeMajor = version.split('.')[0];
  await writeFile(join(consumer, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    dependencies: { '@idenflu/idf-ui-react': `file:${archive}`, react: version, 'react-dom': version },
    devDependencies: { '@types/react': `^${typeMajor}.0.0`, '@types/react-dom': `^${typeMajor}.0.0` },
  }, null, 2));
  // npm installs the actual release tarball and all runtime dependencies. Nothing
  // is copied into node_modules or resolved through a workspace alias.
  run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false']);
  run(npm, ['ls', '--all']);
  const installed = join(consumer, 'node_modules/@idenflu/idf-ui-react');
  assert.equal((await lstat(installed)).isSymbolicLink(), false, 'package installation is not a workspace symlink');
  assert.equal(await realpath(installed), installed);
  const installedVersion = async name =>
    JSON.parse(await readFile(join(consumer, 'node_modules', name, 'package.json'), 'utf8')).version;
  assert.equal(await installedVersion('@idenflu/idf-ui-react'), packageVersion);
  assert.equal(await installedVersion('react'), version);
  assert.equal(await installedVersion('react-dom'), version);
  // Apps link the bundled ds-use skill from node_modules, so its tool must work from the installed package.
  const inspected = JSON.parse(run(process.execPath, [join(installed, 'skills/ds-use/scripts/inspect-package.mjs'), '@idenflu/idf-ui-react', consumer]));
  assert.equal(inspected.version, packageVersion);

  const fixture = join(consumer, 'package-consumer.fixture.cjs');
  await cp(join(packageRoot, 'tests/package-consumer.fixture.cjs'), fixture);
  for (const format of ['esm', 'cjs']) run(process.execPath, [fixture, `--format=${format}`]);
  await verifyConsumerTypes(consumer, run);
  await verifyConsumerBundle(consumer, run);
  await verifyTokenJson(consumer, installed, run);

  const hydrationFixture = join(consumer, 'ssr-hydration.fixture.cjs');
  await cp(join(packageRoot, 'tests/ssr-hydration.fixture.cjs'), hydrationFixture);
  for (const format of ['esm', 'cjs']) {
    const shared = [`--format=${format}`, `--markup=${join(consumer, `${format}-ssr.html`)}`, `--jsdom-from=${join(packageRoot, 'package.json')}`];
    // Server and hydration run in independent processes so browser feature
    // detection and useLayoutEffect decisions cannot leak between modes.
    run(process.execPath, [hydrationFixture, '--mode=ssr', ...shared]);
    run(process.execPath, [hydrationFixture, '--mode=hydrate', ...shared]);
  }
  console.log(`React ${version}: 실제 tarball 설치, ESM/CJS, 타입, CSS·자산 번들, SSR/hydration 통과`);
}

// The canvas legend from the installation guide: it reads tokens.json for the canvas's theme.
const tokenLegend = `import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };

type Theme = keyof typeof tokens.themes;
type ColorToken = keyof typeof tokens.color;

const series: { label: string; color: ColorToken }[] = [
  { label: '완료', color: '--ids-success' },
  { label: '검토 필요', color: '--ids-warning' },
  { label: '오류', color: '--ids-danger' },
];

export function drawLegend(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const theme: Theme = canvas.closest('[data-theme="dark"]') ? 'dark' : 'light';
  const color = (name: ColorToken) => tokens.color[name][theme].value;
  const gap = tokens.space['--ids-space-02'][theme].value;
  const size = tokens.typography['--ids-font-size-caption'][theme].value;
  const family = tokens.typography['--ids-font-family-body'][theme].value;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = \`\${size}px \${family}\`;
  context.textBaseline = 'middle';
  let x = 0;
  for (const item of series) {
    context.fillStyle = color(item.color);
    context.fillRect(x, (canvas.height - size) / 2, size, size);
    x += size + gap;
    context.fillStyle = color('--ids-text');
    context.fillText(item.label, x, canvas.height / 2);
    x += context.measureText(item.label).width + gap * 2;
  }
}
`;

// tokens.json is read directly from the installed package and stays out of component bundles.
async function verifyTokenJson(consumer, installed, run) {
  const file = await readFile(join(installed, 'dist/tokens.json'), 'utf8');
  const tokens = JSON.parse(file);
  assert.equal(tokens.schemaVersion, 2);
  assert.ok(!('scoped' in tokens));
  assert.doesNotMatch(file, /--_|\.ids[A-Z]/);
  for (const size of ['sm', 'md', 'lg']) {
    for (const field of ['height', 'paddingInline']) {
      const token = tokens.control.sizes[size][field];
      assert.equal(token.type, 'dimension');
      for (const theme of ['light', 'dark']) {
        const { value, css, references } = token[theme];
        assert.ok(Number.isFinite(value));
        assert.match(css, /var\(--ids-/);
        assert.ok(references.length && references.every(name => name.startsWith('--ids-')));
      }
    }
  }
  assert.deepEqual(Object.keys(tokens.themes), ['light', 'dark']);
  for (const category of ['color', 'space', 'typography']) {
    assert.ok(Object.keys(tokens[category]).length > 0, `tokens.json has ${category} tokens`);
    for (const [name, token] of Object.entries(tokens[category])) {
      for (const theme of ['light', 'dark']) assert.notEqual(token[theme].value, null, `${name} ${theme} has a default value`);
    }
  }
  // Node reads the same file through the export map with an import attribute or require().
  await writeFile(join(consumer, 'tokens-node.mjs'), `import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };
const require = createRequire(import.meta.url);
const path = require.resolve('@idenflu/idf-ui-react/tokens.json');
assert.match(path, /node_modules[\\\\/]@idenflu[\\\\/]idf-ui-react[\\\\/]dist[\\\\/]tokens\\.json$/);
assert.deepEqual(tokens, JSON.parse(readFileSync(path, 'utf8')));
assert.deepEqual(require('@idenflu/idf-ui-react/tokens.json'), tokens);
console.log('tokens.json: ESM import 속성과 require로 읽기 통과');
`);
  run(process.execPath, [join(consumer, 'tokens-node.mjs')]);
  // The documented example type checks against the published JSON.
  await writeFile(join(consumer, 'tokens-legend.mts'), tokenLegend);
  const tsc = packageRequire.resolve('typescript/lib/tsc.js');
  run(process.execPath, [tsc, '--noEmit', '--strict', '--resolveJsonModule', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--target', 'ES2022', '--lib', 'ES2022,DOM', 'tokens-legend.mts']);
  // A bundled legend keeps the JSON and draws each theme's colors and font.
  const legend = await bundleApp(consumer, 'tokens-legend', tokenLegend, { minify: true });
  assert.ok(legend.kept.some(path => path.endsWith('@idenflu/idf-ui-react/dist/tokens.json')), 'the legend bundle includes tokens.json');
  await writeFile(join(consumer, 'tokens-legend-run.mjs'), `import assert from 'node:assert/strict';
import { drawLegend } from './out/tokens-legend/tokens-legend.js';
const tokens = ${file.trim()};
const drawn = {};
for (const theme of ['light', 'dark']) {
  const fills = [];
  let font = '';
  const context = { clearRect() {}, fillRect() {}, fillText() {}, measureText: text => ({ width: text.length * 10 }), textBaseline: '',
    set fillStyle(value) { fills.push(value); }, set font(value) { font = value; } };
  drawLegend({ width: 320, height: 40, getContext: () => context, closest: selector => theme === 'dark' && selector === '[data-theme="dark"]' ? {} : null });
  assert.deepEqual(fills, ['--ids-success', '--ids-text', '--ids-warning', '--ids-text', '--ids-danger', '--ids-text'].map(name => tokens.color[name][theme].value));
  assert.equal(font, tokens.typography['--ids-font-size-caption'][theme].value + 'px ' + tokens.typography['--ids-font-family-body'][theme].value);
  drawn[theme] = fills;
}
assert.notDeepEqual(drawn.light, drawn.dark);
console.log('tokens.json: 캔버스 범례가 라이트·다크 값을 사용');
`);
  run(process.execPath, [join(consumer, 'tokens-legend-run.mjs')]);
  // A component app parses the package entries and styles.css but never the JSON.
  const components = await bundleApp(consumer, 'tokens-free-components', `import {createElement} from 'react';
import {Button, Select, DataGrid} from '@idenflu/idf-ui-react';
import {SearchIcon} from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';
(globalThis as any).app = [Button, Select, DataGrid, SearchIcon].map(component => createElement(component as any));
`, { external: ['react', 'react-dom'] });
  assert.ok(components.inputs.some(path => path.endsWith('@idenflu/idf-ui-react/dist/index.js')), 'the component app parses the package entry');
  assert.ok(!components.inputs.some(path => path.endsWith('tokens.json')), 'a component app bundle does not include tokens.json');
  console.log('tokens.json: 설치 경로 읽기, 타입, 범례 번들 포함, 컴포넌트 번들 제외 통과');
}

async function verifyConsumerTypes(consumer, run) {
  const source = `import * as React from 'react';
import { Select, Grid, Dialog, type SelectProps, type GridProps } from '@idenflu/idf-ui-react';
import { BellFillIcon, SearchIcon, type SvgIconProps } from '@idenflu/idf-ui-react/icons';
import { Icon, type IconProps, type IconVariant } from '@idenflu/idf-ui-react/icons/dynamic';
import { iconNames, fillIconNames, type IconName, type FillIconName } from '@idenflu/idf-ui-react/icons/names';
${styleImports}
const options: SelectProps['options'] = [{value: 'design', label: '디자인'}];
const select: React.ComponentProps<typeof Select> = { label: '담당 팀', options, ref: React.createRef<HTMLButtonElement>() };
const grid: GridProps = { container: true, columns: {xs: 1, sm: 2, lg: 3}, gap: "space-04", rowGap: {md: 'var(--ids-space-06)'} };
const icon = {size: 20, label: '검색', ref: React.createRef<SVGSVGElement>()} satisfies SvgIconProps;
const names: readonly IconName[] = iconNames;
const filled: readonly FillIconName[] = fillIconNames;
const variant: IconVariant = 'fill';
interface MenuIconProps<Name extends IconName> extends IconProps<Name> { active?: boolean }
const menuIcon: MenuIconProps<'bell'> = {name: 'bell', variant, label: '알림'};
React.createElement(Select, select);
React.createElement(Grid, grid, React.createElement(Grid, {size: 'full'}));
React.createElement(SearchIcon, icon);
React.createElement(BellFillIcon);
React.createElement(Icon<'bell'>, {...menuIcon, ref: React.createRef<SVGSVGElement>()});
// @ts-expect-error A literal name must be in the catalog.
const unknownIcon: IconProps = {name: 'missing-icon'};
// @ts-expect-error Search only has an outline.
const unsupportedFill: MenuIconProps<'search'> = {name: 'search', variant: 'fill'};
React.createElement(Dialog, {open: false, modal: false, onOpenChange: () => {}});
// @ts-expect-error Select forwards its button, not an input element.
const invalid: React.ComponentProps<typeof Select> = {label: '오류', options: [], ref: React.createRef<HTMLInputElement>()};
// @ts-expect-error Grid accepts only named breakpoints.
const invalidGrid: GridProps = {columns: {tablet: 2}};
`;
  // NodeNext selects the ESM declarations for .mts and CJS declarations for .cts.
  for (const extension of ['mts', 'cts']) await writeFile(join(consumer, `consumer.${extension}`), source);
  const tsc = packageRequire.resolve('typescript/lib/tsc.js');
  run(process.execPath, [tsc, '--noEmit', '--strict', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--target', 'ES2020', '--lib', 'ES2020,DOM,DOM.Iterable', '--types', 'react,react-dom', 'consumer.mts', 'consumer.cts']);
}

async function bundleApp(consumer, name, source, options = {}) {
  const { build } = packageRequire('esbuild');
  await writeFile(join(consumer, `${name}.tsx`), source);
  const result = await build({ absWorkingDir: consumer, entryPoints: [`${name}.tsx`], bundle: true, format: 'esm', platform: 'browser', outdir: join(consumer, 'out', name), metafile: true, loader: { '.woff2': 'file' }, assetNames: 'assets/[name]-[hash]', logLevel: 'silent', ...options });
  const inputs = Object.keys(result.metafile.inputs);
  for (const file of inputs) {
    const path = relative(consumer, resolve(consumer, file));
    assert.ok(!path.startsWith('..') && !isAbsolute(path), `${name}: bundle input stays in the installed consumer: ${file}`);
  }
  const outputs = Object.entries(result.metafile.outputs).map(([file, output]) => ({ file: resolve(consumer, file), ...output }));
  // metafile.inputs lists every parsed file; outputs show what the app actually keeps.
  const kept = [...new Set(outputs.flatMap(output =>
    Object.entries(output.inputs).filter(([, input]) => input.bytesInOutput > 0).map(([file]) => file)))];
  const grammar = inputs.find(file => file.endsWith('@idenflu/idf-ui-react/dist/highlight-code.js'));
  assert.ok(!kept.includes(grammar), `${name}: unused CodeBlock grammars are removed`);
  const packageStyles = kept.filter(file => /@idenflu\/idf-ui-react\/dist\/[^/]+\.css$/.test(file)).map(file => file.split('/').at(-1));
  return { inputs, kept, outputs, packageStyles, grammar };
}

async function verifyConsumerBundle(consumer, run) {
  const app = `import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {Button, Select, Grid} from '@idenflu/idf-ui-react';
import {SearchIcon} from '@idenflu/idf-ui-react/icons';
`;
  const render = `createRoot(document.getElementById('root')!).render(<Grid columns={{base:1,sm:2}}><Button><SearchIcon />검색</Button><Select label="팀" options={[{value:'design',label:'디자인'}]} /></Grid>);\n`;
  // The stylesheet carries fonts. SVG drawings come from the imported components.
  const recommended = await bundleApp(consumer, 'styles-only', `${app}import '@idenflu/idf-ui-react/styles.css';\n${render}`);
  assert.ok(recommended.grammar, 'CodeBlock grammars are isolated in the ESM package');
  assert.deepEqual(recommended.packageStyles, ['styles.css'], 'the recommended app loads only styles.css');
  assert.ok(recommended.kept.some(file => file.endsWith('.woff2')), 'styles.css alone resolves the published fonts');
  assert.ok(recommended.outputs.some(output => output.file.endsWith('.woff2')), 'styles.css alone emits the font files');
  const css = recommended.outputs.find(output => output.file.endsWith('.css'));
  assert.ok(css, 'styles.css emits a stylesheet');
  const styles = await readFile(css.file, 'utf8');
  assert.match(styles, /\.idsIcon-root\b/, 'the recommended stylesheet styles SVG icons');
  assert.doesNotMatch(styles, /\.icon-|--icon\b|\bmask(?:-image)?\s*:[^;{}]*url\(/, 'legacy icon classes and masks stay out of the stylesheet');
  // normalize.css is the only optional stylesheet and goes before styles.css.
  const normalized = await bundleApp(consumer, 'normalized-styles', `${app}${styleImports}\n${render}`);
  assert.deepEqual(normalized.packageStyles.sort(), [...consumerStyles].sort(), 'normalize.css bundles next to styles.css');
  assert.ok(normalized.kept.some(file => file.endsWith('.woff2')), 'normalize.css with styles.css resolves the published fonts');
  await verifyTreeShaking(consumer, run);
  console.log('독립 소비자: ESM/CJS 타입, styles.css 단독·normalize.css 번들, 폰트·SVG 아이콘 통과');
}

// Browser ESM, ES2022, minified, React external: compares what each app keeps.
async function verifyTreeShaking(consumer, run) {
  const options = { minify: true, target: 'es2022', treeShaking: true, external: ['react', 'react-dom'] };
  // Same samples and budget as packages/react/tests/tree-shaking.test.mjs, built from the installed package.
  const results = await measureSizeSamples({ build: packageRequire('esbuild').build, resolveDir: consumer, from: { js: '@idenflu/idf-ui-react', css: '@idenflu/idf-ui-react/styles.css' } });
  const grammar = file => file.endsWith('@idenflu/idf-ui-react/dist/highlight-code.js');
  for (const [name, result] of Object.entries(results)) {
    for (const file of result.inputs.filter(file => !file.startsWith('size-sample:'))) {
      const path = relative(consumer, resolve(consumer, file));
      assert.ok(!path.startsWith('..') && !isAbsolute(path), `size-${name}: bundle input stays in the installed consumer: ${file}`);
    }
    if (name === 'styles') continue;
    const modules = Object.keys(result.modules).map(module => name.startsWith('icon-') ? module : module.replace(/^(@idenflu\/idf-ui-react)\/.*$/, '$1'));
    console.log(`트리 셰이킹 ${name}: JS gzip ${result.gzip} B, 모듈 ${[...new Set(modules)].join(', ')}, 클래스 ${result.classes.join(' ')}`);
  }
  for (const name of ['button', 'form', 'data-grid']) assert.ok(!results[name].kept.some(grammar), `size-${name}: unused CodeBlock grammars are removed`);
  assert.ok(results['code-block'].kept.some(grammar), 'a CodeBlock app keeps the grammar module');
  assert.deepEqual(results.button.classes, ['idsButton', 'idsControl', 'idsSpinner'], 'a Button-only app keeps only Button and its spinner');
  assert.deepEqual(Object.keys(results['icon-names'].modules), ['@idenflu/idf-ui-react/dist/icons/names.js'], 'names load only the data module');
  for (const name of ['button', 'icon-static', 'icon-names']) {
    assert.ok(!results[name].inputs.some(file => file.endsWith('/icons/dynamic.js')), `${name} does not import the dynamic renderer`);
  }
  assert.ok(results['icon-picker'].gzip <= iconPickerLimit, 'names and the dynamic renderer fit in 12 KB gzip');
  const types = await bundleApp(consumer, 'icon-types', `import type { IconName, FillIconName } from '@idenflu/idf-ui-react/icons/names';
import type { IconProps, IconVariant } from '@idenflu/idf-ui-react/icons/dynamic';
export type MenuIcon = IconProps<IconName> & { active?: FillIconName; variant?: IconVariant };
`, options);
  assert.deepEqual(types.kept, [], 'type-only imports add no runtime modules');
  for (const leaked of ['idsDatePicker', 'idsTimePicker', 'idsDialog', 'idsTree', 'idsDataGrid', 'idsToast']) {
    assert.ok(!results.form.classes.includes(leaked), `a small form app excludes ${leaked}`);
  }
  assert.ok(results.button.gzip < results.form.gzip && results.form.gzip < results['data-grid'].gzip, 'bundle size follows the imported components');
  const { report, failures } = compareSizeBudget(results, await readSizeBudget());
  console.log(`번들 크기 기준\n${report.join('\n')}`);
  assert.deepEqual(failures, [], `번들 크기 기준 초과\n${failures.join('\n')}\n${sizeBudgetHint}`);
  // The tree-shaken output still renders with the installed React version.
  await bundleApp(consumer, 'button-ssr', `import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Button} from '@idenflu/idf-ui-react';
import {SearchIcon} from '@idenflu/idf-ui-react/icons';
const markup = renderToStaticMarkup(createElement(Button, null, createElement(SearchIcon, {label: '검색'}), '검색'));
if (!/^<button[^>]+class="[^"]*\\bidsButton-root\\b[^>]*><svg[^>]+role="img"[^>]+aria-label="검색"[^>]*>.*<path /.test(markup)) throw new Error(markup);
`, { ...options, platform: 'node', outExtension: { '.js': '.mjs' } });
  run(process.execPath, [join(consumer, 'out/button-ssr/button-ssr.mjs')]);
}
