import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Adding, editing, copying and deleting tasks. Focus rings, the popups and touch are checked in tests/gantt-chart-management.spec.js.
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

test('the callback alone turns the tools on, right after the scale, and a hidden toolbar hides them', async () => {
  await using([], async f => {
    const [scale, tools] = f.all('.idsGanttChart-toolbar > *');
    assert.equal(scale.getAttribute('aria-label') ?? scale.querySelector('[aria-label]')?.getAttribute('aria-label'), '기간 배율');
    assert.ok(tools.className.includes('manage'));
    assert.equal(f.menu().disabled, true, 'no task is current yet');
    assert.equal(f.row('설계').getAttribute('aria-keyshortcuts'), 'F2 Delete');
    assert.equal(f.row('계약').hasAttribute('aria-keyshortcuts'), false);
    await act(async () => f.row('설계').focus());
    assert.equal(f.menu().getAttribute('aria-label'), '설계 작업 관리');
    assert.equal(f.row('설계').dataset.target, 'true');
  });
  await using([base, { showToolbar: false }], async f => {
    assert.equal(f.menu(), undefined);
    await f.key(f.row('설계'), 'Delete');
    assert.equal(f.dialog(), undefined);
  });
  await using([base, { onTaskListChange: undefined }], async f => assert.equal(f.all('.idsGanttChart-manage').length, 0));
});

test('the first task of an empty chart is named, added and focused', async () => {
  await using([[]], async f => {
    assert.match(f.all('.idsGanttChart-empty')[0].textContent, /등록된 작업이 없습니다\.작업 추가/);
    await f.press(f.button('작업 추가'));
    assert.equal(document.activeElement, f.field('작업 이름'));
    await f.submit();
    assert.match(f.dialog().textContent, /작업 이름을 입력하세요\./);
    assert.equal(f.state.calls.length, 0);
    await f.type('작업 이름', '  착수 회의 ');
    await f.submit();
    assert.deepEqual(f.state.calls[0][1], { type: 'add', task: f.state.tasks[0] });
    const [{ id, ...task }] = f.state.tasks;
    assert.ok(id);
    assert.deepEqual(task, { name: '착수 회의', start: '2027-01-06', end: '2027-01-06', progress: 0 });
    assert.equal(f.dialog(), undefined);
    assert.equal(f.focused(), '착수 회의');
    assert.equal(f.status(), '착수 회의 작업을 추가했습니다.');
  });
});

test('a subtask starts with the dates of its parent, which opens to show it', async () => {
  await using([base, { defaultCollapsed: ['p'] }], async f => {
    const item = await f.command('준비', '하위 작업 추가');
    assert.equal(item.disabled, false);
    assert.match(f.dialog().textContent, /준비의 하위 작업 추가/);
    assert.equal(f.field('시작일').value, '2027-01-04');
    assert.equal(f.field('종료일').value, '2027-01-15');
    await f.type('작업 이름', '검토');
    await f.submit();
    assert.equal(f.state.tasks.at(-1).parentId, 'p');
    assert.deepEqual(f.names(), ['준비', '조사', '정리', '검토', '설계', '계약']);
    assert.equal(f.focused(), '검토');
  });
});

test('editing writes what changed, keeps the rest and returns the focus to the menu', async () => {
  await using([], async f => {
    await f.command('조사', '작업 수정');
    await f.type('작업 이름', '사전 조사');
    await f.type('담당자', '김서윤');
    await f.submit();
    assert.deepEqual(f.state.tasks[1], { ...base[1], name: '사전 조사', assignee: '김서윤' });
    assert.ok(f.state.tasks.every((task, index) => index === 1 || task === base[index]));
    assert.equal(document.activeElement, f.menu());
    assert.equal(f.status(), '사전 조사 작업을 수정했습니다.');
    // Nothing changed, nothing sent.
    await f.command('설계', '작업 수정');
    await f.submit();
    assert.equal(f.state.calls.length, 1);
  });
});

test('values that arrive while the dialog is open stay unless the user set them', async () => {
  await using([], async f => {
    await f.command('설계', '작업 수정');
    await f.type('작업 이름', '상세 설계');
    await f.replace(base.map(task => (task.id === 'c' ? { ...task, end: '2027-01-29' } : task)));
    await f.submit();
    assert.deepEqual([f.state.tasks[3].name, f.state.tasks[3].end], ['상세 설계', '2027-01-29']);
    // Gone while it is edited: the dialog closes.
    await f.command('상세 설계', '작업 수정');
    await f.replace(base.slice(0, 3));
    assert.equal(f.dialog(), undefined);
  });
});

test('reversed dates and the rule of the app keep the dialog open', async () => {
  const refuse = ({ type, task }) => (type === 'edit' && task.start < '2027-01-18' ? '18일부터 시작할 수 있습니다.' : null);
  await using([base, { validateTaskChange: refuse }], async f => {
    await f.command('설계', '작업 수정');
    await f.type('종료일', '2027-01-11');
    await f.submit();
    assert.match(f.dialog().textContent, /종료일이 시작일보다 빠릅니다\./);
    await f.type('시작일', '2027-01-08');
    await f.submit();
    assert.match(f.dialog().querySelector('[role="alert"]').textContent, /18일부터/);
    assert.equal(f.state.calls.length, 0);
  });
});

test('a milestone has one day and a period gets both ends back', async () => {
  await using([], async f => {
    const toggle = () => act(async () => f.dialog().querySelector('[role="switch"]').click());
    await f.command('설계', '작업 수정');
    await toggle();
    assert.equal(f.field('시작일'), undefined);
    await f.submit();
    assert.deepEqual([f.state.tasks[3].milestone, f.state.tasks[3].start, f.state.tasks[3].end], [true, null, '2027-01-22']);
    await f.command('설계', '작업 수정');
    await toggle();
    await f.submit();
    assert.deepEqual([f.state.tasks[3].milestone, f.state.tasks[3].start, f.state.tasks[3].end], [false, '2027-01-22', '2027-01-22']);
  });
});

test('a parent has no dates of its own to edit', async () => {
  await using([], async f => {
    await f.command('준비', '작업 수정');
    assert.equal(f.field('시작일'), undefined);
    assert.match(f.dialog().textContent, /기간과 진행률은 하위 작업에서 계산합니다\./);
  });
});

test('a copy has new IDs, its own links inside and the same ones outside', async () => {
  const tasks = base.map(task => (task.id === 'b' ? { ...task, readOnly: true, dependencies: [{ taskId: 'a', type: 'FF' }, { taskId: 'x', type: 'FS' }] } : task));
  await using([tasks], async f => {
    await f.command('준비', '작업 복제');
    const copies = f.state.tasks.slice(3, 6);
    assert.deepEqual(f.state.tasks.map(({ name }) => name), ['준비', '조사', '정리', '준비 복사본', '조사', '정리', '설계', '계약']);
    assert.equal(new Set(f.state.tasks.map(({ id }) => id)).size, 8);
    assert.deepEqual(copies.slice(1).map(({ parentId }) => parentId), [copies[0].id, copies[0].id]);
    assert.deepEqual(copies[2].dependsOn, [copies[1].id]);
    assert.deepEqual(copies[2].dependencies, [{ taskId: copies[1].id, type: 'FF' }, { taskId: 'x', type: 'FS' }]);
    assert.equal('readOnly' in copies[2], false);
    assert.equal(copies[1].owner, 7);
    assert.ok(tasks.every(task => f.state.tasks.includes(task)), 'the originals stay the same objects');
    assert.equal(f.focused(), '준비 복사본');
    assert.equal(f.status(), '준비 작업을 복제해 추가했습니다.');
  });
});

test('deleting asks first, takes the subtasks and links along and focuses the next row', async () => {
  const cleared = [];
  await using([base, { selectionMode: 'single', defaultSelectedTaskId: 'a', onSelectedTaskIdChange: id => cleared.push(id) }], async f => {
    await f.key(f.row('준비'), 'Delete');
    assert.match(f.dialog().textContent, /준비 작업을 삭제할까요\?하위 작업 2개도 함께 삭제합니다\. 다른 작업과 이어진 선후 관계 1개도 지웁니다\./);
    assert.equal(document.activeElement, f.inDialog('취소'));
    await f.press(f.inDialog('취소'));
    assert.equal(f.state.calls.length, 0);
    assert.equal(f.focused(), '준비');
    await f.key(f.row('준비'), 'Backspace');
    await f.press(f.inDialog('작업 삭제'));
    assert.deepEqual(f.state.tasks, [{ ...base[3], dependencies: [{ taskId: 'x', type: 'FS' }], dependsOn: [] }, base[4]]);
    assert.equal(f.focused(), '설계');
    assert.equal(f.status(), '준비 작업을 삭제했습니다.');
    assert.deepEqual(cleared, [null]);
  });
});

test('deleting the last task leaves the focus on the button that adds one', async () => {
  await using([[base[0]]], async f => {
    await f.key(f.row('준비'), 'Delete');
    await f.press(f.inDialog('작업 삭제'));
    assert.deepEqual(f.state.tasks, []);
    assert.equal(document.activeElement, f.button('작업 추가'));
    assert.equal(f.status(), '준비 작업을 삭제했습니다.');
  });
});

test('read-only tasks stay, and so does what they wait for or lie below', async () => {
  const tasks = [...base, { id: 'y', name: '검수', start: '2027-01-25', end: '2027-01-26', readOnly: true, dependsOn: ['c'] }, { id: 'z', parentId: 'y', name: '서명' }];
  await using([tasks], async f => {
    for (const [name, label, reason] of [
      ['계약', '작업 수정', '읽기 전용 작업입니다.'], ['계약', '하위 작업 추가', '읽기 전용 작업입니다.'], ['계약', '작업 삭제', '읽기 전용 작업입니다.'],
      ['설계', '작업 삭제', '읽기 전용 작업의 선행 작업입니다.'], ['서명', '작업 복제', '상위 작업이 읽기 전용입니다.'],
    ]) {
      const item = await f.command(name, label);
      assert.equal(item.disabled, true, `${name} ${label}`);
      assert.equal(item.textContent, label + reason);
      await f.press(f.menu());
    }
    await f.key(f.row('설계'), 'Delete');
    assert.equal(f.dialog(), undefined);
    assert.equal(f.status(), '읽기 전용 작업의 선행 작업입니다.');
    assert.equal((await f.command('계약', '작업 복제')).disabled, false);
    assert.equal(f.state.tasks.find(({ name }) => name === '계약 복사본').readOnly, undefined);
  });
  await using([base.map(task => (task.id === 'b' ? { ...task, readOnly: true } : task))], async f => {
    assert.match((await f.command('준비', '작업 삭제')).textContent, /읽기 전용 하위 작업이 있습니다\./);
  });
});

test('a parent that closes a circle is refused, also when another circle opens', async () => {
  const open = f => act(async () => { f.field('상위 작업').focus(); f.field('상위 작업').click(); });
  const pick = async (f, name) => {
    await open(f);
    // The list follows the focus of its field, so only the click goes to the option.
    await act(async () => f.all('[role="option"]').find(node => node.textContent === name).click());
  };
  // The task waits for its parent, so the data has one circle already. Below the other task it would make a new one.
  const tasks = [
    { id: 'p', name: '상위', dependsOn: [] },
    { id: 'q', name: '다른 상위', start: '2027-01-04', end: '2027-01-05' },
    { id: 't', parentId: 'p', name: '작업', start: '2027-01-06', end: '2027-01-07', dependsOn: ['p', 'q'] },
  ];
  await using([tasks], async f => {
    await f.command('작업', '작업 수정');
    await pick(f, '다른 상위');
    await f.submit();
    assert.match(f.dialog().querySelector('[role="alert"]').textContent, /선후 관계로 이어진 작업은/);
    assert.equal(f.state.calls.length, 0);
    await pick(f, '없음');
    await f.submit();
    assert.equal(f.state.tasks[2].parentId, null);
  });
  await using([[
    { id: 'q', name: '묶음' }, { id: 'q1', parentId: 'q', name: '안쪽', start: '2027-01-04', end: '2027-01-05', dependsOn: ['s'] },
    { id: 's', name: '중간', start: '2027-01-06', end: '2027-01-07', dependsOn: ['t'] },
    { id: 't', name: '바깥', start: '2027-01-08', end: '2027-01-09' }, { id: 'u', name: '마감', start: '2027-01-10', end: '2027-01-11' },
    { id: 'l1', name: '기존 순환 1', dependsOn: ['l2'] }, { id: 'l2', name: '기존 순환 2', dependsOn: ['l1'] },
  ]], async f => {
    await f.command('마감', '작업 수정');
    await pick(f, '묶음');
    await f.submit();
    assert.equal(f.state.tasks[4].parentId, 'q', 'the circle that was there already does not matter');
  });
  await using([[
    { id: 'q', name: '묶음', dependsOn: ['s'] }, { id: 'q1', parentId: 'q', name: '안쪽', start: '2027-01-04', end: '2027-01-05' },
    { id: 's', name: '중간', start: '2027-01-06', end: '2027-01-07', dependsOn: ['t'] },
    { id: 't', name: '바깥', start: '2027-01-08', end: '2027-01-09' },
  ]], async f => {
    await f.command('바깥', '작업 수정');
    await pick(f, '묶음');
    await f.submit();
    assert.match(f.dialog().querySelector('[role="alert"]').textContent, /순환하게/);
  });
  await using([], async f => {
    await f.command('준비', '작업 수정');
    await open(f);
    // Neither the task, those below it nor a read-only one.
    assert.deepEqual(f.all('[role="option"]').map(node => node.textContent), ['없음', '설계']);
  });
});

test('nothing is read out or focused until the app has the change', async () => {
  await using([base, {}, () => false], async f => {
    await f.command('설계', '작업 복제');
    assert.equal(f.status(), '');
    assert.equal(document.activeElement, f.menu());
    // The answer of a server arrives later. The user keeps the place.
    await f.replace(f.state.calls[0][0]);
    assert.equal(f.status(), '설계 작업을 복제해 추가했습니다.');
    assert.equal(document.activeElement, f.menu());
  });
});

test('schedule editing works beside it: F2 opens the schedule, or the whole task without one', async () => {
  const changes = [];
  await using([base, { editable: true, onTasksChange: (next, change) => changes.push(change.type) }], async f => {
    await f.key(f.row('설계'), 'F2');
    assert.match(f.dialog().textContent, /^일정 수정/);
    await f.press(f.inDialog('취소'));
    await f.key(f.row('준비'), 'F2');
    assert.match(f.dialog().textContent, /^작업 수정/);
    await f.press(f.inDialog('취소'));
    assert.deepEqual([changes, f.state.calls], [[], []]);
  });
});

test('English text and an older dictionary without the new entries', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(h(LocaleProvider, { locale: 'en', messages: { ganttChart: { empty: 'Nothing yet' } } },
    h(GanttChart, { label: 'Plan', tasks: [], onTaskListChange() {} }))));
  assert.equal(container.querySelector('.idsGanttChart-empty').textContent, 'Nothing yetAdd task');
  await act(async () => root.unmount());
  container.remove();
});
