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
const { NumberField } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

/** Types `text` over the initial value and leaves the field. */
async function leave(props, text) {
  const node = document.createElement('div'), changes = [];
  document.body.append(node);
  const root = createRoot(node);
  try {
    await act(async () => root.render(h(NumberField, { label: '금액', onValueChange: value => changes.push(value), ...props })));
    const input = node.querySelector('input');
    await act(async () => input.focus());
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => input.blur());
    return { shown: input.value, changes, error: node.querySelector('.idsField-error')?.textContent ?? '', valid: input.checkValidity() };
  } finally {
    await act(async () => root.unmount());
    node.remove();
  }
}
const accepted = (shown, value) => ({ shown, changes: [value], error: '', valid: true });

test('grouping regroups an amount after digits are added or removed anywhere', async () => {
  for (const [initial, text, shown, value] of [
    ['12500', '12,5000', '125,000', '125000'],
    ['12500', '12,50', '1,250', '1250'],
    ['12500', '142,500', '142,500', '142500'],
    ['12500', '1,500', '1,500', '1500'],
    ['12500', '129,500', '129,500', '129500'],
    ['1500', ',500', '500', '500'],
    ['1500', '1,', '1', '1'],
    ['12500', '1234,567', '1,234,567', '1234567'],
    ['12500', '1,234,567', '1,234,567', '1234567'],
    ['12500', '7654321', '7,654,321', '7654321'],
  ]) assert.deepEqual(await leave({ grouping: true, defaultValue: initial }, text), accepted(shown, value), text);
});

test('grouping accepts moved commas in negative and decimal amounts', async () => {
  for (const [text, shown, value] of [
    ['-12,5000', '-125,000', '-125000'],
    ['-,500', '-500', '-500'],
    ['12,5000.50', '125,000.50', '125000.5'],
    ['1,.5', '1.5', '1.5'],
    ['-1,234,567.25', '-1,234,567.25', '-1234567.25'],
  ]) assert.deepEqual(await leave({ grouping: true, decimals: 2, defaultValue: '1' }, text), accepted(shown, value), text);
});

test('grouping rejects repeated commas, commas after the decimal point and text', async () => {
  const commas = '천 단위 쉼표 위치를 확인해주세요.', letters = '숫자로 입력해주세요.';
  for (const [text, message] of [
    ['1,,2', commas], [',', commas], ['1.2,3', commas], ['1,234.5,0', commas], [',,5', commas],
    // The commas are fine here, so the message names the real problem.
    ['1,234원', letters], ['12,3a4', letters],
  ]) {
    const result = await leave({ grouping: true, decimals: 2, defaultValue: '1' }, text);
    assert.equal(result.shown, text);
    assert.deepEqual(result.changes, [], text);
    assert.equal(result.error, message, text);
    assert.equal(result.valid, false, text);
  }
});

test('a field without grouping accepts a pasted amount only when the commas are exact', async () => {
  for (const [text, shown, value] of [
    ['1,234', '1234', '1234'],
    ['-1,234,567.5', '-1234567.5', '-1234567.5'],
  ]) assert.deepEqual(await leave({ decimals: 1, defaultValue: '1' }, text), accepted(shown, value), text);
  for (const text of ['12,34', '1234,567', '1,234,', ',234', '1,,234', '1.2,3']) {
    const result = await leave({ decimals: 1, defaultValue: '1' }, text);
    assert.equal(result.shown, text);
    assert.deepEqual(result.changes, [], text);
    assert.notEqual(result.error, '', text);
    assert.equal(result.valid, false, text);
  }
});

test('commas in min, max and step are still a configuration error', async () => {
  const node = document.createElement('div');
  const root = createRoot(node, { onUncaughtError() {}, onRecoverableError() {} });
  for (const props of [{ min: '1,000' }, { max: '1,000' }, { step: '1,000' }])
    await assert.rejects(async () => { await act(async () => root.render(h(NumberField, { key: JSON.stringify(props), label: '금액', ...props }))); }, RangeError);
});

test('live values keep decimal precision, respect bounds and do not publish twice on blur', async () => {
  const props = { grouping: true, changeOnInput: true, decimals: 'any', min: '-2.5', max: '1200.5' };
  assert.deepEqual(await leave(props, '1,200.00000010'), accepted('1,200.00000010', '1200.0000001'));
  assert.deepEqual(await leave({ ...props, defaultValue: '123' }, ''), accepted('', null));
  for (const text of ['-2.50000001', '1200.50000001', 'abc']) {
    const result = await leave(props, text);
    assert.equal(result.valid, false);
    assert.deepEqual(result.changes, []);
  }
});
