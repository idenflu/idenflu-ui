// Runs the browser checks a change needs, on top of the mandatory smoke checks.
// Routine CI runs direct checks. Local impact analysis can also follow consumers,
// and release checks always run both complete suites.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { browserTests, registry } from './check-component-quality.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const components = 'packages/react/src/components';

/** Documentation routes that are not the folder name with an optional plural ending. */
export const routes = {
  button: ['buttons'], chart: ['charts'], chip: ['chips'], 'number-field': ['number-fields'],
  'text-field': ['text-fields'], 'text-area': ['text-fields'],
};

/** Extra spec name prefixes for a component folder, when a check is not named after it. */
export const mappings = {
  'date-picker': ['datepicker', 'date-range', 'picker', 'temporal', 'range'],
  'datetime-picker': ['datetime', 'picker', 'temporal', 'range'],
  'time-picker': ['picker', 'temporal', 'selection-visibility'],
  'file-upload': ['csv-import', 'request-feedback', 'copied-workflows'],
  'confirm-dialog': ['dialog', 'csv-import', 'request-feedback', 'copied-workflows'],
  'data-grid': ['csv-import', 'project-planning', 'project-workflow', 'project-workflows', 'request-feedback', 'screen-density'],
  card: ['screen-density'],
  'filter-bar': ['screen-density'],
  'gantt-chart': ['project-planning', 'work-boards'],
  'kanban-board': ['project-planning', 'work-boards'],
  'rich-text-editor': ['work-boards'],
  'number-field': ['order-form-lines'],
  select: ['order-form-lines', 'selection-visibility'],
  tabs: ['selection-visibility'],
  slider: ['selection-readonly'],
  dialog: ['overlays', 'processing-dialog', 'divided-dialog'],
  field: ['field', 'readonly-fields', 'required-mark', 'form-workflows'],
};

/** Documents the browser checks read, so they are not treated as text only. */
export const documents = {
  'docs/reference/react-components.md': ['tests/token-docs.spec.js'],
  'docs/reference/design-principles.md': ['site/shell.spec.cjs'],
};

// Paths that no browser check reads. Unit tests run in their own mandatory steps.
const noBrowser = [
  /\.md$/, /^docs\//, /^\.agents(\/|$)/, /^\.claude\//, /^LICENSE$/, /^\.gitignore$/,
  /^packages\/react\/(tests|skills)\//, /^(site\/)?tests\/[^/]+\.test\.mjs$/,
  /^tests\/visual\//, // the visual job compares these
];

const kebabPrefix = (file, prefix) => {
  const name = file.slice(file.lastIndexOf('/') + 1);
  return name.startsWith(prefix + '.') || name.startsWith(prefix + '-');
};

/** Folders that import a changed folder, directly or through another component. */
export function dependents(folder, sources) {
  const found = new Set([folder]);
  for (const current of found) {
    for (const [name, source] of Object.entries(sources)) {
      if (new RegExp(`from\\s+['"]\\.\\./${current}(?:/[^'"]*)?['"]`).test(source.code)) found.add(name);
    }
  }
  return [...found];
}

function componentSpecs(folder, sources, specs, records, direct = false) {
  const names = sources[folder]?.names ?? [];
  const folderRoutes = routes[folder] ?? [folder, folder + 's', folder + 'es'];
  const prefixes = [folder, ...folderRoutes, ...(mappings[folder] ?? [])];
  const evidence = new Set(names.flatMap(name => Object.values(records[name] ?? {}).map(check => check?.file)));
  return Object.keys(specs).filter(file => {
    if (prefixes.some(prefix => kebabPrefix(file, prefix)) || evidence.has(file)) return true;
    if (direct) return false;
    const source = specs[file];
    const imported = [...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]*(?:idf-ui-react|dist\/)[^'"]*['"]/g)]
      .flatMap(match => match[1].split(',').map(part => part.trim().split(/\s+as\s+/)[0]));
    return imported.some(name => names.includes(name)) ||
      folderRoutes.some(route => new RegExp(`components/${route}(?![\\w-])`).test(source));
  });
}

// Bound routine runs by spec files, not by killing a suite partway through it.
// Take edited tests first, then one file per target per round, including site examples.
export const directLimit = 10;
function directChecks({ changes, specs, sources, records, baseProblem }) {
  if (!changes) throw new Error(`브라우저 검사 기준 확인 실패: ${baseProblem}`);
  const edited = new Set();
  const stems = new Set();
  const targets = new Map();
  const reasons = [];
  const all = Object.keys(specs);
  const group = (name, find) => {
    if (targets.has(name)) return;
    const matches = find();
    targets.set(name, matches);
    reasons.push(`${name} → ${matches.join(', ') || '연결된 검사 없음'}`);
  };
  const documentGroup = (section, name) => group(`${section}/${name}`, () =>
    all.filter(spec => spec.startsWith('site/') && (kebabPrefix(spec, name) || specs[spec].includes(`${section}/${name}`))));
  for (const { path, from } of changes) {
    for (const file of [from, path].filter(Boolean)) {
      if (Object.hasOwn(specs, file)) {
        edited.add(file);
        reasons.push(`${file} 검사 파일 변경`);
      } else if (Object.hasOwn(documents, file)) {
        group(file, () => documents[file]);
      } else if (file.startsWith(components + '/')) {
        const folder = file.slice(components.length + 1).split('/')[0];
        stems.add(file.split('/').pop().split('.')[0].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase());
        group(folder, () => componentSpecs(folder, sources, specs, records, true));
      } else if (/^site\/pages\/(components|foundations|patterns|getting-started)\//.test(file)) {
        const [, , section, name] = file.split('/');
        documentGroup(section, name);
      } else if (file.startsWith('site/pages/templates/')) {
        // Every template document shares the same example and leads to the overview.
        const name = file.split('/')[3];
        group(`templates/${name}`, () => [`site/${name}-template.spec.cjs`, 'site/business-flows.spec.cjs', 'site/templates.spec.cjs', 'site/templates-theme.spec.cjs'].filter(spec => all.includes(spec)));
      } else if (/^site\/templates\/(?!shared\/)[^/]+\//.test(file)) {
        // One template: its own flow, then the checks every template has. Shared files stay with the common checks.
        const id = file.split('/')[2];
        group(`site/templates/${id}`, () => [`site/${id}-template.spec.cjs`, 'site/templates.spec.cjs', 'site/templates-theme.spec.cjs'].filter(spec => all.includes(spec)));
        // The project planning pattern imports the same screen and rules as the standalone template.
        if (id === 'projects') documentGroup('patterns', 'project-planning');
      } else if (/^site\/(layout-.*\.tsx|styles\/layout-.*\.css)$/.test(file)) {
        group('site/layout', () => ['site/layout-patterns.spec.cjs', 'site/workspace-routing.spec.cjs']);
      } else if (['site/routes.json', 'site/pages/index.ts', 'site/shell.tsx'].includes(file)) {
        group('site/shell', () => ['site/shell.spec.cjs', 'site/topbar.spec.cjs', 'site/document-navigation.spec.cjs']);
      } else if (!noBrowser.some(rule => rule.test(file))) {
        reasons.push(`${file} → 공통 검사만 실행`);
      }
    }
  }
  const candidates = new Set();
  const addRounds = groups => {
    for (let i = 0; groups.some(files => i < files.length); i++) {
      for (const files of groups) if (files[i]) candidates.add(files[i]);
    }
  };
  addRounds(Object.values(splitFiles([...edited].sort())));
  const exact = file => stems.has(file.split('/').pop().split('.')[0]);
  const groups = [...targets.values()].flatMap(matches => {
    const { tests, site } = splitFiles(matches.sort((a, b) => Number(exact(b)) - Number(exact(a))));
    return [tests, site];
  });
  addRounds(groups);
  const selected = [...candidates].slice(0, directLimit);
  const deferred = [...candidates].slice(directLimit);
  if (!reasons.length) reasons.push('추가 브라우저 검사가 필요한 변경 없음');
  return { scope: selected.length ? 'direct' : 'none', reasons, deferred, files: splitFiles(selected) };
}

const splitFiles = files => ({
  tests: files.filter(file => file.startsWith('tests/')), site: files.filter(file => file.startsWith('site/')),
});

/**
 * changes: [{status, path, from?}] as in `git diff --name-status -M`, or null when there is no usable base.
 * specs: {path: source} of every browser spec. sources: {folder: {names, code}} of package components.
 */
export function selectAffected({ changes, specs, sources, records = registry(), baseProblem, mode = 'affected' }) {
  if (mode === 'full') return { scope: 'full', reasons: ['전체 검사 지정'], files: splitFiles(Object.keys(specs).sort()) };
  if (mode === 'direct') return directChecks({ changes, specs, sources, records, baseProblem });
  if (mode !== 'affected') throw new Error(`알 수 없는 검사 범위: ${mode}`);
  const files = new Set();
  const reasons = [];
  let full = false;
  const widen = reason => { full = true; reasons.push(reason); };
  const take = (path, matches) => {
    for (const file of matches) files.add(file);
    reasons.push(`${path} → ${matches.join(', ')}`);
  };
  if (!changes) widen(`비교 기준을 확인할 수 없어 전체를 실행: ${baseProblem}`);
  for (const { status, path, from } of changes ?? []) {
    const moved = status === 'D' || status === 'R';
    if (/^(?:tests\/.+\.spec\.js|site\/.+\.spec\.cjs)$/.test(path) && !/^tests\/visual\//.test(path)) {
      if (moved) widen(`${from ?? path} 검사 파일 이동·삭제`);
      else if (!(path in specs)) widen(`${path} 검사 파일을 찾을 수 없음`);
      else take(path, [path]);
      continue;
    }
    if (documents[path] && !moved) { take(path, documents[path]); continue; }
    if (documents[from ?? path]) { widen(`${from ?? path} 검사가 읽는 문서 이동·삭제`); continue; }
    if (noBrowser.some(rule => rule.test(path)) && (!from || noBrowser.some(rule => rule.test(from)))) continue;
    if (moved) { widen(`${from ? from + ' → ' : ''}${path} 파일 이동·삭제`); continue; }
    const folder = path.startsWith(components + '/') && path.slice(components.length + 1).split('/')[0];
    if (folder && sources[folder]) {
      for (const name of dependents(folder, sources)) {
        const matches = componentSpecs(name, sources, specs, records);
        const label = name === folder ? path : `${path} (${name}에서 사용)`;
        if (matches.length) take(label, matches);
        else widen(`${label}: 연결된 브라우저 검사가 없음`);
      }
      continue;
    }
    const page = /^site\/pages\/(components|foundations|patterns|getting-started)\/([^/]+)\//.exec(path);
    if (page) {
      const [, section, name] = page;
      const matches = Object.keys(specs).filter(file => kebabPrefix(file, name) ||
        new RegExp(`${section}/${name}(?![\\w-])`).test(specs[file]));
      if (matches.length) take(path, matches);
      else widen(`${path}: 연결된 브라우저 검사가 없음`);
      continue;
    }
    widen(`${path}: 공통 코드이거나 대응 규칙이 없음`);
  }
  if (!full && !files.size) {
    reasons.push(changes.length ? '브라우저 검사에 영향을 주는 파일이 없음' : '비교 기준 이후 바뀐 파일이 없음');
  }
  const all = Object.keys(specs);
  const selected = (full ? all : [...files]).sort();
  return {
    scope: full ? 'full' : selected.length ? 'affected' : 'none',
    reasons,
    files: splitFiles(selected),
  };
}

export function changedFiles(base, cwd = root) {
  if (!base || /^0+$/.test(base)) return { baseProblem: '기준 커밋이 지정되지 않음' };
  const git = args => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    git(['rev-parse', '--verify', '--quiet', '--end-of-options', base + '^{commit}']);
    const fields = git(['diff', '--name-status', '-M', '-z', '--end-of-options', base + '...HEAD', '--']).split('\0');
    const changes = [];
    for (let index = 0; index + 1 < fields.length;) {
      const status = fields[index++][0];
      // Renames and copies list the old path first.
      const from = status === 'R' || status === 'C' ? fields[index++] : undefined;
      changes.push({ status, path: fields[index++], from });
    }
    return { changes };
  } catch {
    return { baseProblem: `${base} 커밋 또는 공통 조상을 찾을 수 없음` };
  }
}

export function readSpecs(cwd = root) {
  const specs = {};
  for (const [directory, ending] of [['tests', '.spec.js'], ['site', '.spec.cjs']]) {
    for (const name of readdirSync(join(cwd, directory))) {
      if (name.endsWith(ending)) specs[`${directory}/${name}`] = readFileSync(join(cwd, directory, name), 'utf8');
    }
  }
  return specs;
}

export function readSources(cwd = root) {
  const sources = {};
  for (const entry of readdirSync(join(cwd, components), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folder = join(cwd, components, entry.name);
    const code = readdirSync(folder, { recursive: true }).filter(name => /\.tsx?$/.test(name))
      .map(name => readFileSync(join(folder, name), 'utf8')).join('\n');
    const names = [...code.matchAll(/export\s+(?:default\s+)?(?:const|function|class)\s+([A-Z]\w*)/g)].map(match => match[1]);
    sources[entry.name] = { code, names };
  }
  return sources;
}

/** A selected file must have run at least one test, here or in the smoke checks. */
export function judge(files, results, { smoke, errors = [], exitCodes = [] }) {
  const ran = new Set([...results, ...(smoke ?? [])].filter(test => test.status !== 'skipped').map(test => test.file));
  const failures = results.filter(test => test.status === 'failed')
    .map(test => `${test.file} · ${test.project} · ${test.title}`);
  const notRun = files.filter(file => !ran.has(file));
  return {
    passed: results.filter(test => test.status === 'passed').length,
    failed: failures.length,
    skipped: results.filter(test => test.status === 'skipped').length,
    failures, notRun, errors,
    ok: !failures.length && !notRun.length && !errors.length && !smoke?.some(test => test.status === 'failed') && exitCodes.every(code => code === 0),
  };
}

export function summary(report) {
  const list = values => values.length ? values.map(value => `- ${value}`).join('\n') : '- 없음';
  const { scope, files, result } = report;
  const label = { full: '전체', direct: '직접 변경', affected: '영향받는 파일', none: '추가 실행 없음' }[scope];
  const options = report.mode === 'full' ? '--mode full' : `--mode ${report.mode ?? 'affected'} --base ${report.base || '<기준 커밋>'}`;
  return [
    '## 영향받는 브라우저 검사',
    `범위: **${label}** · 기본 검사 ${files.tests.length}개 파일 · 문서 사이트 ${files.site.length}개 파일 · 기준 \`${report.base || '없음'}\``,
    result ? `결과: ${result.ok ? '통과' : '**실패**'} · 통과 ${result.passed} · 실패 ${result.failed} · 건너뜀 ${result.skipped} · ${Math.round(report.durationMs / 1000)}초 · ${report.environment}`
      : scope === 'none' ? '결과: 미실행 (통과로 세지 않습니다)' : '결과: 선택만 하고 실행하지 않음',
    report.deferred?.length ? `### 전체 검사로 미룬 파일 ${report.deferred.length}개\n${list(report.deferred)}` : '',
    '### 선택 이유', list(report.reasons.slice(0, 40)),
    report.reasons.length > 40 ? `- 외 ${report.reasons.length - 40}건은 affected-tests.json에 있습니다.` : '',
    result ? `### 실패\n${list(result.failures.slice(0, 40))}\n### 선택했지만 실행되지 않음\n${list(result.notRun)}` : '',
    result?.errors.length ? `### 실행 오류\n${list(result.errors)}` : '',
    '### 로컬에서 다시 실행', '```sh', `npm run build && node scripts/affected-tests.mjs ${options}`, '```',
    '대응이 빠졌으면 `scripts/affected-tests.mjs`의 `mappings`·`routes`를 고칩니다. [검사와 CI](docs/development/testing.md#영향받는-브라우저-검사)',
  ].filter(Boolean).join('\n\n') + '\n';
}

const json = path => JSON.parse(readFileSync(path, 'utf8'));

const qualityReports = ['browser.json', 'site-browser.json'];
const suiteReport = suite => `playwright-affected-${suite}.json`;

/** Removes what an earlier run left in the folder, so only the smoke results stay. */
export function clearPrevious(dir) {
  for (const name of ['affected-tests.json', suiteReport('tests'), suiteReport('site')]) rmSync(join(dir, name), { force: true });
  for (const name of qualityReports) {
    const path = join(dir, name);
    if (!existsSync(path)) continue;
    const report = json(path);
    const kept = report.suites.filter(suite => !suite.affected);
    if (kept.length === report.suites.length) continue;
    if (kept.length) writeFileSync(path, JSON.stringify({ ...report, suites: kept }));
    else rmSync(path);
  }
}

function run(suite, files, full, dir, env) {
  const output = resolve(dir, suiteReport(suite));
  const require = createRequire(import.meta.url);
  const cli = require.resolve('@playwright/test/cli');
  const child = spawnSync(process.execPath, [cli, 'test', '--config', 'playwright.affected.config.cjs',
    '--reporter=list,json', ...(full ? [] : files)], {
    cwd: root, stdio: 'inherit',
    env: { ...process.env, ...env, AFFECTED_SUITE: suite, PLAYWRIGHT_JSON_OUTPUT_FILE: output },
  });
  return { exitCode: child.status ?? 1, report: existsSync(output) ? json(output) : undefined };
}

/** Adds these results to the file check:quality reads, keeping the smoke results in it. */
export function merge(path, report) {
  const current = existsSync(path) ? json(path) : { config: report.config, suites: [] };
  // The mark lets the next run in this folder take these results out again.
  current.suites = [...current.suites, ...report.suites.map(suite => ({ ...suite, affected: true }))];
  writeFileSync(path, JSON.stringify(current));
}

function main() {
  const { values } = parseArgs({ options: {
    base: { type: 'string', default: process.env.AFFECTED_BASE ?? '' },
    mode: { type: 'string', default: 'affected' },
    dir: { type: 'string' }, smoke: { type: 'string' }, 'dry-run': { type: 'boolean' },
    'timeout-minutes': { type: 'string' },
  } });
  // Without --dir every run gets its own folder.
  const dir = values.dir ? resolve(values.dir) : mkdtempSync(join(tmpdir(), 'idenflu-affected-'));
  mkdirSync(dir, { recursive: true });
  if (!values['dry-run']) clearPrevious(dir);
  console.log(`결과 폴더 ${dir}`);
  const started = Date.now();
  const comparison = values.mode === 'full' ? {} : changedFiles(values.base);
  const selection = selectAffected({ ...comparison, mode: values.mode, specs: readSpecs(), sources: readSources() });
  const report = { sha: process.env.AFFECTED_SHA || process.env.GITHUB_SHA, base: values.base, mode: values.mode, ...selection,
    environment: `Chromium · ${process.platform}`, durationMs: 0 };
  console.log(`범위 ${report.scope}\n${report.reasons.join('\n')}`);
  console.log([...report.files.tests, ...report.files.site].join('\n'));
  if (!values['dry-run'] && report.scope !== 'none') {
    const results = [], errors = [], exitCodes = [];
    let smoke;
    if (values.smoke) {
      if (existsSync(values.smoke)) smoke = browserTests(json(values.smoke));
      if (!smoke?.length) errors.push('필수 스모크 검사 결과가 없음');
    }
    const deadline = values['timeout-minutes'] && started + Number(values['timeout-minutes']) * 60_000;
    // npm run build writes the versioned files under dist/. The two suites also
    // open /index.html, which needs the matching unversioned docs-dist files.
    const docs = spawnSync(process.execPath, ['site/scripts/build-site.mjs'], { cwd: root, stdio: 'inherit' });
    if (docs.status !== 0) errors.push('브라우저 검사에 사용할 문서 사이트 빌드 실패');
    for (const suite of ['tests', 'site']) {
      if (docs.status !== 0) break;
      const files = report.files[suite];
      if (!files.length) continue;
      // Smoke tests are left out only when their results are here; otherwise they run now.
      const env = { AFFECTED_SMOKE_RAN: smoke?.length ? '1' : '' };
      if (deadline) env.AFFECTED_TIMEOUT = String(Math.max(1, deadline - Date.now()));
      const { exitCode, report: output } = run(suite, files, report.scope === 'full', dir, env);
      exitCodes.push(exitCode);
      if (!output) { errors.push(`${suite} 검사 결과 파일이 없음 (종료 코드 ${exitCode})`); continue; }
      errors.push(...(output.errors ?? []).map(error => String(error.message ?? error).split('\n')[0]));
      results.push(...browserTests(output, suite));
      merge(resolve(dir, suite === 'tests' ? 'browser.json' : 'site-browser.json'), output);
    }
    const selected = [...report.files.tests, ...report.files.site];
    report.result = judge(selected, results, { smoke, errors, exitCodes });
    report.durationMs = Date.now() - started;
  }
  writeFileSync(resolve(dir, 'affected-tests.json'), JSON.stringify(report, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(report));
  else console.log(summary(report));
  if (report.result && !report.result.ok) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
