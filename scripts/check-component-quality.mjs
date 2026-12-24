import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { common, existing, icons, layouts, parts, pilots, requirements } from './component-quality.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const react = resolve(root, 'packages/react');
const requireReact = createRequire(resolve(react, 'package.json'));
const ts = requireReact('typescript');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const present = value => typeof value === 'string' && value.trim().length > 0;

// Follow public re-exports (including aliases) without requiring a built package.
export function publicComponents() {
  const entries = new Map();
  for (const [path, entry] of Object.entries(json(resolve(react, 'package.json')).exports)) {
    if (!entry.import?.types) continue;
    const base = resolve(react, entry.import.types.replace('./dist/', 'src/').replace(/\.d\.ts$/, ''));
    const file = [base + '.ts', base + '.tsx'].find(existsSync);
    if (!file) throw new Error(`${path} 공개 진입점 소스 누락`);
    entries.set(path, file);
  }
  const program = ts.createProgram([...entries.values()], {
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, noLib: true, types: [],
  });
  const checker = program.getTypeChecker();
  const components = [];
  for (const [path, file] of entries) {
    const module = checker.getSymbolAtLocation(program.getSourceFile(file));
    for (const symbol of checker.getExportsOfModule(module)) {
      const alias = symbol.flags & ts.SymbolFlags.Alias;
      if (alias && checker.getTypeOnlyAliasDeclaration(symbol)) continue;
      const target = alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(target.flags & ts.SymbolFlags.Value) || !/^[A-Z]/.test(symbol.name)) continue;
      if (path === '.' && symbol.name === 'CodeBlockHighlightContext') continue; // React context object
      const generated = path === './icons' && target.valueDeclaration?.getSourceFile().fileName ===
        resolve(react, 'src/icons/generated', symbol.name + '.ts');
      components.push({ path, name: symbol.name, generated });
    }
  }
  return components;
}

// Index declarations, not strings in comments, assertions or fixtures. Dynamic titles need a
// separate stable scenario before they can serve as evidence.
export function testTitles(source, file) {
  const titles = [];
  const visit = node => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'test' &&
        node.arguments.length >= 2 && ts.isStringLiteralLike(node.arguments[0])) titles.push(node.arguments[0].text);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest));
  return titles;
}

export function registry() {
  const records = structuredClone({ ...pilots, ...existing });
  for (const [names, layout] of layouts) {
    for (const name of names.split(' ')) {
      if (!records[name] || records[name].layout) throw new Error(`${name} 화면 검사 중복 또는 미등록`);
      records[name].layout = layout;
    }
  }
  for (const [parent, names] of Object.entries(parts)) {
    for (const name of names) {
      if (records[name]) throw new Error(`${name} 중복 등록`);
      records[name] = { parent, reason: `${parent}의 구성 요소로 상위 조합에서 함께 검토한다.` };
    }
  }
  records['./icons/dynamic:Icon'] = icons;
  records['./icons:*'] = icons;
  return records;
}

const id = ({ path, name, generated }) => generated ? './icons:*' : path === '.' ? name : `${path}:${name}`;
const isBrowser = check => /^(?:tests\/.+\.spec\.js|site\/.+\.spec\.cjs)$/.test(check.file);
const pr = (check, project) => !isBrowser(check) || (check.smoke && project === 'desktop-light');

export function validate(components, records, rules = requirements) {
  const errors = [];
  const names = new Set(components.map(id));
  const cache = new Map();
  for (const name of names) if (!records[name]) errors.push(`${name} 공개 컴포넌트 검사 미등록`);
  for (const [name, record] of Object.entries(records)) {
    if (!names.has(name)) errors.push(`${name} 공개 목록에 없는 등록`);
    if (record.parent) {
      if (!present(record.reason) || !records[record.parent]?.contract) errors.push(`${name} 상위 검사 또는 연결 사유 누락`);
      continue;
    }
    const { type, ...checks } = record;
    if (!Object.hasOwn(rules, type)) {
      errors.push(`${name} 알 수 없는 유형 ${type}`);
      continue;
    }
    const required = ['contract', 'layout', 'reader', 'screen', 'install', 'apiTables', 'examples', ...rules[type]];
    const all = { ...common, ...checks };
    if (type === 'text') {
      for (const key of ['keyboard', 'form']) {
        if (!all[key]) errors.push(`${name} · ${key} 검사 또는 제외 사유 누락`);
      }
    }
    for (const key of required) {
      if (!all[key]) errors.push(`${name} 필수 검사 누락 · ${key}`);
    }
    for (const [key, check] of Object.entries(all)) {
      const label = `${name} · ${key}`;
      if (!check) continue;
      if ('reason' in check) {
        if (!present(check.reason)) errors.push(`${label} 제외 사유 누락`);
        if (required.includes(key) && !(type === 'icon' && key === 'layout')) errors.push(`${label} 필수 검사 제외 불가`);
      } else if (key === 'layout' && !isBrowser(check)) {
        errors.push(`${label} 브라우저 검사 누락`);
      } else if ('scenario' in check) {
        if (!present(check.scenario) || key === 'contract' || key === 'layout' || (pilots[name] && !common[key]))
          errors.push(`${label} 자동 검사 또는 수동 시나리오 누락`);
      } else {
        const { file, title, projects } = check;
        if (!present(file) || !present(title) || (isBrowser(check) && (!projects?.length ||
            projects.some(project => !['desktop-light', 'desktop-dark', 'mobile'].includes(project))))) {
          errors.push(`${label} 검사 경로·이름·환경 누락`);
          continue;
        }
        if (!cache.has(file)) {
          const path = resolve(root, file);
          cache.set(file, existsSync(path) ? testTitles(readFileSync(path, 'utf8'), path) : []);
        }
        if (cache.get(file).filter(value => value === title).length !== 1)
          errors.push(`${label} 검사 누락 또는 중복 · ${file} · ${title}`);
      }
    }
  }
  return errors;
}

export function browserTests(report, directory = 'tests') {
  const tests = [];
  function visit(suite) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        const failed = test.results.some(result => ['failed', 'timedOut', 'interrupted'].includes(result.status));
        const passed = test.expectedStatus === 'passed' && test.status === 'expected' &&
          test.results.length === 1 && test.results[0].status === 'passed';
        tests.push({
          file: `${directory}/${spec.file}`, title: spec.title, project: test.projectName,
          status: failed || test.status === 'unexpected' ? 'failed' : passed ? 'passed' : 'skipped',
          environment: `Chromium · Playwright ${report.config.version}`,
        });
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  }
  visit(report);
  return tests;
}

export function results(record, tests) {
  const { type, ...checks } = record;
  const rows = [];
  for (const [key, check] of Object.entries({ ...common, ...checks })) {
    if (check.reason || check.scenario) {
      rows.push({ key, ...check, stage: check.scenario ? '릴리스 검토' : undefined,
        status: check.reason ? '해당 없음' : '수동 확인 대기' });
      continue;
    }
    for (const project of check.projects ?? [undefined]) {
      const matches = tests.filter(test => test.file === check.file && test.title === check.title && test.project === project);
      const failed = matches.some(test => test.status === 'failed');
      const passed = matches.length === 1 && matches[0].status === 'passed';
      rows.push({
        key, file: check.file, title: check.title, project,
        scope: ['apiTables', 'examples', 'bundle'].includes(key) ? '공통 표본' : '컴포넌트',
        stage: pr(check, project) ? 'PR' : '릴리스 검토',
        environment: matches[0]?.environment ?? (project ? 'Chromium' : 'Node'),
        status: failed ? '자동 실패' : passed ? '자동 통과' : '미실행',
      });
    }
  }
  return rows;
}

export function applyManual(checks, report, sha) {
  if (!present(sha) || report.sha !== sha) throw new Error('수동 확인 대상 커밋 불일치');
  for (const { component, key, environment, version, result, notes } of report.reviews) {
    const row = checks[component]?.rows.find(entry => entry.key === key);
    if (row?.status !== '수동 확인 대기' || ![environment, version, notes].every(present) ||
        !['통과', '실패'].includes(result)) throw new Error(`${component} · ${key} 수동 확인 근거 누락 또는 중복`);
    Object.assign(row, { environment, version, notes, status: '수동 ' + result });
  }
}

export function failures(checks, ci) {
  const errors = [];
  for (const [name, { rows }] of Object.entries(checks)) {
    for (const row of rows) {
      if (row.status === '수동 실패') errors.push(`${name} · ${row.key} · 수동 실패 · ${row.notes}`);
      if (row.status === '자동 실패' || (ci && row.stage === 'PR' && row.status !== '자동 통과'))
        errors.push(`${name} · ${row.key} · ${row.status} · ${row.file} · ${row.title}`);
    }
  }
  return errors;
}

function main() {
  const { values } = parseArgs({ options: {
    dir: { type: 'string' }, output: { type: 'string' }, component: { type: 'string' }, ci: { type: 'boolean' },
    sha: { type: 'string', default: process.env.GITHUB_SHA },
  } });
  const components = publicComponents();
  const records = registry();
  const errors = validate(components, records);
  if (errors.length) throw new Error(errors.join('\n'));
  const tests = [];
  if (values.dir) {
    for (const file of ['unit.json', 'site.json', 'browser.json', 'site-browser.json']) {
      const path = resolve(values.dir, file);
      if (!existsSync(path)) continue;
      const input = json(path);
      if (file === 'browser.json' || file === 'site-browser.json')
        tests.push(...browserTests(input, file === 'browser.json' ? 'tests' : 'site'));
      else {
        if (values.sha && input.sha !== values.sha) throw new Error(`${file} 커밋 불일치`);
        tests.push(...input.tests.map(test => ({ ...test, environment: input.environment })));
      }
    }
  }
  const checks = {};
  for (const [name, record] of Object.entries(records)) {
    if (record.parent) continue;
    checks[name] = { type: record.type, rows: results(record, tests) };
  }
  const manual = values.dir && resolve(values.dir, 'manual.json');
  if (manual && existsSync(manual)) applyManual(checks, json(manual), values.sha);
  errors.push(...failures(checks, values.ci));
  const inventory = components.map(component => {
    const record = records[id(component)];
    const reason = component.generated ? '공통 SVG 생성기의 전체 도형 비교' : record.reason;
    return { name: component.name, path: component.path, check: record.parent ?? id(component), reason };
  });
  if (values.output) writeFileSync(values.output, JSON.stringify({ sha: values.sha, inventory, checks }, null, 2));
  if (values.component) {
    const entry = inventory.find(item => item.name === values.component);
    if (!entry) throw new Error(`${values.component} 공개 목록에 없음`);
    console.log(JSON.stringify({ ...entry, ...checks[entry.check] }, null, 2));
  } else {
    console.log(`공개 컴포넌트 ${inventory.length}개 · 검사 연결 ${Object.keys(checks).length}개 · 화면 검사 연결 누락 없음`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
