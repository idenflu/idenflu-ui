import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><head><style>[popover]{display:block}</style></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
// A popup whose field has no size closes again.
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 660, width: 560, height: 38, x: 100, y: 100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DatePicker, DateTimePicker } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function openCalendar(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  await act(async () => container.querySelector('.idsField-action').click());
  const find = selector => container.querySelector(selector);
  return {
    find,
    grid: () => find('[role="grid"]'),
    slide: () => find('[role="grid"]').dataset.slide,
    heading: () => find('.idsDatePicker-heading').textContent,
    async press(name) {
      const button = find(`button[aria-label="${name}"]`);
      assert.ok(button, name);
      await act(async () => { button.focus(); button.click(); });
    },
    async key(key) {
      await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
    },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

test('month arrows slide the new days in their direction and keep the value, focus and weekday row', async () => {
  const changes = [];
  const view = await openCalendar(h(DatePicker, { label: '날짜', defaultValue: '2026-12-15', onValueChange: value => changes.push(value) }));
  try {
    assert.equal(view.slide(), undefined, 'opening does not slide');
    const weekdays = view.find('.idsDatePicker-weekdays');
    await view.press('다음 달');
    assert.deepEqual([view.slide(), view.heading()], ['next', '2027년 1월']);
    assert.equal(document.activeElement.getAttribute('aria-label'), '2027년 1월 15일', 'the same day of the new month takes focus');
    await view.press('이전 달');
    assert.deepEqual([view.slide(), view.heading()], ['previous', '2026년 12월']);
    assert.equal(view.find('.idsDatePicker-weekdays'), weekdays);
    assert.equal(view.find('[role="grid"]').querySelectorAll('.idsDatePicker-day').length, 31, 'only one month is rendered');
    assert.deepEqual(changes, []);
  } finally { await view.dispose(); }
});

test('repeated and reversed arrows restart the slide on the same grid with the last month', async () => {
  const view = await openCalendar(h(DatePicker, { label: '날짜', defaultValue: '2026-12-15' }));
  try {
    const grid = view.grid(), restarts = [];
    const { setAttribute } = grid;
    grid.setAttribute = function (name, value) {
      if (name === 'data-slide') restarts.push([value, this.hasAttribute(name)]);
      setAttribute.call(this, name, value);
    };
    for (const name of ['다음 달', '다음 달', '이전 달', '다음 달']) await view.press(name);
    assert.deepEqual(restarts, [['next', false], ['next', false], ['previous', false], ['next', false]]);
    assert.equal(view.grid(), grid);
    assert.equal(view.heading(), '2027년 2월');
    assert.equal(view.find('.idsDatePicker-day').getAttribute('aria-label'), '2027년 2월 1일');
  } finally { await view.dispose(); }
});

test('month and year lists slide only when an arrow pages them', async () => {
  const view = await openCalendar(h(DateTimePicker, { label: '일시', defaultValue: '2026-12-15T09:30' }));
  try {
    await view.press('12월, 월 선택');
    assert.equal(view.slide(), undefined, 'opening the list does not slide');
    await view.press('다음 해');
    assert.deepEqual([view.slide(), view.heading()], ['next', '2027년']);
    await view.press('2027년, 연도 선택');
    await view.press('이전 12년');
    assert.deepEqual([view.slide(), view.heading()], ['previous', '2004년 – 2015년']);
  } finally { await view.dispose(); }
});

test('moving to another month with the keyboard keeps the immediate change', async () => {
  const view = await openCalendar(h(DatePicker, { label: '날짜', defaultValue: '2026-12-15' }));
  try {
    view.find('.idsDatePicker-day[tabindex="0"]').focus();
    await view.key('PageDown');
    assert.deepEqual([view.slide(), view.heading()], [undefined, '2027년 1월']);
    await view.press('다음 달');
    await view.key('PageDown');
    assert.deepEqual([view.slide(), view.heading()], [undefined, '2027년 3월'],
      'extra weeks after a keyboard jump must not inherit the last arrow animation');
  } finally { await view.dispose(); }
});
