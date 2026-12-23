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
const { act, createElement: h } = React;
after(() => dom.window.close());

// An error from the app describes the last response, not the current text, so only the
// field's own format, limits and required state may stop the browser from submitting.
const fields = [
  // name, valid value, unreadable value, limits that exclude the valid value
  ['NumberField', '3', 'abc', { max: '2' }],
  ['DatePicker', '2026-11-02', '2026-13-01', { max: '2026-11-01' }],
  ['DateRangePicker', ['2026-11-02', '2026-11-05'], ['2026-11-05', '2026-11-02'], { max: '2026-11-04' }],
  ['TimePicker', '09:30', '25:00', { max: '09:00' }],
  ['DateTimePicker', '2026-11-02T09:30', '2026-13-01T09:30', { max: '2026-11-02T09:00' }],
  ['DateTimeRangePicker', ['2026-11-02T09:30', '2026-11-05T09:30'], ['2026-11-05T09:30', '2026-11-02T09:30'], { max: '2026-11-04T09:30' }],
];

for (const [name, valid, invalid, limits] of fields) {
  test(`${name} submits with an external error and still blocks its own problems`, async () => {
    const node = document.createElement('div');
    document.body.append(node);
    const root = createRoot(node);
    let submits = 0;
    const submit = async props => {
      submits = 0;
      await act(async () => root.render(h('form', { key: JSON.stringify(props), onSubmit: event => { event.preventDefault(); submits++; } },
        h(ui[name], { label: '항목', ...props }))));
      for (let count = 0; count < 3; count++) await act(async () => node.querySelector('form').requestSubmit());
      return submits;
    };
    try {
      for (const error of ['재고를 확인할 수 없습니다.', h('strong', null, '재고를 확인할 수 없습니다.')]) {
        assert.equal(await submit({ defaultValue: valid, error }), 3);
        const message = node.querySelector('.idsField-error');
        assert.equal(message.hidden, false);
        assert.equal(message.textContent, '재고를 확인할 수 없습니다.');
        for (const input of node.querySelectorAll('input')) {
          assert.equal(input.getAttribute('aria-invalid'), 'true');
          assert.ok(input.getAttribute('aria-describedby').split(' ').includes(message.id));
          assert.equal(input.validationMessage, '');
        }
      }
      for (const error of [undefined, '재고를 확인할 수 없습니다.']) {
        assert.equal(await submit({ defaultValue: invalid, error }), 0, 'format or order');
        assert.equal(await submit({ defaultValue: valid, error, ...limits }), 0, 'limits');
        assert.equal(await submit({ required: true, error }), 0, 'required');
      }
    } finally {
      await act(async () => root.unmount());
      node.remove();
    }
  });
}
