import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkExceptions, compareExceptions } from '../scripts/style-exceptions.mjs';
import { inspectStyles, readStyleSources } from '../scripts/style-policy.mjs';
import { checkPackageStyles } from '../scripts/check-styles.mjs';

const dir = 'src/components/spinner/';
const css = text => ({ file: dir + 'spinner.css', text });
const tsx = text => ({ file: dir + 'Spinner.tsx', text });
function expectIssue(files, rule, file, line, detail) {
  const { findings } = inspectStyles(files);
  const issue = findings.find(item => item.rule === rule && item.file === file && item.line === line && detail.test(item.detail));
  assert.ok(issue, `${file}:${line} [${rule}] missing from ${JSON.stringify(findings)}`);
  assert.match(issue.detail, detail);
}

test('styles follow the actual nesting, list maxima, state and :where() weights', () => {
  const sheet = css(`.idsSpinner-wheel {
    &:where(:hover:not(:disabled)) { color: red }
    &[aria-pressed="true"] { color: blue }
    &:is(:disabled, [aria-disabled="true"]) { opacity: .5 }
    @media (hover) {
      &:hover { color: red }
      &:not(:disabled):hover { color: red }
      &:where(:hover):is(.idsSpinner-wheel, #host) { color: red }
    }
    :where(&) > .idsSpinner-dots::before { content: ".invalid" }
  }
  .idsSpinner-wheel, .idsSpinner-wheel:disabled {
    .idsSpinner-dots { color: red }
  }`);
  const { findings } = inspectStyles([sheet, tsx('const c = "idsSpinner-wheel idsSpinner-dots"')]);
  assert.deepEqual(findings.map(item => [item.rule, item.line]), [
    ['specificity', 6], ['specificity', 7], ['specificity', 8], ['specificity', 13],
  ]);
});

test('standalone and grouped layers are detected, including selectors in scope roots', () => {
  const sheet = css('@layer base;\n@layer app {\n  @scope (.idsChip-remove) { .idsSpinner-wheel {} }\n}');
  expectIssue([sheet], 'layer', sheet.file, 1, /base/);
  expectIssue([sheet], 'layer', sheet.file, 2, /app/);
  expectIssue([sheet], 'foreign-class', sheet.file, 3, /idsChip-remove/);
});

test('a color exception for global anchor rules cannot also raise layout specificity', () => {
  const selector = '.idsLink-root:is(:hover, :visited)';
  const file = 'src/components/link/link.css';
  const inspect = properties => inspectStyles([{ file, text: selector + ' { ' + properties + ' }' }])
    .findings.filter(item => item.rule === 'specificity');
  const [approved] = inspect('color: red');
  const baseline = { specificity: { issue: '#245', reason: 'anchor color', files: { [file]: [approved.detail] } } };
  assert.deepEqual(compareExceptions(inspect('color: blue'), baseline).errors, []);
  assert.match(compareExceptions(inspect('color: red; width: 40px'), baseline).errors[0], /width/);
});

test('structural classes, named effects, none and multiple animations have distinct rules', () => {
  const shared = { file: 'src/styles/shared.css', text: `
    :root { --ids-motion-fast: 120ms }
    @keyframes ids-motion-fade-in { from { opacity: 0 } to { opacity: 1 } }` };
  const sheet = css(`
    .idsSpinner-wheel { animation: none }
    .idsSpinner-dots { animation-name: ids-motion-fade-in }
    .idsSpinner-motion-bounce {
      animation: 1s steps(2, end) infinite ids-motion-spinner-turn,
        ids-motion-fade-in var(--ids-motion-fast) ease-out both;
    }
    @keyframes ids-motion-spinner-turn { 50% { opacity: .5 } }`);
  const component = tsx(`
    const shape = animation === 'bounce' ? "idsSpinner-dots idsSpinner-motion-bounce" : "idsSpinner-dots";
    const view = <Spinner animation="pulse" className="idsSpinner-wheel" />;`);
  assert.deepEqual(inspectStyles([shared, sheet, component]).findings, []);
  const old = css(`
    .idsSpinner-bounce { animation-name: spinner-turn }
    @keyframes ids-spinner-turn {}
    @keyframes ids-spinner-turn {}
    .idsSpinner-wheel { animation: 1s linear spin, none }
    .idsSpinner-motion-jump { animation: none }`);
  const files = [old, component];
  for (const [rule, line, pattern] of [
    ['motion-class', 2, /bounce/], ['keyframe-name', 3, /ids-spinner-turn/],
    ['duplicate-keyframe', 4, /ids-spinner-turn/], ['missing-keyframe', 2, /spinner-turn/],
    ['missing-keyframe', 5, /spin/], ['css-only', 6, /motion-jump/],
  ]) expectIssue(files, rule, old.file, line, pattern);
  expectIssue(files, 'tsx-only', component.file, 2, /motion-bounce/);
  const effect = tsx('const c = cva("idsSpinner-dots", { variants: { animation: { jump: "idsSpinner-jump" } } })');
  expectIssue([effect], 'motion-class', effect.file, 1, /idsSpinner-jump/);
});

test('token declarations, inline writes, scopes and JSON exposures retain source locations', () => {
  const shared = { file: 'src/styles/shared.css', text: ':root {\n  --ids-fast: 1s;\n  --_ids-control-step: 0; }' };
  const sheet = css(`
    .idsSpinner-wheel {
      --ids-spinner-bg: red;
      --_ids-spinner-fill: var(--_ids-control-step);
      color: var(--old);
    }`);
  const code = tsx(`// "--ignored"
    const style = {"--_ids-spinner-fill": "red", "--_ids-missing": 0};
    element.style.setProperty("--missing", "red");`);
  const json = {file: 'src/tokens.json', text: '{\n"selector": ".idsControl",\n"css": "var(--_ids-control-step)"\n}'};
  const files = [shared, sheet, code, json];
  expectIssue(files, 'motion-token', shared.file, 2, /ids-fast/);
  expectIssue(files, 'public-declaration', sheet.file, 3, /spinner-bg/);
  expectIssue(files, 'variable-name', sheet.file, 5, /--old/);
  expectIssue(files, 'runtime-token', code.file, 2, /--_ids-missing/);
  expectIssue(files, 'variable-name', code.file, 3, /--missing/);
  expectIssue(files, 'private-json', json.file, 2, /idsControl/);
  expectIssue(files, 'private-json', json.file, 3, /control-step/);
  const { findings } = inspectStyles(files, [{ kind: 'runtime', names: ['--_ids-missing', '--missing'] }]);
  assert.ok(!findings.some(i => ['runtime-token', 'foreign-variable'].includes(i.rule)));
  const helper = { file: 'src/theme.ts', text: `
    const key = "--ids-" + role;
    fail("사용 예시 var(--ids-…)");
    node.style.setProperty("--ids-unknown", "red");` };
  assert.deepEqual(inspectStyles([helper]).findings.map(i => [i.rule, i.line]), [['runtime-token', 4]]);
});

test('class and variable dependencies include queries in helpers, but allow the common foundations', () => {
  const files = [
    css(`.idsSpinner-wheel {
      .idsField-input:where(.idsControl) {}
      .idsIcon-root {}
      .idsChip-remove { color: var(--_ids-chip-fg) }
      .idsSpinner-selected {}
    }`),
    { file: 'src/components/chip/chip.css', text: '.idsChip-remove { --_ids-chip-fg: red }' },
    { file: dir + 'focus.ts', text: '// ".idsChip-remove"\nnode.querySelector(".idsChip-remove")' },
    { file: 'src/components/typography/typography.css', text: '.idsChip-remove {font-size: 1rem}' },
  ];
  expectIssue(files, 'foreign-class', files[0].file, 4, /idsChip-remove/);
  expectIssue(files, 'foreign-class', files[2].file, 2, /idsChip-remove/);
  expectIssue(files, 'foreign-variable', files[0].file, 4, /--_ids-chip-fg/);
  expectIssue(files, 'state-class', files[0].file, 5, /selected/);
  assert.equal(inspectStyles(files).findings.filter(i => i.rule === 'foreign-class').length, 2);
  const misuse = { file: 'src/components/typography/typography.css', text: '.idsChip-remove { display: none }' };
  expectIssue([misuse], 'foreign-class', misuse.file, 1, /idsChip-remove/);
});

test('a new public component needs a style input and root coverage without a test manifest edit', async t => {
  const root = await mkdtemp(join(tmpdir(), 'ids-policy-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const folder = join(root, 'src/components/fresh');
  await mkdir(folder, { recursive: true });
  await mkdir(join(root, 'src/styles'));
  await writeFile(join(root, 'src/styles/normalize.css'), '');
  await writeFile(join(root, 'src/index.ts'), '\nexport * from "./components/fresh";');
  await writeFile(join(folder, 'index.ts'), 'export { Fresh } from "./Fresh";');
  await writeFile(join(folder, 'Fresh.tsx'), 'export const Fresh = () => <div className="idsFresh-root" />;');
  expectIssue(await readStyleSources(root), 'missing-style', 'src/index.ts', 2, /fresh\/index/);
  await writeFile(join(folder, 'fresh.css'), '.idsFresh-root {\n  .bad-name {}\n}');
  await assert.rejects(checkPackageStyles({ root, inputs: [] }), /missing from bundle inputs: src\/components\/fresh\/fresh.css:1/);
  const files = await readStyleSources(root);
  expectIssue(files, 'class-name', 'src/components/fresh/fresh.css', 2, /bad-name/);
  expectIssue(files, 'missing-root', 'src/components/fresh/Fresh.tsx', 1, /idsFresh-root/);
  const shared = { file: 'src/styles/shared.css', text: ':where(.idsFresh-root) { box-sizing: border-box; font-family: sans-serif }' };
  const { findings, coverage } = inspectStyles([...files, shared]);
  assert.equal(coverage.fresh, 'fresh');
  assert.ok(!findings.some(item => ['missing-style', 'missing-root'].includes(item.rule)));
});

test('exceptions keep exact file, rule, evidence and multiplicity across line moves', async t => {
  const issue = { file: 'a.css', rule: 'specificity', detail: '.idsX-root:hover', line: 42 };
  const baseline = { specificity: { issue: '#245', reason: 'existing hover', files: { 'a.css': [issue.detail] } } };
  assert.deepEqual(compareExceptions([issue], baseline).errors, []);
  assert.deepEqual(compareExceptions([{ ...issue, line: 3 }], baseline).stale, []);
  assert.match(compareExceptions([issue, issue], baseline).errors[0], /a.css:42/);
  const replacement = compareExceptions([{ ...issue, detail: '.idsX-root:active' }], baseline);
  assert.match(replacement.errors[0], /active/);
  assert.match(replacement.stale[0], /#245.*hover/);
  assert.throws(() => compareExceptions([], { specificity: { ...baseline.specificity, reason: '' } }), /reason/);
  const root = await mkdtemp(join(tmpdir(), 'ids-exceptions-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, 'reviewed.json');
  await writeFile(path, JSON.stringify(baseline));
  await assert.rejects(checkExceptions([], path), /Unused exception/);
  await assert.rejects(checkExceptions([issue, issue], path, { prune: true }), /a.css:42/);
  assert.deepEqual(JSON.parse(await readFile(path)), baseline);
  await checkExceptions([], path, { prune: true });
  assert.deepEqual(JSON.parse(await readFile(path)), {});
});
