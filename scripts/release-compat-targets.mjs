// Public classNames destinations and documented data/aria states. Read the
// documentation from the same checkout as the declarations and rendered build.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const stateFile = 'scripts/public-states.json';
const tableDir = 'site/pages/components';
const renderer = fileURLToPath(new URL('./release-compat-render.mjs', import.meta.url));
const slotName = (component, part) => component + '.classNames.' + part;

function readTables(root, loadTypeScript) {
  const folder = join(root, tableDir);
  const tables = {};
  if (!existsSync(folder)) return tables;
  for (const path of readdirSync(folder, { recursive: true }).sort()) {
    if (!path.endsWith('.tsx')) continue;
    const file = join(tableDir, path).replaceAll('\\', '/');
    const text = readFileSync(join(root, file), 'utf8');
    if (!text.includes('<ClassNamesTable')) continue;
    const ts = loadTypeScript();
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    function visit(node) {
      if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText() === 'ClassNamesTable') {
        const attr = key => node.attributes.properties.find(prop => prop.name?.text === key)?.initializer;
        const component = attr('label')?.text?.match(/^(\w+) classNames$/)?.[1];
        const rows = attr('rows')?.expression;
        if (!component || !rows || !ts.isArrayLiteralExpression(rows)) throw new Error(file + '의 ClassNamesTable을 읽을 수 없습니다.');
        const slots = tables[component] ??= {};
        for (const row of rows.elements) {
          if (!ts.isArrayLiteralExpression(row) || row.elements.length !== 3 || !row.elements.every(ts.isStringLiteralLike)) {
            throw new Error(file + '의 classNames 키·역할·개수를 확인하세요.');
          }
          const [key, role, count] = row.elements.map(item => item.text);
          if (slots[key]) throw new Error(file + '의 중복 슬롯 ' + slotName(component, key));
          slots[key] = { role, count, file };
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  // Both range variants share the picker table with their single-value variant.
  for (const name of ['Date', 'DateTime']) {
    if (tables[name + 'Picker']) tables[name + 'RangePicker'] ??= tables[name + 'Picker'];
  }
  return tables;
}

function readStates(directory) {
  const path = join(directory, stateFile);
  if (!existsSync(path)) return;
  const states = JSON.parse(readFileSync(path, 'utf8'));
  const keys = new Set();
  for (const row of states) {
    const { component, part, role, attribute, values, when } = row;
    const key = [component, part, attribute].join('.');
    if (keys.has(key) || ![component, part, role, attribute, when].every(value => typeof value === 'string' && value)
      || !/^(data|aria)-[\w-]+$/.test(attribute) || !Array.isArray(values) || !values.length) {
      throw new Error(stateFile + '의 상태 정의를 확인하세요. ' + key);
    }
    keys.add(key);
    values.sort();
  }
  return states;
}

export function targetSnapshot(directory, root, types, conditions, loadTypeScript) {
  const tables = readTables(root, loadTypeScript);
  const states = readStates(directory);
  const components = {};
  const component = name => components[name] ??= { parts: [], states: [] };
  if (types?.symbols.Tabs?.value) component('Tabs');
  for (const [name, symbol] of Object.entries(types?.symbols ?? {})) {
    if (symbol.value?.slots) component(name).parts = Object.keys(symbol.value.slots);
  }
  for (const [name, slots] of Object.entries(tables)) {
    const sample = component(name);
    sample.parts = [...new Set([...sample.parts, ...Object.keys(slots)])];
  }
  for (const state of states ?? []) component(state.component).states.push(state);

  const entry = conditions?.['import.default'] ?? conditions?.import ?? conditions?.default ?? conditions?.['require.default'];
  let results = {};
  if (entry?.exists && Object.keys(components).length) {
    results = JSON.parse(execFileSync(process.execPath, [renderer], {
      input: JSON.stringify({ entry: resolve(directory, entry.target), components }), encoding: 'utf8', timeout: 30000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }));
  }
  const slots = {};
  const issues = [];
  for (const [name, { parts, states: rows }] of Object.entries(components)) {
    const result = results[name];
    const typed = types?.symbols[name]?.value?.slots ?? {};
    if (!result || result.error) issues.push(name + ' 렌더링 비교 불가 (' + (result?.error ?? '예제 또는 내보내기 없음') + ')');
    for (const part of parts) {
      const key = slotName(name, part);
      const doc = tables[name]?.[part];
      const rendered = result?.slots?.[part];
      // Undocumented, unobserved keys are already covered by the type comparison.
      if (!doc && !typed[part] && !rendered) continue;
      slots[key] = { file: doc?.file ?? types.file, role: doc?.role ?? typed[part], count: doc?.count,
        typed: Object.hasOwn(typed, part), rendered };
      if (tables[name] && !doc) issues.push(key + ' 문서 표 누락');
      if (!Object.hasOwn(typed, part)) issues.push(key + ' 타입 누락');
      if (result?.slots && !rendered) issues.push(key + ' 예제에서 적용 위치 미확인');
    }
    rows.forEach((state, index) => {
      const observed = result?.attributes?.[index];
      if (observed?.values) {
        state.rendered = observed.role + ' ' + observed.values.join('/');
        const invalid = observed.values.filter(value => value !== '생략' && !state.values.includes(value));
        if (invalid.length) issues.push([name, state.part, state.attribute].join('.') + ' 문서 밖의 값 ' + invalid.join('/'));
      } else if (observed?.other) state.other = observed.other.sort().join(', ');
      if (!['wrapper', 'className'].includes(state.part) && !Object.hasOwn(typed, state.part)) {
        issues.push(name + '.' + state.part + ' 상태 대상 타입 누락');
      }
    });
  }
  return { slots, states, issues, tables: Object.keys(tables).length, behavior: results.Tabs?.behavior };
}

const describeSlot = slot => slot ? [slot.role, slot.count, slot.typed ? '' : '타입 없음', slot.rendered ?? '적용 위치 미확인'].filter(Boolean).join(' · ') : '없음';
const describeState = row => row ? [row.part, row.role, row.attribute + '=' + row.values.join('/'), row.when,
  '예제 ' + (row.rendered ?? (row.other ? '대상에 없음, ' + row.other + '에서 확인' : '미확인'))].join(' · ') : '없음';

function diff(push, file, key, old, next, describe, impact) {
  if (describe(old) === describe(next)) return;
  push(!old ? 'added' : !next ? 'removed' : 'changed', !old ? 'compatible' : !next ? 'breaking' : impact,
    file, key, describe(old) + ' → ' + describe(next));
}

function compareStates(before, after, push) {
  if (!before) return; // The first table establishes a baseline, not a set of new attributes.
  const remaining = new Set(after ?? []);
  const pairs = new Map();
  // Reserve exact matches first. Pair a rename or move only when unambiguous.
  for (const same of [
    (a, b) => a.part === b.part && a.attribute === b.attribute,
    (a, b) => a.attribute === b.attribute,
    (a, b) => a.part === b.part,
  ]) {
    const pending = before.filter(row => !pairs.has(row));
    for (const old of pending) {
      const match = (a, b) => a.component === b.component && same(a, b);
      const found = [...remaining].filter(row => match(old, row));
      if (found.length !== 1 || pending.filter(row => match(row, found[0])).length !== 1) continue;
      pairs.set(old, found[0]);
      remaining.delete(found[0]);
    }
  }
  const key = row => [row.component, row.part, row.attribute].join('.');
  for (const old of before) diff(push, stateFile, key(old), old, pairs.get(old), describeState, 'breaking');
  for (const row of remaining) diff(push, stateFile, key(row), undefined, row, describeState);
}

export function compareTargets(before, after, into) {
  if (!before || !after) return;
  const slots = into('slots');
  for (const key of new Set([...Object.keys(before.slots), ...Object.keys(after.slots)])) {
    const old = before.slots[key], next = after.slots[key];
    const moved = old?.rendered && old.rendered !== next?.rendered;
    const removed = old?.typed && !next?.typed;
    diff(slots, next?.file ?? old.file, key, old, next, describeSlot, moved || removed ? 'breaking' : 'review');
  }
  compareStates(before.states, after.states, into('states'));
  if (before.behavior && JSON.stringify(before.behavior) !== JSON.stringify(after.behavior)) {
    into('behavior')('changed', 'review', 'Tabs', 'Tabs.ArrowRight / Delete', behavior(before) + ' → ' + behavior(after));
  }
}

function behavior({ behavior: result }) {
  if (!result) return '비교 불가';
  return `기본 선택 ${result.initial ?? '없음'}, 방향키 선택 ${result.moved ?? '없음'}, 닫기 요청 ${result.closed ?? '없음'}, 선택 탭 포커스 ${result.focused ? '있음' : '없음'}`;
}

export function targetEvidence(before, after) {
  const countSlots = sample => Object.values(sample.slots).filter(slot => slot.rendered).length + '/' + Object.keys(sample.slots).length;
  const countStates = sample => sample.states ? sample.states.filter(row => row.rendered).length + '/' + sample.states.length : '자료 없음';
  const status = (old, next) => !old && !next ? '비교 불가' : !old ? '최초 기준 생성' : !next ? '후보 자료 누락' : '비교';
  const unobserved = after.states?.filter(row => !row.rendered).map(row => [row.component, row.part, row.attribute].join('.'));
  return [
    `슬롯 문서 표 · ${status(before.tables, after.tables)} · 예제에서 확인한 슬롯 ${countSlots(before)} → ${countSlots(after)}`,
    `공개 상태 표 · ${status(before.states, after.states)} · 예제에서 확인한 상태 ${countStates(before)} → ${countStates(after)}`,
    ...(unobserved?.length ? ['후보 예제에서 미확인 · ' + unobserved.join(', ')] : []),
    ...before.issues.map(issue => '기준 · ' + issue),
    ...after.issues.map(issue => '후보 · ' + issue),
    `Tabs 기본 선택에서 ArrowRight, Delete 후 요청한 탭 제거 · ${behavior(before)} → ${behavior(after)}`,
  ];
}
