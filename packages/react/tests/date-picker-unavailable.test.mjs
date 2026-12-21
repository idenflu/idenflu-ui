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
const { DatePicker, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const UNAVAILABLE = '선택할 수 없는 날짜입니다. 다른 날짜를 선택해주세요.';
// The booking example: December 24 and 31 are fully booked.
const booked = new Set(['2026-12-24', '2026-12-31']);
const isBooked = date => booked.has(date);

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    get input() { return container.querySelector('.idsField-input'); },
    get form() { return container.querySelector('form'); },
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
async function click(element) { assert.ok(element, 'expected a control'); await act(async () => element.click()); }
async function key(element, value, options = {}) { assert.ok(element); await act(async () => element.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...options }))); }
async function edit(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const enter = input => key(input, 'Enter');
// React listens to focusout for onBlur.
async function blur(input) { await act(async () => input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))); }
async function reset(form) { await act(async () => { form.reset(); await Promise.resolve(); }); }
const trigger = container => container.querySelector('.idsField-action');
const popupOf = container => container.querySelector('.idsDatePicker-popup');
const heading = popup => popup.querySelector('.idsDatePicker-header strong').textContent;
const arrows = popup => [...popup.querySelectorAll('.idsDatePicker-navigation')];
const day = (container, label) => container.querySelector(`.idsDatePicker-day[aria-label="${label}"]`);
const button = (container, text) => [...container.querySelectorAll('button')].find(element => element.textContent.trim() === text);
const focused = () => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent;
const errorOf = container => container.querySelector('.idsDatePicker-error');
/** Text of the visible error, or '' while it is hidden. */
const shownError = container => (errorOf(container).hidden ? '' : errorOf(container).textContent);
const unavailableDays = popup => [...popup.querySelectorAll('.idsDatePicker-day[aria-disabled="true"]')].map(element => element.getAttribute('aria-label'));
const pad = number => String(number).padStart(2, '0');
const localKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

test('blocked days look disabled but keep focus, and neither a click nor keyboard activation chooses them', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DatePicker, { label: '미팅 날짜', name: 'day', defaultValue: '2026-12-22', isDateDisabled: isBooked, onValueChange: value => changes.push(value) })));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    assert.deepEqual(unavailableDays(popup), ['2026년 12월 24일', '2026년 12월 31일']);
    for (const label of ['2026년 12월 24일', '2026년 12월 31일']) {
      assert.equal(day(f.container, label).disabled, false, `${label} stays focusable`);
    }
    assert.equal(day(f.container, '2026년 12월 23일').hasAttribute('aria-disabled'), false);
    assert.equal(focused(), '2026년 12월 22일');

    // Pointer and touch.
    await click(day(f.container, '2026년 12월 24일'));
    assert.deepEqual(changes, []);
    assert.ok(popupOf(f.container), 'a blocked day leaves the calendar open');

    // Arrows reach the blocked day; Enter and Space activate a button with a click.
    await key(document.activeElement, 'ArrowRight');
    await key(document.activeElement, 'ArrowRight');
    assert.equal(focused(), '2026년 12월 24일');
    await click(document.activeElement);
    assert.deepEqual(changes, []);
    assert.equal(f.input.value, '2026-12-22');

    await key(document.activeElement, 'ArrowLeft');
    assert.equal(focused(), '2026년 12월 23일');
    await click(document.activeElement);
    assert.deepEqual(changes, ['2026-12-23']);
    assert.equal(f.input.value, '2026-12-23');
    assert.equal(popupOf(f.container), null);
    assert.equal(f.input.checkValidity(), true);
  } finally { await f.dispose(); }
});

test('Today follows the same rule as the calendar', async () => {
  const today = localKey(new Date());
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '날짜', isDateDisabled: date => date === today, onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    const todayButton = button(popupOf(f.container), '오늘');
    assert.equal(todayButton.disabled, true);
    await click(todayButton);
    assert.deepEqual(changes, []);
    assert.equal(popupOf(f.container).querySelector('.idsDatePicker-day[aria-current="date"]').getAttribute('aria-disabled'), 'true');

    await f.render(h(DatePicker, { key: 'open', label: '날짜', isDateDisabled: date => date !== today && isBooked(date), onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    await click(button(popupOf(f.container), '오늘'));
    assert.deepEqual(changes, [today]);
  } finally { await f.dispose(); }
});

test('typed blocked dates show the error on Enter and blur, never reach onValueChange and fail validation until fixed', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DatePicker, { label: '미팅 날짜', name: 'day', isDateDisabled: isBooked, onValueChange: value => changes.push(value) })));
    await edit(f.input, '20261224');
    assert.equal(f.input.validationMessage, UNAVAILABLE, 'form validation blocks the text before it is confirmed');
    assert.equal(f.form.checkValidity(), false);
    await enter(f.input);
    assert.equal(shownError(f.container), UNAVAILABLE);
    assert.equal(f.input.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(changes, []);
    assert.equal(f.input.value, '20261224', 'the typed text stays for correction');

    await edit(f.input, '2026-12-24');
    assert.equal(shownError(f.container), '', 'editing hides the error until the next check');
    await blur(f.input);
    assert.equal(shownError(f.container), UNAVAILABLE);
    assert.deepEqual(changes, []);
    assert.equal(f.form.checkValidity(), false);

    await edit(f.input, '2026-12-23');
    await blur(f.input);
    assert.equal(shownError(f.container), '');
    assert.notEqual(f.input.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(changes, ['2026-12-23']);
    assert.equal(f.input.validationMessage, '');
    assert.equal(f.form.checkValidity(), true);
    assert.equal(new dom.window.FormData(f.form).get('day'), '2026-12-23');
  } finally { await f.dispose(); }
});

test('min and max are checked first, the rule never sees outside dates and only dates meeting both are confirmed', async () => {
  const f = fixture(), changes = [], asked = new Set();
  const isDateDisabled = date => { asked.add(date); return date === '2026-12-24'; };
  try {
    await f.render(h(DatePicker, { label: '미팅 날짜', min: '2026-12-05', max: '2026-12-31', defaultValue: '2026-12-22', isDateDisabled, onValueChange: value => changes.push(value) }));
    await edit(f.input, '2027-01-05');
    await enter(f.input);
    assert.equal(shownError(f.container), '허용된 날짜 범위를 확인해주세요.');
    await edit(f.input, '2026-12-04');
    await enter(f.input);
    assert.equal(shownError(f.container), '허용된 날짜 범위를 확인해주세요.');
    await edit(f.input, '2026-12-24');
    await enter(f.input);
    assert.equal(shownError(f.container), UNAVAILABLE);
    assert.deepEqual(changes, []);

    await click(trigger(f.container));
    const popup = popupOf(f.container);
    const early = day(f.container, '2026년 12월 4일');
    assert.equal(early.disabled, true, 'a day outside the limits stays natively disabled');
    assert.equal(early.hasAttribute('aria-disabled'), false);
    assert.deepEqual(unavailableDays(popup), ['2026년 12월 24일']);
    assert.deepEqual(arrows(popup).map(arrow => arrow.disabled), [true, true]);
    await click(early);
    await click(day(f.container, '2026년 12월 24일'));
    assert.deepEqual(changes, []);
    await click(day(f.container, '2026년 12월 23일'));
    assert.deepEqual(changes, ['2026-12-23']);
    assert.equal(shownError(f.container), '');
    assert.deepEqual([...asked].filter(date => date < '2026-12-05' || date > '2026-12-31'), []);
  } finally { await f.dispose(); }
});

test('a month without any available day keeps focus, moves to other months and closes with Escape', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '미팅 날짜', defaultValue: '2026-12-10', isDateDisabled: date => date.startsWith('2026-12-'), onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    const popup = popupOf(f.container);
    assert.equal(unavailableDays(popup).length, 31);
    assert.equal(focused(), '2026년 12월 10일');
    assert.ok(popup.contains(document.activeElement), 'focus moves into the calendar');

    await key(document.activeElement, 'ArrowRight');
    assert.equal(focused(), '2026년 12월 11일');
    await click(document.activeElement);
    assert.deepEqual(changes, []);
    await key(document.activeElement, 'PageDown');
    assert.equal(heading(popup), '2027년 1월');
    assert.equal(focused(), '2027년 1월 11일');
    await key(document.activeElement, 'PageUp');
    assert.equal(heading(popup), '2026년 12월');
    assert.equal(focused(), '2026년 12월 11일');

    await key(document.activeElement, 'Escape');
    assert.equal(popupOf(f.container), null);
    assert.equal(document.activeElement, trigger(f.container));
    assert.deepEqual(changes, []);

    await click(trigger(f.container));
    await click(arrows(popupOf(f.container))[1]);
    assert.equal(heading(popupOf(f.container)), '2027년 1월');
    await click(day(f.container, '2027년 1월 4일'));
    assert.deepEqual(changes, ['2027-01-04']);
  } finally { await f.dispose(); }
});

test('controlled: blocked picks and typing keep the value, a blocked value from the parent fails validation until replaced', async () => {
  const f = fixture(), log = [];
  function Owner() {
    const [value, setValue] = React.useState('2026-12-23');
    Owner.set = setValue;
    return h('form', null, h(DatePicker, { label: '미팅 날짜', name: 'day', value, isDateDisabled: isBooked, onValueChange: next => { log.push(next); setValue(next); } }));
  }
  try {
    await f.render(h(Owner));
    await click(trigger(f.container));
    await click(day(f.container, '2026년 12월 31일'));
    assert.deepEqual(log, []);
    assert.equal(f.input.value, '2026-12-23');
    await key(document.activeElement, 'Escape');

    await edit(f.input, '2026-12-31');
    await enter(f.input);
    assert.equal(shownError(f.container), UNAVAILABLE);
    assert.deepEqual(log, []);

    // The parent decides the value: a blocked one is shown but cannot be submitted.
    await act(async () => Owner.set('2026-12-24'));
    assert.equal(f.input.value, '2026-12-24');
    assert.equal(f.input.validationMessage, UNAVAILABLE);
    assert.equal(f.form.checkValidity(), false);
    await act(async () => Owner.set('2026-12-22'));
    assert.equal(f.input.validationMessage, '');
    assert.equal(shownError(f.container), '');

    await click(trigger(f.container));
    await click(day(f.container, '2026년 12월 29일'));
    assert.deepEqual(log, ['2026-12-29']);
    assert.equal(f.input.value, '2026-12-29');
  } finally { await f.dispose(); }
});

test('form reset restores the default and clears the unavailable error', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DatePicker, { label: '미팅 날짜', name: 'day', defaultValue: '2026-12-23', isDateDisabled: isBooked, onValueChange: value => changes.push(value) })));
    await edit(f.input, '2026-12-24');
    await enter(f.input);
    assert.equal(shownError(f.container), UNAVAILABLE);
    await reset(f.form);
    assert.equal(f.input.value, '2026-12-23');
    assert.equal(shownError(f.container), '');
    assert.equal(f.input.checkValidity(), true);
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('without isDateDisabled every day in range stays selectable and typed dates are confirmed as before', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(DatePicker, { label: '미팅 날짜', defaultValue: '2026-12-22', onValueChange: value => changes.push(value) }));
    await click(trigger(f.container));
    assert.deepEqual(unavailableDays(popupOf(f.container)), []);
    await click(day(f.container, '2026년 12월 24일'));
    assert.deepEqual(changes, ['2026-12-24']);
    await edit(f.input, '20261231');
    await enter(f.input);
    assert.deepEqual(changes, ['2026-12-24', '2026-12-31']);
    assert.equal(f.input.value, '2026-12-31');
    assert.equal(shownError(f.container), '');
  } finally { await f.dispose(); }
});

test('the unavailable error follows LocaleProvider and the field messages', async () => {
  const f = fixture();
  try {
    await f.render(h(LocaleProvider, { locale: 'en' }, h(DatePicker, { label: 'Meeting date', isDateDisabled: isBooked })));
    await edit(f.input, '2026-12-31');
    await enter(f.input);
    assert.equal(shownError(f.container), 'This date is unavailable. Choose another date.');

    await f.render(h(DatePicker, { key: 'custom', label: '미팅 날짜', isDateDisabled: isBooked, messages: { unavailableDate: '예약이 마감된 날짜입니다.' } }));
    await edit(f.input, '2026.12.24');
    await enter(f.input);
    assert.equal(shownError(f.container), '예약이 마감된 날짜입니다.');
    assert.equal(f.input.validationMessage, '예약이 마감된 날짜입니다.');
  } finally { await f.dispose(); }
});
