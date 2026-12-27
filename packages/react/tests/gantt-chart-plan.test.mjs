import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addGanttChartWorkdays as add, countGanttChartWorkdays as count, findGanttChartCriticalPath as critical, findGanttChartIssues as issues,
} from '../dist/index.js';

// The calculations without a chart. How rows and bars show them is checked in gantt-chart.test.mjs.
const task = (id, start, end, more) => ({ id, name: id, start, end, ...more });
const january = day => `2027-01-${String(day).padStart(2, '0')}`;
const types = (tasks, options) => issues(tasks, options).map(({ type, taskId, relatedTaskIds, days }) => [type, taskId, relatedTaskIds.join(), ...(days ? [days] : [])]);

test('working days leave out weekends, holidays and other days of rest', () => {
  assert.equal(count('2027-01-04', '2027-01-08'), 5);
  assert.equal(count('2027-01-08', '2027-01-11'), 2, 'both ends count');
  assert.equal(count('2027-01-09', '2027-01-10'), 0);
  assert.equal(count('2027-01-08', '2027-01-04'), 0);
  const calendar = { holidays: [{ date: '2027-01-06' }, { date: '2027-01-06', name: '중복' }, { date: '2027-01-09' }, { date: 'soon' }] };
  assert.equal(count('2027-01-04', '2027-01-10', calendar), 4);
  assert.equal(count('2027-01-04', '2027-01-10', { workingDays: [0, 6] }), 2);
  assert.equal(count('2027-01-04', '2027-01-10', { workingDays: [] }), 5, 'a week without work falls back');
  assert.equal(add('2027-01-04', 2, calendar), '2027-01-07');
  assert.equal(add('2027-01-11', -1), '2027-01-08');
  assert.equal(add('2027-01-09', 0), '2027-01-11');
  assert.equal(add('2027-01-08', 0), '2027-01-08');
});

test('dates outside the four-digit years and wrong input return null', () => {
  // Date.UTC reads the years 0 to 99 as 1900 to 1999.
  assert.equal(add('0099-12-31', 1), '0100-01-01');
  assert.equal(add('0099-02-01', 1), '0099-02-02');
  assert.equal(count('0099-02-01', '0099-02-07'), 5);
  assert.equal(add('0000-01-01', -1), null);
  assert.equal(add('9999-12-31', 1), null);
  assert.equal(add('9999-12-31', 0, { workingDays: [1] }), null);
  assert.equal(add('9999-12-30', 1), '9999-12-31');
  assert.equal(count('9999-12-27', '9999-12-31'), 5);
  for (const [date, days] of [['2027-02-30', 1], ['', 1], ['2027-01-04', 1.5], ['2027-01-04', Number.NaN], ['2027-01-04', Infinity]])
    assert.equal(add(date, days), null, `${date} ${days}`);
  assert.equal(count('2027-13-01', '2027-01-04'), null);
});

test('a task may start the day after its predecessor and not on the last day', () => {
  const plan = (start, more) => [task('a', january(11), january(15)), task('b', january(start), january(25), { dependsOn: ['a'], ...more })];
  assert.deepEqual(types(plan(16)), []);
  assert.deepEqual(types(plan(18)), []);
  assert.deepEqual(types(plan(15)), [['dateConflict', 'b', 'a', 1]]);
  // The example that started this: the end on the 15th, the next start on the 13th.
  assert.deepEqual(types(plan(13)), [['dateConflict', 'b', 'a', 3]]);
  assert.deepEqual(types(plan(13, { status: 'done' })), [], 'finished work is not planned again');
  assert.deepEqual(types(plan(13), { types: ['assigneeOverlap'] }), []);
  // A milestone takes no time, so work may end or begin on its day.
  const gate = [task('a', january(11), january(15)), { id: 'm', name: 'm', end: january(15), milestone: true, dependsOn: ['a'] }, task('b', january(15), january(20), { dependsOn: ['m'] })];
  assert.deepEqual(types(gate), []);
  assert.deepEqual(types([task('a', january(4), january(8)), task('c', january(4), january(12)), task('b', january(8), january(20), { dependsOn: ['a', 'c'] })]),
    [['dateConflict', 'b', 'a,c', 5]], 'the largest distance of several');
});

test('parallel work, unknown progress and missing dates raise no issue', () => {
  assert.deepEqual(types([task('a', january(4), january(15)), task('b', january(4), january(15)), task('c', january(8), january(12), { assignee: '김서윤' })]), []);
  assert.deepEqual(types([task('a', january(4), january(8)), task('b', january(11), january(15), { dependsOn: ['a'] })], { today: january(13) }), [],
    'a predecessor that says nothing about its progress');
  assert.deepEqual(types([{ id: 'a', name: 'a', progress: 0 }, task('b', january(11), january(15), { dependsOn: ['a', 'gone', 'b'] })]), []);
});

test('an unfinished predecessor is reported once its successor began or should have begun', () => {
  const plan = (a, b) => [task('a', january(4), january(8), a), task('b', january(11), january(15), { dependsOn: ['a'], ...b })];
  const found = [['predecessorIncomplete', 'b', 'a']];
  assert.deepEqual(types(plan({ progress: 90 }, { progress: 10 })), found);
  assert.deepEqual(types(plan({ status: 'delayed' }, { status: 'done' })), found);
  assert.deepEqual(types(plan({ progress: 90 }), { today: january(10) }), []);
  assert.deepEqual(types(plan({ progress: 90 }), { today: january(11) }), found);
  assert.deepEqual(types(plan({ progress: 90 }, { status: 'onHold' }), { today: january(11) }), [], 'paused work does not begin');
  assert.deepEqual(types(plan({ progress: 100 }, { progress: 10 }), { today: january(11) }), []);
  assert.deepEqual(types(plan({ status: 'done', progress: 90 }, { progress: 10 })), []);
});

test('one assignee is reported only for work on the same working day', () => {
  const plan = (a, b, options) => types([task('a', ...a), task('b', ...b)], options);
  const kim = { assignee: '김서윤' };
  assert.deepEqual(plan([january(4), january(8), kim], [january(8), january(12), { assignee: ' 김서윤 ' }]), [['assigneeOverlap', 'b', 'a']]);
  assert.deepEqual(plan([january(4), january(8), kim], [january(9), january(12), kim]), []);
  assert.deepEqual(plan([january(4), january(10), kim], [january(9), january(15), kim]), [], 'only the weekend is shared');
  assert.deepEqual(plan([january(4), january(8), kim], [january(8), january(12), kim], { calendar: { holidays: [{ date: january(8) }] } }), []);
  for (const other of [{ ...kim, status: 'done' }, { ...kim, status: 'onHold' }, { ...kim, progress: 100 }, { ...kim, milestone: true }, { assignee: '이도현' }, { assignee: '' }])
    assert.deepEqual(plan([january(4), january(8), kim], [january(8), january(8), other]), [], JSON.stringify(other));
  // A parent only sums up its children.
  assert.deepEqual(types([{ id: 'p', name: 'p', ...kim }, task('a', january(4), january(8), { parentId: 'p', ...kim })]), []);
});

test('tasks that wait for each other are reported instead of their dates', () => {
  const plan = [
    task('a', january(4), january(8), { dependsOn: ['c'] }), task('b', january(4), january(8), { dependsOn: ['a'] }),
    task('c', january(4), january(8), { dependsOn: ['b'] }), task('d', january(11), january(12), { dependsOn: ['c'] }),
  ];
  assert.deepEqual(types(plan), [['dependencyCycle', 'a', 'c'], ['dependencyCycle', 'b', 'a'], ['dependencyCycle', 'c', 'b']]);
  assert.deepEqual(critical(plan), { taskIds: ['d'], skippedTaskIds: ['a', 'b', 'c'] });
  // A child cannot wait for its own parent.
  assert.deepEqual(types([{ id: 'p', name: 'p' }, task('a', january(4), january(8), { parentId: 'p', dependsOn: ['p'] })]).map(([type, id]) => [type, id]),
    [['dependencyCycle', 'p'], ['dependencyCycle', 'a']]);
  // A chain of many thousands ends without filling the stack.
  const long = Array.from({ length: 20_000 }, (_, at) => task(`t${at}`, january(4), january(4), { dependsOn: [`t${at ? at - 1 : 19_999}`] }));
  assert.equal(issues(long, { types: ['dependencyCycle'] }).length, 20_000);
});

test('the critical path has no working day to spare before the last end', () => {
  const plan = [
    task('a', january(4), january(8)),
    task('b', january(11), january(15), { dependsOn: ['a'] }),
    task('side', january(11), january(13), { dependsOn: ['a'] }),
    task('c', january(18), january(22), { dependsOn: ['b', 'side'] }),
    { id: 'm', name: 'm', end: january(25), milestone: true, dependsOn: ['c'] },
    { id: 'open', name: 'open', start: january(4) },
  ];
  // Weekends are no reserve. The milestone opens the Monday after the work.
  assert.deepEqual(critical(plan), { taskIds: ['a', 'b', 'c', 'm'], skippedTaskIds: ['open'] });
  assert.deepEqual(critical(plan, { calendar: { workingDays: [0, 1, 2, 3, 4, 5, 6] } }).taskIds, ['m']);
  assert.deepEqual(critical(plan, { calendar: { holidays: [{ date: january(14) }, { date: january(15) }] } }).taskIds, ['a', 'b', 'side', 'c', 'm']);
  // Work that ends on the day of its milestone is part of the path too.
  assert.deepEqual(critical([task('a', january(4), january(8)), { id: 'm', name: 'm', end: january(8), milestone: true, dependsOn: ['a'] }, { id: 'n', name: 'n', end: january(8), milestone: true, dependsOn: ['m'] }]).taskIds, ['a', 'm', 'n']);
  assert.deepEqual(critical([]), { taskIds: [], skippedTaskIds: [] });
});

test('links of a parent stand for its children on the critical path', () => {
  const plan = [
    { id: 'p', name: 'p' },
    task('a', january(4), january(8), { parentId: 'p' }), task('b', january(4), january(6), { parentId: 'p' }),
    task('c', january(11), january(12), { dependsOn: ['p'] }),
  ];
  assert.deepEqual(critical(plan).taskIds, ['a', 'c'], 'the parent itself is not in the result');
  assert.deepEqual(types(plan.map(item => (item.id === 'c' ? { ...item, start: january(8) } : item))), [['dateConflict', 'c', 'p', 1]]);
});
