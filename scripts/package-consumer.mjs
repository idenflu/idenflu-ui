import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareSizeBudget, measureSizeSamples, readSizeBudget, sizeBudgetHint } from '../packages/react/tests/bundle-size.mjs';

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

async function verifyConsumerTypes(consumer, run) {
  const source = `import * as React from 'react';
import { Select, Grid, GridItem, Dialog, type SelectProps, type GridProps } from '@idenflu/idf-ui-react';
import { SearchIcon, type SvgIconProps } from '@idenflu/idf-ui-react/icons';
${styleImports}
const options: SelectProps['options'] = [{value: 'design', label: '디자인'}];
const select: React.ComponentProps<typeof Select> = { label: '담당 팀', options, ref: React.createRef<HTMLButtonElement>() };
const grid: GridProps = { columns: {base: 1, sm: 2, lg: 3}, gap: 16, rowGap: {md: 'var(--space-06)'} };
const icon: SvgIconProps = {size: 20, label: '검색'};
React.createElement(Select, select);
React.createElement(Grid, grid, React.createElement(GridItem, {colSpan: 'full'}));
React.createElement(SearchIcon, icon);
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
  // The recommended entry alone must carry fonts and inline CSS icons.
  const recommended = await bundleApp(consumer, 'styles-only', `${app}import '@idenflu/idf-ui-react/styles.css';\n${render}`);
  assert.ok(recommended.grammar, 'CodeBlock grammars are isolated in the ESM package');
  assert.deepEqual(recommended.packageStyles, ['styles.css'], 'the recommended app loads only styles.css');
  assert.ok(recommended.kept.some(file => file.endsWith('.woff2')), 'styles.css alone resolves the published fonts');
  assert.ok(recommended.outputs.some(output => output.file.endsWith('.woff2')), 'styles.css alone emits the font files');
  const css = recommended.outputs.find(output => output.file.endsWith('.css'));
  assert.ok(css && (await readFile(css.file, 'utf8')).includes('data:image/svg+xml'), 'styles.css alone keeps CSS icons inlined as data URIs');
  // normalize.css is the only optional stylesheet and goes before styles.css.
  const normalized = await bundleApp(consumer, 'normalized-styles', `${app}${styleImports}\n${render}`);
  assert.deepEqual(normalized.packageStyles.sort(), [...consumerStyles].sort(), 'normalize.css bundles next to styles.css');
  assert.ok(normalized.kept.some(file => file.endsWith('.woff2')), 'normalize.css with styles.css resolves the published fonts');
  await verifyTreeShaking(consumer, run);
  console.log('독립 소비자: ESM/CJS 타입, styles.css 단독·normalize.css 번들, 폰트·인라인 아이콘 통과');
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
    const modules = Object.keys(result.modules).map(module => module.replace(/^(@idenflu\/idf-ui-react)\/.*$/, '$1'));
    console.log(`트리 셰이킹 ${name}: JS gzip ${result.gzip} B, 모듈 ${[...new Set(modules)].join(', ')}, 클래스 ${result.classes.join(' ')}`);
  }
  for (const name of ['button', 'form', 'data-grid']) assert.ok(!results[name].kept.some(grammar), `size-${name}: unused CodeBlock grammars are removed`);
  assert.ok(results['code-block'].kept.some(grammar), 'a CodeBlock app keeps the grammar module');
  assert.deepEqual(results.button.classes, ['idsButton', 'idsControl', 'idsSpinner'], 'a Button-only app keeps only Button and its spinner');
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
if (!/^<button[^>]+class="[^"]*\\bidsButton-root\\b[^>]*><svg[^>]+aria-label="검색"/.test(markup)) throw new Error(markup);
`, { ...options, platform: 'node', outExtension: { '.js': '.mjs' } });
  run(process.execPath, [join(consumer, 'out/button-ssr/button-ssr.mjs')]);
}
