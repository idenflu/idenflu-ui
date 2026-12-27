import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Changes that meet other changes: dialogs that stay open meanwhile, results that arrive late, a read-only chart and what the callbacks tell.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
const { HTMLDialogElement, HTMLElement } = dom.window;
HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.show ??= function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
HTMLElement.prototype.showPopover ??= () => {};
HTMLElement.prototype.hidePopover ??= () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { createRequire } = await import('node:module');
const { fileURLToPath } = await import('node:url');
const { act, createElement: h } = React;
after(() => dom.window.close());

const base = [
  { id: 'p', name: '준비' },
  { id: 'a', parentId: 'p', name: '조사', start: '2027-01-04', end: '2027-01-08', progress: 100, owner: 7 },
  { id: 'b', parentId: 'p', name: '정리', start: '2027-01-11', end: '2027-01-15', dependsOn: ['a'] },
  { id: 'c', name: '설계', start: '2027-01-18', end: '2027-01-22', dependencies: [{ taskId: 'b', type: 'SS' }, { taskId: 'x', type: 'FS' }], dependsOn: ['a'] },
  { id: 'x', name: '계약', start: '2027-01-04', end: '2027-01-05', readOnly: true },
];

/** Mounts a chart whose app keeps every list it receives, unless `accept` says otherwise. */
async function fixture(tasks = base, props = {}, accept = () => true) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container), state = { tasks, calls: [], selected: [] };
  let set;
  function App() {
    const [list, setList] = React.useState(tasks);
    set = setList;
    state.tasks = list;
    return h(GanttChart, {
      label: '일정', tasks: list, today: '2027-01-06',
      onTaskListChange: (...args) => { state.calls.push(args); if (accept(args[0])) setList(args[0]); },
      ...props,
    });
  }
  await act(async () => root.render(h(App)));
  const all = selector => [...container.querySelectorAll(selector)];
  const press = node => act(async () => { node.focus(); node.click(); });
  const f = {
    container, state, all, press,
    replace: next => act(async () => set(next)),
    row: name => all('[role="row"][tabindex]').find(node => node.querySelector('.idsGanttChart-title').textContent === name),
    names: () => all('[role="row"][tabindex] .idsGanttChart-title').map(node => node.textContent),
    button: name => all('button').find(node => (node.getAttribute('aria-label') ?? node.textContent) === name),
    menu: () => all('.idsGanttChart-manage [aria-haspopup="menu"]')[0],
    key: (node, key) => act(async () => { node.focus(); node.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }),
    async command(name, label) {
      await act(async () => f.row(name).focus());
      await press(f.menu());
      const item = all('.idsGanttChart-manage [role="menuitem"]').find(node => node.textContent.startsWith(label));
      if (!item.disabled) await press(item);
      return item;
    },
    dialog: () => all('dialog[open]')[0],
    field: label => {
      const found = [...f.dialog().querySelectorAll('label')].find(node => node.textContent.startsWith(label));
      return found && document.getElementById(found.htmlFor);
    },
    type: (label, value) => act(async () => {
      const input = f.field(label);
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      input.focus();
      input.blur();
    }),
    inDialog: label => [...f.dialog().querySelectorAll('button')].find(node => node.textContent === label),
    submit: () => act(async () => f.dialog().querySelector('form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }))),
    status: () => all('.idsGanttChart-root > [role="status"]')[0].textContent.trim(),
    focused: () => document.activeElement.querySelector?.('.idsGanttChart-title')?.textContent ?? document.activeElement.textContent,
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
  return f;
}
const using = async (args, run) => { const f = await fixture(...args); try { await run(f); } finally { await f.dispose(); } };

/** A chart whose schedule is kept by `store`, or by nobody. */
async function schedule(tasks, props = {}, store = true) {
  const changes = [];
  const f = await fixture(tasks, {
    editable: true, onTasksChange: (next, change) => { changes.push([next, change]); if (store) void f.keep(next); }, ...props,
  });
  let kept;
  f.keep = next => { kept = f.replace(next); return kept; };
  f.changes = changes;
  f.open = async name => { await f.press(f.button(`${name} 일정 수정`)); };
  f.settle = async () => { await kept; };
  return f;
}
const one = [{ id: 'a', name: '조사', start: '2027-01-04', end: '2027-01-08', progress: 10 }];
const edited = change => one.map(task => ({ ...task, ...change }));
const waits = '조사 일정 변경을 요청했습니다. 반영되면 알려 드립니다.';

test('a cancelled schedule does not come back', async () => {
  const f = await schedule(one);
  try {
    await f.open('조사');
    await f.type('종료일', '2027-01-20');
    await f.type('진행률', '90');
    await f.press(f.inDialog('취소'));
    await f.open('조사');
    assert.deepEqual([f.field('종료일').value, f.field('진행률').value], ['2027-01-08', '10']);
    await f.submit();
    assert.equal(f.changes.length, 0);
  } finally { await f.dispose(); }
});

test('a date that cannot be read keeps the dialog open instead of saving the other one', async () => {
  const f = await schedule(one);
  try {
    await f.open('조사');
    await f.type('종료일', '2027-01-20');
    await f.type('시작일', '2027-02-30');
    await f.submit();
    assert.equal(f.changes.length, 0);
    assert.equal(document.activeElement, f.field('시작일'));
    await f.type('시작일', '2027-01-05');
    await f.submit();
    assert.deepEqual([f.changes[0][1].task.start, f.changes[0][1].task.end], ['2027-01-05', '2027-01-20']);
  } finally { await f.dispose(); }
  // Wrong dates of the data are shown, so they are corrected and not left behind.
  const wrong = await schedule(edited({ start: '2027-02-30', end: '2027-01-08' }));
  try {
    await wrong.open('조사');
    assert.deepEqual([wrong.field('시작일').value, wrong.field('종료일').value], ['2027-02-30', '2027-01-08']);
    await wrong.type('종료일', '2027-01-20');
    await wrong.submit();
    assert.equal(wrong.changes.length, 0);
    await wrong.type('시작일', '2027-01-11');
    await wrong.submit();
    assert.deepEqual([wrong.changes[0][1].task.start, wrong.changes[0][1].task.end], ['2027-01-11', '2027-01-20']);
  } finally { await wrong.dispose(); }
});

test('the schedule dialog keeps dates that arrived while it was open', async () => {
  const f = await schedule(one);
  try {
    await f.open('조사');
    await f.type('시작일', '2027-01-05');
    await f.replace(edited({ end: '2027-01-15' }));
    assert.deepEqual([f.field('시작일').value, f.field('종료일').value], ['2027-01-05', '2027-01-15']);
    await f.submit();
    assert.deepEqual([f.changes[0][1].task.start, f.changes[0][1].task.end], ['2027-01-05', '2027-01-15']);
    // A lock closes it for good.
    await f.open('조사');
    await f.replace(edited({ readOnly: true }));
    assert.equal(f.dialog(), undefined);
    await f.replace(one);
    assert.equal(f.dialog(), undefined);
  } finally { await f.dispose(); }
});

test('a schedule that is stored later is not called unchanged', async () => {
  const f = await schedule(one, {}, false);
  try {
    await f.open('조사');
    await f.type('종료일', '2027-01-20');
    await f.submit();
    assert.equal(f.status(), waits);
    await f.replace(edited({ description: '확인 중' }));
    assert.equal(f.status(), waits);
    // The server may have changed another value too.
    await f.replace(edited({ end: '2027-01-20', progress: 50 }));
    assert.match(f.status(), /^조사 변경: /);
  } finally { await f.dispose(); }
});

test('links that are stored later are announced then', async () => {
  const plan = [...one, { id: 'b', name: '정리', start: '2027-01-11', end: '2027-01-12', dependsOn: ['a'] }], calls = [];
  await using([plan, { onTaskListChange: undefined, onDependenciesChange: (...args) => calls.push(args) }], async f => {
    await act(async () => f.row('정리').focus());
    await f.press(f.button('작업 연결'));
    await f.press(f.button('선행 작업 1 연결 삭제'));
    await f.submit();
    assert.equal(f.status(), '작업 연결 변경을 요청했습니다. 반영되면 알려 드립니다.');
    assert.deepEqual(calls[0][1], { type: 'dependencies', changes: [{ type: 'remove', task: calls[0][0][1], previous: { taskId: 'a', type: 'FS' }, dependency: null }] });
    await f.replace(calls[0][0]);
    assert.equal(f.status(), '정리의 선행 작업 연결을 모두 삭제했습니다.');
  });
});

test('deleting stops when the task was locked or changed after the question', async () => {
  const change = (id, next) => base.map(task => (task.id === id ? { ...task, ...next } : task));
  await using([], async f => {
    await f.key(f.row('준비'), 'Delete');
    await f.replace(change('a', { readOnly: true }));
    assert.match(f.dialog().textContent, /읽기 전용 하위 작업이 있습니다\./);
    await f.press(f.inDialog('작업 삭제'));
    assert.equal(f.state.calls.length, 0);
    await f.press(f.inDialog('취소'));

    await f.replace(base);
    await f.key(f.row('준비'), 'Delete');
    // The same values in other objects are no change.
    await f.replace(base.map(task => ({ ...task })));
    await f.replace([...base, { id: 'n', parentId: 'p', name: '새 하위 작업' }]);
    await f.press(f.inDialog('작업 삭제'));
    assert.equal(f.state.calls.length, 0);
    assert.match(f.dialog().textContent, /하위 작업 3개.*확인하는 동안 작업이 바뀌었습니다/);
    await f.press(f.inDialog('작업 삭제'));
    assert.equal(f.state.calls.length, 1, 'the second press agrees to what is shown now');
    assert.deepEqual(f.state.calls[0][1].tasks.map(({ id }) => id), ['p', 'a', 'b', 'n']);
  });
  await using([], async f => {
    await f.key(f.row('정리'), 'Delete');
    await f.replace(base.map(task => ({ ...task })));
    await f.press(f.inDialog('작업 삭제'));
    assert.equal(f.state.calls.length, 1);
    // A task that went away closes the question, and its return does not open it.
    await f.key(f.row('설계'), 'Delete');
    await f.replace(base.filter(({ id }) => id !== 'c'));
    assert.equal(f.dialog(), undefined);
    await f.replace(base);
    assert.equal(f.dialog(), undefined);
  });
});

test('the task dialog refuses a task or parent that was locked meanwhile, and dates that no longer fit', async () => {
  await using([], async f => {
    const lock = id => base.map(task => (task.id === id ? { ...task, readOnly: true } : task));
    await f.command('조사', '작업 수정');
    await f.type('작업 이름', '바꾼 이름');
    await f.replace(lock('a'));
    await f.submit();
    assert.match(f.dialog().textContent, /읽기 전용 작업입니다/);
    await f.press(f.inDialog('취소'));
    await f.replace(base);
    await f.command('준비', '하위 작업 추가');
    await f.type('작업 이름', '새 작업');
    await f.replace(lock('p'));
    await f.submit();
    assert.match(f.dialog().textContent, /상위 작업이 읽기 전용입니다/);
    await f.press(f.inDialog('취소'));
    await f.replace(base);
    await f.command('설계', '작업 수정');
    await f.type('시작일', '2027-01-20');
    await f.replace(base.map(task => (task.id === 'c' ? { ...task, end: '2027-01-19' } : task)));
    await f.submit();
    assert.match(f.dialog().textContent, /종료일이 시작일보다 빠릅니다/);
    assert.equal(f.state.calls.length, 0);
  });
});

test('onTaskListChange tells what changed', async () => {
  await using([base, { reorderable: true }], async f => {
    const last = () => f.state.calls.at(-1), byId = (list, id) => list.find(task => task.id === id);
    await f.command('조사', '작업 수정');
    await f.type('작업 이름', '현장 조사');
    await f.submit();
    assert.deepEqual(last()[1], { type: 'edit', previous: base[1], task: byId(last()[0], 'a') });

    let before = f.state.tasks;
    await f.command('준비', '작업 복제');
    const copied = last()[1];
    assert.deepEqual([copied.type, copied.source, copied.task.name], ['duplicate', byId(before, 'p'), '준비 복사본']);
    assert.deepEqual(copied.tasks, last()[0].filter(task => !before.includes(task)));
    assert.equal(copied.tasks[0], copied.task);

    await f.replace(base);
    await f.command('정리', '작업 삭제');
    await f.press(f.inDialog('작업 삭제'));
    assert.deepEqual(last()[1], { type: 'remove', task: base[2], tasks: [base[2]], updatedTasks: [byId(last()[0], 'c')] });

    await f.replace(base);
    const handle = f.button('설계 순서와 단계 변경');
    await f.key(handle, 'Enter');
    await f.key(handle, 'ArrowRight');
    await f.key(document.activeElement, 'Enter');
    const moved = { fromParentId: null, toParentId: 'p', fromIndex: 1, toIndex: 2 };
    assert.deepEqual(last()[1], { type: 'reorder', previous: base[3], task: byId(last()[0], 'c'), ...moved, undo: false });
    before = f.state.tasks;
    await f.press(f.button('이동 실행 취소'));
    assert.deepEqual(last()[1], {
      type: 'reorder', previous: byId(before, 'c'), task: byId(last()[0], 'c'), fromParentId: 'p', toParentId: null, fromIndex: 2, toIndex: 1, undo: true,
    });
    assert.deepEqual(f.state.tasks.map(({ id }) => id), base.map(({ id }) => id));
  });
});

test('readOnly stops every change and leaves viewing alone', async () => {
  const calls = [], record = name => (...args) => calls.push([name, ...args]);
  const App = ({ readOnly, tasks = base }) => h(GanttChart, {
    label: '일정', tasks, today: '2027-01-06', readOnly, editable: true, reorderable: true, exportable: true, defaultColumns: ['id'], selectionMode: 'single',
    onTasksChange: record('tasks'), onTaskListChange: record('list'), onDependenciesChange: record('links'),
    onSelectedTaskIdChange: record('selected'), onScaleChange: record('scale'), onCollapsedChange: record('collapsed'),
  });
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container), render = props => act(async () => root.render(h(App, props)));
  const all = selector => [...container.querySelectorAll(selector)];
  const press = node => act(async () => { node.focus(); node.click(); });
  const button = name => all('button').find(node => (node.getAttribute('aria-label') ?? node.textContent) === name);
  const key = (node, name) => act(async () => { node.focus(); node.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
  const row = name => all('[role="row"][tabindex]').find(node => node.querySelector('.idsGanttChart-title').textContent === name);
  const changing = '.idsGanttChart-manage, .idsGanttChart-edit, .idsGanttChart-handles, .idsGanttChart-linkDots, .idsGanttChart-orderHandle';
  try {
    // What was open when the chart was locked is closed and stays closed.
    for (const open of [
      () => press(button('조사 일정 수정')), () => press(button('작업 추가')), () => press(button('작업 연결')), () => key(row('정리'), 'Delete'),
    ]) {
      await render({ readOnly: false });
      await open();
      assert.equal(all('dialog[open]').length, 1);
      await render({ readOnly: true });
      assert.equal(all('dialog[open]').length, 0);
      await render({ readOnly: false });
      assert.equal(all('dialog[open]').length, 0);
    }
    assert.ok(all(changing).length > 0);
    await render({ readOnly: true });
    assert.deepEqual(all(changing), []);
    for (const name of ['작업 추가', '작업 연결', '이동 실행 취소']) assert.equal(button(name), undefined);
    assert.equal(all('[role="treegrid"]')[0].getAttribute('aria-readonly'), 'true');
    for (const name of ['F2', 'Delete']) await key(row('조사'), name);
    assert.equal(all('dialog[open]').length, 0);
    assert.deepEqual(calls, []);
    await press(row('조사'));
    await press(button('모두 접기'));
    await press(all('.idsGanttChart-toolbar button, .idsGanttChart-toolbar label').find(node => node.textContent === '월'));
    assert.deepEqual(calls.map(([name]) => name), ['selected', 'collapsed', 'scale']);
    for (const name of ['열 설정', '내보내기']) assert.ok(all('button').some(node => node.textContent.includes(name)), name);
    await render({ readOnly: true, tasks: [] });
    assert.equal(button('작업 추가'), undefined);
  } finally { await act(async () => root.unmount()); container.remove(); }
});

test('the types tell the changes apart and still take handlers of one argument', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./gantt-chart-changes.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
