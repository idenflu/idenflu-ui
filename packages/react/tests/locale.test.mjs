import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { renderToString } from 'react-dom/server';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
Object.defineProperty(document.documentElement, 'clientWidth', { configurable:true, value:1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top:100, bottom:138, left:100, right:420, width:320, height:38, x:100, y:100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { LocaleProvider, DatePicker, DateRangePicker, Toast } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
const fields = (props = {}) => h('form', null,
  h(DatePicker, { label:'날짜', name:'date', defaultValue:'2024-02-29', ...props.date }),
  h(DateRangePicker, { label:'기간', name:'period', defaultValue:['2024-02-28', '2024-03-01'], ...props.range }),
  h(Toast, { onDismiss() {}, ...props.toast }, '저장했습니다.'));
const triggers = node => [...node.querySelectorAll('.idsField-action')].map(button => button.getAttribute('aria-label'));
const rangeLabels = node => [...node.querySelectorAll('.idsDatePicker-rangeLabel')].map(label => label.textContent);
const dismiss = node => node.querySelector('.idsToast-dismiss').getAttribute('aria-label');
async function openCalendar(node, index = 0) {
  await act(async () => node.querySelectorAll('.idsField-action')[index].click());
  const popup = node.querySelector('.idsDatePicker-popup');
  return {
    popup,
    name:popup.getAttribute('aria-label'),
    month:popup.querySelector('.idsDatePicker-header strong').textContent,
    weekdays:[...popup.querySelectorAll('.idsDatePicker-weekdays span')].map(day => day.textContent),
    navigation:[...popup.querySelectorAll('.idsDatePicker-navigation')].map(button => button.getAttribute('aria-label')),
    footer:[...popup.querySelectorAll('.idsDatePicker-footer button')].map(button => button.textContent),
  };
}
const type = (input, value) => act(async () => {
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles:true }));
});

test('without a provider the Korean labels, date values and form contract stay the same', async () => {
  const markup = renderToString(fields());
  for (const text of ['aria-label="달력 열기"', '>시작일<', '>종료일<', 'aria-label="알림 닫기"', 'value="2024-02-29"', 'placeholder="YYYY-MM-DD"']) assert.ok(markup.includes(text), text);
  const f = fixture();
  try {
    await f.render(fields());
    const calendar = await openCalendar(f.node);
    assert.deepEqual(
      [calendar.name, calendar.month, calendar.weekdays.join(''), calendar.navigation, calendar.footer],
      ['날짜 선택 달력', '2024년 2월', '일월화수목금토', ['이전 달', '다음 달'], ['지우기', '오늘']],
    );
    assert.ok(calendar.popup.querySelector('[aria-label="2024년 2월 29일"]'));
    assert.deepEqual([...new dom.window.FormData(f.node.querySelector('form'))], [['date', '2024-02-29'], ['period-start', '2024-02-28'], ['period-end', '2024-03-01']]);
  } finally { await f.dispose(); }
});

test('English changes screen text, accessible names, month, weekdays and date names but not values', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(LocaleProvider, { locale:'en-US' }, fields({ date:{ onValueChange:value => changes.push(value) } })));
    assert.deepEqual(triggers(f.node), ['Open calendar', 'Open calendar']);
    assert.deepEqual(rangeLabels(f.node), ['Start date', 'End date']);
    assert.equal(dismiss(f.node), 'Dismiss notification');
    const calendar = await openCalendar(f.node);
    assert.deepEqual(
      [calendar.name, calendar.month, calendar.weekdays, calendar.navigation, calendar.footer],
      ['Choose date', 'February 2024', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['Previous month', 'Next month'], ['Clear', 'Today']],
    );
    const leapDay = calendar.popup.querySelector('[aria-label="February 29, 2024"]');
    assert.equal(leapDay.getAttribute('aria-pressed'), 'true');
    await act(async () => calendar.popup.querySelector('[aria-label="February 1, 2024"]').click());
    assert.deepEqual(changes, ['2024-02-01']);
    assert.equal(f.node.querySelector('input[name=date]').value, '2024-02-01');

    const range = await openCalendar(f.node, 1);
    assert.equal(range.name, 'Choose date range');
    assert.equal(range.popup.querySelector('.idsDatePicker-rangeSummary').textContent, '2024-02-28 ~ 2024-03-01');
  } finally { await f.dispose(); }
});

test('partial messages keep defaults, and providers, nested providers and props apply in order', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h(LocaleProvider, { locale:'en', messages:{ datePicker:{ openCalendar:'Pick a date' } } },
        h('section', { id:'global' }, fields()),
        h(LocaleProvider, { messages:{ datePicker:{ startLabel:'From' } } }, h('section', { id:'local' }, fields())),
        h(LocaleProvider, { locale:'ko' }, h('section', { id:'korean' }, fields())),
        h('section', { id:'props' }, fields({ date:{ messages:{ openCalendar:'Calendar' } }, range:{ startLabel:'Depart', messages:{ startLabel:'ignored', endLabel:'Return' } }, toast:{ dismissLabel:'Close' } }))),
      h(LocaleProvider, { messages:{ toast:{ dismiss:'닫기' } } }, h('section', { id:'partial' }, fields())),
      h(LocaleProvider, { locale:'ja-JP' }, h('section', { id:'intl' }, fields()))));
    const section = id => f.node.querySelector(`#${id}`);
    assert.deepEqual([triggers(section('global')), rangeLabels(section('global')), dismiss(section('global'))], [['Pick a date', 'Pick a date'], ['Start date', 'End date'], 'Dismiss notification']);
    assert.deepEqual([triggers(section('local')), rangeLabels(section('local'))], [['Pick a date', 'Pick a date'], ['From', 'End date']]);
    assert.deepEqual([triggers(section('korean')), rangeLabels(section('korean')), dismiss(section('korean'))], [['달력 열기', '달력 열기'], ['시작일', '종료일'], '알림 닫기']);
    assert.deepEqual([triggers(section('props')), rangeLabels(section('props')), dismiss(section('props'))], [['Calendar', 'Pick a date'], ['Depart', 'Return'], 'Close']);
    assert.deepEqual([triggers(section('partial')), dismiss(section('partial'))], [['달력 열기', '달력 열기'], '닫기']);
    // Languages without built-in text keep Korean text and format dates with Intl.
    const intl = await openCalendar(section('intl'));
    assert.equal(triggers(section('intl'))[0], '달력 열기');
    assert.equal(intl.month, new Intl.DateTimeFormat('ja-JP', { year:'numeric', month:'long', timeZone:'UTC' }).format(Date.UTC(2024, 1, 1, 12)));
  } finally { await f.dispose(); }
});

test('instances stay isolated and a language change updates open calendars and errors in place', async () => {
  const f = fixture();
  const view = locale => h('div', null,
    h(LocaleProvider, { locale }, h('section', { id:'switching' }, h(DatePicker, { label:'날짜', name:'date', defaultValue:'2024-02-29' }))),
    h(LocaleProvider, { locale:'ko' }, h('section', { id:'fixed' }, h(DatePicker, { label:'고정', defaultValue:'2024-02-29' }))));
  try {
    await f.render(view('en'));
    const switching = f.node.querySelector('#switching'), fixed = f.node.querySelector('#fixed');
    assert.deepEqual([triggers(switching), triggers(fixed)], [['Open calendar'], ['달력 열기']]);
    const calendar = await openCalendar(switching);
    assert.equal(calendar.month, 'February 2024');
    await f.render(view('ko'));
    assert.equal(calendar.popup.querySelector('.idsDatePicker-header strong').textContent, '2024년 2월');
    await f.render(view('en'));
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true })));

    const input = switching.querySelector('input');
    await act(async () => input.focus());
    await type(input, '2024-02-30');
    await act(async () => input.blur());
    const error = switching.querySelector('.idsDatePicker-error');
    assert.equal(error.textContent, 'Enter a valid date as YYYY-MM-DD.');
    assert.equal(input.validationMessage, 'Enter a valid date as YYYY-MM-DD.');
    await f.render(view('ko'));
    assert.equal(error.textContent, '올바른 날짜를 YYYY-MM-DD 형식으로 입력해주세요.');
    assert.equal(input.validationMessage, '올바른 날짜를 YYYY-MM-DD 형식으로 입력해주세요.');
    assert.equal(input.value, '2024-02-30');
    assert.equal(fixed.querySelector('.idsDatePicker-error').hidden, true);
  } finally { await f.dispose(); }
});

test('server markup with locales hydrates without mismatches', async () => {
  const tree = () => h('div', null,
    h(LocaleProvider, { locale:'en-US' }, fields(), h(LocaleProvider, { locale:'ko' }, fields())),
    fields({ toast:{ dismissLabel:'닫기' } }));
  const container = document.createElement('div');
  container.innerHTML = renderToString(tree());
  document.body.append(container);
  const inputs = [...container.querySelectorAll('input')];
  const errors = [], logged = [], original = console.error;
  console.error = (...args) => logged.push(args.map(String).join(' '));
  let root;
  try {
    await act(async () => { root = hydrateRoot(container, tree(), { onRecoverableError:error => errors.push(error.message) }); });
    assert.deepEqual(errors, []);
    assert.deepEqual(logged, []);
    assert.deepEqual([...container.querySelectorAll('input')], inputs, 'hydration reuses the server inputs');
    assert.deepEqual(triggers(container), ['Open calendar', 'Open calendar', '달력 열기', '달력 열기', '달력 열기', '달력 열기']);
  } finally {
    console.error = original;
    await act(async () => root?.unmount());
    container.remove();
  }
});
