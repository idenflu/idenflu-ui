import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// What the columns say, how they are chosen and who keeps them. Widths, scrolling and narrow charts are
// checked in tests/gantt-chart-columns.spec.js.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
HTMLElement.prototype.showPopover ??= () => {};
HTMLElement.prototype.hidePopover ??= () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const every = ['assignee', 'start', 'end', 'duration', 'progress'];
const titles = { assignee: '담당자', start: '시작일', end: '종료일', duration: '기간', progress: '진행률' };
const tasks = [
  { id: 'a', name: '설계', start: '2027-01-04', end: '2027-01-08', progress: 50, assignee: '김서윤' },
  { id: 'b', name: '개발', start: '2027-01-08', end: '2027-01-17', dependsOn: ['a'] },
];
const chart = props => h(GanttChart, { label: '일정', tasks, today: '2027-01-06', ...props });
/** Dates hold together with no-break spaces. */
const flat = node => node.textContent.replaceAll('\u00a0', ' ').trim();
const dash = /^[-–—]$/;

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const row = name => [...container.querySelectorAll('[role="row"][tabindex]')].find(node => node.querySelector('[role="rowheader"]').textContent.includes(name));
  const headers = () => [...container.querySelectorAll('[role="columnheader"]')];
  const settings = () => [...container.querySelectorAll('button')].find(node => /열 설정/.test(node.getAttribute('aria-label') ?? node.textContent));
  const click = node => act(async () => node.click());
  return {
    container, render, row, settings, click,
    /** Titles between the task and the time axis. */
    columns: () => headers().slice(1, -1).map(flat),
    /** Values of one row by the title of their column. */
    values(name) {
      const cells = [...row(name).querySelectorAll('[role="rowheader"], [role="gridcell"]')], all = headers();
      assert.equal(cells.length, all.length, 'every cell has a header');
      return Object.fromEntries(cells.slice(1, -1).map((cell, at) => [flat(all[at + 1]), flat(cell)]));
    },
    name: name => flat(row(name).querySelector('[role="rowheader"]')),
    /** Turns a column on or off in the settings, which may be left open or shut. */
    async toggle(title) {
      const find = () => [...document.querySelectorAll('input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"]')]
        .find(node => flat(node.closest('label') ?? node.labels?.[0] ?? node) === title);
      if (!find()) await click(settings());
      assert.ok(find(), `${title} is in the settings`);
      await click(find());
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

test('without the new props the names keep their summary and nothing is added', async () => {
  const f = await fixture(chart());
  try {
    assert.deepEqual(f.columns(), []);
    assert.equal(f.settings(), undefined);
    assert.equal(f.name('설계'), '설계1월 4일 ~ 1월 8일, 진행률 50%');
  } finally { await f.dispose(); }
});

test('columns stand in the given order, once each, and take the summary out of the names', async () => {
  const f = await fixture(chart({ columns: ['progress', 'assignee', 'progress', 'end', 'start', 'duration', 'assignee'] }));
  try {
    assert.deepEqual(f.columns(), ['진행률', '담당자', '종료일', '시작일', '기간']);
    const values = f.values('설계');
    assert.equal(values.담당자, '김서윤');
    assert.match(values.시작일, /1월 4일/);
    assert.match(values.종료일, /1월 8일/);
    // Calendar days with the last one, unlike the working days of the tooltip.
    assert.match(values.기간, /^5\s*일?$/);
    assert.match(values.진행률, /^50\s*%$/);
    assert.match(f.values('개발').기간, /^10\s*일?$/, 'the weekend counts');
    assert.doesNotMatch(f.name('설계'), /1월|50%/);
    // The app may change them at any time.
    await f.render(chart({ columns: ['end'] }));
    assert.deepEqual(f.columns(), ['종료일']);
    // What has no column stays below the name.
    assert.match(f.name('설계'), /1월 4일/);
    assert.match(f.name('설계'), /진행률 50%/);
    assert.doesNotMatch(f.name('설계'), /1월 8일/);
    await f.render(chart({ columns: [] }));
    assert.deepEqual(f.columns(), []);
    assert.equal(f.name('설계'), '설계1월 4일 ~ 1월 8일, 진행률 50%');
  } finally { await f.dispose(); }
});

test('a value that is not there is a dash, and a parent sums up its children', async () => {
  const f = await fixture(chart({ columns: every, tasks: [
    { id: 'p', name: '상위' },
    { id: 'c', name: '하위 하나', parentId: 'p', start: '2027-01-04', end: '2027-01-05', progress: 100 },
    { id: 'd', name: '하위 둘', parentId: 'p', start: '2027-01-06', end: '2027-01-07', progress: 0 },
    { id: 's', name: '시작만', start: '2027-01-12' },
    { id: 'e', name: '종료만', end: '2027-01-13', progress: 0, assignee: '' },
    { id: 'n', name: '미정' },
    { id: 'x', name: '뒤바뀜', start: '2027-01-09', end: '2027-01-08' },
    { id: 'm', name: '공개', end: '2027-01-15', milestone: true },
  ] }));
  const dashes = name => Object.entries(f.values(name)).filter(([, value]) => dash.test(value)).map(([title]) => title);
  try {
    assert.deepEqual(dashes('미정'), Object.values(titles));
    assert.deepEqual(dashes('시작만'), ['담당자', '종료일', '기간', '진행률']);
    assert.deepEqual(dashes('종료만'), ['담당자', '시작일', '기간']);
    assert.match(f.values('종료만').진행률, /^0\s*%$/, 'no progress is not 0%');
    assert.ok(dashes('뒤바뀜').includes('기간'));
    assert.match(f.name('뒤바뀜') + flat(f.row('뒤바뀜')), /종료일이 시작일보다 빠릅니다/);
    assert.match(f.values('상위').시작일, /1월 4일/);
    assert.match(f.values('상위').종료일, /1월 7일/);
    assert.match(f.values('상위').기간, /^4\s*일?$/);
    assert.match(f.values('상위').진행률, /^50\s*%$/);
    assert.match(f.values('공개').종료일, /1월 15일/);
  } finally { await f.dispose(); }
});

test('issues, status and description stay with the name', async () => {
  const f = await fixture(chart({ columns: every, showIssues: true, tasks: [
    tasks[0], { ...tasks[1], start: '2027-01-07', status: 'delayed', description: '서버와 화면' },
  ] }));
  try {
    assert.deepEqual(f.columns(), Object.values(titles));
    assert.match(f.name('개발'), /지연/);
    assert.match(f.name('개발'), /서버와 화면/);
    assert.match(f.name('개발'), /선행 작업이 끝나기 전에 시작/);
  } finally { await f.dispose(); }
});

test('the settings turn columns on and off, tell the app and stay without it', async () => {
  const calls = [];
  const f = await fixture(chart({ defaultColumns: ['end', 'assignee'], onColumnsChange: next => calls.push(next) }));
  try {
    assert.deepEqual(f.columns(), ['종료일', '담당자']);
    await f.toggle('진행률');
    assert.deepEqual([...f.columns()].sort(), ['담당자', '종료일', '진행률'].sort());
    assert.deepEqual(calls.at(-1).map(name => titles[name]), f.columns());
    await f.toggle('담당자');
    assert.ok(!f.columns().includes('담당자'));
    assert.equal(calls.length, 2);
    // The last ones may go too, which brings the summary back.
    await f.toggle('종료일');
    await f.toggle('진행률');
    assert.deepEqual([f.columns(), calls.at(-1)], [[], []]);
    assert.match(f.name('설계'), /1월 4일 ~ 1월 8일, 진행률 50%/);
    await f.toggle('기간');
    assert.deepEqual(f.columns(), ['기간']);
    // A later default does not take over from the user.
    await f.render(chart({ defaultColumns: every }));
    assert.deepEqual(f.columns(), ['기간']);
  } finally { await f.dispose(); }
});

test('an app that controls the columns decides what is shown', async () => {
  const calls = [], given = Object.freeze(['start', 'end']);
  const props = { columns: given, onColumnsChange: next => calls.push(next) };
  const f = await fixture(chart(props));
  try {
    await f.toggle('종료일');
    assert.deepEqual(calls, [['start']]);
    assert.deepEqual(f.columns(), ['시작일', '종료일'], 'nothing changes before the app agrees');
    await f.render(chart({ ...props, columns: calls[0] }));
    assert.deepEqual(f.columns(), ['시작일']);
    assert.deepEqual(given, ['start', 'end']);
  } finally { await f.dispose(); }
});

test('only an app that lets the columns change has the settings', async () => {
  const f = await fixture(chart({ columns: ['start'] }));
  try {
    assert.equal(f.settings(), undefined, 'fixed columns');
    await f.render(chart({ columns: ['start'], onColumnsChange() {} }));
    assert.ok(f.settings());
    await f.render(chart({ columns: ['start'], onColumnsChange() {}, showToolbar: false }));
    assert.equal(f.settings(), undefined);
    assert.deepEqual(f.columns(), ['시작일']);
  } finally { await f.dispose(); }
  for (const props of [{ defaultColumns: [] }, { onColumnsChange() {} }]) {
    const own = await fixture(chart(props));
    try {
      assert.ok(own.settings());
      assert.deepEqual(own.columns(), []);
    } finally { await own.dispose(); }
  }
});

test('English titles, and an older dictionary without the new entries', async () => {
  const f = await fixture(h(LocaleProvider, { locale: 'en', messages: { ganttChart: { task: 'Work' } } }, chart({ columns: every })));
  try {
    const shown = f.columns();
    assert.equal(shown.length, 5);
    assert.ok(shown.every(title => /^[A-Za-z ]+$/.test(title)), shown.join());
    assert.match(Object.values(f.values('설계')).join(), /Jan 4.*Jan 8.*50\s*%/);
  } finally { await f.dispose(); }
});

test('server markup with columns hydrates without a warning', async () => {
  const element = chart({ defaultColumns: every }), container = document.createElement('div'), errors = [];
  const { error } = console;
  console.error = (...args) => errors.push(args.join(' '));
  document.body.append(container);
  container.innerHTML = renderToString(element);
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: problem => errors.push(String(problem)) }); });
    assert.deepEqual(errors, []);
    assert.equal(container.querySelectorAll('[role="columnheader"]').length, every.length + 2);
  } finally {
    console.error = error;
    await act(async () => root.unmount());
    container.remove();
  }
});

test('GanttChart types accept the documented props and refuse the others', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const files = ['./gantt-chart.types.tsx', './gantt-chart-columns.types.tsx', './gantt-chart-task-id.types.tsx'].map(file => fileURLToPath(new URL(file, import.meta.url)));
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
