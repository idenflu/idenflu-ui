import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// What a drag says and marks, straight from the source. Where it is drawn is checked in tests/gantt-chart-editing.spec.js.
const src = resolve(dirname(fileURLToPath(import.meta.url)), '../src/components');
const bundle = await build({
  stdin: {
    contents: `export { taskText } from './gantt-chart/gantt-text'; export { dateFormats, parseDay } from './gantt-chart/gantt-dates';
      export { guideDays } from './gantt-chart/GanttGuides'; export { workCalendar } from './gantt-chart/gantt-calendar';
      export { koMessages, enMessages } from './locale/gantt-chart-messages';`,
    resolveDir: src, loader: 'ts',
  },
  bundle: true, write: false, format: 'cjs', platform: 'node', packages: 'external', jsx: 'automatic',
});
const module = { exports: {} };
const { createRequire } = await import('node:module');
new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(module, module.exports, createRequire(import.meta.url));
const { dateFormats, enMessages, guideDays, koMessages, parseDay, taskText, workCalendar } = module.exports;

const textsOf = (locale, messages, short = true) => taskText(messages, dateFormats(locale), workCalendar(undefined), short);
const ko = textsOf('ko', koMessages), en = textsOf('en', enMessages);
const values = (start, end) => ({ start: start && parseDay(start), end: end && parseDay(end), progress: 0 });
const said = change => change && [change.label, change.before, change.after, change.shift].map(text => text?.replaceAll('\u00a0', ' ') ?? null);

test('a dragged date is told with its old value and the calendar days between them', () => {
  const from = values('2027-01-07', '2027-01-11');
  assert.deepEqual(said(ko.change(from, values('2027-01-07', '2027-01-12'), 'end')), ['종료일', '1월 11일', '1월 12일', '+1일']);
  assert.deepEqual(said(ko.change(from, values('2027-01-05', '2027-01-11'), 'start')), ['시작일', '1월 7일', '1월 5일', '-2일']);
  // Weekends count, unlike in working days.
  assert.deepEqual(said(ko.change(from, values('2027-01-14', '2027-01-18'), 'move')), [null, '1월 7일 ~ 1월 11일', '1월 14일 ~ 1월 18일', '+7일']);
  assert.deepEqual(said(en.change(from, values('2027-01-07', '2027-01-10'), 'end')), ['End date', 'Jan 11', 'Jan 10', '-1 day']);
  assert.deepEqual(said(en.change(from, values('2027-01-07', '2027-01-13'), 'end')), ['End date', 'Jan 11', 'Jan 13', '+2 days']);
  // Back where it began.
  assert.deepEqual(said(ko.change(from, from, 'end')), ['종료일', null, '1월 11일', null]);
  assert.equal(ko.change(from, { ...from, progress: 40 }, 'progress'), null);
});

test('one day, one known date and a new year are written without a gap', () => {
  const day = values('2027-01-07', '2027-01-07');
  assert.deepEqual(said(ko.change(day, values('2027-01-08', '2027-01-08'), 'move')), [null, '1월 7일', '1월 8일', '+1일']);
  const open = values('2027-01-07', null);
  assert.deepEqual(said(ko.change(open, values('2027-01-09', null), 'move')), ['시작일', '1월 7일', '1월 9일', '+2일']);
  assert.deepEqual(said(ko.change(open, values('2027-01-07', '2027-01-09'), 'end')), ['종료일', '미정', '1월 9일', null]);
  assert.deepEqual(said(ko.change(values(null, '2027-01-09'), values(null, '2027-01-08'), 'move')), ['종료일', '1월 9일', '1월 8일', '-1일']);
  assert.deepEqual(said(ko.change(values('2027-12-01', '2027-12-31'), values('2027-12-01', '2028-01-01'), 'end')), ['종료일', '2027년 12월 31일', '2028년 1월 1일', '+1일']);
});

test('brief dates leave out a month only while all of them share it', () => {
  const from = values('2027-01-07', '2027-01-30');
  assert.deepEqual(said(ko.change(from, values('2027-01-07', '2027-01-31'), 'end', true)), [null, '30일', '31일', '+1일']);
  assert.deepEqual(said(ko.change(from, values('2027-01-07', '2027-02-01'), 'end', true)), ['종료일', '1월 30일', '2월 1일', '+2일']);
  assert.deepEqual(said(ko.change(values('2027-01-07', null), from, 'end', true)), ['종료일', '미정', '30일', null]);
  assert.deepEqual(said(ko.change(from, values('2027-01-08', '2027-01-31'), 'move', true)), [null, '7일 ~ 30일', '8일 ~ 31일', '+1일']);
});

test('guides stand at the ends that move and leave out progress and days outside the axis', () => {
  const range = { start: parseDay('2027-01-04'), end: parseDay('2027-01-17') };
  const marks = (part, start, end, milestone = false) => guideDays({ key: 'a', part, values: values(start, end) }, milestone, range)
    .map(({ day, ...edges }) => [day - range.start, ...Object.keys(edges).filter(edge => edges[edge])]);
  assert.deepEqual(marks('move', '2027-01-05', '2027-01-08'), [[1, 'start'], [4, 'end']]);
  assert.deepEqual(marks('move', '2027-01-05', '2027-01-05'), [[1, 'start', 'end']]);
  assert.deepEqual(marks('move', '2027-01-05', '2027-01-05', true), [[1, 'center']]);
  assert.deepEqual(marks('start', '2027-01-05', '2027-01-08'), [[1, 'start']]);
  assert.deepEqual(marks('end', '2027-01-05', '2027-01-05'), [[1, 'end']]);
  assert.deepEqual(marks('move', '2027-01-05', null), [[1, 'start']]);
  assert.deepEqual(marks('move', '2026-12-30', '2027-01-05'), [[1, 'end']]);
  assert.deepEqual(marks('progress', '2027-01-05', '2027-01-08'), []);
});
