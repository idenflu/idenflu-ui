import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// What a move does to the list of the app, by keyboard. Pointers, layout and scrolling are checked in
// tests/gantt-chart-reorder.spec.js.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
HTMLElement.prototype.showPopover ??= () => {};
HTMLElement.prototype.hidePopover ??= () => {};
HTMLElement.prototype.scrollIntoView ??= () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

// 준비 [인터뷰, 정리 [초안]], 개발, 검수. Children stand before their parents and one parent is unknown.
const tasks = [
  { id: 'a21', parentId: 'a2', name: '초안', start: '2027-01-06', end: '2027-01-07', progress: 40, cost: { won: 300 } },
  { id: 'a1', parentId: 'a', name: '인터뷰', start: '2027-01-04', end: '2027-01-05', assignee: '박지호', tags: ['현장'] },
  { id: 'a', name: '준비', cost: { won: 100 } },
  { id: 'b', name: '개발', start: '2027-01-11', end: '2027-01-15', dependsOn: ['a21'], description: '1차', url: '/b' },
  { id: 'a2', parentId: 'a', name: '정리' },
  { id: 'c', parentId: 'gone', name: '검수', start: '2027-01-18', end: '2027-01-19', dependencies: [{ taskId: 'a1', type: 'SS' }] },
];
const start = '준비[인터뷰 정리[초안]] 개발 검수';
/** The tree that the list draws, written on one line. */
function outline(list) {
  const known = new Set(list.map(({ id }) => id));
  const below = parent => list.filter(({ parentId }) => (known.has(parentId) ? parentId : null) === parent)
    .map(({ id, name }) => { const inner = below(id); return inner ? `${name}[${inner}]` : name; }).join(' ');
  return below(null);
}
const edited = (id, change, list = tasks) => list.map(task => (task.id === id ? { ...task, ...change } : task));
const chart = props => h(GanttChart, { label: '일정', today: '2027-01-06', reorderable: true, ...props });
const flat = node => node.textContent.replace(/\u00a0/g, ' ').trim();

/** An app that keeps what it is given, unless `answer` returns another list. */
async function fixture({ list = tasks, props = {}, answer = next => next, wrap = node => node } = {}) {
  const container = document.createElement('div'), calls = [];
  document.body.append(container);
  const root = createRoot(container);
  let kept, set;
  function App({ props: own }) {
    [kept, set] = React.useState(list);
    return chart({ tasks: kept, onTaskListChange: next => { calls.push(next); set(answer(next, kept)); }, ...own });
  }
  const render = own => act(async () => root.render(h(React.StrictMode, null, wrap(h(App, { props: own })))));
  await render(props);
  const buttons = () => [...document.querySelectorAll('button')];
  const label = node => node.getAttribute('aria-label') ?? flat(node);
  const handle = name => buttons().find(node => label(node) === `${name} 순서와 단계 변경`);
  // What a browser does with a key on the focused element, also the click of a button.
  const press = async (...keys) => {
    for (const key of keys) {
      const target = document.activeElement, options = { key: key === 'Space' ? ' ' : key, bubbles: true, cancelable: true };
      await act(async () => {
        const went = target.dispatchEvent(new KeyboardEvent('keydown', options));
        const up = target.dispatchEvent(new KeyboardEvent('keyup', options));
        if (target.tagName === 'BUTTON' && ((key === 'Enter' && went) || (key === 'Space' && went && up))) target.click();
      });
    }
  };
  const grab = async (name, key = 'Enter') => {
    assert.ok(handle(name), `a handle for ${name}`);
    await act(async () => handle(name).focus());
    await press(key);
  };
  return {
    container, calls, render, press, grab, handle,
    kept: () => kept,
    tree: () => outline(kept),
    set: next => act(async () => set(next)),
    move: async (name, ...keys) => { await grab(name); await press(...keys, 'Enter'); },
    /** The menu of a handle that was only pressed. */
    menu: async name => {
      await act(async () => { handle(name).focus(); handle(name).click(); });
      return Object.fromEntries([...document.querySelectorAll('[role="menuitem"]')].filter(node => !node.closest('[hidden]')).map(node =>
        [flat(node).replace(node.querySelector('.idsGanttChart-menuNote')?.textContent ?? '', ''), node]));
    },
    undo: () => buttons().find(node => label(node) === '이동 실행 취소' && !node.disabled && node.getAttribute('aria-disabled') !== 'true'),
    click: node => act(async () => { node.focus(); node.click(); }),
    shown: () => [...container.querySelectorAll('.idsGanttChart-title')].map(flat),
    text: () => document.body.textContent,
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const off = node => node.disabled || node.getAttribute('aria-disabled') === 'true';
/** Same tasks with the same fields. Only the moved one may have another parent, and the rest is not even copied. */
function preserved(before, after, moved) {
  assert.deepEqual(after.map(({ id }) => id).sort(), before.map(({ id }) => id).sort());
  for (const task of before) {
    const now = after.find(({ id }) => id === task.id);
    if (task.id !== moved) assert.equal(now, task, `${task.id} is the task of the app`);
    else {
      const { parentId: _, ...own } = task, { parentId: __, ...left } = now;
      assert.deepEqual(left, own);
    }
  }
}

test('handles need both the prop and the callback, and leave the plain chart as it was', async () => {
  const f = await fixture({ props: { reorderable: false } });
  try {
    const plain = f.container.innerHTML;
    assert.ok(!f.handle('개발'));
    await f.render({ reorderable: undefined });
    assert.equal(f.container.innerHTML, plain);
    await f.render({ reorderable: false, onTaskListChange: undefined });
    const view = f.container.innerHTML;
    await f.render({ onTaskListChange: undefined });
    assert.equal(f.container.innerHTML, view, 'no callback, no handles');
    await f.render({});
    for (const { name } of tasks) assert.ok(f.handle(name), name);
    assert.ok(!f.undo(), 'nothing to undo yet');
    assert.equal([...f.container.querySelectorAll('button')].find(node => flat(node) === '이동 실행 취소')?.disabled, true, 'its place in the toolbar stays');
    // Neither the toolbar nor editing decides about it.
    await f.render({ showToolbar: false, editable: false });
    assert.ok(f.handle('개발'));
  } finally { await f.dispose(); }
});

for (const [name, keys, tree, moved] of [
  ['개발', ['ArrowDown'], '준비[인터뷰 정리[초안]] 검수 개발', 'b'],
  ['검수', ['ArrowUp'], '준비[인터뷰 정리[초안]] 검수 개발', 'c'],
  ['검수', ['ArrowRight'], '준비[인터뷰 정리[초안]] 개발[검수]', 'c'],
  ['초안', ['ArrowLeft'], '준비[인터뷰 정리 초안] 개발 검수', 'a21'],
  ['정리', ['ArrowUp'], '준비[정리[초안] 인터뷰] 개발 검수', 'a2'],
  ['준비', ['ArrowDown'], '개발 준비[인터뷰 정리[초안]] 검수', 'a'],
  ['정리', ['ArrowLeft'], '준비[인터뷰] 정리[초안] 개발 검수', 'a2'],
]) {
  test(`${name} moves with ${keys.join(', ')}, with all below it and nothing else changed`, async () => {
    const f = await fixture();
    try {
      await f.move(name, ...keys);
      assert.equal(f.calls.length, 1, 'one call for one drop');
      assert.equal(outline(f.calls[0]), tree);
      preserved(tasks, f.calls[0], moved);
      assert.equal(f.tree(), tree);
      if (tree.replace(/\[.*?\]+/g, '').includes(name) && !start.replace(/\[.*?\]+/g, '').includes(name)) assert.equal(f.kept().find(({ id }) => id === moved).parentId, null);
      // The rows follow the tasks, and the user goes on from the same handle.
      assert.deepEqual(f.shown(), tree.match(/[가-힣]+/g));
      assert.equal(document.activeElement, f.handle(name));
    } finally { await f.dispose(); }
  });
}

test('nothing is saved before the drop, after Escape or for a drop in the same place', async () => {
  const f = await fixture();
  try {
    await f.grab('개발', 'Space');
    await f.press('ArrowDown', 'ArrowRight');
    assert.equal(f.calls.length, 0);
    await f.press('Escape');
    assert.equal(document.activeElement, f.handle('개발'));
    await f.grab('개발');
    await f.press('ArrowDown', 'Tab');
    assert.equal(document.querySelectorAll('.idsGanttChart-moveLine').length, 0, 'leaving the handle cancels as well');
    assert.equal(f.calls.length, 0);
    await f.grab('개발');
    await f.press('Enter');
    await f.move('개발', 'ArrowDown', 'ArrowUp');
    assert.equal(f.calls.length, 0);
    assert.equal(f.kept(), tasks);
    assert.ok(!f.undo());
    await f.grab('개발', 'Space');
    await f.press('ArrowDown', 'Space');
    assert.equal(f.calls.length, 1, 'space drops as well');
  } finally { await f.dispose(); }
});

test('the preview names the new parent and number before the drop, and goes with it', async () => {
  const f = await fixture();
  try {
    assert.doesNotMatch(f.text(), /2\.1/);
    await f.grab('검수');
    await f.press('ArrowRight');
    assert.match(f.text(), /2\.1/);
    const told = [...document.querySelectorAll('[role="status"], [aria-live]')].map(flat).join(' ');
    assert.match(told, /개발/);
    assert.match(told, /2\.1/);
    // The tasks themselves still stand where they were.
    assert.deepEqual(f.shown(), start.match(/[가-힣]+/g));
    await f.press('Escape');
    assert.equal(f.calls.length, 0);
    assert.equal(document.querySelectorAll('.idsGanttChart-moveLine').length, 0);
  } finally { await f.dispose(); }
});

test('no key takes a task below itself or out of the list', async () => {
  const f = await fixture();
  try {
    for (const name of ['준비', '정리', '검수']) {
      for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft']) {
        const before = f.kept(), { id } = before.find(task => task.name === name), size = f.calls.length;
        await f.move(name, ...Array(9).fill(key), 'ArrowRight', 'ArrowRight');
        assert.ok(f.calls.length <= size + 1);
        preserved(before, f.kept(), id);
        assert.equal(f.tree().match(/[가-힣]+/g).length, tasks.length, 'every task is still drawn');
      }
    }
  } finally { await f.dispose(); }
});

test('a press alone opens a menu with the same moves', async () => {
  for (const [name, item, tree] of [
    ['검수', '위로 이동', '준비[인터뷰 정리[초안]] 검수 개발'],
    ['인터뷰', '아래로 이동', '준비[정리[초안] 인터뷰] 개발 검수'],
    ['검수', '들여쓰기', '준비[인터뷰 정리[초안]] 개발[검수]'],
    ['정리', '내어쓰기', '준비[인터뷰] 정리[초안] 개발 검수'],
  ]) {
    const f = await fixture();
    try {
      const menu = await f.menu(name);
      assert.deepEqual(Object.keys(menu), ['위로 이동', '아래로 이동', '들여쓰기', '내어쓰기', '이동 실행 취소']);
      assert.ok(off(menu['이동 실행 취소']));
      assert.equal(f.calls.length, 0);
      await f.click(menu[item]);
      assert.equal(f.calls.length, 1, item);
      assert.equal(f.tree(), tree);
      preserved(tasks, f.kept(), tasks.find(task => task.name === name).id);
      await f.click((await f.menu(name))['이동 실행 취소']);
      assert.equal(f.calls.length, 2);
      assert.deepEqual(f.kept(), tasks, 'the very list of before');
    } finally { await f.dispose(); }
  }
});

test('the menu turns off what is not possible, and up and down stay below the same parent', async () => {
  const f = await fixture({ list: edited('c', { dependencies: undefined, dependsOn: ['b'] }) });
  try {
    for (const [name, ...left] of [
      ['인터뷰', '아래로 이동', '내어쓰기'], ['정리', '위로 이동', '들여쓰기', '내어쓰기'], ['초안', '내어쓰기'], ['검수', '위로 이동'],
    ]) {
      const menu = await f.menu(name);
      assert.deepEqual(Object.keys(menu).filter(key => !off(menu[key])), left, name);
      await f.press('Escape');
    }
    assert.equal(f.calls.length, 0);
  } finally { await f.dispose(); }
});

test('undo returns the parent and the order in one call, once', async () => {
  const f = await fixture();
  try {
    await f.move('정리', 'ArrowLeft');
    await f.move('검수', 'ArrowUp');
    const between = '준비[인터뷰] 정리[초안] 개발 검수';
    assert.equal(f.calls.length, 2);
    await f.click(f.undo());
    assert.equal(f.calls.length, 3);
    assert.equal(f.tree(), between, 'only the last move goes back');
    preserved(f.calls[1], f.calls[2], 'c');
    assert.ok(!f.undo());
    assert.notEqual(document.activeElement, document.body, 'the focus does not get lost with the button');
    await f.move('개발', 'ArrowDown');
    await f.click(f.undo());
    assert.equal(f.tree(), between);
  } finally { await f.dispose(); }
});

test('undo keeps the names, dates and fields that changed after the move', async () => {
  const f = await fixture();
  try {
    await f.move('검수', 'ArrowRight');
    await f.set(edited('b', { url: '/new' }, edited('c', { name: '최종 검수', end: '2027-01-25', cost: { won: 9 } }, f.kept())));
    const before = f.kept();
    await f.click(f.undo());
    assert.equal(f.calls.length, 2);
    assert.equal(f.tree(), '준비[인터뷰 정리[초안]] 개발 최종 검수');
    preserved(before, f.kept(), 'c');
  } finally { await f.dispose(); }
});

test('another parent, order, task or deletion by the app ends the undo', async () => {
  for (const change of [
    list => edited('c', { parentId: 'a' }, list),
    list => list.filter(({ id }) => id !== 'c'),
    list => [...list, { id: 'new', name: '추가' }],
    list => list.filter(({ id }) => id !== 'a1'),
    list => [...list].reverse(),
    list => edited('a21', { parentId: 'a' }, list),
    list => [list.find(({ id }) => id === 'c'), ...list.filter(({ id }) => id !== 'c')].map(task => (task.id === 'c' ? { ...task, parentId: null } : task)),
  ]) {
    const f = await fixture();
    try {
      await f.move('검수', 'ArrowRight');
      const own = change(f.kept());
      await f.set(own);
      assert.ok(!f.undo());
      assert.equal(f.calls.length, 1);
      assert.equal(f.kept(), own);
    } finally { await f.dispose(); }
  }
});

test('an app that refuses the move keeps its tasks and offers nothing to undo', async () => {
  let accept = false;
  const f = await fixture({ answer: (next, now) => (accept ? next : now) });
  try {
    await f.move('개발', 'ArrowDown');
    assert.equal(f.calls.length, 1);
    assert.equal(f.kept(), tasks);
    assert.deepEqual(f.shown(), start.match(/[가-힣]+/g));
    assert.ok(!f.undo());
    accept = true;
    await f.move('개발', 'ArrowDown');
    assert.equal(f.calls.length, 2);
    assert.equal(f.tree(), '준비[인터뷰 정리[초안]] 검수 개발');
    assert.ok(f.undo());
  } finally { await f.dispose(); }
});

test('tasks that change during a move are neither lost nor brought back', async () => {
  const f = await fixture();
  try {
    await f.grab('검수');
    await f.press('ArrowRight');
    const left = tasks.filter(({ id }) => id !== 'c');
    await f.set(left);
    if (document.activeElement !== document.body) await f.press('Escape');
    assert.equal(f.calls.length, 0);
    assert.equal(f.kept(), left);
    await f.set(tasks);
    await f.grab('검수');
    await f.press('ArrowRight');
    await f.set(edited('b', { progress: 90 }));
    await f.press('Enter');
    assert.equal(f.kept().find(({ id }) => id === 'b').progress, 90);
    assert.equal(f.kept().length, tasks.length);
  } finally { await f.dispose(); }
});

for (const [name, change] of [
  ['its new parent and all others are gone', list => list.filter(({ id }) => id === 'c')],
  ['it becomes read-only', list => edited('c', { readOnly: true }, list)],
  ['its new parent becomes read-only', list => edited('b', { readOnly: true }, list)],
  ['it gets a link with its new parent', list => edited('c', { dependencies: undefined, dependsOn: ['b'] }, list)],
]) {
  test(`a shown move is not saved when ${name} before the drop`, async () => {
    const f = await fixture();
    try {
      await f.grab('검수');
      await f.press('ArrowRight');
      assert.equal(document.querySelectorAll('.idsGanttChart-moveLine').length, 1);
      const now = change(tasks);
      await f.set(now);
      assert.ok(f.shown().includes('검수'), 'the chart is still drawn');
      // The focus may have left with the move, so the drop is sent to where the user is.
      await f.press('Enter');
      assert.equal(f.calls.length, 0);
      assert.equal(f.kept(), now);
      await f.press('Escape');
      assert.equal(document.querySelectorAll('.idsGanttChart-moveLine').length, 0);
      assert.equal(f.calls.length, 0);
    } finally { await f.dispose(); }
  });
}

test('a read-only task neither moves nor takes a task below it', async () => {
  const list = edited('b', { readOnly: true }), f = await fixture({ list });
  try {
    assert.ok(!f.handle('개발'));
    assert.ok(f.handle('검수'));
    await f.move('검수', 'ArrowRight');
    await f.press('Escape');
    assert.equal(f.calls.length, 0, 'nothing goes below it');
    // Its own fields stay the same when another task passes it.
    await f.move('검수', 'ArrowUp');
    assert.equal(f.tree(), '준비[인터뷰 정리[초안]] 검수 개발');
    preserved(list, f.kept(), 'c');
  } finally { await f.dispose(); }
});

test('a read-only parent keeps the tasks below it', async () => {
  const f = await fixture({ list: edited('a2', { readOnly: true }) });
  try {
    await f.move('초안', 'ArrowLeft');
    await f.press('Escape');
    const { 내어쓰기: out } = await f.menu('초안');
    assert.ok(off(out));
    assert.equal(f.calls.length, 0);
  } finally { await f.dispose(); }
});

for (const [name, links] of [
  ['directly', { dependsOn: ['b'] }],
  ['with a type', { dependencies: [{ taskId: 'b', type: 'FF' }] }],
]) {
  test(`a task linked ${name} does not go below its predecessor`, async () => {
    const list = edited('c', { dependencies: undefined, ...links });
    const f = await fixture({ list });
    try {
      await f.move('검수', 'ArrowRight');
      assert.equal(f.calls.length, 0);
      assert.equal(f.kept(), list);
      assert.match([...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].map(flat).join(' '), /연결|선후/, 'the reason is told');
      await f.press('Escape');
      // Changing the order alone is no problem for a link.
      await f.move('검수', 'ArrowUp');
      assert.equal(f.calls.length, 1);
    } finally { await f.dispose(); }
  });
}

test('a branch does not go below a task that one of its subtasks is linked with', async () => {
  // 개발 waits for 초안, so 준비 cannot go below 개발.
  const f = await fixture();
  try {
    await f.move('준비', 'ArrowDown', 'ArrowRight');
    const above = f.kept().find(({ id }) => id === 'a').parentId;
    assert.notEqual(above, 'b');
  } finally { await f.dispose(); }
});

test('a parent with separate start and finish cycles can lose a child if no new link becomes cyclic', async () => {
  const list = [
    { id: 'a', name: 'A', dependencies: [{ taskId: 'b', type: 'SS' }, { taskId: 'd', type: 'FF' }] },
    { id: 'c', name: 'C', parentId: 'a' },
    { id: 'b', name: 'B', dependencies: [{ taskId: 'a', type: 'SS' }] },
    { id: 'd', name: 'D', dependencies: [{ taskId: 'a', type: 'FF' }] },
  ];
  const f = await fixture({ list });
  try {
    await f.move('C', 'ArrowLeft');
    assert.equal(f.tree(), 'A C B D');
    await f.click(f.undo());
    assert.deepEqual(f.kept(), list);
  } finally { await f.dispose(); }
});

test('the last subtask stays when its parent would then be part of a circle', async () => {
  // C has no link. A without subtasks is one task, which joins its start and end: A, B, D and A again.
  const list = [
    { id: 'a', name: 'A', dependencies: [{ taskId: 'd', type: 'FF' }] },
    { id: 'c', name: 'C', parentId: 'a' },
    { id: 'b', name: 'B', dependencies: [{ taskId: 'a', type: 'SS' }] },
    { id: 'd', name: 'D', dependsOn: ['b'] },
  ];
  const f = await fixture({ list });
  try {
    await f.move('C', 'ArrowLeft');
    assert.equal(f.calls.length, 0);
    assert.equal(f.kept(), list);
    assert.match([...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')].map(flat).join(' '), /순환/, 'the reason is told');
    await f.press('Escape');
    const { 내어쓰기: out } = await f.menu('C');
    assert.ok(off(out));
    await f.click(out);
    assert.equal(f.calls.length, 0);
    await f.press('Escape');
    // Another subtask keeps A a parent, so C may leave.
    await f.set([...list, { id: 'e', name: 'E', parentId: 'a' }]);
    await f.move('C', 'ArrowLeft');
    assert.equal(f.calls.length, 1);
    assert.equal(f.tree(), 'A[E] C B D');
  } finally { await f.dispose(); }
});

test('a closed parent moves whole and takes a task as its last', async () => {
  const f = await fixture({ props: { defaultCollapsed: ['a'] } });
  try {
    assert.deepEqual(f.shown(), ['준비', '개발', '검수']);
    await f.move('준비', 'ArrowDown');
    assert.equal(f.tree(), '개발 준비[인터뷰 정리[초안]] 검수');
    await f.move('검수', 'ArrowRight');
    assert.equal(f.tree(), '개발 준비[인터뷰 정리[초안] 검수]');
    preserved(f.calls[0], f.calls[1], 'c');
    assert.deepEqual(f.shown(), ['개발', '준비', '인터뷰', '정리', '초안', '검수'], 'the parent opens to show it');
  } finally { await f.dispose(); }
});

test('repeated IDs and parents in a circle do not break a move', async () => {
  const odd = [
    { id: 'x', parentId: 'y', name: '하나' }, { id: 'y', parentId: 'x', name: '둘' },
    { id: 'z', name: '셋' }, { id: 'z', name: '넷' }, { id: 'w', name: '다섯' },
  ];
  const f = await fixture({ list: odd });
  try {
    const before = f.shown();
    await f.move('다섯', 'ArrowUp');
    assert.equal(f.calls.length, 1);
    assert.equal(new Set(f.kept()).size, 5);
    for (const task of odd.slice(0, 4)) assert.ok(f.kept().includes(task), task.name);
    assert.deepEqual(f.shown(), [...before.slice(0, 3), '다섯', before[3]]);
  } finally { await f.dispose(); }
});

test('English names, and a move that ends with the chart', async () => {
  const f = await fixture({ list: [{ id: 'a', name: 'Plan' }, { id: 'b', name: 'Build' }], wrap: node => h(LocaleProvider, { locale: 'en' }, node) });
  const { error } = console, errors = [];
  console.error = (...args) => errors.push(args.join(' '));
  try {
    const handles = [...f.container.querySelectorAll('[role="row"] button')].filter(node => /Plan|Build/.test(node.getAttribute('aria-label')));
    assert.equal(handles.length, 2);
    await act(async () => handles[1].focus());
    await f.press('Enter', 'ArrowRight');
    assert.doesNotMatch(f.text() + handles[1].getAttribute('aria-label'), /[가-힣]/);
  } finally {
    await f.dispose();
    console.error = error;
  }
  assert.deepEqual(errors, []);
  assert.equal(f.calls.length, 0);
});

test('server markup with handles hydrates without a warning', async () => {
  const element = chart({ tasks, onTaskListChange() {}, defaultColumns: ['id'] }), container = document.createElement('div'), errors = [];
  const { error } = console;
  console.error = (...args) => errors.push(args.join(' '));
  document.body.append(container);
  container.innerHTML = renderToString(element);
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: problem => errors.push(String(problem)) }); });
    assert.deepEqual(errors, []);
    assert.equal(container.querySelectorAll('button[aria-label$="순서와 단계 변경"]').length, tasks.length);
  } finally {
    console.error = error;
    await act(async () => root.unmount());
    container.remove();
  }
});

test('reorderable is a documented boolean', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./gantt-chart-reorder.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
