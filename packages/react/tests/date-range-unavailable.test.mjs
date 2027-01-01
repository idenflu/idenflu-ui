import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #345: days a DateRangePicker cannot start or end on, and whether a range may pass over them.
const dom = new JSDOM('<!doctype html><html><head><style>[popover]{display:block}</style></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 660, width: 560, height: 38, x: 100, y: 100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { DateRangePicker, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const weekend = date => { const [year, month, day] = date.split('-').map(Number); return [0, 6].includes(new Date(year, month - 1, day).getDay()); };
const includes = date => `기간에 선택할 수 없는 날짜(${date})가 있습니다. 시작일이나 종료일을 바꿔주세요.`;

async function fixture(props) {
  const container = document.createElement('div'), changes = [], asked = new Set(), validity = [];
  document.body.append(container);
  const root = createRoot(container);
  const view = {
    container, changes, asked, validity,
    get inputs() { return [...container.querySelectorAll('.idsField-input')]; },
    get form() { return container.querySelector('form'); },
    get popup() { return container.querySelector('.idsField-pickerPopup'); },
    get error() { const node = container.querySelector('.idsField-error'); return node.hidden ? '' : node.textContent; },
    get values() { return view.inputs.map(input => input.value); },
    day: number => [...container.querySelectorAll('.idsDatePicker-day')].find(node => node.textContent === String(number)),
    blocked: () => [...container.querySelectorAll('.idsDatePicker-day[aria-disabled="true"]')].map(node => Number(node.textContent)),
    closed: () => [...container.querySelectorAll('.idsDatePicker-day[data-unavailable="true"]')].map(node => Number(node.textContent)),
    async render(next) {
      await act(async () => root.render(h('form', null, h(DateRangePicker, {
        label: '기간', name: 'trip', isDateDisabled: date => { asked.add(date); return weekend(date); },
        onValueChange: value => changes.push(value), onValidityChange: valid => validity.push(valid), ...next,
      }))));
    },
    async open() { await act(async () => container.querySelector('.idsField-action').click()); },
    async click(node) { assert.ok(node); await act(async () => node.click()); },
    async type(index, value) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(view.inputs[index], value);
        view.inputs[index].dispatchEvent(new Event('input', { bubbles: true }));
      });
    },
    async blur(index, relatedTarget = null) { await act(async () => view.inputs[index].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget }))); },
    async key(node, value) { await act(async () => node.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }))); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
  await view.render(props);
  return view;
}

test('Friday to Monday depends on whether a range may pass over the weekend, also over a month and a year', async () => {
  for (const [start, end, closed] of [['2026-12-18', '2026-12-21', '2026-12-19'], ['2026-10-30', '2026-11-02', '2026-10-31'], ['2027-12-31', '2028-01-03', '2028-01-01']]) {
    for (const allowed of [false, true]) {
      const view = await fixture({ allowDisabledDatesInRange: allowed });
      await view.type(0, start);
      await view.type(1, end);
      await view.key(view.inputs[1], 'Enter');
      const name = `${start} ${allowed}`;
      assert.deepEqual(view.changes, allowed ? [[start, end]] : [], name);
      assert.equal(view.error, allowed ? '' : includes(closed), name);
      assert.equal(view.form.checkValidity(), allowed, name);
      assert.equal(view.inputs[0].validationMessage, allowed ? '' : includes(closed), name);
      // The text stays, and a free range clears the error.
      assert.deepEqual(view.values, [start, end], name);
      await view.type(1, start);
      await view.blur(1);
      assert.deepEqual([view.error, view.changes.at(-1), view.form.checkValidity()], ['', [start, start], true], `${name}: one day`);
      await view.dispose();
    }
  }
});

test('a closed day is neither a start nor an end in either policy', async () => {
  for (const allowDisabledDatesInRange of [false, true]) {
    for (const [pair, day] of [[['2026-12-19', '2026-12-22'], '2026-12-19'], [['2026-12-15', '2026-12-20'], '2026-12-20'], [['2026-12-19', ''], '2026-12-19']]) {
      const view = await fixture({ allowDisabledDatesInRange });
      await view.type(0, pair[0]);
      await view.type(1, pair[1]);
      await view.blur(1);
      assert.deepEqual(view.changes, [], String(pair));
      assert.equal(view.error, includes(day), String(pair));
      assert.equal(view.form.checkValidity(), false);
      assert.equal(view.validity.at(-1), false);
      await view.dispose();
    }
    const view = await fixture({ allowDisabledDatesInRange, defaultValue: ['2026-12-16', null] });
    await view.open();
    await view.click(view.day(19));
    assert.deepEqual(view.changes, []);
    assert.ok(view.popup, 'a closed day leaves the calendar open');
    await view.dispose();
  }
});

test('the calendar stops at the first closed day on both sides of the start', async t => {
  // After Clear the calendar reopens on today's month. Keep it on the December fixture.
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 16, 12) });
  const view = await fixture({ defaultValue: ['2026-12-01', '2026-12-02'], min: '2026-12-01', max: '2027-01-29' });
  await view.open();
  const weekends = [5, 6, 12, 13, 19, 20, 26, 27];
  assert.deepEqual(view.blocked(), weekends, 'before a start is chosen only the closed days are blocked');
  await view.click(view.day(16));
  assert.deepEqual(view.changes, [['2026-12-16', null]]);
  assert.equal(view.error, '');
  assert.deepEqual(Array.from({ length: 31 }, (_, index) => index + 1).filter(day => !view.blocked().includes(day)), [14, 15, 16, 17, 18]);
  assert.deepEqual(view.closed(), weekends, 'only the days of the rule are marked as closed');
  // Behind the weekend: no choice and no preview.
  await view.click(view.day(21));
  assert.deepEqual([view.changes.length, view.values], [1, ['2026-12-16', '']]);
  await act(async () => view.day(21).dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
  assert.equal(view.container.querySelectorAll('[data-preview-range], [data-preview-end]').length, 0);
  await act(async () => view.day(18).dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
  assert.equal(view.day(18).dataset.previewEnd, 'true');
  // The next month lies behind the weekend as a whole and can still be read.
  await view.key(view.day(16), 'PageDown');
  assert.equal(view.blocked().length, 29);
  await view.key(document.activeElement, 'PageUp');
  // An end before the start puts the two in order.
  await view.click(view.day(14));
  assert.deepEqual(view.changes.at(-1), ['2026-12-14', '2026-12-16']);
  assert.equal(view.popup, null);
  // Clear starts over from any free day.
  await view.open();
  await view.click([...view.popup.querySelectorAll('button')].find(node => node.textContent === '지우기'));
  await view.open();
  await view.click(view.day(21));
  assert.deepEqual(view.changes.slice(-2), [[null, null], ['2026-12-21', null]]);
  assert.ok([...view.asked].every(date => date >= '2026-12-01' && date <= '2027-01-29'), 'the rule never sees days outside min and max');
  await view.dispose();
});

test('a range that may pass over closed days keeps them marked inside it', async () => {
  const view = await fixture({ defaultValue: ['2026-12-18', null], allowDisabledDatesInRange: true });
  await view.open();
  assert.deepEqual(view.blocked(), [5, 6, 12, 13, 19, 20, 26, 27]);
  await view.click(view.day(21));
  assert.deepEqual(view.changes, [['2026-12-18', '2026-12-21']]);
  await view.open();
  assert.deepEqual([19, 20].map(day => [view.day(day).dataset.inRange, view.day(day).dataset.unavailable, view.day(day).getAttribute('aria-disabled')]), Array(2).fill(['true', 'true', 'true']));
  await view.dispose();
});

test('moving between the two inputs reports nothing yet, and a closed start is replaced in the calendar', async () => {
  const view = await fixture({});
  await view.type(0, '2026-12-19');
  await view.blur(0, view.inputs[1]);
  assert.deepEqual([view.error, view.changes], ['', []]);
  await view.open();
  await view.click(view.day(16));
  assert.deepEqual(view.changes, [['2026-12-16', null]]);
  assert.equal(view.error, '');
  await view.dispose();
});

test('min and max come first, controlled values and reset follow the parent, and without a rule nothing changes', async () => {
  const limited = await fixture({ min: '2026-12-10', max: '2026-12-31' });
  await limited.type(0, '2026-12-05');
  await limited.type(1, '2026-12-11');
  await limited.blur(1);
  assert.equal(limited.error, '허용된 날짜 범위를 확인해주세요.');
  assert.ok(!limited.asked.has('2026-12-05'));
  await limited.dispose();

  const kept = await fixture({ value: ['2026-12-14', '2026-12-16'] });
  await kept.type(1, '2026-12-22');
  await kept.blur(1);
  assert.deepEqual([kept.changes, kept.error], [[], includes('2026-12-19')]);
  await kept.render({ value: ['2026-12-21', '2026-12-22'] });
  assert.deepEqual([kept.values, kept.error, kept.form.checkValidity()], [['2026-12-21', '2026-12-22'], '', true]);
  // A rule that changes later blocks the form without a new input.
  await kept.render({ value: ['2026-12-21', '2026-12-22'], isDateDisabled: date => date === '2026-12-22' });
  assert.equal(kept.form.checkValidity(), false);
  await kept.dispose();

  const free = await fixture({ defaultValue: ['2026-12-14', '2026-12-15'], rangeLayout: 'stacked' });
  await free.type(1, '2026-12-28');
  await free.blur(1);
  assert.equal(free.error, includes('2026-12-19'));
  await act(async () => { free.form.reset(); await Promise.resolve(); });
  assert.deepEqual([free.values, free.error, free.form.checkValidity()], [['2026-12-14', '2026-12-15'], '', true]);
  await free.render({ defaultValue: ['2026-12-14', '2026-12-15'], isDateDisabled: undefined });
  await free.type(1, '2026-12-28');
  await free.blur(1);
  assert.deepEqual([free.error, free.changes.at(-1)], ['', ['2026-12-14', '2026-12-28']]);
  await free.open();
  assert.equal(free.container.querySelectorAll('[aria-disabled], [data-unavailable]').length, 0);
  await free.dispose();
});

test('the error names the day in English, and one field can replace it', async () => {
  const container = document.createElement('div'), root = createRoot(container);
  const render = messages => act(async () => root.render(h(LocaleProvider, { locale: 'en' }, h(DateRangePicker, { label: 'Stay', defaultValue: ['2026-12-18', '2026-12-21'], isDateDisabled: weekend, messages }))));
  await render();
  assert.equal(container.querySelector('input').validationMessage, 'The range includes an unavailable date (2026-12-19). Change the start or end date.');
  await render({ unavailableRange: date => `closed ${date}` });
  assert.equal(container.querySelector('input').validationMessage, 'closed 2026-12-19');
  await act(async () => root.unmount());
});
