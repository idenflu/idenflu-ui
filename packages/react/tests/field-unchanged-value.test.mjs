import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// jsdom hides [popover] without implementing showPopover, so show popups as browsers without the Popover API do.
const dom = new JSDOM('<!doctype html><html><head><style>[popover]{display:block}</style></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 420, width: 320, height: 38, x: 100, y: 100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const ui = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

async function fixture(name, props, form = false) {
  const node = document.createElement('div'), changes = [];
  document.body.append(node);
  const root = createRoot(node);
  const render = next => act(async () => root.render(h(form ? 'form' : 'div', null,
    h(ui[name], { label: '항목', onValueChange: value => changes.push(value), ...next }))));
  await render(props);
  return {
    node, changes, render,
    inputs: [...node.querySelectorAll('input:not([type=hidden])')],
    async edit(index, text) {
      const input = this.inputs[index];
      await act(async () => input.focus());
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    },
    async leave() { await act(async () => document.activeElement.blur()); },
    async key(key) { await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))); },
    async click(element) { assert.ok(element); await act(async () => element.click()); },
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}

const fields = [
  // name, value, equivalent texts, edited text, edited value, invalid text
  ['NumberField', '1000.10', ['1000.1', '1000.100', '+1000.10'], '20.5', '20.5', 'abc', { decimals: 3 }],
  ['NumberField', '-1,250.50', ['-1250.5', '-12,50.50'], '20.5', '20.5', '1,,2', { decimals: 2, grouping: true }],
  ['DatePicker', '2026-11-02', ['20261102', '2026/11/2'], '20261103', '2026-11-03', '2026-13-01'],
  ['DateRangePicker', ['2026-11-02', '2026-11-05'], ['20261102'], '20261103', ['2026-11-03', '2026-11-05'], '2026-13-01'],
  ['TimePicker', '09:30', ['0930', '9:30'], '10:00', '10:00', '25:00'],
  ['DateTimePicker', '2026-11-02T09:30', ['2026-11-02 09:30'], '2026-11-03 10:00', '2026-11-03T10:00', '2026-13-01 10:00'],
  ['DateTimeRangePicker', ['2026-11-02T09:30', '2026-11-05T09:30'], ['2026-11-02 09:30'], '2026-11-03 10:00', ['2026-11-03T10:00', '2026-11-05T09:30'], '2026-13-01 10:00'],
];
const empty = value => Array.isArray(value) ? [null, null] : null;

for (const [name, value, same, text, edited, invalid, props = {}] of fields) {
  const label = props.grouping ? `${name} with grouping` : name;
  test(`${label} reports a value only when it differs from the confirmed one`, async () => {
    for (const controlled of [false, true]) {
      const f = await fixture(name, { ...props, [controlled ? 'value' : 'defaultValue']: value });
      try {
        for (const input of f.inputs) await act(async () => input.focus());
        await f.key('Enter');
        await f.leave();
        assert.deepEqual(f.changes, [], 'passing through');
        for (const equivalent of same) {
          await f.edit(0, text);
          await f.edit(0, equivalent);
          await f.key('Enter');
          await f.leave();
          assert.deepEqual(f.changes, [], `restored as ${equivalent}`);
        }
        await f.edit(0, invalid);
        await f.leave();
        assert.deepEqual(f.changes, [], 'invalid text');
        assert.equal(f.inputs[0].getAttribute('aria-invalid'), 'true');
      } finally { await f.dispose(); }
    }
  });

  test(`${label} reports an edit and an emptied field once`, async () => {
    const f = await fixture(name, { ...props, defaultValue: value }, true);
    try {
      await f.edit(0, text);
      await f.key('Enter');
      await f.leave();
      assert.deepEqual(f.changes, [edited]);
      await act(async () => f.node.querySelector('form').reset());
      await f.edit(0, same[0]);
      await f.leave();
      assert.deepEqual(f.changes, [edited], 'the default is confirmed again after a reset');
      await f.edit(0, text);
      await f.leave();
      assert.deepEqual(f.changes, [edited, edited]);
      // Emptying the end of a range reports an incomplete range first.
      if (f.inputs[1]) {
        await f.edit(1, '');
        await f.leave();
      }
      f.changes.length = 0;
      await f.edit(0, '');
      await f.leave();
      assert.deepEqual(f.changes, [empty(value)]);
      await act(async () => f.inputs[0].focus());
      await f.leave();
      assert.equal(f.changes.length, 1);
    } finally { await f.dispose(); }
  });

  test(`${label} reports the same edit again after the parent rejects it`, async () => {
    const f = await fixture(name, { ...props, value });
    try {
      const shown = f.inputs[0].value;
      for (let count = 1; count <= 3; count++) {
        await f.edit(0, text);
        await f.leave();
        assert.equal(f.inputs[0].value, shown);
        assert.deepEqual(f.changes, Array(count).fill(edited));
      }
    } finally { await f.dispose(); }
  });
}

test('NumberField keeps the typed decimals of an unchanged value and does not report a step at its limit', async () => {
  const f = await fixture('NumberField', { defaultValue: '1000.10', decimals: 2, max: '1000.2', step: '0.1' });
  try {
    await act(async () => f.inputs[0].focus());
    await f.leave();
    assert.equal(f.inputs[0].value, '1000.10');
    await act(async () => f.inputs[0].focus());
    await f.key('ArrowUp');
    await f.key('ArrowUp');
    await f.key('PageUp');
    assert.deepEqual(f.changes, ['1000.2']);
    await f.key('ArrowDown');
    assert.deepEqual(f.changes, ['1000.2', '1000.1']);
  } finally { await f.dispose(); }
});

test('calendar choices, Clear and Today report only a different date', async () => {
  const single = await fixture('DatePicker', { defaultValue: '2026-11-02' });
  const trigger = () => single.node.querySelector('.idsField-action');
  const button = name => [...single.node.querySelectorAll('button')].find(element => element.getAttribute('aria-label') === name || element.textContent === name);
  try {
    await single.click(trigger());
    await single.click(button('2026년 11월 2일'));
    assert.deepEqual(single.changes, []);
    await single.click(trigger());
    await single.click(button('2026년 11월 3일'));
    await single.click(trigger());
    await single.click(button('지우기'));
    await single.click(trigger());
    await single.click(button('지우기'));
    assert.deepEqual(single.changes, ['2026-11-03', null]);
  } finally { await single.dispose(); }

  const range = await fixture('DateRangePicker', { defaultValue: ['2026-11-02', '2026-11-05'] });
  const day = number => range.node.querySelector(`[aria-label="2026년 11월 ${number}일"]`);
  try {
    await range.click(range.node.querySelector('.idsField-action'));
    await range.click(day(2));
    await range.click(day(5));
    assert.deepEqual(range.changes, [['2026-11-02', null], ['2026-11-02', '2026-11-05']]);
  } finally { await range.dispose(); }
});

test('a value the field cannot read is still cleared by an empty field', async () => {
  for (const [name, value] of [['NumberField', '열둘'], ['DatePicker', '2026-02-30']]) {
    const f = await fixture(name, { value });
    try {
      await f.edit(0, '');
      await f.leave();
      assert.deepEqual(f.changes, [null], name);
    } finally { await f.dispose(); }
  }
});
