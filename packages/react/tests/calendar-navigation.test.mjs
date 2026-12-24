import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// jsdom hides [popover] without implementing showPopover, so show popups as browsers without the Popover API do.
const dom = new JSDOM('<!doctype html><html><head><style>[popover]{display:block}</style></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 660, width: 560, height: 38, x: 100, y: 100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
async function click(element) { assert.ok(element, 'expected a control'); await act(async () => element.click()); }
async function key(element, value, options = {}) { assert.ok(element); await act(async () => element.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...options }))); }
const trigger = container => container.querySelector('.idsField-action');
const popupOf = container => container.querySelector('.idsField-pickerPopup');
const heading = popup => popup.querySelector('.idsDatePicker-header strong').textContent;
const titles = popup => [...popup.querySelectorAll('.idsDatePicker-titleButton')];
const yearButton = popup => titles(popup).find(button => /연도 선택|choose year/.test(button.getAttribute('aria-label')));
const monthButton = popup => titles(popup).find(button => /월 선택|choose month/.test(button.getAttribute('aria-label')));
const arrows = popup => [...popup.querySelectorAll('.idsDatePicker-navigation')];
const arrowState = popup => arrows(popup).map(button => [button.getAttribute('aria-label'), button.disabled]);
const grid = popup => popup.querySelector('[role="grid"]');
const cells = popup => [...popup.querySelectorAll('.idsDatePicker-cell')];
// Month cells are named with their year; year cells by their text.
const cell = (popup, name) => cells(popup).find(element => (element.getAttribute('aria-label') ?? element.textContent) === name);
const enabledCells = popup => cells(popup).filter(element => !element.disabled).map(element => element.textContent);
const day = (container, label) => container.querySelector(`.idsDatePicker-day[aria-label="${label}"]`);
const button = (container, text) => [...container.querySelectorAll('button')].find(element => element.textContent.trim() === text);
const focused = () => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent;
const timeOption = (container, column, time) => [...container.querySelectorAll(`.idsTimePicker-list[aria-label="${column}"] [role="option"]`)].find(option => option.textContent.trim() === time);
const pad = number => String(number).padStart(2, '0');

test('DatePicker reaches 2022-09-21 from November 2026 through the year and month lists and publishes only the day', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DatePicker, { label: '조회일', name: 'day', defaultValue: '2026-11-12', onValueChange: value => changes.push(value) })));
    const input = f.container.querySelector('input[name="day"]');
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    assert.deepEqual(
      titles(popup).map(element => [element.textContent, element.getAttribute('aria-label'), element.getAttribute('aria-expanded')]),
      [['2026년', '2026년, 연도 선택', 'false'], ['11월', '11월, 월 선택', 'false']],
    );
    assert.equal(heading(popup), '2026년 11월');
    assert.deepEqual(arrowState(popup), [['이전 달', false], ['다음 달', false]]);

    await click(yearButton(popup));
    assert.equal(grid(popup).dataset.view, 'year');
    assert.equal(document.getElementById(grid(popup).getAttribute('aria-labelledby')).textContent, '2016년 – 2027년');
    assert.equal(popup.querySelector('.idsDatePicker-weekdays'), null, 'the list replaces the day grid');
    assert.deepEqual(cells(popup).map(element => element.textContent), Array.from({ length: 12 }, (_, index) => `${2016 + index}년`));
    assert.deepEqual([...grid(popup).querySelectorAll('[role="row"]')].map(row => row.querySelectorAll('[role="gridcell"]').length), [3, 3, 3, 3]);
    assert.equal(yearButton(popup).getAttribute('aria-expanded'), 'true');
    assert.equal(cell(popup, '2026년').parentElement.getAttribute('aria-selected'), 'true');
    assert.equal(focused(), '2026년');
    assert.deepEqual(arrowState(popup), [['이전 12년', false], ['다음 12년', false]]);

    await click(cell(popup, '2022년'));
    assert.equal(grid(popup).dataset.view, 'month');
    assert.equal(heading(popup), '2022년');
    assert.deepEqual(titles(popup).map(element => element.textContent), ['2022년', '11월']);
    assert.equal(monthButton(popup).getAttribute('aria-expanded'), 'true');
    assert.deepEqual(arrowState(popup), [['이전 해', false], ['다음 해', false]]);
    assert.equal(focused(), '2022년 11월');
    assert.equal(cell(popup, '2022년 9월').textContent, '9월');

    await click(cell(popup, '2022년 9월'));
    assert.equal(heading(popup), '2022년 9월');
    assert.equal(focused(), '2022년 9월 12일');
    assert.deepEqual(titles(popup).map(element => [element.textContent, element.getAttribute('aria-expanded')]), [['2022년', 'false'], ['9월', 'false']]);
    assert.equal(input.value, '2026-11-12');
    assert.deepEqual(changes, []);

    await click(day(f.container, '2022년 9월 21일'));
    assert.deepEqual(changes, ['2022-09-21']);
    assert.equal(input.value, '2022-09-21');
    assert.equal(popupOf(f.container), null);
  } finally { await f.dispose(); }
});

test('the month button skips the year list within the same year and toggles back to the dates', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '날짜', defaultValue: '2026-11-12', onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    await click(monthButton(popup));
    assert.equal(heading(popup), '2026년');
    assert.deepEqual(cells(popup).map(element => element.textContent), Array.from({ length: 12 }, (_, index) => `${index + 1}월`));
    assert.equal(cell(popup, '2026년 11월').parentElement.getAttribute('aria-selected'), 'true');
    assert.equal(focused(), '2026년 11월');
    await click(monthButton(popup));
    assert.equal(heading(popup), '2026년 11월');
    assert.equal(grid(popup).dataset.view, undefined);
    await click(monthButton(popup));
    await click(cell(popup, '2026년 3월'));
    assert.equal(heading(popup), '2026년 3월');
    assert.equal(focused(), '2026년 3월 12일');
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('limits disable months, years, arrows and today without selectable days and wider limits reopen only that direction', async () => {
  const f = fixture(), changes = [];
  const view = max => h(DatePicker, { label: '범위 제한 날짜', min: '2020-11-01', max, defaultValue: '2020-11-02', onValueChange: value => changes.push(value) });
  try {
    await f.render(view('2020-11-30'));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    const today = button(popup, '오늘');
    assert.deepEqual(arrowState(popup), [['이전 달', true], ['다음 달', true]]);
    assert.equal(today.disabled, true);
    for (const control of [...arrows(popup), today]) await click(control);
    assert.equal(heading(popup), '2020년 11월');
    assert.equal(focused(), '2020년 11월 2일');
    assert.equal(f.container.querySelector('input').value, '2020-11-02');

    await click(monthButton(popup));
    assert.deepEqual(enabledCells(popup), ['11월']);
    assert.deepEqual(arrowState(popup), [['이전 해', true], ['다음 해', true]]);
    await click(yearButton(popup));
    assert.deepEqual(enabledCells(popup), ['2020년']);
    assert.deepEqual(arrowState(popup), [['이전 12년', true], ['다음 12년', true]]);
    await key(document.activeElement, 'Escape');
    assert.equal(heading(popup), '2020년 11월');

    await f.render(view('2021-01-15'));
    assert.deepEqual(arrowState(popup), [['이전 달', true], ['다음 달', false]]);
    await click(arrows(popup)[1]);
    assert.equal(heading(popup), '2020년 12월');
    assert.equal(focused(), '2020년 12월 2일');
    await click(monthButton(popup));
    assert.deepEqual(enabledCells(popup), ['11월', '12월']);
    assert.deepEqual(arrowState(popup), [['이전 해', true], ['다음 해', false]]);
    await click(arrows(popup)[1]);
    assert.equal(heading(popup), '2021년');
    assert.deepEqual(enabledCells(popup), ['1월']);
    assert.equal(focused(), '2021년 1월');
    assert.deepEqual(arrowState(popup), [['이전 해', false], ['다음 해', true]]);
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('today selects the local date when it is within the limits', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '날짜', min: '2000-01-01', max: '2999-12-31', onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    const today = button(popupOf(f.container), '오늘');
    assert.equal(today.disabled, false);
    await click(today);
    const now = new Date();
    assert.deepEqual(changes, [`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`]);
  } finally { await f.dispose(); }
});

test('a shorter month keeps its place and a partly allowed month opens at its first allowed day', async () => {
  const f = fixture();
  try {
    await f.render(h(DatePicker, { label: '날짜', defaultValue: '2024-01-31' }));
    await click(trigger(f.container));
    let popup = popupOf(f.container);
    await click(monthButton(popup));
    await click(cell(popup, '2024년 2월'));
    assert.equal(heading(popup), '2024년 2월');
    assert.equal(focused(), '2024년 2월 29일');
    await click(yearButton(popup));
    await click(cell(popup, '2023년'));
    await click(cell(popup, '2023년 2월'));
    assert.equal(focused(), '2023년 2월 28일');

    await f.render(h(DatePicker, { key: 'bounded', label: '날짜', min: '2026-11-15', defaultValue: '2026-12-01' }));
    await click(trigger(f.container));
    popup = popupOf(f.container);
    await click(monthButton(popup));
    assert.deepEqual(enabledCells(popup), ['11월', '12월']);
    await click(cell(popup, '2026년 11월'));
    assert.equal(heading(popup), '2026년 11월');
    assert.equal(focused(), '2026년 11월 15일');
  } finally { await f.dispose(); }
});

test('keyboard moves through both lists across pages, keeps the date shortcuts and Escape returns to the dates', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '날짜', defaultValue: '2026-11-12', onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    assert.equal(focused(), '2026년 11월 12일');
    await key(document.activeElement, 'PageUp');
    assert.equal(focused(), '2026년 10월 12일');
    await key(document.activeElement, 'PageDown', { shiftKey: true });
    assert.equal(focused(), '2027년 10월 12일');

    await act(async () => yearButton(popup).focus());
    await click(yearButton(popup));
    assert.equal(focused(), '2027년');
    for (const [name, expected] of [['ArrowLeft', '2026년'], ['ArrowUp', '2023년'], ['Home', '2022년'], ['End', '2024년'], ['ArrowDown', '2027년'], ['ArrowRight', '2028년']]) {
      await key(document.activeElement, name);
      assert.equal(focused(), expected, name);
    }
    assert.equal(heading(popup), '2028년 – 2039년');
    await key(document.activeElement, 'PageUp');
    assert.equal(focused(), '2016년');
    assert.equal(heading(popup), '2016년 – 2027년');
    await key(document.activeElement, 'Escape');
    assert.ok(popupOf(f.container), 'Escape leaves the popup open');
    assert.equal(document.activeElement, yearButton(popup));
    assert.equal(heading(popup), '2027년 10월');

    await click(monthButton(popup));
    assert.equal(focused(), '2027년 10월');
    await key(document.activeElement, 'ArrowDown');
    assert.equal(focused(), '2028년 1월');
    assert.equal(heading(popup), '2028년');
    await key(document.activeElement, 'ArrowLeft');
    assert.equal(focused(), '2027년 12월');
    await key(document.activeElement, 'PageDown');
    assert.equal(focused(), '2028년 12월');
    await click(document.activeElement);
    assert.equal(heading(popup), '2028년 12월');
    assert.equal(focused(), '2028년 12월 12일');

    await key(document.activeElement, 'Escape');
    assert.equal(popupOf(f.container), null);
    assert.equal(document.activeElement, trigger(f.container));
    assert.equal(f.container.querySelector('input').value, '2026-11-12');
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('DateRangePicker keeps the start and the end step while browsing months', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DateRangePicker, { label: '기간', defaultValue: ['2026-11-02', null], onValueChange: value => changes.push(value) }));
    const values = () => [...f.container.querySelectorAll('input')].map(input => input.value);
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    const instruction = () => popup.querySelector('.idsDatePicker-instruction').textContent;
    assert.equal(instruction(), '종료일을 선택하세요.');
    await click(yearButton(popup));
    await click(cell(popup, '2027년'));
    await click(cell(popup, '2027년 1월'));
    assert.equal(heading(popup), '2027년 1월');
    assert.equal(instruction(), '종료일을 선택하세요.');
    // The focused day is previewed, while the second input is still empty.
    assert.equal(focused(), '2027년 1월 2일');
    assert.equal(popup.querySelector('.idsDatePicker-rangeSummary').textContent, '2026-11-02 ~ 2027-01-02');
    assert.deepEqual(values(), ['2026-11-02', '']);
    assert.deepEqual(changes, []);
    await click(day(f.container, '2027년 1월 5일'));
    assert.deepEqual(changes, [['2026-11-02', '2027-01-05']]);
    assert.deepEqual(values(), ['2026-11-02', '2027-01-05']);
  } finally { await f.dispose(); }
});

test('DateTimePicker keeps the pending time while browsing and publishes only on confirm', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DateTimePicker, { label: '예약 일시', name: 'at', defaultValue: '2026-11-12T14:30', minuteStep: 15, onValueChange: value => changes.push(value) })));
    const form = f.container.querySelector('form'), input = f.container.querySelector('.idsField-input');
    const popup = () => f.container.querySelector('.idsDateTimePicker-popup');
    await click(trigger(f.container));
    await click(timeOption(f.container, '시', '15'));
    await click(yearButton(popup()));
    await click(cell(popup(), '2022년'));
    await click(cell(popup(), '2022년 9월'));
    assert.equal(heading(popup()), '2022년 9월');
    assert.equal(timeOption(f.container, '시', '15').getAttribute('aria-selected'), 'true');
    await click(day(f.container, '2022년 9월 21일'));
    assert.deepEqual(changes, []);
    assert.equal(input.value, '2026-11-12 14:30');
    assert.equal(new dom.window.FormData(form).get('at'), '2026-11-12T14:30');
    await click(button(popup(), '확인'));
    assert.deepEqual(changes, ['2022-09-21T15:30']);

    await click(trigger(f.container));
    await click(yearButton(popup()));
    await click(cell(popup(), '2020년'));
    await key(document.activeElement, 'Escape');
    assert.ok(popup(), 'Escape leaves the popup open');
    assert.equal(heading(popup()), '2022년 9월');
    await click(monthButton(popup()));
    await click(cell(popup(), '2022년 3월'));
    await click(day(f.container, '2022년 3월 2일'));
    await click(button(popup(), '취소'));
    assert.equal(popup(), null);
    assert.equal(input.value, '2022-09-21 15:30');
    assert.equal(changes.length, 1);
  } finally { await f.dispose(); }
});

test('DateTimeRangePicker keeps the start and the end step while browsing and confirms both values', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DateTimeRangePicker, { label: '예약 기간', defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], minuteStep: 30, onValueChange: value => changes.push(value) }));
    const popup = () => f.container.querySelector('.idsDateTimePicker-popup');
    const step = () => popup().querySelector('.idsDateTimePicker-rangeTab[aria-current="step"]').getAttribute('aria-label');
    await click(trigger(f.container));
    await click(button(popup(), '다음'));
    assert.equal(step(), '종료 일시');
    await click(yearButton(popup()));
    await click(cell(popup(), '2027년'));
    await click(cell(popup(), '2027년 2월'));
    assert.equal(step(), '종료 일시');
    assert.equal(timeOption(f.container, '시', '17').getAttribute('aria-selected'), 'true');
    await click(day(f.container, '2027년 2월 3일'));
    assert.deepEqual(changes, []);
    await click(button(popup(), '확인'));
    assert.deepEqual(changes, [['2026-11-12T09:00', '2027-02-03T17:30']]);
  } finally { await f.dispose(); }
});

test('date and time limits disable months whose only days have no time on the minute step', async () => {
  const f = fixture();
  try {
    await f.render(h(DateTimePicker, { label: '예약 일시', min: '2026-10-31T23:50', max: '2026-12-01T00:00', minuteStep: 30, defaultValue: '2026-11-12T10:00' }));
    await click(trigger(f.container));
    const popup = f.container.querySelector('.idsDateTimePicker-popup');
    assert.deepEqual(arrowState(popup), [['이전 달', true], ['다음 달', false]]);
    await click(monthButton(popup));
    assert.deepEqual(enabledCells(popup), ['11월', '12월']);
  } finally { await f.dispose(); }
});

test('DateTimePicker focuses the first day that has a valid time after moving to a boundary month', async () => {
  const f = fixture();
  try {
    await f.render(h(DateTimePicker, { label: '예약 일시', min: '2026-11-01T23:50', minuteStep: 30, defaultValue: '2026-12-01T10:00' }));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    await click(monthButton(popup));
    await click(cell(popup, '2026년 11월'));
    assert.equal(focused(), '2026년 11월 2일');
    assert.equal(day(f.container, '2026년 11월 1일').disabled, true);
  } finally { await f.dispose(); }
});

test('English orders the month before the year and names every header control and list', async () => {
  const f = fixture();
  try {
    await f.render(h(LocaleProvider, { locale: 'en' }, h(DatePicker, { label: 'Date', defaultValue: '2026-11-12' })));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    // Buttons and cells show the short month; the heading and month cell names keep formatMonth's full name.
    assert.deepEqual(titles(popup).map(element => [element.textContent, element.getAttribute('aria-label')]), [['Nov', 'Nov, choose month'], ['2026', '2026, choose year']]);
    assert.equal(heading(popup), 'November 2026');
    assert.deepEqual(arrowState(popup).map(([name]) => name), ['Previous month', 'Next month']);
    await click(monthButton(popup));
    assert.equal(heading(popup), '2026');
    assert.deepEqual(arrowState(popup).map(([name]) => name), ['Previous year', 'Next year']);
    assert.equal(cell(popup, 'September 2026').textContent, 'Sep');
    assert.equal(focused(), 'November 2026');
    await click(yearButton(popup));
    assert.equal(heading(popup), '2016 – 2027');
    assert.deepEqual(arrowState(popup).map(([name]) => name), ['Previous 12 years', 'Next 12 years']);
    assert.equal(cells(popup)[0].textContent, '2016');
    const names = [...popup.querySelectorAll('[aria-label]')].map(element => element.getAttribute('aria-label')).join(' ');
    assert.equal(`${names} ${popup.textContent}`.match(/[가-힣]+/g), null, 'no Korean text remains');
  } finally { await f.dispose(); }
});

test('a custom formatMonth orders the header and names months, and explicit undefined keeps built-in formats', async () => {
  const f = fixture();
  try {
    await f.render(h(DatePicker, { label: '날짜', defaultValue: '2026-11-12', messages: { formatMonth: (year, month) => `${month}/${year}`, formatYear: undefined } }));
    await click(trigger(f.container));
    let popup = popupOf(f.container);
    assert.deepEqual(titles(popup).map(element => element.textContent), ['11월', '2026년']);
    assert.equal(heading(popup), '11/2026');
    await click(monthButton(popup));
    assert.equal(cell(popup, '3/2026').textContent, '3월');

    await f.render(h(LocaleProvider, { key: 'ja', locale: 'ja-JP' }, h(DatePicker, { label: '날짜', defaultValue: '2026-11-12' })));
    await click(trigger(f.container));
    popup = popupOf(f.container);
    const format = options => new Intl.DateTimeFormat('ja-JP', { ...options, timeZone: 'UTC' }).format(Date.UTC(2026, 10, 1, 12));
    assert.deepEqual(titles(popup).map(element => element.textContent), [format({ year: 'numeric' }), format({ month: 'short' })]);
  } finally { await f.dispose(); }
});
