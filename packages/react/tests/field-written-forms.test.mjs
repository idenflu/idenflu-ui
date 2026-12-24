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
const { renderToString } = await import('react-dom/server');
const ui = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const invalid = Symbol('invalid');
/** Types each text into a new field, leaves it and compares the reported value and message. */
async function check(name, props, cases) {
  for (const [text, expected, message] of cases) {
    const node = document.createElement('div'), changes = [];
    document.body.append(node);
    const root = createRoot(node);
    await act(async () => root.render(h(ui[name], { label: '항목', ...props, onValueChange: value => changes.push(value) })));
    const input = node.querySelector('input:not([type=hidden])');
    await act(async () => input.focus());
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => input.blur());
    const label = `${name} ${JSON.stringify(props)} ${JSON.stringify(text)}`;
    if (expected === invalid) {
      assert.deepEqual(changes, [], label);
      assert.equal(input.value, text, `${label} stays for correction`);
      assert.ok(input.validationMessage, label);
      if (message) assert.match(input.validationMessage, message, label);
    } else {
      assert.deepEqual(changes, [expected], label);
      assert.equal(input.validationMessage, '', label);
    }
    await act(async () => root.unmount());
    node.remove();
  }
}

test('a field in won takes the amounts people copy with their marks', async () => {
  for (const props of [{ unit: '원' }, { suffix: '원', grouping: true }, { prefix: '₩' }, { unit: 'KRW', grouping: true }]) {
    await check('NumberField', props, [
      ['25,000원', '25000'], ['₩1,234,000', '1234000'], ['1234000원', '1234000'], ['￦ 5,000', '5000'], ['₩25,000 원', '25000'],
      ['１２３４', '1234'], ['１２，３４５원', '12345'], ['1 234 567', '1234567'], ['-₩1,000', '-1000'], ['₩-1,000', '-1000'], ['−5원', '-5'],
      ['원', invalid, /숫자/], ['25만원', invalid, /숫자/], ['5달러', invalid, /숫자/], ['12 34', invalid, /숫자/], ['1.5원', invalid, /정수/],
    ]);
  }
});

test('a number field only drops the marks it shows', async () => {
  // Without a mark on the field, 원 could be another amount than the label says.
  await check('NumberField', {}, [['25,000원', invalid, /숫자/], ['１２', '12'], ['1 234', '1234']]);
  await check('NumberField', { grouping: true }, [['25,000원', invalid, /숫자/], ['1,,2', invalid, /쉼표/]]);
  await check('NumberField', { unit: '만원' }, [['25만원', '25'], ['250,000원', invalid]]);
  await check('NumberField', { unit: 'kg', decimals: 1 }, [['12.5kg', '12.5'], ['12.5 KG', '12.5'], ['12.5g', invalid]]);
  await check('NumberField', { suffix: h('b', null, '개'), unit: '명' }, [['3명', '3'], ['3개', invalid]]);
  await check('NumberField', { suffix: '0원' }, [['100원', invalid], ['10', '10']]);
});

test('number limits stay strict while typed text is not', () => {
  for (const props of [{ min: '1,000' }, { max: '１０' }, { step: '5원', unit: '원' }, { min: '1 000' }])
    assert.throws(() => renderToString(h(ui.NumberField, { label: '항목', ...props })), RangeError);
});

test('dates accept the forms Korean browsers and documents write', async () => {
  const cases = [
    ['2027. 1. 5.', '2027-01-05'], ['2026. 12. 24.', '2026-12-24'], ['2026.12.24', '2026-12-24'], ['2026년 12월 24일', '2026-12-24'], ['2026년1월5일', '2026-01-05'],
    ['２０２６－１２－２４', '2026-12-24'], ['2026 - 12 - 24', '2026-12-24'], ['20261224', '2026-12-24'],
    ['2026. 2. 29.', invalid], ['2026년 13월 1일', invalid], ['261224', invalid], ['12/24', invalid], ['12월 24일', invalid], ['2026.12', invalid],
  ];
  await check('DatePicker', {}, cases);
  await check('DateRangePicker', {}, cases.map(([text, value]) => [text, value === invalid ? value : [value, null]]));
});

test('times accept 오전, 오후, AM, PM, 시, 분 and short digits', async () => {
  await check('TimePicker', {}, [
    ['오후 3:30', '15:30'], ['오전 9시', '09:00'], ['오후3시 5분', '15:05'], ['3:30 PM', '15:30'], ['3:30pm', '15:30'], ['am 9:05', '09:05'], ['9:05 a.m.', '09:05'],
    ['12:30 AM', '00:30'], ['오전 12:30', '00:30'], ['12:30 PM', '12:30'], ['오후 12시', '12:00'], ['오후 15:30', '15:30'],
    ['930', '09:30'], ['0930', '09:30'], ['9', '09:00'], ['15', '15:00'], ['15시 30분', '15:30'], ['０９：３０', '09:30'], ['09:30:00', '09:30'],
    ['오전 15:30', invalid], ['24:00', invalid], ['24', invalid], ['990', invalid], ['12:3', invalid], ['09:30:15', invalid], ['093000', invalid], ['오후', invalid],
  ]);
  await check('TimePicker', { showSeconds: true }, [['93015', '09:30:15'], ['930', '09:30:00'], ['오후 3시 30분 15초', '15:30:15'], ['3:30:15 PM', '15:30:15']]);
});

test('date-times combine the date and time forms', async () => {
  const cases = [
    ['20261224 0930', '2026-12-24T09:30'], ['202612240930', '2026-12-24T09:30'], ['2026-12-24 930', '2026-12-24T09:30'],
    ['2026. 12. 24. 오후 3:30:00', '2026-12-24T15:30'], ['2026년 12월 24일 오후 3시 30분', '2026-12-24T15:30'], ['2026-12-24 3:30 PM', '2026-12-24T15:30'], ['２０２６－１２－２４　０９：３０', '2026-12-24T09:30'],
    ['2026-12-24', invalid], ['2026-12-24 1', invalid], ['2026-12-24 24:00', invalid], ['2026-12-24 09:30:15', invalid], ['20261224 1', invalid], ['12/24 09:30', invalid],
  ];
  await check('DateTimePicker', {}, cases);
  await check('DateTimePicker', { showSeconds: true }, [['2026. 12. 24. 오후 3:30:15', '2026-12-24T15:30:15'], ['20261224 093015', '2026-12-24T09:30:15']]);
});

test('date and time limits keep their canonical form', () => {
  const cases = [
    ['DatePicker', ['2026. 12. 24.', '2026년 12월 24일', '20261224']],
    ['TimePicker', ['오전 9시', '900', '9', '09:00:00']],
    ['DateTimePicker', ['2026-12-24 09:00', '2026-12-24T09:00:00', '2026. 12. 24. 오전 9:00']],
  ];
  for (const [name, limits] of cases) for (const limit of limits) for (const side of ['min', 'max'])
    assert.throws(() => renderToString(h(ui[name], { label: '항목', [side]: limit })), RangeError, `${name} ${side}=${limit}`);
});
