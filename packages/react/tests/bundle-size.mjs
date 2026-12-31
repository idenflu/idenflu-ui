// Shared by tests/tree-shaking.test.mjs (built dist/) and scripts/package-consumer.mjs
// (installed tarball): the same samples, build options and budget for both.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

// Full catalog (259 Outline and 22 Fill). Individual samples retain their own zero growth allowance.
export const iconPickerLimit = 12_000;
const budgetFile = new URL('./bundle-size-budget.json', import.meta.url);

// Browser ESM, ES2022, minified, React external.
const sizeBuildOptions = { bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true, treeShaking: true, external: ['react', 'react-dom'] };

const sizeApps = { button: ['Button'], form: ['Button', 'TextField', 'Select'], 'data-grid': ['DataGrid'], 'code-block': ['CodeBlock'] };

function render(components, from) {
  return `import {createElement} from 'react';
import {${components.join(', ')}} from '${from}';
globalThis.app = [${components.map(component => `createElement(${component}, null, '저장')`).join(', ')}];
`;
}

// Large components that only a lazily loaded route uses. The first screen keeps the size of the form sample.
export const sizeRoutes = { 'gantt-route': 'GanttChart', 'kanban-route': 'KanbanBoard', 'editor-route': 'RichTextEditor' };

// Icon entries on their own, so drawings or name lists cannot leak from one into another unnoticed.
function iconFiles({ icons, dynamic, names }) {
  const list = `import {iconNames, fillIconNames} from '${names}';\n`;
  const icon = `import {createElement} from 'react';\nimport {Icon} from '${dynamic}';\n`;
  return {
    'icon-static': `import {createElement} from 'react';\nimport {PlusIcon} from '${icons}';\nglobalThis.app = createElement(PlusIcon);\n`,
    'icon-names': `${list}globalThis.app = [iconNames, fillIconNames];\n`,
    'icon-dynamic': `${icon}globalThis.app = name => createElement(Icon, {name});\n`,
    'icon-picker': `${icon}${list}globalThis.app = [iconNames.map(name => createElement(Icon, {key: name, name})), fillIconNames];\n`,
  };
}

function sampleFiles({ js, css, icons = `${js}/icons`, dynamic = `${icons}/dynamic`, names = `${icons}/names` }) {
  return {
    ...Object.fromEntries(Object.entries(sizeApps).map(([name, components]) => [name, { 'entry.js': render(components, js) }])),
    ...Object.fromEntries(Object.entries(iconFiles({ icons, dynamic, names })).map(([name, code]) => [name, { 'entry.js': code }])),
    // CodeBlock only on a lazily loaded route: shows what the first screen still downloads.
    'code-block-route': {
      'entry.js': `${render(['Button'], js)}globalThis.route = () => import('./page.js');\n`,
      'page.js': render(['CodeBlock'], js),
    },
    ...Object.fromEntries(Object.entries(sizeRoutes).map(([name, component]) => [name, {
      'entry.js': `${render(sizeApps.form, js)}globalThis.route = () => import('./page.js');\n`,
      'page.js': render([component], js),
    }])),
    // styles.css is shared by every app, so CSS and fonts are measured once.
    styles: { 'entry.js': `import '${css}';\n` },
  };
}

function moduleName(file) {
  const path = file.replace(/^[\w-]+:/, '');
  const offset = path.lastIndexOf('node_modules/');
  const [scope, name, ...rest] = offset < 0 ? ['@idenflu', 'idf-ui-react', ...path.split('/')] : path.slice(offset + 'node_modules/'.length).split('/');
  if (offset < 0 && rest[0] !== 'dist') return '(app)';
  const pkg = scope.startsWith('@') ? `${scope}/${name}` : scope;
  if (pkg !== '@idenflu/idf-ui-react') return pkg;
  // The package ships one file per module. A folder, such as one component, is the most useful unit;
  // files at the top and the icon entries stand for themselves.
  const [dist, area, folder] = rest;
  if (rest.length === 2 || (area === 'icons' && rest.length === 3)) return `${pkg}/${rest.join('/')}`;
  return `${pkg}/${dist}/${area}${rest.length > 3 ? `/${folder}` : ''}`;
}

/**
 * Bundles every sample from `resolveDir` with the given esbuild `build`.
 * `from.js` and `from.css` are the import specifiers of the package entry and styles.css. The icon
 * entries follow the package paths under `from.js` unless `from.icons`, `from.dynamic` and `from.names` are given.
 */
export async function measureSizeSamples({ build, resolveDir, from }) {
  const results = {};
  for (const [name, files] of Object.entries(sampleFiles(from))) {
    const result = await build({
      ...sizeBuildOptions,
      absWorkingDir: resolveDir,
      entryPoints: ['size-sample:entry.js'],
      outdir: resolve(resolveDir, '.size-samples', name),
      splitting: Object.keys(files).length > 1,
      write: false,
      metafile: true,
      logLevel: 'silent',
      loader: { '.woff2': 'file' },
      assetNames: 'assets/[name]-[hash]',
      plugins: [{
        name: 'size-samples',
        setup(plugin) {
          plugin.onResolve({ filter: /^size-sample:/ }, args => ({ path: args.path.slice('size-sample:'.length), namespace: 'size-sample' }));
          plugin.onResolve({ filter: /^\.\/page\.js$/ }, args => args.namespace === 'size-sample' ? { path: 'page.js', namespace: 'size-sample' } : undefined);
          plugin.onLoad({ filter: /.*/, namespace: 'size-sample' }, args => ({ contents: files[args.path], loader: 'js', resolveDir }));
        },
      }],
    });
    const contents = new Map(result.outputFiles.map(file => [file.path, file.contents]));
    const outputs = Object.entries(result.metafile.outputs).map(([file, output]) => ({ ...output, file, contents: contents.get(resolve(resolveDir, file)) }));
    // Initial files are the entry and its static imports; dynamic imports load later. esbuild also writes the
    // target of an import() in code it dropped, which no file reaches, so it counts for neither.
    const byFile = new Map(outputs.map(output => [output.file, output]));
    const reach = kinds => {
      const files = new Set();
      // Dynamically imported files are entry points in the metafile too.
      const pending = outputs.filter(output => output.entryPoint === 'size-sample:entry.js').map(output => output.file);
      while (pending.length) {
        const file = pending.pop();
        if (files.has(file) || !byFile.has(file)) continue;
        files.add(file);
        for (const item of byFile.get(file).imports) if (kinds.includes(item.kind) && !item.external) pending.push(item.path);
      }
      return files;
    };
    const initial = reach(['import-statement']), reached = reach(['import-statement', 'dynamic-import']);
    const scripts = outputs.filter(output => output.file.endsWith('.js') && reached.has(output.file));
    const gzip = list => list.reduce((total, output) => total + gzipSync(output.contents).length, 0);
    const initialScripts = scripts.filter(output => initial.has(output.file));
    const modules = {};
    for (const output of initialScripts) {
      for (const [file, input] of Object.entries(output.inputs)) {
        if (input.bytesInOutput) modules[moduleName(file)] = (modules[moduleName(file)] ?? 0) + input.bytesInOutput;
      }
    }
    delete modules['(app)'];
    const code = initialScripts.map(output => Buffer.from(output.contents).toString()).join('\n');
    const css = outputs.filter(output => output.file.endsWith('.css'));
    const fonts = outputs.filter(output => output.file.endsWith('.woff2'));
    results[name] = {
      gzip: name === 'styles' ? gzip(css) : gzip(initialScripts),
      deferredGzip: gzip(scripts.filter(output => !initial.has(output.file))),
      modules: Object.fromEntries(Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))),
      classes: [...new Set(code.match(/\bids[A-Z][A-Za-z]*/g))].sort(),
      inputs: Object.keys(result.metafile.inputs),
      kept: [...new Set(outputs.flatMap(output => Object.entries(output.inputs).filter(([, input]) => input.bytesInOutput > 0).map(([file]) => file)))],
      ...(name === 'styles' && { fonts: { count: fonts.length, bytes: fonts.reduce((total, output) => total + output.contents.length, 0) } }),
    };
  }
  return results;
}

export async function readSizeBudget() {
  return JSON.parse(await readFile(budgetFile, 'utf8'));
}

/** Rewrites the measured values and keeps each sample's allowance. */
export async function writeSizeBudget(results) {
  const budget = await readSizeBudget().catch(() => ({ samples: {} }));
  const samples = Object.fromEntries(Object.entries(results).map(([name, { gzip, deferredGzip, modules, classes, fonts }]) => [name, {
    // A new route starts with the allowance of the form screen it extends.
    allowance: budget.samples[name]?.allowance ?? (name in sizeRoutes ? budget.samples.form?.allowance ?? 0 : 0),
    gzip, deferredGzip, ...(fonts && { fonts }), modules, classes,
  }]));
  await writeFile(budgetFile, JSON.stringify({ ...budget, samples }, null, 2) + '\n');
}

const bytes = value => `${value.toLocaleString('en-US')} B`;
const signed = value => `${value >= 0 ? '+' : '-'}${bytes(Math.abs(value))}`;

/** Returns a size report and the samples that grew past their allowance, with the grown modules. */
export function compareSizeBudget(results, budget) {
  const report = [];
  const failures = [];
  const styles = results.styles;
  for (const name of new Set([...Object.keys(budget.samples), ...Object.keys(results)])) {
    const before = budget.samples[name];
    const after = results[name];
    if (!before || !after) {
      failures.push(`${name}: ${before ? '측정 표본이 없습니다' : '크기 기준이 없습니다'}`);
      continue;
    }
    const kind = name === 'styles' ? 'CSS' : 'JS';
    const growth = after.gzip - before.gzip;
    let line = `${name}: ${kind} gzip ${bytes(before.gzip)} → ${bytes(after.gzip)} (${signed(growth)}, 허용 +${bytes(before.allowance)})`;
    if (after.deferredGzip || before.deferredGzip) line += `, 지연 로드 ${bytes(before.deferredGzip)} → ${bytes(after.deferredGzip)}`;
    if (after.fonts) line += `, 글꼴 ${after.fonts.count}개 ${bytes(after.fonts.bytes)}`;
    else if (styles?.fonts) line += `, 최초 방문 합계(JS+CSS+글꼴) ${bytes(after.gzip + styles.gzip + styles.fonts.bytes)}`;
    report.push(line);
    const problems = [];
    if (growth > before.allowance) problems.push(`${kind} gzip이 허용 증가량을 넘었습니다`);
    if (after.deferredGzip - before.deferredGzip > before.allowance) problems.push('지연 로드 JS가 허용 증가량을 넘었습니다');
    if (before.fonts && (after.fonts?.count !== before.fonts.count || after.fonts.bytes > before.fonts.bytes)) {
      problems.push(`글꼴이 ${before.fonts.count}개 ${bytes(before.fonts.bytes)}에서 ${after.fonts?.count ?? 0}개 ${bytes(after.fonts?.bytes ?? 0)}로 바뀌었습니다`);
    }
    if (!problems.length) continue;
    const grown = Object.entries(after.modules)
      .map(([module, size]) => [module, before.modules[module] ?? 0, size])
      .filter(([, previous, size]) => size > previous)
      .sort((a, b) => (b[2] - b[1]) - (a[2] - a[1]))
      .map(([module, previous, size]) => `    ${module}: ${bytes(previous)} → ${bytes(size)} (${signed(size - previous)})`);
    const added = after.classes.filter(name => !before.classes.includes(name));
    failures.push([
      `${line}\n  ${problems.join(', ')}`,
      kind === 'CSS' ? '' : grown.length ? `  증가한 모듈(minify 후 출력 바이트):\n${grown.join('\n')}` : '  증가한 모듈: 없음',
      added.length ? `  새로 포함된 컴포넌트 클래스: ${added.join(', ')}` : '',
    ].filter(Boolean).join('\n'));
  }
  return { report, failures };
}

export const sizeBudgetHint = '의도한 변경이면 패키지를 빌드한 뒤 UPDATE_BUNDLE_SIZE=1 node --test packages/react/tests/tree-shaking.test.mjs로 기준을 갱신하고, 늘어난 이유를 커밋에 남깁니다.';
