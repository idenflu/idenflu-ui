import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const ui = await import('../dist/index.js');
const { act, createElement: h, useState } = React;
after(() => dom.window.close());

const fields = [
  // name, confirmed value, unreadable text, readable text, its value, its submitted text
  ['NumberField', '1000', 'abc', '2000', '2000'],
  ['DatePicker', '2026-11-02', '2026-13-01', '20261103', '2026-11-03'],
  ['DateRangePicker', ['2026-11-02', '2026-11-05'], '2026-13-01', '20261103', ['2026-11-03', '2026-11-05']],
  ['TimePicker', '09:30', '25:00', '1000', '10:00'],
  ['DateTimePicker', '2026-11-02T09:30', '2026-13-01 10:00', '2026-11-03 10:00', '2026-11-03T10:00'],
  ['DateTimeRangePicker', ['2026-11-02T09:30', '2026-11-05T09:30'], '2026-13-01 10:00', '2026-11-03 10:00', ['2026-11-03T10:00', '2026-11-05T09:30']],
];
const empty = value => Array.isArray(value) ? [null, null] : null;

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: element => act(async () => root.render(element)),
    input: () => node.querySelector('input:not([type=hidden])'),
    async type(text) {
      const input = this.input();
      await act(async () => input.focus());
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    },
    leave: () => act(async () => document.activeElement.blur()),
    first: () => [...new dom.window.FormData(node.querySelector('form')).values()][0],
    async dispose() { await act(async () => root.unmount()); node.remove(); },
  };
}

for (const [name, value, unreadable, readable, next] of fields) {
  test(`${name} tells a controlling parent that its value no longer matches the screen`, async () => {
    const f = fixture(), changes = [], reports = [];
    function Form() {
      const [current, setCurrent] = useState(value);
      return h('form', { noValidate: true }, h(ui[name], {
        label: '항목', name: 'field', value: current,
        onValueChange: entry => { changes.push(entry); setCurrent(entry); },
        onValidityChange: (...report) => reports.push(report),
      }));
    }
    try {
      await f.render(h(Form));
      assert.deepEqual(reports, [], 'a valid field reports nothing at first');
      await f.type(unreadable);
      assert.equal(reports.length, 1, 'reported while typing, before a save button can be pressed');
      assert.equal(reports[0][0], false);
      assert.equal(reports[0][1], f.input().validationMessage);
      assert.ok(reports[0][1]);
      await f.leave();
      assert.deepEqual(changes, [], 'the parent keeps its last value');
      assert.equal(reports.length, 1);
      // Without native validation the form carries the mistake instead of the old value.
      assert.equal(f.first(), unreadable);
      await f.type(readable);
      assert.deepEqual(reports.at(-1), [true, '']);
      await f.leave();
      assert.deepEqual(changes, [next]);
      assert.equal(f.first(), [next].flat()[0]);
      assert.equal(reports.length, 2);
    } finally { await f.dispose(); }
  });

  test(`${name} reports an empty required field once and treats barred fields as valid`, async () => {
    const f = fixture(), reports = [];
    const render = props => f.render(h(React.StrictMode, null, h('form', null, h(ui[name], {
      label: '항목', value: empty(value), required: true, onValidityChange: (...report) => reports.push(report), ...props,
    }))));
    try {
      await render();
      assert.equal(reports.length, 1);
      assert.deepEqual(reports[0], [false, f.input().validationMessage]);
      await render({ disabled: true });
      assert.deepEqual(reports.at(-1), [true, '']);
      await render({ disabled: false });
      assert.equal(reports.at(-1)[0], false);
      await render({ readOnly: true });
      assert.deepEqual(reports.at(-1), [true, '']);
      await render({ value, readOnly: true });
      await render({ value, error: '서버 오류' });
      assert.deepEqual(reports.at(-1), [true, ''], 'an external error is not a validity problem');
      assert.equal(reports.length, 4);
    } finally { await f.dispose(); }
  });
}
