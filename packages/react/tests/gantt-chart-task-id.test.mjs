import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Which number a task has, who picks its form and what a copy says. Layout, real keys and pulled links are
// checked in tests/gantt-chart-task-id.spec.js.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
HTMLElement.prototype.showPopover ??= () => {};
HTMLElement.prototype.hidePopover ??= () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const title = '작업 ID';
const forms = { wbs: /^계층 번호/, sequence: /^자동 순번/, id: /^실제 ID/ };
// The first parent comes after its children, and the rows follow the tree.
const tasks = [
  { id: 'TASK-11', parentId: 'TASK-1', name: '인터뷰', start: '2027-01-04', end: '2027-01-05' },
  { id: 'TASK-2', name: '개발', start: '2027-01-11', end: '2027-01-15', dependsOn: ['TASK-12'] },
  { id: 'TASK-12', parentId: 'TASK-1', name: '정리' },
  { id: 'TASK-121', parentId: 'TASK-12', name: '초안', start: '2027-01-06', end: '2027-01-07' },
  { id: 'TASK-1', name: '준비' },
];
const expected = {
  wbs: { 개발: '1', 준비: '2', 인터뷰: '2.1', 정리: '2.2', 초안: '2.2.1' },
  sequence: { 개발: '1', 준비: '2', 인터뷰: '3', 정리: '4', 초안: '5' },
  id: { 개발: 'TASK-2', 준비: 'TASK-1', 인터뷰: 'TASK-11', 정리: 'TASK-12', 초안: 'TASK-121' },
};
const chart = props => h(GanttChart, { label: '일정', tasks, today: '2027-01-06', ...props });
const flat = node => node.textContent.replaceAll('\u00a0', ' ').trim();

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const rows = () => [...container.querySelectorAll('[role="row"][tabindex]')];
  const name = row => flat(row.querySelector('.idsGanttChart-title'));
  const headers = () => [...container.querySelectorAll('[role="columnheader"]')];
  const row = task => rows().find(node => name(node) === task);
  const cell = (task, header = title) => {
    const cells = [...row(task).querySelectorAll('[role="rowheader"], [role="gridcell"]')];
    assert.equal(cells.length, headers().length, 'every cell has a header');
    return cells[headers().findIndex(node => flat(node) === header)];
  };
  const click = node => act(async () => { node.focus?.(); node.click(); });
  const settings = () => [...container.querySelectorAll('button')].find(node => flat(node) === '열 설정');
  const labelled = (selector, label) => [...document.querySelectorAll(selector)]
    .find(node => label.test(node.getAttribute('aria-label') ?? flat(node.closest('label') ?? node.labels?.[0] ?? node)));
  const radio = mode => labelled('input[type="radio"], [role="radio"], [role="menuitemradio"]', forms[mode]);
  const copy = task => cell(task).querySelector('button');
  return {
    container, render, row, cell, click, settings, radio, copy,
    headers: () => headers().map(flat),
    numbers: () => Object.fromEntries(rows().map(node => [name(node), flat(copy(name(node)) ?? cell(name(node)))])),
    async open() { if (!labelled('input[type="checkbox"], [role="checkbox"]', /^담당자$/)) await click(settings()); },
    column: () => labelled('input[type="checkbox"], [role="checkbox"]', /^작업 ID$/),
    said: () => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].map(flat).join(' '),
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
/** Replaces the clipboard of the window and keeps what was written. */
function clipboard(writeText) {
  const written = [];
  Object.defineProperty(dom.window.navigator, 'clipboard', {
    configurable: true, value: { writeText: async text => { await writeText?.(text); written.push(text); } },
  });
  return written;
}

test('no number is shown until the column is chosen, also with the other five', async () => {
  const f = await fixture(chart({ taskIdMode: 'id' }));
  try {
    assert.equal(f.container.querySelectorAll('[role="columnheader"]').length, 2);
    assert.doesNotMatch(f.container.textContent, /TASK-|작업 ID/);
    await f.render(chart({ columns: ['assignee', 'start', 'end', 'duration', 'progress'] }));
    assert.equal(f.headers()[0], '작업');
    assert.ok(!f.headers().includes(title));
  } finally { await f.dispose(); }
});

test('the column stands before the names wherever it is written, and stays when others go', async () => {
  const f = await fixture(chart({ columns: ['end', 'id', 'start', 'id'] }));
  try {
    assert.deepEqual(f.headers().slice(0, -1), [title, '작업', '종료일', '시작일']);
    assert.equal(f.row('개발').querySelectorAll('[role="rowheader"]').length, 1);
    await f.render(chart({ columns: ['id'] }));
    assert.deepEqual(f.headers().slice(0, -1), [title, '작업']);
    // Without the other columns the names keep the period.
    assert.match(flat(f.cell('개발', '작업')), /1월 11일 ~ 1월 15일/);
  } finally { await f.dispose(); }
});

test('every form counts along the tree, also when a parent follows its children', async () => {
  const f = await fixture(chart({ columns: ['id'] }));
  try {
    assert.deepEqual(f.numbers(), expected.wbs, 'the outline is the default');
    for (const mode of ['sequence', 'id', 'wbs']) {
      await f.render(chart({ columns: ['id'], taskIdMode: mode }));
      assert.deepEqual(f.numbers(), expected[mode], mode);
    }
  } finally { await f.dispose(); }
});

test('closed parents, repeated IDs and parents in a circle leave every number in place', async () => {
  const f = await fixture(chart({ columns: ['id'], collapsed: ['TASK-1'] }));
  try {
    assert.deepEqual(f.numbers(), { 개발: '1', 준비: '2' });
    await f.render(chart({ columns: ['id'], collapsed: ['TASK-12'], taskIdMode: 'sequence' }));
    assert.deepEqual(f.numbers(), { 개발: '1', 준비: '2', 인터뷰: '3', 정리: '4' });
    // The task below the closed ones still counts them.
    const more = [...tasks, { id: 'TASK-3', name: '검수' }];
    for (const [mode, number] of [['wbs', '3'], ['sequence', '6'], ['id', 'TASK-3']]) {
      await f.render(chart({ tasks: more, columns: ['id'], collapsed: ['TASK-1'], taskIdMode: mode }));
      assert.equal(f.numbers().검수, number, mode);
    }
    const odd = [
      { id: 'x', parentId: 'y', name: '서로 하나' }, { id: 'y', parentId: 'x', name: '서로 둘' },
      { id: 'z', name: '같은 ID' }, { id: 'z', name: '같은 ID 뒤' }, { id: 'w', parentId: 'gone', name: '없는 상위' },
    ];
    await f.render(chart({ tasks: odd, columns: ['id'] }));
    const numbers = Object.values(f.numbers());
    assert.equal(numbers.length, 5);
    assert.equal(new Set(numbers).size, 5);
    await f.render(chart({ tasks: odd, columns: ['id'], taskIdMode: 'sequence' }));
    assert.deepEqual(Object.values(f.numbers()), ['1', '2', '3', '4', '5']);
  } finally { await f.dispose(); }
});

test('the settings add the column and change the form, unless the app fixed it', async () => {
  const calls = [];
  const f = await fixture(chart({ defaultColumns: ['start'], onColumnsChange: next => calls.push(next) }));
  try {
    await f.open();
    assert.ok(f.column(), 'the settings offer the column');
    assert.equal(f.column().checked, false);
    await f.click(f.column());
    assert.ok(calls.at(-1).includes('id') && calls.at(-1).includes('start'));
    assert.deepEqual(f.headers().slice(0, -1), [title, '작업', '시작일']);
    await f.open();
    assert.equal(f.radio('wbs').checked, true);
    for (const mode of ['sequence', 'id', 'wbs']) {
      await f.open();
      await f.click(f.radio(mode));
      assert.deepEqual(f.numbers(), expected[mode], mode);
      assert.equal(f.radio(mode).checked, true);
    }
    assert.equal(calls.length, 1, 'another form is no other column');
    // The form of the app takes over and leaves nothing to choose.
    await f.render(chart({ columns: ['id'], onColumnsChange() {}, taskIdMode: 'sequence' }));
    await f.open();
    assert.deepEqual(f.numbers(), expected.sequence);
    for (const mode of Object.keys(forms)) assert.ok(!f.radio(mode), mode);
  } finally { await f.dispose(); }
});

test('a number is copied as it is shown, and only copied', async () => {
  const written = clipboard(), called = [];
  const props = {
    columns: ['id'], selectionMode: 'single', editable: true,
    onSelectedTaskIdChange: id => called.push(id), onTasksChange: () => called.push('tasks'), onTaskEdit: () => called.push('edit'), onCollapsedChange: () => called.push('collapsed'),
  };
  const f = await fixture(chart(props));
  try {
    for (const mode of ['wbs', 'sequence', 'id']) {
      await f.render(chart({ ...props, taskIdMode: mode }));
      await f.click(f.copy('초안'));
      assert.equal(written.at(-1), expected[mode].초안);
      assert.match(f.said(), /복사/);
      assert.doesNotMatch(f.said(), /못했/);
    }
    assert.ok(f.said().includes('TASK-121'), 'tells what was copied');
    // A parent neither closes nor becomes the selection.
    await f.click(f.copy('준비'));
    assert.equal(written.length, 4);
    assert.deepEqual(called, []);
    assert.equal(f.row('준비').getAttribute('aria-expanded'), 'true');
    assert.equal(f.row('준비').getAttribute('aria-selected'), 'false');
    // The button says what it does and which value it has.
    const label = f.copy('준비').getAttribute('aria-label') ?? flat(f.copy('준비'));
    assert.match(label, /TASK-1/);
    assert.match(label, /복사/);
  } finally { await f.dispose(); }
});

test('a refused or missing clipboard is told and does not break the chart', async () => {
  const f = await fixture(chart({ columns: ['id'] }));
  const { error } = console, errors = [];
  console.error = (...args) => errors.push(args.join(' '));
  try {
    clipboard(() => { throw new Error('denied'); });
    await f.click(f.copy('개발'));
    assert.match(f.said(), /복사하지 못했/);
    // The next try may work.
    const written = clipboard();
    await f.click(f.copy('개발'));
    assert.deepEqual(written, ['1']);
    assert.doesNotMatch(f.said(), /못했/);
    // An insecure page has no clipboard at all.
    Object.defineProperty(dom.window.navigator, 'clipboard', { configurable: true, value: undefined });
    await f.click(f.copy('개발'));
    assert.match(f.said(), /복사하지 못했/);
    assert.deepEqual(errors, []);
  } finally {
    console.error = error;
    await f.dispose();
  }
});

test('the link dialog finds tasks by the shown number and saves their own IDs', async () => {
  let saved = null;
  const onDependenciesChange = next => { saved = next; };
  const f = await fixture(chart({ columns: ['id'], onDependenciesChange }));
  const field = label => {
    const found = [...f.container.querySelectorAll('label, .idsField-label')].find(node => flat(node).startsWith(label));
    return document.getElementById(found.htmlFor) ?? found.parentElement.querySelector('input');
  };
  const press = name => f.click([...f.container.querySelectorAll('button')].find(node => flat(node) === name));
  const type = async (input, text) => {
    await f.click(input);
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return [...f.container.querySelectorAll('[role="option"]')];
  };
  try {
    await press('작업 연결');
    const [task] = await type(field('연결할 작업'), '2.2.1');
    assert.match(flat(task), /2\.2\.1.*초안/);
    await act(async () => task.click());
    assert.match(field('연결할 작업').value, /초안/);
    await press('선행 작업 추가');
    // A part of the number and the name both still find it.
    assert.ok((await type(field('선행 작업'), '2.1')).some(node => /2\.1.*인터뷰/.test(flat(node))));
    const [from] = await type(field('선행 작업'), '인터뷰');
    assert.match(flat(from), /2\.1.*인터뷰/);
    await act(async () => from.click());
    await press('저장');
    assert.deepEqual(saved.find(({ id }) => id === 'TASK-121').dependencies, [{ taskId: 'TASK-11', type: 'FS' }]);
    assert.deepEqual(saved.map(({ id }) => id), tasks.map(({ id }) => id));
    // Without the column there is no number to look for.
    await f.render(chart({ onDependenciesChange }));
    await press('작업 연결');
    assert.deepEqual((await type(field('연결할 작업'), '2.2.1')).filter(node => /초안/.test(flat(node))), []);
    const [plain] = await type(field('연결할 작업'), '초안');
    assert.match(flat(plain), /^초안/);
  } finally { await f.dispose(); }
});

test('English text, and an older dictionary without the new entries', async () => {
  const written = clipboard();
  const f = await fixture(h(LocaleProvider, { locale: 'en', messages: { ganttChart: { task: 'Work' } } }, chart({ columns: ['id'] })));
  try {
    assert.equal(f.headers()[1], 'Work');
    assert.match(f.headers()[0], /ID/);
    const button = f.container.querySelector('[role="gridcell"] button');
    await f.click(button);
    assert.deepEqual(written, ['1']);
    assert.match(f.said(), /cop/i);
    assert.doesNotMatch(f.said() + f.headers().slice(0, 2).join() + button.getAttribute('aria-label'), /[가-힣]/);
  } finally { await f.dispose(); }
});

test('server markup with the numbers hydrates without a warning', async () => {
  const element = chart({ defaultColumns: ['id', 'start'] }), container = document.createElement('div'), errors = [];
  const { error } = console;
  console.error = (...args) => errors.push(args.join(' '));
  document.body.append(container);
  container.innerHTML = renderToString(element);
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: problem => errors.push(String(problem)) }); });
    assert.deepEqual(errors, []);
    assert.equal(flat(container.querySelector('[role="columnheader"]')), title);
  } finally {
    console.error = error;
    await act(async () => root.unmount());
    container.remove();
  }
});
