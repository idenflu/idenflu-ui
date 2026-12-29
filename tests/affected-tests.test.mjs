import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { changedFiles, clearPrevious, directLimit, judge, mappings, merge, readSources, readSpecs, selectAffected, summary } from '../scripts/affected-tests.mjs';

const specs = readSpecs();
const sources = readSources();
const select = changes => selectAffected({ changes, specs, sources });
const changed = (...paths) => paths.map(path => ({ status: 'M', path }));
const direct = changes => selectAffected({ mode: 'direct', changes, specs, sources });

test('routine checks do not widen for generated API data, layouts, or shared changes', () => {
  const common = changed('site/public-api.generated.json', 'site/scripts/check-api-docs.mjs',
    'packages/react/src/styles/shared.css', '.github/workflows/quality.yml');
  assert.equal(direct(common).scope, 'none');
  const plan = direct([...common, ...changed('site/layout-samples.tsx', 'packages/react/src/components/tabs/Tabs.tsx')]);
  assert.equal(plan.scope, 'direct');
  assert.ok(plan.files.tests.includes('tests/tabs-menu.spec.js'));
  assert.ok(plan.files.site.includes('site/layout-patterns.spec.cjs'));
  assert.ok(plan.files.site.includes('site/tabs-close-many.spec.cjs'));
  assert.ok(!plan.files.site.includes('site/examples.spec.cjs'));
  assert.throws(() => direct(undefined), /기준 확인 실패/);
});

test('direct checks prioritize edited tests, same-name sources and examples within the limit', () => {
  const plan = direct([
    ...changed('packages/react/src/components/data-grid/data-grid-server.ts', 'site/charts-support.spec.cjs'),
    { status: 'R', from: 'packages/react/src/components/tabs/old.tsx', path: 'docs/moved.md' },
    { status: 'D', path: 'tests/gone.spec.js' },
  ]);
  const selected = Object.values(plan.files).flat();
  assert.equal(selected.length, directLimit);
  assert.ok(selected.includes('site/charts-support.spec.cjs'));
  assert.ok(selected.includes('tests/data-grid-server.spec.js'));
  assert.ok(selected.includes('site/data-grid-server.spec.cjs'));
  assert.ok(selected.some(file => file.startsWith('tests/tabs-')));
  assert.ok(plan.deferred.length > 0);
  assert.ok([...selected, ...plan.deferred].every(file => Object.hasOwn(specs, file)));
  assert.ok(plan.deferred.every(file => !selected.includes(file)));
  assert.match(summary({ ...plan, mode: 'direct', base: 'abc' }), /전체 검사로 미룬 파일/);
});

test('routine checks add the flow of one template, and shared template files keep the common policy', () => {
  const flow = 'site/approvals-template.spec.cjs';
  const known = { ...specs, [flow]: '' };
  const plan = (mode, ...paths) => selectAffected({ mode, changes: changed(...paths), specs: known, sources });
  const own = 'site/templates/approvals/App.tsx';
  assert.deepEqual(plan('direct', own).files.site.toSorted(), [flow, 'site/templates-theme.spec.cjs', 'site/templates.spec.cjs']);
  for (const file of ['shared/hooks.ts', 'catalog.ts', 'runtime.tsx', 'project.ts', 'theme.ts'].map(name => `site/templates/${name}`)) {
    assert.equal(plan('direct', file).scope, 'none', file);
    assert.equal(plan('affected', file).scope, 'full', file);
  }
  assert.equal(plan('affected', own).scope, 'full');
});

test('project template changes cover both the app and the project planning pattern', () => {
  const {site} = direct(changed('site/templates/projects/rules.ts')).files;
  assert.ok(site.includes('site/projects-template.spec.cjs'));
  for (const spec of Object.keys(specs).filter(file => file.startsWith('site/project-planning'))) {
    assert.ok(site.includes(spec), spec);
  }
});

test('routine checks of a template document add its flow and the checks the documents share', () => {
  const flow = 'site/approvals-template.spec.cjs';
  const shared = ['site/business-flows.spec.cjs', 'site/templates-theme.spec.cjs', 'site/templates.spec.cjs'];
  const known = { ...specs, [flow]: '' };
  const plan = path => selectAffected({ mode: 'direct', changes: changed(path), specs: known, sources });
  assert.deepEqual(plan('site/pages/templates/approvals/page.tsx').files.site.toSorted(), [flow, ...shared].toSorted());
  // The overview and the example every document renders have no flow of their own.
  for (const path of ['site/pages/templates/overview/page.tsx', 'site/pages/templates/template-example.tsx']) {
    assert.deepEqual(plan(path).files.site.toSorted(), shared, path);
  }
});

test('manual full checks ignore an empty diff and do not depend on a base', () => {
  for (const changes of [[], undefined]) {
    const plan = selectAffected({ mode: 'full', changes, specs, sources });
    assert.equal(plan.scope, 'full');
    assert.deepEqual(Object.values(plan.files).flat().sort(), Object.keys(specs).sort());
    assert.match(summary({ ...plan, mode: 'full' }), /--mode full/);
  }
  assert.throws(() => selectAffected({ mode: 'other', specs, sources }), /알 수 없는 검사 범위/);
});

test('large sets of edited tests include both suites and account for every deferred file', () => {
  const files = Object.keys(specs);
  const plan = direct(changed(...files));
  assert.equal(plan.files.tests.length, directLimit / 2);
  assert.equal(plan.files.site.length, directLimit / 2);
  assert.deepEqual([...plan.files.tests, ...plan.files.site, ...plan.deferred].sort(), files.sort());
});

test('changed components select their own behavior checks and documentation checks', () => {
  const plan = select(changed(
    'packages/react/src/components/tabs/Tabs.tsx',
    'packages/react/src/components/number-field/NumberField.tsx',
    'packages/react/src/components/chart/chart.css',
    'packages/react/src/components/confirm-dialog/ConfirmDialog.tsx',
  ));
  assert.equal(plan.scope, 'affected', plan.reasons.join('\n'));
  for (const file of ['tests/tabs-menu.spec.js', 'tests/number-field-press-repeat.spec.js', 'tests/chart-motion.spec.js', 'tests/confirm-dialog.spec.js']) {
    assert.ok(plan.files.tests.includes(file), file);
  }
  for (const file of ['site/tabs-close-many.spec.cjs', 'site/number-field-step-focus.spec.cjs', 'site/order-form-lines.spec.cjs', 'site/charts.spec.cjs', 'site/charts-support.spec.cjs']) {
    assert.ok(plan.files.site.includes(file), file);
  }
});

test('workflow checks follow the components that handle requests and imports', () => {
  for (const [folder, component] of [['file-upload', 'FileUpload'], ['confirm-dialog', 'ConfirmDialog'], ['data-grid', 'DataGrid']]) {
    const plan = select(changed(`packages/react/src/components/${folder}/${component}.tsx`));
    assert.equal(plan.scope, 'affected', plan.reasons.join('\n'));
    for (const spec of ['site/csv-import.spec.cjs', 'site/request-feedback.spec.cjs']) {
      assert.ok(plan.files.site.includes(spec), `${folder} → ${spec}`);
    }
  }
});

test('each project planning view selects the shared editing workflow', () => {
  const flow = 'site/project-planning.spec.cjs';
  const known = { ...specs, [flow]: '' };
  for (const [folder, component] of [['gantt-chart', 'GanttChart'], ['kanban-board', 'KanbanBoard'], ['data-grid', 'DataGrid']]) {
    const changes = changed(`packages/react/src/components/${folder}/${component}.tsx`);
    const plan = selectAffected({ mode: 'direct', changes, specs: known, sources });
    assert.ok([...plan.files.site, ...plan.deferred].includes(flow), folder);
  }
});

test('a component another component uses also selects the checks of its users', () => {
  const plan = select(changed('packages/react/src/components/select/Select.tsx'));
  const users = Object.keys(sources).filter(name => /from\s+['"]\.\.\/select\//.test(sources[name].code));
  assert.ok(users.length);
  if (plan.scope === 'affected') {
    for (const name of users) assert.ok(plan.reasons.some(reason => reason.includes(`(${name}에서 사용)`)), name);
  }
});

test('shared, moved, deleted, unmapped and unverifiable changes widen to every check', () => {
  const total = Object.keys(specs).length;
  const count = plan => plan.files.tests.length + plan.files.site.length;
  for (const changes of [
    changed('packages/react/src/styles/shared.css'),
    changed('packages/react/src/shared/use-value.ts'),
    changed('site/components/Section.tsx'),
    changed('package.json'),
    changed('somewhere/new-file.ts'),
    [{ status: 'D', path: 'packages/react/src/components/tabs/Tabs.tsx' }],
    [{ status: 'R', from: 'packages/react/src/components/tabs/a.ts', path: 'docs/a.md' }],
    [{ status: 'D', path: 'tests/tabs-menu.spec.js' }],
  ]) {
    const plan = select(changes);
    assert.equal(plan.scope, 'full', JSON.stringify(changes));
    assert.equal(count(plan), total);
    assert.ok(plan.reasons.length);
  }
  const unknown = selectAffected({ changes: undefined, baseProblem: 'abc 없음', specs, sources });
  assert.equal(unknown.scope, 'full');
  assert.match(unknown.reasons[0], /abc 없음/);
  // A component folder with no check at all must not end with an empty selection.
  const bare = selectAffected({ changes: changed('packages/react/src/components/new-part/NewPart.tsx'), specs,
    sources: { ...sources, 'new-part': { code: '', names: ['NewPart'] } } });
  assert.equal(bare.scope, 'full');
});

test('new specs are selected and changes without browser impact say why nothing runs', () => {
  const plan = selectAffected({ changes: [{ status: 'A', path: 'tests/new-thing.spec.js' }],
    specs: { ...specs, 'tests/new-thing.spec.js': '' }, sources });
  assert.deepEqual(plan.files, { tests: ['tests/new-thing.spec.js'], site: [] });
  const none = select(changed('docs/development/testing.md', 'packages/react/tests/tabs.test.mjs'));
  assert.equal(none.scope, 'none');
  assert.match(none.reasons[0], /영향을 주는 파일이 없음/);
  assert.match(summary({ ...none, base: 'abc' }), /미실행 \(통과로 세지 않습니다\)/);
});

test('documents that browser checks read select those checks', () => {
  assert.deepEqual(select(changed('docs/reference/react-components.md')).files, { tests: ['tests/token-docs.spec.js'], site: [] });
  assert.deepEqual(select(changed('docs/reference/design-principles.md')).files, { tests: [], site: ['site/shell.spec.cjs'] });
});

test('a reused result folder keeps the smoke results and drops earlier affected ones', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'idenflu-affected-'));
  try {
    const path = join(folder, 'browser.json');
    await writeFile(path, JSON.stringify({ config: {}, suites: [{ title: 'smoke' }] }));
    merge(path, { config: {}, suites: [{ title: 'first' }] });
    merge(join(folder, 'site-browser.json'), { config: {}, suites: [{ title: 'site' }] });
    await writeFile(join(folder, 'affected-tests.json'), '{}');
    await writeFile(join(folder, 'playwright-affected-site.json'), '{}');
    clearPrevious(folder);
    assert.deepEqual(await readdir(folder), ['browser.json']);
    assert.deepEqual(JSON.parse(await readFile(path, 'utf8')).suites, [{ title: 'smoke' }]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('only the smoke files, tags and projects that already ran are left out', () => {
  const require = createRequire(import.meta.url);
  const load = ran => {
    const path = require.resolve('../playwright.affected.config.cjs');
    const previous = [process.env.AFFECTED_SMOKE_RAN, process.env.AFFECTED_SUITE];
    delete require.cache[path];
    process.env.AFFECTED_SMOKE_RAN = ran;
    process.env.AFFECTED_SUITE = 'tests';
    try {
      return Object.fromEntries(require(path).projects.map(project => [project.name,
        title => project.grepInvert.some(pattern => pattern.test(`${project.name} ${title}`))]));
    } finally {
      [process.env.AFFECTED_SMOKE_RAN, process.env.AFFECTED_SUITE] = previous.map(value => value ?? '');
    }
  };
  const left = load('1');
  assert.equal(left['desktop-light']('browser.spec.js opens @smoke'), true);
  assert.equal(left['desktop-light']('style-policy-theme.spec.js themes @smoke'), true);
  assert.equal(left.mobile('package-style-contracts.spec.js fits @mobile @smokeMobile'), true);
  assert.equal(left.mobile('browser.spec.js opens @mobile @smoke'), false);
  assert.equal(left['desktop-light']('browser.spec.js narrow @smokeMobile'), false);
  assert.equal(left['desktop-light']('tabs.spec.js opens @smoke'), false);
  assert.equal(left['desktop-light']('file-browser.spec.js opens @smoke'), false);
  assert.equal(left['desktop-dark']('browser.spec.js opens @theme @smoke'), false);
  assert.equal(load('')['desktop-light']('browser.spec.js opens @smoke'), false);
});

test('failed, skipped-only and missing selected checks fail the run', () => {
  const run = (file, status) => ({ file, status, project: 'desktop-light', title: 't' });
  const files = ['tests/a.spec.js', 'tests/b.spec.js'];
  assert.equal(judge(files, [run(files[0], 'passed'), run(files[1], 'passed')], {}).ok, true);
  assert.equal(judge(files, [run(files[0], 'passed')], { smoke: [run(files[1], 'passed')] }).ok, true);
  assert.equal(judge(files, [run(files[0], 'passed')], { smoke: [run(files[1], 'failed')] }).ok, false);
  assert.deepEqual(judge(files, [run(files[0], 'passed'), run(files[1], 'skipped')], {}).notRun, [files[1]]);
  assert.equal(judge(files, [run(files[0], 'failed'), run(files[1], 'passed')], {}).ok, false);
  assert.equal(judge(files, files.map(file => run(file, 'passed')), { exitCodes: [1] }).ok, false);
  assert.equal(judge(files, files.map(file => run(file, 'passed')), { errors: ['timeout'] }).ok, false);
});

test('the base comparison reports renames and refuses an unknown commit', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'idenflu-affected-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: folder, encoding: 'utf8' }).trim();
  try {
    git('init', '-q');
    await writeFile(join(folder, 'a b.txt'), 'same content\n');
    git('add', '.');
    git('commit', '-qm', 'base');
    const base = git('rev-parse', 'HEAD');
    git('mv', 'a b.txt', 'c.txt');
    git('commit', '-qm', 'move');
    assert.deepEqual(changedFiles(base, folder).changes, [{ status: 'R', from: 'a b.txt', path: 'c.txt' }]);
    for (const unknown of ['', '0'.repeat(40), 'f'.repeat(40), '--all']) {
      assert.ok(changedFiles(unknown, folder).baseProblem, unknown);
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('quality builds once, runs the core evidence and smoke checks and leaves wider checks manual', async () => {
  const smokeConfig = createRequire(import.meta.url)('../playwright.smoke.config.cjs');
  assert.equal(smokeConfig.testMatch.length, 3);
  for (const [file, source] of Object.entries(specs)) {
    if (/tag:[^\n]*@smoke/.test(source)) assert.match(file, /^tests\/(browser|package-style-contracts|style-policy-)/);
  }
  const workflow = await readFile(resolve('.github/workflows/quality.yml'), 'utf8');
  const verify = workflow.split('\n  visual-scope:')[0];
  assert.match(workflow, /push:\s+branches: \[main\]/);
  assert.match(workflow, /pull_request:\s+branches: \[main, dev\]/);
  assert.equal(verify.match(/run: npm run build\b/g)?.length, 1);
  assert.match(verify, /run: npm run build[\s\S]+npm run test:core[\s\S]+npm run test:smoke/);
  assert.match(verify, /BASE: .*github\.event\.pull_request\.base\.sha \|\| github\.event\.before/);
  assert.match(verify, /npm run test:core -- --base="\$BASE" &\s+core=\$!/);
  assert.match(verify, /npm run test:smoke -- --reporter=list,html,json &\s+smoke=\$!/);
  assert.match(verify, /wait "\$core" \|\| result=1\s+wait "\$smoke" \|\| result=1\s+exit "\$result"/);
  assert.match(verify, /check:quality -- --dir [\s\S]+--ci/);
  assert.match(workflow, /npm run test:visual/);
  assert.doesNotMatch(workflow, /affected-tests\.mjs|release-compat\.mjs|npm run test:site\b|full-checks\.yml/);
  const { scripts } = JSON.parse(await readFile(resolve('package.json'), 'utf8'));
  assert.equal(scripts['test:core'], 'node scripts/core-tests.mjs');
  for (const prefixes of Object.values(mappings)) {
    for (const prefix of prefixes) {
      assert.ok(Object.keys(specs).some(file => file.split('/')[1].startsWith(prefix)), prefix);
    }
  }
});

test('full checks only run on dispatch and publishing checks the exact release source without Playwright', async () => {
  const read = name => readFile(resolve(`.github/workflows/${name}.yml`), 'utf8');
  const full = await read('full-checks');
  assert.match(full, /on:\s+workflow_dispatch:\s+permissions:/);
  assert.doesNotMatch(full, /workflow_call:|schedule:|for_publish/);
  for (const command of ['npm test', 'npm run test:unit', 'npm run test:site', 'npm run test:compat -- --project=firefox --project=webkit']) {
    assert.ok(full.includes('run: ' + command + '\n'), command);
  }
  assert.match(full, /affected-tests\.mjs --mode full/);
  assert.match(full, /release-compat\.mjs/);
  assert.doesNotMatch(full, /: write|--smoke /);
  const publish = await read('publish-react');
  assert.doesNotMatch(publish, /full-checks|playwright|affected-tests/);
  const preflight = publish.split('\n  publish:')[0];
  assert.doesNotMatch(preflight, /: write|RELEASE_PUSH_TOKEN/);
  assert.match(preflight, /releaseCheckSource\(git, process\.env\.GITHUB_SHA, release\)[\s\S]+\.quality\(source\)[\s\S]+checkout', '--detach', source/);
  assert.match(preflight, /git rev-parse HEAD[\s\S]+npm run build[\s\S]+node scripts\/release-compat\.mjs/);
  assert.match(publish, /publish:\s+needs: preflight/);
  assert.match(publish, /RELEASE_CHECKED_SHA: .*needs\.preflight\.outputs\.sha/);
  const pages = await read('pages');
  assert.match(pages, /node scripts\/pages-source\.mjs/);
  assert.match(pages, /run: npm run build/);
  assert.doesNotMatch(pages, /run: npm run (check|site:check)/);
});
