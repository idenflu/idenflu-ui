import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { changedFiles, clearPrevious, judge, mappings, merge, readSources, readSpecs, selectAffected, summary } from '../scripts/affected-tests.mjs';

const specs = readSpecs();
const sources = readSources();
const select = changes => selectAffected({ changes, specs, sources });
const changed = (...paths) => paths.map(path => ({ status: 'M', path }));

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

test('smoke tags stay inside the smoke files and the workflow runs both', async () => {
  const smokeConfig = createRequire(import.meta.url)('../playwright.smoke.config.cjs');
  assert.equal(smokeConfig.testMatch.length, 3);
  for (const [file, source] of Object.entries(specs)) {
    if (/tag:[^\n]*@smoke/.test(source)) assert.match(file, /^tests\/(browser|package-style-contracts|style-policy-)/);
  }
  const workflow = await readFile(resolve('.github/workflows/quality.yml'), 'utf8');
  assert.ok(workflow.indexOf('npm run test:smoke') < workflow.indexOf('node scripts/affected-tests.mjs'));
  assert.match(workflow, /fetch-depth: 0/);
  assert.match(workflow, /--smoke "\$RUNNER_TEMP\/browser\.json"/);
  for (const prefixes of Object.values(mappings)) {
    for (const prefix of prefixes) {
      assert.ok(Object.keys(specs).some(file => file.split('/')[1].startsWith(prefix)), prefix);
    }
  }
});
