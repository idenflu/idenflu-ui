import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// Kinds of links, the dialog that edits them and how much a large chart does. Pulling a link with
// the pointer is checked in tests/gantt-chart-dependencies.spec.js.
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
const { createRoot } = await import('react-dom/client');
const { GanttChart, LocaleProvider, findGanttChartCriticalPath: critical, findGanttChartIssues: issues } = await import('../dist/index.js');
const { act, createElement: h } = React;

/** Modules that no app imports, straight from the source. */
const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src/components/gantt-chart');
const bundle = await build({
  stdin: {
    contents: `export * from './gantt-dependencies'; export * from './gantt-graph'; export * from './gantt-links'; export * from './gantt-dates';
      export { planTasks, taskLinks } from './gantt-model';`,
    resolveDir: src, loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'neutral',
});
const { dayText, dependencyCircles, linkFinder, linkGuard, linkShape, movedLink, parseDay, planTasks, taskLinks, withLinks } =
  await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`);

const kinds = ['FS', 'SS', 'FF', 'SF'];
const january = day => `2027-01-${String(day).padStart(2, '0')}`;
const task = (id, start, end, more) => ({ id, name: id, start: january(start), end: january(end), ...more });
const on = (...links) => links.map(([taskId, type]) => ({ taskId, type }));
/** The same numbers on every run. */
const random = seed => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

test('every kind of link compares its own two dates', () => {
  // a runs from the 11th to the 15th.
  const early = (type, start, end) =>
    issues([task('a', 11, 15), task('b', start, end, { dependencies: on(['a', type]) })], { types: ['dateConflict'] })[0]?.days ?? 0;
  assert.deepEqual([early('FS', 16, 20), early('FS', 13, 20)], [0, 3]);
  assert.deepEqual([early('SS', 11, 12), early('SS', 8, 20)], [0, 3]);
  assert.deepEqual([early('FF', 4, 15), early('FF', 4, 13)], [0, 2]);
  // The end of the 10th is the moment the 11th begins.
  assert.deepEqual([early('SF', 4, 10), early('SF', 4, 8)], [0, 2]);
});

test('a predecessor counts as open by the side that is linked', () => {
  const found = (type, before, after, today) => issues(
    [task('a', 4, 8, before), task('b', 11, 15, { dependencies: on(['a', type]), ...after })], { types: ['predecessorIncomplete'], today: today && january(today) }).length;
  const running = { progress: 40 }, waiting = { progress: 0 }, done = { progress: 100 };
  assert.deepEqual(kinds.map(type => found(type, running, running)), [1, 0, 0, 0], 'work in progress has begun');
  assert.deepEqual(kinds.map(type => found(type, waiting, running)), [1, 1, 0, 0]);
  assert.deepEqual(kinds.map(type => found(type, waiting, done)), [1, 1, 1, 1]);
  assert.deepEqual(kinds.map(type => found(type, waiting, waiting, 11)), [1, 0, 0, 0], 'today is not late yet');
  assert.deepEqual(kinds.map(type => found(type, waiting, waiting, 18)), [1, 1, 1, 1]);
  assert.deepEqual(kinds.map(type => found(type, {}, waiting, 18)), [0, 0, 0, 0], 'nothing is known about it');
});

test('dependencies replace dependsOn and keep one link for every predecessor', () => {
  const read = more => {
    const plans = planTasks([task('a', 4, 8), task('b', 11, 15), task('c', 18, 20, more)]);
    return taskLinks(plans).map(({ from, to, type }) => `${plans[from].task.id}>${plans[to].task.id} ${type}`);
  };
  assert.deepEqual(read({ dependsOn: ['a', 'b', 'a', 'c', 'gone'] }), ['a>c FS', 'b>c FS']);
  assert.deepEqual(read({ dependsOn: ['a'], dependencies: on(['b', 'SS']) }), ['b>c SS']);
  assert.deepEqual(read({ dependsOn: ['a'], dependencies: [] }), []);
  assert.deepEqual(read({ dependencies: on(['a', 'FF'], ['a', 'SS'], ['c', 'FS'], ['gone', 'FS'], ['b', 'XX']) }), ['a>c FF', 'b>c FS']);
});

test('a task whose two sides wait for each other is in a circle', () => {
  const found = tasks => issues(tasks, { types: ['dependencyCycle'] }).map(({ taskId }) => taskId);
  for (const type of kinds) for (const back of kinds)
    assert.deepEqual(found([task('a', 4, 8, { dependencies: on(['b', back]) }), task('b', 4, 8, { dependencies: on(['a', type]) })]), ['a', 'b'], `${type} ${back}`);
  // The child waits for the review of what its parent has begun.
  const parent = [{ id: 'p', name: 'p' }, task('x', 4, 8, { parentId: 'p' }), task('y', 11, 12, { parentId: 'p', dependencies: on(['r', 'FS']) }), task('r', 4, 8, { dependencies: on(['p', 'SS']) })];
  assert.deepEqual(found(parent), []);
  assert.deepEqual(found(parent.map(item => (item.id === 'r' ? { ...item, dependencies: on(['p', 'FS']) } : item))), ['p', 'y', 'r']);
});

/** Moves one task by a day and pushes everything that waits for it. Returns the last end. */
function finishAfter(tasks, delayed) {
  const dates = new Map(tasks.filter(({ start }) => start).map(({ id, start, end }) => [id, { start: parseDay(start), days: parseDay(end) - parseDay(start) + 1 }]));
  const children = id => tasks.filter(({ parentId }) => parentId === id).map(child => child.id);
  const start = id => dates.get(id)?.start ?? Math.min(...children(id).map(start));
  const finish = id => (dates.has(id) ? start(id) + dates.get(id).days : Math.max(...children(id).map(finish)));
  const holds = id => [id, ...tasks.filter(item => item.id === id && item.parentId).map(item => item.parentId)];
  if (delayed) dates.get(delayed).start += 1;
  for (let changed = true; changed;) {
    changed = false;
    for (const [id, own] of dates) for (const at of holds(id)) for (const { taskId, type } of tasks.find(item => item.id === at).dependencies ?? []) {
      const limit = type[0] === 'F' ? finish(taskId) : start(taskId);
      const next = type[1] === 'S' ? limit : limit - own.days;
      if (next > own.start) {
        own.start = next;
        changed = true;
      }
    }
  }
  return Math.max(...[...dates.keys()].map(finish));
}

test('the critical path of all kinds matches moving every task by one day', () => {
  const next = random(7), pick = count => Math.floor(next() * count);
  let compared = 0, typed = 0;
  for (let round = 0; round < 400; round += 1) {
    const count = 3 + pick(6), tasks = [];
    for (let at = 0; at < count; at += 1) {
      const dependencies = [];
      for (let from = 0; from < at; from += 1) if (next() < 0.35) dependencies.push({ taskId: `t${from}`, type: kinds[pick(4)] });
      tasks.push({ id: `t${at}`, name: '', start: dayText(20000 + pick(3)), end: '', days: 1 + pick(5), dependencies });
    }
    // One parent whose children no link of it can reach again. An end of a parent does not say which child moves.
    if (next() < 0.5) {
      tasks[0].parentId = 'p';
      tasks[1].parentId = 'p';
      tasks.push({ id: 'p', name: '' });
      for (const item of tasks.slice(2, count)) if (next() < 0.4) item.dependencies.push({ taskId: 'p', type: kinds[pick(4)] });
    }
    // Dates that keep every link, as early as they can.
    for (const item of tasks) if (item.days) item.end = dayText(parseDay(item.start) + item.days - 1);
    for (let turn = 0; turn < 40; turn += 1) for (const item of tasks) for (const { taskId, type } of item.dependencies ?? []) {
      const from = tasks.filter(({ id, parentId }) => id === taskId ? id !== 'p' : parentId === taskId);
      const limit = type[0] === 'F' ? Math.max(...from.map(({ end }) => parseDay(end) + 1)) : Math.min(...from.map(({ start }) => parseDay(start)));
      const start = Math.max(parseDay(item.start), type[1] === 'S' ? limit : limit - item.days);
      item.start = dayText(start);
      item.end = dayText(start + item.days - 1);
    }
    const parts = tasks.filter(({ parentId }) => parentId === 'p');
    // Two children that begin together hold each other's place.
    if (parts.length && parts[0].start === parts[1].start) continue;
    const given = tasks.map(({ days: _, ...item }) => item), last = finishAfter(given);
    const wanted = given.filter(({ start, id }) => start && finishAfter(given, id) > last).map(({ id }) => id);
    assert.deepEqual(critical(given, { calendar: { workingDays: [0, 1, 2, 3, 4, 5, 6] } }), { taskIds: wanted, skippedTaskIds: [] }, `round ${round}`);
    compared += 1;
    if (given.some(item => item.dependencies?.some(({ type }) => type !== 'FS'))) typed += 1;
  }
  assert.ok(compared > 250 && typed > 200, `${compared} ${typed}`);
});

test('a new link is refused exactly when it would close a circle', () => {
  const next = random(11), pick = count => Math.floor(next() * count);
  const seen = { linkCircle: 0, null: 0 };
  for (let round = 0; round < 150; round += 1) {
    const count = 8, tasks = Array.from({ length: count }, (_, at) => ({
      ...task(`t${at}`, 4, 8), parentId: at > 5 ? `t${pick(3)}` : null,
      dependencies: on(...Array.from({ length: at }, (_, from) => from).filter(from => from !== at && next() < 0.25).map(from => [`t${from}`, kinds[pick(4)]])),
    }));
    const plans = planTasks(tasks), links = taskLinks(plans);
    const circled = (list, { from, to }) => { const circle = dependencyCircles(plans, list); return circle[from] >= 0 && circle[from] === circle[to]; };
    for (const fixed of ['from', 'to']) for (let stays = 0; stays < count; stays += 1) {
      const check = linkGuard(plans, links, fixed);
      for (let other = 0; other < count; other += 1) for (const type of kinds) {
        const link = fixed === 'from' ? { from: stays, to: other, type } : { from: other, to: stays, type }, refusal = check(link);
        if (refusal !== null && refusal !== 'linkCircle') continue;
        // Tasks that already wait for each other say nothing about the new link.
        if (circled(links, link)) continue;
        assert.equal(refusal === 'linkCircle', circled([...links, link], link), `${round} ${JSON.stringify(link)}`);
        seen[refusal] += 1;
      }
    }
  }
  assert.ok(seen.linkCircle > 500 && seen.null > 500, JSON.stringify(seen));
});

test('the guard names repeated, own, related and read-only tasks', () => {
  const plans = planTasks([{ id: 'p', name: 'p' }, task('a', 4, 8, { parentId: 'p' }), task('b', 4, 8, { dependencies: on(['a', 'FS']) }), task('locked', 4, 8, { readOnly: true })]);
  const check = linkGuard(plans, taskLinks(plans), 'to'), at = id => plans.findIndex(plan => plan.task.id === id);
  const refusal = (from, to, type = 'SS') => check({ from: at(from), to: at(to), type });
  assert.equal(refusal('a', 'a'), 'linkSelf');
  assert.equal(refusal('a', 'b'), 'linkRepeated');
  assert.equal(refusal('p', 'a'), 'linkFamily');
  assert.equal(refusal('a', 'p'), 'linkFamily');
  assert.equal(refusal('a', 'locked'), 'linkLocked');
  assert.equal(refusal('locked', 'a'), null, 'other tasks may wait for a read-only one');
});

test('saved links leave read-only tasks, unknown predecessors and all other tasks alone', () => {
  const tasks = [task('a', 4, 8), task('b', 4, 8, { dependsOn: ['a', 'hidden'] }), task('c', 4, 8, { dependencies: on(['a', 'SS'], ['b', 'FS']) }), task('locked', 4, 8, { dependsOn: ['a'], readOnly: true })];
  const plans = planTasks(tasks), links = taskLinks(plans), [ab, ac, bc] = links;
  // From b to c.
  let next = withLinks(tasks, plans, movedLink(links, ab, { from: 0, to: 1, type: 'FF' }));
  assert.deepEqual(next[1].dependencies, on(['a', 'FF'], ['hidden', 'FS']));
  assert.equal('dependsOn' in next[1], false);
  assert.ok([0, 2, 3].every(at => next[at] === tasks[at]));
  // The link keeps its place.
  next = withLinks(tasks, plans, movedLink(links, ac, { from: 0, to: 2, type: 'FS' }));
  assert.deepEqual(next[2].dependencies, on(['a', 'FS'], ['b', 'FS']));
  // To another later task: both change at once.
  next = withLinks(tasks, plans, movedLink(links, bc, { from: 1, to: 0, type: 'FS' }));
  assert.deepEqual([next[0].dependencies, next[2].dependencies], [on(['b', 'FS']), on(['a', 'SS'])]);
  const kept = links.find(({ to }) => to === 3);
  assert.equal(withLinks(tasks, plans, movedLink(links, kept, null)), null);
  assert.equal(withLinks(tasks, plans, movedLink(links, null, { from: 1, to: 3, type: 'FS' })), null);
  assert.equal(withLinks(tasks, plans, movedLink(links, kept, { from: 0, to: 1, type: 'FS' })), null, 'it cannot be pulled away either');
});

test('an arrow joins the sides that its kind names', () => {
  const plans = planTasks([task('a', 5, 8), task('b', 12, 15), task('c', 5, 6)]);
  const space = {
    plans, rows: [0, 1, 2], range: { start: parseDay(january(4)), end: parseDay(january(24)) }, density: 'default',
    x: day => (day - parseDay(january(4))) * 10, position: row => ({ top: row * 40, height: 40 }),
  };
  const shape = (from, to, type) => linkShape(space, { from, to, type, fromRow: from, toRow: to });
  assert.deepEqual(shape(0, 1, 'FS').line, 'M50 20H90V45', 'drops onto a later bar');
  assert.deepEqual(shape(1, 2, 'FS').line, 'M120 60H130V80H0V100H5', 'goes back between the rows');
  assert.deepEqual(shape(0, 1, 'SS').line, 'M10 20H1V60H75', 'stays on the axis');
  assert.deepEqual(shape(0, 1, 'FF').line, 'M50 20H130V60H125');
  assert.deepEqual(shape(1, 2, 'SF').line, 'M80 60H20V85');
  assert.deepEqual(shape(0, 1, 'SF').tip, { x: 120, y: 60 });
  assert.equal(linkShape({ ...space, range: { ...space.range, start: parseDay(january(7)) } }, { from: 0, to: 1, type: 'SS', fromRow: 0, toRow: 1 }), null, 'its start is off the axis');
});

test('links in view are found without reading the others', () => {
  const next = random(3), pick = count => Math.floor(next() * count);
  let reads = 0;
  const links = Array.from({ length: 5000 }, (_, at) => {
    const fromRow = pick(10000), toRow = at % 50 ? Math.min(9999, fromRow + pick(8)) : pick(10000);
    return { get fromRow() { reads += 1; return fromRow; }, toRow };
  });
  const find = linkFinder(links);
  for (let round = 0; round < 60; round += 1) {
    const first = pick(10000), last = first + 12;
    const wanted = links.filter(({ fromRow, toRow }) => Math.max(fromRow, toRow) >= first && Math.min(fromRow, toRow) <= last);
    reads = 0;
    const found = find(first, last);
    assert.ok(reads <= found.length + 1, `${reads} reads for ${found.length}`);
    assert.deepEqual(new Set(found), new Set(wanted));
  }
  assert.deepEqual(linkFinder([])(0, 10), []);
});

test('dates are read like the calendar does', () => {
  for (let day = -719528; day < 2932896; day += 997) assert.equal(parseDay(dayText(day)), day);
  for (const text of ['2027-02-29', '1900-02-29', '2027-04-31', '2027-00-10', '2027-13-01', '2027-01-00', '2027-1-1']) assert.equal(parseDay(text), null, text);
  for (const [text, day] of [['2000-02-29', 11016], ['1970-01-01', 0], ['0000-01-01', -719528], ['9999-12-31', 2932896], ['2027-12-31', 21183]]) assert.equal(parseDay(text), day);
});

/* The chart. */
const plan = [
  task('design', 4, 8, { name: '설계' }), task('build', 11, 15, { name: '개발', dependsOn: ['design'] }),
  task('check', 18, 20, { name: '검수' }), task('open', 21, 22, { name: '오픈', readOnly: true, dependsOn: ['check'] }),
];

async function mount(props = {}, wrap = element => element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const f = { saved: [], keep: true };
  function App() {
    const [tasks, setTasks] = React.useState(props.tasks ?? plan);
    return h(GanttChart, {
      label: '일정', today: january(6), ...props, tasks,
      onDependenciesChange: props.onDependenciesChange === null ? undefined : next => {
        f.saved.push(next);
        if (f.keep) setTasks(next);
      },
    });
  }
  await act(async () => root.render(wrap(h(App))));
  const all = selector => [...container.querySelectorAll(selector)];
  const field = (label, within = container) => {
    const node = [...within.querySelectorAll('label, .idsField-label')].find(item => item.textContent.startsWith(label));
    return document.getElementById(node.htmlFor) ?? node.parentElement.querySelector('input, button');
  };
  return Object.assign(f, {
    container, all, field,
    row: name => all('[role="row"][tabindex]').find(node => node.querySelector('.idsGanttChart-title').textContent === name),
    text: name => f.row(name).textContent.replaceAll('\u00a0', ' '),
    button: name => all('button').find(node => (node.getAttribute('aria-label') ?? node.textContent) === name),
    click: node => act(async () => { node.focus?.(); node.click(); }),
    groups: () => all('.idsGanttChart-linkFields'),
    status: () => container.querySelector('[role="status"].idsGanttChart-visuallyHidden').textContent,
    async choose(input, name) {
      await f.click(input);
      const option = all('[role="option"]').find(node => node.textContent.startsWith(name));
      await act(async () => option.click());
    },
    async options(input) {
      await f.click(input);
      const found = all('[role="option"]').map(node => [node.textContent.replaceAll('\u00a0', ' '), node.getAttribute('aria-disabled') === 'true']);
      await act(async () => input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
      return found;
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  });
}

test('the callback alone adds the tool before today, and rows name the kinds that are not FS', async () => {
  const off = await mount({ onDependenciesChange: null });
  assert.equal(off.button('작업 연결'), undefined);
  assert.equal(off.all('.idsGanttChart-linkDot').length, 0);
  await off.dispose();
  const f = await mount({ tasks: [...plan.slice(0, 2), task('check', 18, 20, { name: '검수', dependencies: on(['design', 'SS'], ['build', 'FS']) })] });
  try {
    const names = f.all('.idsGanttChart-tools button').map(node => node.textContent);
    assert.equal(names.indexOf('작업 연결') + 1, names.indexOf('오늘'));
    assert.equal(f.all('.idsGanttChart-linkDot').length, 6);
    assert.match(f.text('검수'), /선행 작업: 설계\(SS\), 개발$/);
  } finally { await f.dispose(); }
});

test('the dialog adds, changes and removes links and reads out what the app kept', async () => {
  const f = await mount();
  try {
    await act(async () => f.row('검수').focus());
    await f.click(f.button('작업 연결'));
    assert.equal(f.field('연결할 작업').value, '검수');
    assert.match(f.container.textContent, /연결한 선행 작업이 없습니다/);
    await f.click(f.button('선행 작업 추가'));
    await f.choose(f.field('선행 작업', f.groups()[0]), '개발');
    await f.choose(f.groups()[0].querySelector('button[role="combobox"], [role="combobox"]:not(input)'), '시작 후 시작');
    // Another task keeps the unsaved one.
    await f.choose(f.field('연결할 작업'), '개발');
    assert.equal(f.groups().length, 1);
    await f.click(f.button('선행 작업 1 연결 삭제'));
    await f.click(f.button('저장'));
    assert.equal(f.saved.length, 1, 'everything is saved at once');
    assert.deepEqual(f.saved[0].map(({ dependencies }) => dependencies), [undefined, [], on(['build', 'SS']), undefined]);
    assert.equal(f.saved[0][3], plan[3]);
    assert.equal(f.status(), '검수의 선행 작업 변경: 개발(SS) 개발의 선행 작업 연결을 모두 삭제했습니다.');
    f.keep = false;
    await act(async () => f.row('개발').focus());
    await f.click(f.button('작업 연결'));
    await f.click(f.button('선행 작업 추가'));
    await f.choose(f.field('선행 작업', f.groups()[0]), '설계');
    await f.click(f.button('저장'));
    assert.equal(f.saved.length, 2);
    assert.equal(f.status(), '작업 연결 변경을 요청했습니다. 반영되면 알려 드립니다.', 'the app may still be saving');
  } finally { await f.dispose(); }
});

test('the dialog says why a task cannot be chosen and leaves read-only ones alone', async () => {
  const f = await mount();
  try {
    await act(async () => f.row('오픈').focus());
    await f.click(f.button('작업 연결'));
    assert.equal(f.field('연결할 작업').value, '', 'a read-only task is not preselected');
    assert.deepEqual((await f.options(f.field('연결할 작업'))).filter(([, off]) => off), [['오픈읽기 전용 작업의 선행 작업은 바꿀 수 없습니다.', true]]);
    await f.choose(f.field('연결할 작업'), '설계');
    await f.click(f.button('선행 작업 추가'));
    const input = f.field('선행 작업', f.groups()[0]);
    assert.deepEqual(await f.options(input), [
      ['설계같은 작업은 연결할 수 없습니다.', true], ['개발선후 관계가 순환하게 되어 연결할 수 없습니다.', true],
      ['검수1월 18일 ~ 1월 20일', false], ['오픈1월 21일 ~ 1월 22일', false],
    ]);
    // A row without a predecessor changes nothing.
    await f.click(f.button('저장'));
    assert.equal(f.saved.length, 0);
  } finally { await f.dispose(); }
});

test('English text, and an older dictionary without the new entries', async () => {
  const f = await mount({}, element => h(LocaleProvider, { locale: 'en', messages: { ganttChart: { task: 'Work' } } }, element));
  try {
    await f.click(f.button('Link tasks'));
    assert.match(f.container.textContent, /Task to link/);
  } finally { await f.dispose(); }
});

test('ten thousand tasks in a chain write texts for the rows on screen only', async () => {
  // jsdom measures nothing, and without a height no row is in view.
  const { Element, HTMLElement } = dom.window;
  const sizes = [[Element, 'clientHeight', '.idsGanttChart-scroll', 480], [HTMLElement, 'offsetHeight', '.idsGanttChart-row', 64]]
    .map(([owner, name, selector, size]) => {
      const before = Object.getOwnPropertyDescriptor(owner.prototype, name);
      Object.defineProperty(owner.prototype, name, { configurable: true, get() { return this.matches(selector) ? size : 0; } });
      return () => Object.defineProperty(owner.prototype, name, before);
    });
  let names = 0;
  const chain = Array.from({ length: 10000 }, (_, at) => {
    const start = parseDay('2027-01-04') + at % 900;
    return { id: `t${at}`, get name() { names += 1; return `작업 ${at}`; }, start: dayText(start), end: dayText(start), progress: 0, dependsOn: at ? [`t${at - 1}`] : [] };
  });
  const f = await mount({ tasks: chain, virtualized: true, showIssues: true, showCriticalPath: true });
  try {
    const rows = f.all('[role="row"][tabindex]').length;
    assert.ok(rows > 0 && rows < 40, `${rows} rows`);
    assert.ok(names < 1500, `${names} names for ${rows} rows`);
    names = 0;
    await act(async () => f.all('.idsGanttChart-bar')[0].dispatchEvent(new dom.window.MouseEvent('mouseover', { bubbles: true })));
    await act(async () => f.all('[role="row"][tabindex]')[0].focus());
    assert.ok(names < 500, `${names} names after pointing at a bar`);
  } finally {
    await f.dispose();
    sizes.forEach(restore => restore());
  }
});
