#!/usr/bin/env node
// 소비 앱의 CSS 변수와 아이콘 코드를 새 API로 바꿉니다. 기본 실행은 미리보기입니다.
// 사용법과 처리 범위는 docs/migrations/design-system.md에 있습니다.
import * as nodeFs from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PACKAGE, applyEdits, formatDiff } from './migrate-shared.mjs';
import { migrateCss } from './migrate-css.mjs';
import { migrateScript } from './migrate-js.mjs';

const usage = `사용법: node packages/react/scripts/migrate.mjs <파일 또는 폴더...> [옵션]
  --write               변경을 파일에 적용합니다. 없으면 미리보기만 합니다.
  --confirm <이름,...>  디자인 시스템 소유로 확인한 변수를 변환합니다(all은 전부). 여러 번 쓸 수 있습니다.
  --plan <파일>         미리보기에서는 계획을 저장하고, --write에서는 계획과 같은지 확인합니다.
  --backup-dir <폴더>   원본 사본을 둘 위치입니다. 기본값은 시스템 임시 폴더입니다.
  --map <파일>          대응표를 바꿔 씁니다.
종료 코드: 0 완료(수동 확인 항목이 있어도 0), 1 실행 실패, 2 사용법 오류`;

const scriptExtensions = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts']);
const unsupportedExtensions = new Set(['.scss', '.sass', '.less', '.vue', '.svelte', '.astro', '.html', '.mdx']);
const excludedDirectories = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt',
  '.output', '.turbo', '.cache', '.vercel', 'storybook-static', 'vendor']);

class UsageError extends Error {}
const hash = data => createHash('sha256').update(data).digest('hex');

function parseArguments(argv) {
  const options = { targets: [], write: false, confirm: [], plan: null, backupDir: null, map: null, help: false };
  const valued = { '--confirm': 'confirm', '--plan': 'plan', '--backup-dir': 'backupDir', '--map': 'map' };
  for (let i = 0; i < argv.length; i += 1) {
    const [flag, inline] = argv[i].startsWith('--') && argv[i].includes('=')
      ? [argv[i].slice(0, argv[i].indexOf('=')), argv[i].slice(argv[i].indexOf('=') + 1)] : [argv[i]];
    if (flag === '--write' && inline === undefined) options.write = true;
    else if (flag === '--help' || flag === '-h') options.help = true;
    else if (Object.hasOwn(valued, flag)) {
      const value = inline ?? argv[++i];
      if (!value) throw new UsageError(`${flag}에 값이 필요합니다.`);
      if (flag === '--confirm') options.confirm.push(...value.split(',').map(item => item.trim()).filter(Boolean));
      else options[valued[flag]] = value;
    } else if (argv[i].startsWith('-')) throw new UsageError(`알 수 없는 옵션: ${argv[i]}`);
    else options.targets.push(argv[i]);
  }
  if (!options.help && !options.targets.length) throw new UsageError('변환할 파일이나 폴더를 지정하세요.');
  return options;
}

function loadMap(path, io) {
  const map = JSON.parse(io.readFileSync(path, 'utf8'));
  for (const key of ['tokens', 'icons', 'fill']) {
    if (!map[key] || typeof map[key] !== 'object') throw new Error(`대응표에 ${key}가 없습니다: ${path}`);
  }
  return map;
}

function collectFiles(targets, cwd, io) {
  const files = new Set(), skipped = [];
  const visit = (path, explicit) => {
    const stat = io.lstatSync(path);
    if (stat.isSymbolicLink()) return skipped.push({ path, reason: '심볼릭 링크는 처리하지 않습니다.' });
    if (stat.isDirectory()) {
      for (const name of io.readdirSync(path).sort()) {
        const child = join(path, name);
        if (excludedDirectories.has(name) && io.lstatSync(child).isDirectory()) continue;
        visit(child, false);
      }
      return;
    }
    const extension = extname(path).toLowerCase();
    if (path.split(sep).includes('node_modules')) return skipped.push({ path, reason: '의존성 파일은 바꾸지 않습니다.' });
    if (/\.min\.[a-z]+$/i.test(path)) return skipped.push({ path, reason: '압축한 빌드 산출물은 바꾸지 않습니다.' });
    if (extension === '.css' || scriptExtensions.has(extension)) return files.add(path);
    if (unsupportedExtensions.has(extension)) {
      const text = io.readFileSync(path, 'utf8');
      if (explicit || text.includes('var(--') || text.includes(PACKAGE)) {
        skipped.push({ path, reason: `${extension} 형식은 지원하지 않습니다. 직접 확인하세요.` });
      }
    } else if (explicit) skipped.push({ path, reason: '지원하지 않는 파일 형식입니다.' });
  };
  for (const target of targets) visit(resolve(cwd, target), true);
  return { files: [...files].sort(), skipped };
}

/** 전체 입력을 읽고 변환합니다. 파일은 바꾸지 않습니다. */
async function createPlan(files, { map, confirm, io }) {
  let ts;
  if (files.some(path => scriptExtensions.has(extname(path).toLowerCase()))) {
    try {
      const loaded = await import('typescript');
      ts = loaded.default ?? loaded;
    } catch (error) {
      throw new Error(`JS·TS 파일을 읽으려면 TypeScript 5가 필요합니다. packages/react에서 npm ci를 실행하세요. (${error.message})`);
    }
    if (typeof ts.createProgram !== 'function') throw new Error('TypeScript Compiler API가 있는 TypeScript 5가 필요합니다.');
  }
  const transform = (path, text) => extname(path).toLowerCase() === '.css'
    ? migrateCss(text, { map, confirm }) : migrateScript(text, { ts, file: path, map, confirm });
  const entries = [], failures = [];
  const temporary = io.mkdtempSync(join(tmpdir(), 'idf-migrate-check-'));
  try {
    for (const [index, path] of files.entries()) {
      try {
        const original = io.readFileSync(path);
        const decoded = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(original);
        const bom = decoded.startsWith('\ufeff') ? '\ufeff' : '';
        const text = decoded.slice(bom.length);
        const { edits, findings } = transform(path, text);
        const entry = { path, original, text, edits, findings, originalHash: hash(original) };
        if (edits.length) {
          entry.output = Buffer.from(bom + applyEdits(text, edits), 'utf8');
          entry.outputHash = hash(entry.output);
          const check = join(temporary, `${index}${extname(path)}`);
          io.writeFileSync(check, entry.output);
          const again = transform(check, io.readFileSync(check, 'utf8').slice(bom.length));
          if (again.edits.length) throw new Error('변환 결과를 다시 변환하면 달라집니다. 이 파일은 직접 바꾸세요.');
        }
        entries.push(entry);
      } catch (error) {
        failures.push({ path, reason: error.message });
      }
    }
  } finally {
    io.rmSync(temporary, { recursive: true, force: true });
  }
  return { entries, failures };
}

function replaceFile(path, data, expectedHash, mode, io) {
  const temporary = join(dirname(path), `.${basename(path)}.idf-migrate-${process.pid}`);
  let created = false;
  try {
    io.writeFileSync(temporary, data, { flag: 'wx', mode });
    created = true;
    io.chmodSync(temporary, mode);
    // 이름을 바꾸기 직전에 다시 읽어, 그 사이에 저장한 내용을 덮지 않습니다.
    if (hash(io.readFileSync(path)) !== expectedHash) throw new Error('계획을 만든 뒤 파일이 바뀌었습니다.');
    io.renameSync(temporary, path);
    created = false;
  } finally {
    if (created) io.rmSync(temporary, { force: true });
  }
}

/** 원본 사본을 남긴 뒤 씁니다. 실패하면 도구가 바꾼 뒤 그대로인 파일만 되돌립니다. */
function writePlan(changes, { backupDir, cwd, io, log, error }) {
  const root = backupDir ? resolve(cwd, backupDir) : tmpdir();
  io.mkdirSync(root, { recursive: true });
  const backup = io.mkdtempSync(join(root, 'idf-migrate-backup-'));
  for (const [index, change] of changes.entries()) {
    change.backup = join(backup, `${index}-${basename(change.path)}`);
    change.mode = io.statSync(change.path).mode & 0o7777;
    io.writeFileSync(change.backup, change.original, { flag: 'wx' });
  }
  io.writeFileSync(join(backup, 'manifest.json'), JSON.stringify(changes.map(({ path, backup: copy }) => ({ path, backup: copy })), null, 2));
  log(`원본 사본: ${backup}`);
  const written = [];
  let current;
  try {
    for (current of changes) {
      replaceFile(current.path, current.output, current.originalHash, current.mode, io);
      written.push(current);
    }
    return true;
  } catch (failure) {
    error(`쓰기 실패: ${relative(cwd, current.path)}: ${failure.message}`);
    for (const change of written.reverse()) {
      const name = relative(cwd, change.path);
      try {
        replaceFile(change.path, change.original, change.outputHash, change.mode, io);
        error(`복구함: ${name}`);
      } catch (restoreFailure) {
        error(`복구하지 않음: ${name}: ${restoreFailure.message}\n  원본 사본 ${change.backup} 과 현재 파일을 비교해 직접 복구하세요.`);
      }
    }
    return false;
  }
}

function parseSavedPlan(data, path) {
  const plan = JSON.parse(data);
  if (plan?.tool !== 'idf-migrate' || !plan.files || typeof plan.files !== 'object' || Array.isArray(plan.files)) {
    throw new Error(`이 도구가 만든 계획 파일이 아닙니다: ${path}`);
  }
  return plan;
}

export async function run(argv, { cwd = process.cwd(), fs = {}, log = console.log, error = console.error } = {}) {
  const io = { ...nodeFs, ...fs };
  let options, map;
  try {
    options = parseArguments(argv);
    if (options.help) { log(usage); return 0; }
    map = loadMap(options.map ? resolve(cwd, options.map) : fileURLToPath(new URL('./migration-map.json', import.meta.url)), io);
    const unknown = options.confirm.filter(name => name !== 'all' && map.tokens[name]?.mode !== 'confirm');
    if (unknown.length) throw new UsageError(`--confirm으로 지정할 수 없는 이름: ${unknown.join(', ')}`);
  } catch (failure) {
    error(failure.message);
    if (failure instanceof UsageError) { error(usage); return 2; }
    return 1;
  }
  const confirm = { all: options.confirm.includes('all'), names: new Set(options.confirm) };
  try {
    const { files, skipped } = collectFiles(options.targets, cwd, io);
    const { entries, failures } = await createPlan(files, { map, confirm, io });
    const name = path => relative(cwd, path) || path;
    const changes = entries.filter(entry => entry.edits.length);
    let manual = 0, warnings = 0;
    for (const entry of entries) {
      if (entry.edits.length && !options.write) log(formatDiff(entry.text, entry.edits, name(entry.path)));
      for (const finding of entry.findings.sort((a, b) => a.line - b.line)) {
        if (finding.kind === 'manual') manual += 1;
        else warnings += 1;
        log(`${name(entry.path)}:${finding.line} [${finding.kind === 'manual' ? '수동' : '경고'}] ${finding.reason}`);
      }
    }
    for (const item of skipped) log(`${name(item.path)} [건너뜀] ${item.reason}`);
    for (const item of failures) error(`${name(item.path)} [실패] ${item.reason}`);
    log(`검사 ${files.length} · 변경 대상 ${changes.length} · 수동 ${manual} · 경고 ${warnings} · 건너뜀 ${skipped.length} · 실패 ${failures.length}`);
    if (failures.length) { error('실패한 파일이 있어 아무 파일도 바꾸지 않았습니다.'); return 1; }

    if (options.plan) {
      const planPath = resolve(cwd, options.plan);
      const planStat = io.lstatSync(planPath, { throwIfNoEntry: false });
      if (planStat && !planStat.isFile()) throw new Error(`계획 경로는 일반 파일이어야 합니다: ${planPath}`);
      if (files.includes(planPath)) throw new Error(`변환할 파일을 계획 경로로 사용할 수 없습니다: ${planPath}`);
      const targets = [...new Set(options.targets.map(target => resolve(cwd, target)))].sort();
      const confirmed = [...confirm.names].sort();
      const planned = Object.fromEntries(entries.map(({ path, originalHash, outputHash }) =>
        [path, { before: originalHash, after: outputHash ?? originalHash }]));
      if (!options.write) {
        const data = `${JSON.stringify({ tool: 'idf-migrate', targets, confirm: confirmed, files: planned }, null, 2)}\n`;
        if (planStat) {
          const existing = io.readFileSync(planPath);
          parseSavedPlan(existing, planPath);
          replaceFile(planPath, data, hash(existing), planStat.mode & 0o7777, io);
        } else {
          io.writeFileSync(planPath, data, { flag: 'wx' });
        }
        log(`계획 저장: ${name(planPath)}`);
      } else {
        const savedPlan = parseSavedPlan(io.readFileSync(planPath), planPath);
        if (JSON.stringify(savedPlan.targets) !== JSON.stringify(targets) ||
          JSON.stringify(savedPlan.confirm) !== JSON.stringify(confirmed)) {
          error('미리보기 뒤에 대상이나 --confirm 옵션이 바뀌었습니다. 아무 파일도 바꾸지 않았습니다. 미리보기를 다시 실행하세요.');
          return 1;
        }
        const saved = savedPlan.files;
        const differences = [...new Set([...Object.keys(saved), ...Object.keys(planned)])]
          .filter(path => saved[path]?.before !== planned[path]?.before || saved[path]?.after !== planned[path]?.after);
        if (differences.length) {
          for (const path of differences) error(`${name(path)}: 미리보기 뒤에 파일이나 실행 옵션이 바뀌었습니다.`);
          error('아무 파일도 바꾸지 않았습니다. 미리보기를 다시 실행하세요.');
          return 1;
        }
      }
    }
    if (!options.write) {
      if (changes.length) log('미리보기입니다. 적용하려면 --write를 더하세요. 줄 번호는 변환 전 기준입니다.');
      return 0;
    }
    if (changes.length && !writePlan(changes, { backupDir: options.backupDir, cwd, io, log, error })) return 1;
    for (const entry of changes) log(`변경함: ${name(entry.path)}`);
    log('다음을 확인하세요: 타입 검사, 빌드, 라이트·다크 화면의 호버·포커스·아이콘 표시. 줄 번호는 변환 전 기준입니다.');
    return 0;
  } catch (failure) {
    error(`실행 실패: ${failure.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(nodeFs.realpathSync(process.argv[1])).href) {
  process.exitCode = await run(process.argv.slice(2));
}
