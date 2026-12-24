import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyManual, browserTests, failures, publicComponents, registry, results, testTitles, validate } from '../scripts/check-component-quality.mjs';
import { pilots, requirements } from '../scripts/component-quality.mjs';
import report from '../scripts/component-quality-reporter.mjs';

const components = publicComponents();

test('public exports, composed parts and generated icons resolve to named scenarios', () => {
  const records = registry();
  assert.deepEqual(validate(components, records), []);
  assert.equal(records.DialogTitle.parent, 'Dialog');
  assert.ok(components.some(item => item.name === 'PlusIcon' && item.generated));
  assert.ok(components.some(item => item.path === './icons/dynamic' && item.name === 'Icon'));
  assert.ok(!components.some(item => item.name === 'ButtonProps'));
});

test('every non-icon family requires browser coverage, including the former layout gaps', () => {
  const records = registry();
  for (const [name, record] of Object.entries(records)) {
    if (record.parent || record.type === 'icon') continue;
    assert.match(record.layout.file, /\.spec\.c?js$/, name);
    assert.ok(record.layout.projects.length, name);
  }
  records.Box.layout = records.Box.contract;
  assert.match(validate(components, records).join('\n'), /Box · layout 브라우저 검사 누락/);
});

test('unregistered components, new requirements and removed links identify the affected component', () => {
  const records = registry();
  delete records.Dialog.returnFocus;
  delete records.DataGrid.recovery;
  delete records.Select.layout;
  const errors = validate([...components, { name: 'NewButton', path: '.' }], records, {
    ...requirements, input: [...requirements.input, 'newRule'],
  }).join('\n');
  for (const pattern of [/NewButton .*미등록/, /Dialog .*returnFocus/, /DataGrid .*recovery/, /Select .*layout/, /TextField .*newRule/])
    assert.match(errors, pattern);
});

test('missing or renamed tests, unexplained exemptions and new layout gaps are rejected', () => {
  const records = registry();
  records.Dialog.keyboard.title += ' renamed';
  records.Button.ref.file = 'tests/removed.test.mjs';
  records.Text.form.reason = ' ';
  records.DialogTitle.reason = '';
  records.DataGrid.layout = { gap: '미확인', plan: '나중에' };
  records.TextField.readonly = { reason: 'skip' };
  const errors = validate(components, records).join('\n');
  for (const pattern of [/Dialog .*renamed/, /Button .*removed/, /Text .*form .*사유/, /DialogTitle .*사유/, /DataGrid .*누락/, /TextField .*제외 불가/])
    assert.match(errors, pattern);
  assert.deepEqual(testTitles(`
    // test('retired', () => {});
    test.skip('old', () => {});
    assert.equal('renamed', 'renamed');
    test('active', () => {});
  `, 'example.spec.js'), ['active']);
});

test('node reporter preserves failures, skips and TODO and ignores unrelated or absent evidence', async () => {
  const { contract, recovery, ssr, controlled } = pilots.DataGrid;
  const event = (check, flags = {}, type = 'test:pass') => ({
    type, data: { name: check.title, file: check.file, nesting: 0, ...flags },
  });
  const [output] = await Array.fromAsync(report([
    event(contract), event(recovery, {}, 'test:fail'), event(ssr, { skip: true }), event(controlled, { todo: true }),
    event(ssr, { file: 'other.test.mjs' }),
  ]));
  const rows = results(pilots.DataGrid, JSON.parse(output).tests);
  const status = key => rows.find(row => row.key === key).status;
  assert.equal(status('contract'), '자동 통과');
  assert.equal(status('recovery'), '자동 실패');
  for (const key of ['ssr', 'controlled', 'keyboard', 'cards']) assert.equal(status(key), '미실행');
  assert.equal(status('reader'), '수동 확인 대기');
  assert.equal(results(pilots.Text, []).find(row => row.key === 'form').status, '해당 없음');
});

test('browser evidence is specific to file, title and project and retains earlier failed attempts', () => {
  const { layout } = pilots.Dialog;
  const attempt = (projectName, ...statuses) => ({
    projectName, expectedStatus: 'passed', status: 'expected', results: statuses.map(status => ({ status })),
  });
  const tests = browserTests({ config: { version: '1' }, suites: [{ suites: [{ specs: [{
    file: 'package-style-contracts.spec.js', title: layout.title,
    tests: [attempt('desktop-light', 'passed'), attempt('desktop-dark', 'failed', 'passed'), attempt('mobile', 'skipped')],
  }] }] }] });
  const rows = results(pilots.Dialog, tests);
  assert.deepEqual(rows.filter(row => row.key === 'layout').map(row => row.status), ['자동 통과', '자동 실패', '미실행']);
  assert.equal(rows.find(row => row.key === 'returnFocus').status, '미실행');
  assert.equal(results(pilots.Button, tests).find(row => row.key === 'layout').status, '미실행');
});

test('site browser results stay separate from package tests and only credit the executed project', () => {
  const { Box } = registry();
  const report = { config: { version: '1' }, suites: [{ specs: [{
    file: 'box.spec.cjs', title: Box.layout.title, tests: [{
      projectName: 'mobile', expectedStatus: 'passed', status: 'expected', results: [{ status: 'passed' }],
    }],
  }] }] };
  const rows = directory => results(Box, browserTests(report, directory)).filter(row => row.key === 'layout');
  assert.ok(rows('tests').every(row => row.status === '미실행'));
  assert.ok(rows('site').every(row => row.stage === '릴리스 검토'));
  assert.deepEqual(rows('site').map(row => row.status), ['미실행', '미실행', '자동 통과']);
});

test('CI requires PR evidence but does not rerun release checks or count missing evidence as success', () => {
  const rows = results(pilots.Dialog, []);
  const checks = { Dialog: { rows } };
  assert.deepEqual(failures(checks, false), []);
  const missing = failures(checks, true).join('\n');
  assert.match(missing, /Dialog · keyboard · 미실행/);
  assert.match(missing, /Dialog · layout · 미실행/);
  assert.doesNotMatch(missing, /returnFocus|motion ·|reader/);
  for (const row of rows) if (row.stage === 'PR') row.status = '자동 통과';
  assert.deepEqual(failures(checks, true), []);
  rows.find(row => row.key === 'returnFocus').status = '자동 실패';
  assert.match(failures(checks, false)[0], /Dialog · returnFocus · 자동 실패/);
});

test('manual reviews require a matching revision, scenario, environment, version, outcome and observations', () => {
  const checks = { Dialog: { rows: results(pilots.Dialog, []) } };
  const entry = { component: 'Dialog', key: 'reader', environment: 'test', version: '1', result: '실패', notes: '제목 중복' };
  const apply = review => applyManual(checks, { sha: 'abc', reviews: [review] }, 'abc');
  assert.throws(() => applyManual(checks, { sha: 'old', reviews: [entry] }, 'abc'), /커밋/);
  assert.throws(() => apply({ ...entry, version: '' }), /근거/);
  assert.throws(() => apply({ ...entry, key: 'keyboard' }), /근거/);
  apply(entry);
  assert.equal(checks.Dialog.rows.find(row => row.key === 'reader').status, '수동 실패');
  assert.match(failures(checks, false)[0], /수동 실패/);
  assert.throws(() => apply(entry), /중복/);
});
