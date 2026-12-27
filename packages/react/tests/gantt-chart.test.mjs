import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Dates, states and keys. Layout, scrolling and connectors are checked in tests/gantt-chart.spec.js.
// getComputedStyle is no global here, so the chart has to read it from its own window.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { GanttChart, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const tasks = [
  { id: 'a', name: '설계', start: '2027-01-04', end: '2027-01-08', progress: 50 },
  { id: 'b', name: '개발', start: '2027-01-11', end: '2027-01-17', dependsOn: ['a', 'a', 'b', 'gone'], description: '이도현' },
];
const chart = props => h(GanttChart, { label: '일정', tasks, today: '2027-01-06', ...props });

async function fixture(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(async () => root.render(next));
  await render(element);
  const all = selector => [...container.querySelectorAll(selector)];
  return {
    container, render, all,
    rows: () => all('[role="row"][tabindex]'),
    row: name => all('[role="row"][tabindex]').find(node => node.textContent.includes(name)),
    // Dates hold together with no-break spaces.
    text: name => all('[role="row"][tabindex]').find(node => node.textContent.includes(name)).textContent.replaceAll('\u00a0', ' '),
    bar: name => all('[role="row"][tabindex]').find(node => node.textContent.includes(name)).querySelector('.idsGanttChart-bar'),
    axis: () => all('[role="columnheader"]')[1].firstElementChild.textContent,
    click: node => act(async () => node.click()),
    key: (key, init) => act(async () => document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))),
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const percent = node => [node.style.insetInlineStart, node.style.width].map(parseFloat);

test('bars follow the inclusive dates on whole weeks and the rows describe them', async () => {
  const f = await fixture(chart());
  try {
    assert.equal(f.axis(), '일정, 2027년 1월 4일 ~ 2027년 1월 17일, 오늘 2027년 1월 6일');
    // 14 days from Monday, January 4.
    assert.deepEqual(percent(f.bar('설계')).map(value => Math.round(value * 14 / 100)), [0, 5]);
    assert.deepEqual(percent(f.bar('개발')).map(value => Math.round(value * 14 / 100)), [7, 7]);
    assert.equal(f.bar('설계').firstElementChild.style.width, '50%');
    assert.equal(f.bar('개발').firstElementChild, null, 'no progress is not 0%');
    assert.equal(f.text('설계'), '설계1월 4일 ~ 1월 8일, 진행률 50%');
    // Repeated, unknown and own IDs are left out.
    assert.equal(f.text('개발'), '개발이도현1월 11일 ~ 1월 17일선행 작업: 설계');
    assert.ok(f.all('[role="row"]').every(node => !node.hasAttribute('aria-selected')));
  } finally { await f.dispose(); }
});

test('bad and missing dates explain themselves and leave the other tasks in place', async () => {
  const f = await fixture(chart({ tasks: [
    ...tasks,
    { id: 'c', name: '뒤바뀜', start: '2030-01-09', end: '2027-01-08' },
    { id: 'd', name: '없는 날', start: '2027-02-30', end: '2027-03-02' },
    { id: 'e', name: '시각 포함', start: '2027-01-04T00:00:00Z', end: '2027-01-05' },
    { id: 'f', name: '미정', start: '', end: null },
    { id: 'g', name: '시작만', start: '2027-01-12', progress: 140 },
    { id: 'h', name: '종료만', end: '2027-01-13', progress: Number.NaN },
    { id: 'a', name: '중복 ID', start: '2027-01-05', end: '2027-01-05' },
  ] }));
  try {
    assert.match(f.axis(), /1월 4일 ~ 2027년 1월 17일/);
    for (const [name, note] of [['뒤바뀜', '종료일이 시작일보다 빠릅니다.'], ['없는 날', '날짜 형식을 확인하세요.'], ['시각 포함', '날짜 형식을 확인하세요.']]) {
      assert.equal(f.text(name), name + note);
      assert.equal(f.bar(name), null);
      assert.equal(f.row(name).querySelector('[data-invalid]').dataset.invalid, 'true');
    }
    assert.equal(f.text('미정'), '미정일정 미정');
    assert.equal(f.row('미정').querySelector('[data-invalid]'), null);
    assert.equal(f.text('시작만'), '시작만1월 12일 시작, 종료일 미정, 진행률 100%');
    assert.equal(f.text('종료만'), '종료만시작일 미정, 1월 13일 종료');
    for (const name of ['시작만', '종료만']) assert.equal(f.bar(name).dataset.open, 'true');
    assert.equal(f.rows().length, 9);
  } finally { await f.dispose(); }
});

test('a given period cuts bars and names the tasks outside', async () => {
  const f = await fixture(chart({ rangeStart: '2027-01-06', rangeEnd: '2027-01-12', tasks: [
    ...tasks,
    { id: 'c', name: '이전', start: '2026-12-28', end: '2027-01-05' },
    { id: 'd', name: '이후', start: '2027-01-13', end: '2027-01-14' },
  ] }));
  try {
    assert.match(f.axis(), /2027년 1월 6일 ~ 2027년 1월 12일/);
    const [first, second] = [f.bar('설계'), f.bar('개발')];
    assert.deepEqual([first.dataset.cutStart, first.dataset.cutEnd, second.dataset.cutStart, second.dataset.cutEnd], ['true', undefined, undefined, 'true']);
    // Half of five days ends inside the third one, the first of three that show.
    assert.equal(Math.round(parseFloat(first.firstElementChild.style.width)), 17);
    assert.match(f.text('이전'), /표시 기간 이전 작업/);
    assert.match(f.text('이후'), /표시 기간 이후 작업/);
    // Years appear once the dates need them.
    assert.match(f.text('이전'), /2026년 12월 28일 ~ 2027년 1월 5일/);
    // A reversed or malformed period falls back to the tasks.
    await f.render(chart({ rangeStart: '2027-02-01', rangeEnd: '2027-01-01' }));
    assert.match(f.axis(), /2027년 1월 4일 ~ 2027년 1월 17일/);
    await f.render(chart({ rangeStart: 'soon' }));
    assert.match(f.axis(), /2027년 1월 4일 ~ 2027년 1월 17일/);
  } finally { await f.dispose(); }
});

test('one mistyped year stays within three years around today', async () => {
  for (const wrong of [{ start: '1027-01-01', end: '1027-01-02' }, { start: '9027-01-01', end: '9027-01-02' }]) {
    const f = await fixture(chart({ scale: 'week', tasks: [...tasks, { id: 'x', name: '오타', ...wrong }] }));
    try {
      assert.ok(f.bar('설계'), 'the other tasks stay in view');
      assert.equal(f.bar('오타'), null);
      assert.ok(f.all('.idsGanttChart-tick').length <= 158);
    } finally { await f.dispose(); }
  }
});

test('selection works controlled and uncontrolled with the pointer and keys', async () => {
  const seen = [];
  const f = await fixture(chart({ selectionMode: 'single', defaultSelectedTaskId: 'b', onSelectedTaskIdChange: id => seen.push(id) }));
  const selected = () => f.rows().filter(row => row.getAttribute('aria-selected') === 'true').map(row => row.dataset.selected && row.textContent.slice(0, 2));
  try {
    assert.deepEqual(selected(), ['개발']);
    assert.deepEqual(f.rows().map(row => row.tabIndex), [-1, 0], 'Tab enters at the selected task');
    await f.click(f.row('설계'));
    assert.deepEqual(selected(), ['설계']);
    await act(async () => f.row('설계').focus());
    await f.key('Enter');
    assert.deepEqual(selected(), []);
    await f.key('ArrowDown');
    await f.key(' ');
    await f.key(' ', { repeat: true });
    assert.deepEqual(selected(), ['개발']);
    assert.deepEqual(seen, ['a', null, 'b']);
    await f.render(chart({ selectionMode: 'single', selectedTaskId: null, onSelectedTaskIdChange: id => seen.push(id) }));
    await f.click(f.row('설계'));
    assert.deepEqual(selected(), [], 'the app decides');
    assert.equal(seen.at(-1), 'a');
  } finally { await f.dispose(); }
});

test('one row is in the tab order, keys move it and focus survives removed tasks', async () => {
  const visits = [];
  const props = { onFocus: () => visits.push('in'), onBlur: () => visits.push('out') };
  const more = [...tasks, { id: 'c', name: '검수', start: '2027-01-15', end: '2027-01-17' }];
  const f = await fixture(chart({ tasks: more, ...props }));
  const focused = () => f.rows().indexOf(document.activeElement);
  try {
    await act(async () => f.rows()[0].focus());
    for (const [key, at] of [['ArrowUp', 0], ['ArrowDown', 1], ['End', 2], ['ArrowDown', 2], ['Home', 0], ['End', 2]]) {
      await f.key(key);
      assert.equal(focused(), at, key);
      assert.deepEqual(f.rows().map(row => row.tabIndex), f.rows().map((_, index) => (index === at ? 0 : -1)));
    }
    await f.key('Home', { ctrlKey: true });
    assert.equal(focused(), 2, 'shortcuts of the browser stay free');
    // Reordering keeps the task, removing it moves to the row in its place.
    await f.render(chart({ tasks: [more[2], more[0], more[1]], ...props }));
    assert.equal(focused(), 0);
    await f.render(chart({ tasks: [more[0], more[1]], ...props }));
    assert.equal(focused(), 0);
    await f.render(chart({ tasks: [], ...props }));
    assert.equal(document.activeElement, f.container.firstElementChild);
    assert.deepEqual(visits, ['in']);
  } finally { await f.dispose(); }
});

test('the scale, today and toolbar follow their props', async () => {
  const scales = [];
  const f = await fixture(chart({ onScaleChange: scale => scales.push(scale) }));
  const button = name => f.all('button').find(node => node.textContent === name);
  try {
    assert.equal(f.all('.idsGanttChart-tick').length, 14);
    await f.click(button('주'));
    assert.deepEqual(scales, ['week']);
    assert.equal(f.all('.idsGanttChart-tick').length, 8, 'eight weeks at least');
    assert.ok(button('오늘'));
    await f.render(chart({ today: null }));
    assert.equal(button('오늘'), undefined);
    assert.equal(f.all('.idsGanttChart-todayLine').length, 0);
    await f.render(chart({ today: '2028-01-01', showToolbar: false }));
    assert.equal(f.all('button, .idsGanttChart-todayLine').length, 0);
  } finally { await f.dispose(); }
});

test('an empty chart keeps its name and shows the given message', async () => {
  const f = await fixture(chart({ tasks: [] }));
  try {
    const empty = f.container.querySelector('[role="group"]');
    assert.equal(empty.getAttribute('aria-label'), '일정');
    assert.equal(empty.textContent, '등록된 작업이 없습니다.');
    assert.equal(f.all('button, [role="grid"]').length, 0);
    await f.render(chart({ tasks: [], emptyMessage: '작업을 추가하세요.' }));
    assert.equal(f.container.textContent, '작업을 추가하세요.');
  } finally { await f.dispose(); }
});

test('messages, class names, ref and data attributes reach their elements', async () => {
  const ref = React.createRef();
  const f = await fixture(h(LocaleProvider, { locale: 'en', messages: { ganttChart: { today: 'Now' } } },
    chart({ ref, id: 'plan', className: 'app', 'data-testid': 'x', classNames: { row: 'r', name: 'n', bar: 'b' }, selectionMode: 'single', selectedTaskId: 'a' })));
  try {
    assert.equal(ref.current, f.container.firstElementChild);
    assert.equal(ref.current.className, 'idsGanttChart-root app');
    assert.deepEqual([ref.current.id, ref.current.dataset.testid], ['plan', 'x']);
    assert.equal(f.axis(), 'Schedule, Jan 4, 2027 – Jan 17, 2027, Now Jan 6, 2027');
    assert.match(f.text('개발'), /Jan 11 – Jan 17Depends on: 설계/);
    for (const name of ['r', 'n', 'b']) assert.equal(f.all(`.${name}`).length, 2);
    assert.equal(f.container.querySelector('.r[aria-selected="true"]').dataset.selected, 'true');
    assert.ok(f.container.querySelector('.r[aria-selected="false"]:not([data-selected])'));
  } finally { await f.dispose(); }
});

test('server markup hydrates without the day of the server', async () => {
  const element = h(GanttChart, { label: '일정', tasks });
  const markup = renderToString(element);
  assert.ok(!markup.includes('오늘'));
  const container = document.createElement('div');
  container.innerHTML = markup;
  document.body.append(container);
  const errors = [], log = console.error;
  console.error = (...entries) => errors.push(entries.join(' '));
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, element); });
    assert.deepEqual(errors, []);
  } finally {
    console.error = log;
    await act(async () => root.unmount());
    container.remove();
  }
});

const tree = [
  { id: 'p', name: '상위', start: '2020-01-01', end: '2020-01-02', progress: 99 },
  { id: 'q', name: '중간', parentId: 'p' },
  { id: 'x', name: '별도', start: '2027-01-04', end: '2027-01-05' },
  { id: 'a', name: '첫째', parentId: 'q', start: '2027-01-04', end: '2027-01-06', progress: 100 },
  { id: 'b', name: '둘째', parentId: 'q', start: '2027-01-07', end: '2027-01-15', progress: 0, dependsOn: ['a'] },
];

test('children stand under their parent, which sums up their dates and progress', async () => {
  const f = await fixture(chart({ tasks: tree }));
  const names = () => f.all('.idsGanttChart-title').map(node => node.textContent);
  try {
    assert.ok(f.container.querySelector('[role="treegrid"]'));
    assert.deepEqual(names(), ['상위', '중간', '첫째', '둘째', '별도']);
    assert.deepEqual(f.rows().map(row => [row.getAttribute('aria-level'), row.getAttribute('aria-expanded')]), [['1', 'true'], ['2', 'true'], ['3', null], ['3', null], ['1', null]]);
    // 3 of 12 days are done. The dates written on the parent do not count.
    assert.match(f.text('상위'), /1월 4일 ~ 1월 15일, 진행률 25%/);
    assert.deepEqual([f.bar('상위').dataset.summary, f.bar('첫째').dataset.summary], ['true', undefined]);
  } finally { await f.dispose(); }
});

test('parents close with the button, the arrow keys and the toolbar without losing the focus', async () => {
  const seen = [];
  const f = await fixture(chart({ tasks: tree, onCollapsedChange: ids => seen.push(ids) }));
  const names = () => f.all('.idsGanttChart-title').map(node => node.textContent);
  const button = name => f.all('button').find(node => node.textContent === name || node.getAttribute('aria-label') === name);
  try {
    await act(async () => f.row('둘째').focus());
    await f.click(button('중간 접기'));
    assert.deepEqual(names(), ['상위', '중간', '별도']);
    assert.equal(document.activeElement, f.row('중간'));
    await f.key('ArrowRight');
    assert.equal(names().length, 5);
    await f.key('ArrowLeft');
    assert.deepEqual(seen, [['q'], [], ['q']]);
    await f.key('End');
    await f.key('ArrowLeft');
    assert.equal(seen.length, 3, 'a task without children scrolls instead');
    await f.click(button('모두 접기'));
    assert.deepEqual(names(), ['상위', '별도']);
    await f.click(button('모두 펼치기'));
    assert.equal(names().length, 5);
    // The app closes the parent of the focused task.
    await act(async () => f.row('첫째').focus());
    await f.render(chart({ tasks: tree, collapsed: ['p'] }));
    assert.equal(document.activeElement, f.row('상위'));
    await f.click(button('상위 펼치기'));
    assert.deepEqual(names(), ['상위', '별도'], 'the app decides');
  } finally { await f.dispose(); }
});

test('parents that are missing or wait for each other leave their tasks at the top', async () => {
  const f = await fixture(chart({ tasks: [
    { id: 'a', name: '첫째', parentId: 'b' }, { id: 'b', name: '둘째', parentId: 'a' }, { id: 'c', name: '셋째', parentId: 'gone' }, { id: 'd', name: '넷째', parentId: 'd' },
  ] }));
  try {
    assert.equal(f.rows().length, 4);
    assert.ok(f.rows().filter(row => row.getAttribute('aria-level') === '1' || !row.hasAttribute('aria-level')).length >= 3);
  } finally { await f.dispose(); }
});

test('statuses, milestones and the baseline are written out and not left to color', async () => {
  const f = await fixture(chart({ tasks: [
    { id: 'a', name: '설계', start: '2027-01-04', end: '2027-01-08', status: 'delayed', baselineStart: '2027-01-04', baselineEnd: '2027-01-06' },
    { id: 'b', name: '개발', start: '2027-01-11', end: '2027-01-12', status: 'onHold', baselineStart: '2027-01-08', baselineEnd: '2027-01-04' },
    { id: 'm', name: '공개', start: '2027-01-15', end: '2027-01-15', milestone: true, status: 'done' },
    { id: 'n', name: '모름', start: '2027-01-15', end: '2027-01-15', status: 'other' },
  ], showBaseline: true }));
  try {
    assert.match(f.text('설계'), /지연, 1월 4일 ~ 1월 8일기준보다 2일 늦게 종료/);
    assert.match(f.text('개발'), /보류/);
    assert.match(f.text('공개'), /완료, 1월 15일마일스톤/);
    assert.equal(f.bar('공개').dataset.milestone, 'true');
    for (const name of ['설계', '개발', '공개']) assert.ok(f.row(name).querySelector('.idsGanttChart-statusIcon'), name);
    assert.equal(f.row('모름').querySelector('.idsGanttChart-statusIcon'), null);
    assert.equal(f.all('.idsGanttChart-baseline').length, 1, 'a reversed baseline is left out');
    await f.render(chart({ tasks: [{ ...tasks[0], baselineStart: '2027-01-04', baselineEnd: '2027-01-06' }], showBaseline: false }));
    assert.equal(f.all('.idsGanttChart-baseline').length, 0);
    assert.doesNotMatch(f.text('설계'), /기준/);
  } finally { await f.dispose(); }
});

test('the baseline stays out of the chart until it is turned on', async () => {
  const props = { rangeEnd: '2027-01-17', tasks: [{ ...tasks[0], baselineStart: '2026-12-21', baselineEnd: '2027-01-06' }] };
  const f = await fixture(chart(props));
  const details = async () => {
    await act(async () => f.rows()[0].focus());
    const text = document.querySelector('[role="tooltip"]').textContent;
    await act(async () => f.rows()[0].blur());
    return text;
  };
  try {
    assert.equal(f.all('.idsGanttChart-baseline').length, 0);
    assert.doesNotMatch(f.text('설계'), /기준/);
    assert.match(f.axis(), /^일정, 2027년 1월 4일 ~/, 'a hidden baseline does not widen the period');
    assert.doesNotMatch(await details(), /기준/);
    assert.match(f.text('설계'), /설계1월 4일 ~ 1월 8일/, 'a hidden baseline of another year does not add the year');
    await f.render(chart({ ...props, showBaseline: true }));
    assert.equal(f.all('.idsGanttChart-baseline').length, 1);
    assert.match(f.text('설계'), /2027년 1월 4일 ~ 2027년 1월 8일[\s\S]*기준보다 2일 늦게 종료/);
    assert.match(f.axis(), /^일정, 2026년 12월 21일 ~/);
    assert.match(await details(), /기준 일정: [\s\S]+기준보다 2일 늦게 종료/);
  } finally { await f.dispose(); }
});

test('issues stand on their row and the toolbar moves to the next one, also inside a closed parent', async () => {
  const plan = [
    { id: 'p', name: '상위' },
    { id: 'a', name: '첫째', parentId: 'p', start: '2027-01-11', end: '2027-01-15', assignee: '김서윤' },
    { id: 'b', name: '둘째', parentId: 'p', start: '2027-01-13', end: '2027-01-21', dependsOn: ['a'], assignee: '김서윤' },
  ];
  const f = await fixture(chart({ tasks: plan, showIssues: true, defaultCollapsed: ['p'] }));
  const next = () => f.all('button').find(node => /확인할 작업/.test(node.textContent));
  try {
    assert.equal(next().textContent, '확인할 작업 1건');
    assert.match(f.text('상위'), /하위 작업 1건 확인 필요/);
    await f.click(next());
    assert.equal(document.activeElement, f.row('둘째'));
    assert.match(f.text('둘째'), /선행 작업이 끝나기 전에 시작\(3일 빠름\): 첫째/);
    assert.doesNotMatch(f.text('둘째'), /담당자 기간 겹침/, 'the early start already says it');
    await f.render(chart({ tasks: plan, showIssues: ['assigneeOverlap'] }));
    assert.match(f.text('둘째'), /담당자 기간 겹침: 첫째/);
    await f.render(chart({ tasks: plan }));
    assert.equal(next(), undefined);
    assert.doesNotMatch(f.text('둘째'), /끝나기 전/);
  } finally { await f.dispose(); }
});

test('the critical path marks its tasks and their parents', async () => {
  const f = await fixture(chart({ tasks: tree, showCriticalPath: true }));
  try {
    assert.deepEqual(f.rows().filter(row => row.querySelector('.idsGanttChart-bar').dataset.critical).map(row => row.querySelector('.idsGanttChart-title').textContent), ['상위', '중간', '첫째', '둘째']);
    assert.match(f.text('첫째'), /핵심 경로/);
  } finally { await f.dispose(); }
});

test('holidays, weekdays and every scale label the axis', async () => {
  const props = { showWeekdays: true, calendar: { holidays: [{ date: '2027-01-06', name: '창립일' }] } };
  const f = await fixture(chart(props));
  const ticks = () => f.all('.idsGanttChart-tick').map(node => node.textContent);
  try {
    assert.deepEqual(ticks().slice(0, 3), ['4월', '5화', '6수']);
    const day = f.all('.idsGanttChart-tick')[2];
    assert.equal(day.dataset.holiday, 'true');
    await f.render(chart({ ...props, scale: 'month' }));
    assert.deepEqual(ticks(), ['1월', '2월', '3월', '4월', '5월', '6월'], 'half a year at least');
    assert.match(f.axis(), /2027년 1월 1일/);
    await f.render(chart({ ...props, scale: 'quarter' }));
    assert.equal(ticks()[0], '1분기');
    await f.render(chart({ ...props, scale: 'fit' }));
    assert.match(f.axis(), /2027년 1월 4일 ~ 2027년 1월 17일/);
    // The oldest and the newest years do not stop the axis.
    for (const [start, end] of [['0000-01-01', '0000-01-03'], ['0099-02-01', '0099-02-10'], ['9999-12-25', '9999-12-31']]) {
      await f.render(chart({ today: null, scale: 'month', tasks: [{ id: 'a', name: '설계', start, end }] }));
      assert.ok(f.bar('설계'), start);
      assert.ok(ticks().length < 40);
    }
  } finally { await f.dispose(); }
});

test('only editable tasks without children offer the editor', async () => {
  const opened = [];
  const editable = { editable: true, onTaskEdit: task => opened.push(task.id) };
  const f = await fixture(chart({ tasks: tree.map(task => (task.id === 'b' ? { ...task, readOnly: true } : task)), ...editable }));
  try {
    assert.deepEqual(f.all('.idsGanttChart-edit').map(node => node.getAttribute('aria-label')), ['첫째 일정 수정', '별도 일정 수정']);
    assert.equal(f.all('.idsGanttChart-handles').length, 2);
    for (const name of ['상위', '둘째', '첫째']) {
      await act(async () => f.row(name).focus());
      await f.key('F2');
    }
    assert.deepEqual(opened, ['a']);
    await f.click(f.all('.idsGanttChart-edit')[1]);
    assert.deepEqual(opened, ['a', 'x']);
    assert.ok(f.container.querySelector('[role="status"]'));
    await f.render(chart({ tasks: tree }));
    assert.equal(f.all('.idsGanttChart-edit, .idsGanttChart-handles, [role="status"]').length, 0);
  } finally { await f.dispose(); }
});

test('the handle beside the names works with the window of its document', async () => {
  const widths = [];
  const f = await fixture(chart({ defaultNameWidth: 200, onNameWidthChange: width => widths.push(width) }));
  try {
    await act(async () => f.container.querySelector('[role="separator"]').focus());
    await f.key('ArrowRight');
    assert.equal(f.container.querySelector('[role="separator"]').getAttribute('aria-label'), '작업 이름 칸 너비');
    assert.ok(widths.every(Number.isFinite));
  } finally { await f.dispose(); }
});

test('focus shows the details of a task and Escape hides them', async () => {
  const f = await fixture(chart({ tasks: [{ ...tasks[0], assignee: '김서윤' }, tasks[1]], calendar: { holidays: [{ date: '2027-01-05', name: '창립일' }] } }));
  const tip = () => f.container.querySelector('[role="tooltip"]')?.textContent.replaceAll('\u00a0', ' ');
  const match = dom.window.Element.prototype.matches;
  // jsdom knows no :focus-visible.
  dom.window.Element.prototype.matches = function (selector) { return selector === ':focus-visible' ? this === document.activeElement : match.call(this, selector); };
  try {
    await act(async () => f.row('설계').focus());
    assert.equal(tip(), '설계1월 4일 ~ 1월 8일, 영업일 4일휴일: 1월 5일 창립일진행률 50%담당자: 김서윤후속 작업: 개발');
    await f.key('Escape');
    assert.equal(tip(), undefined);
    await f.key('ArrowDown');
    assert.match(tip(), /^개발.*선행 작업: 설계$/);
    await f.render(chart({ tooltip: false }));
    assert.equal(tip(), undefined);
  } finally { dom.window.Element.prototype.matches = match; await f.dispose(); }
});
