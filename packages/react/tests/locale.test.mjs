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
const { LocaleProvider, useLocale, KanbanBoard, TransferList, DatePicker, DateRangePicker, Toast, TextField, NumberField, Select, MultiSelect, FileUpload, Pagination, Tabs, Table, CodeBlock, Spinner, Chip, Slides, DataGrid, DataState, TimePicker, DateTimePicker, DateTimeRangePicker } = await import('../dist/index.js');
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
  h(Toast, { onClose() {}, ...props.toast }, '저장했습니다.'));
const triggers = node => [...node.querySelectorAll('.idsField-action')].map(button => button.getAttribute('aria-label'));
const rangeLabels = node => [...node.querySelectorAll('.idsField-pickerRangeLabel')].map(label => label.textContent);
const dismiss = node => node.querySelector('.idsToast-dismiss').getAttribute('aria-label');
async function openCalendar(node, index = 0) {
  await act(async () => node.querySelectorAll('.idsField-action')[index].click());
  const popup = node.querySelector('.idsField-pickerPopup');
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
        h('section', { id:'props' }, fields({ date:{ messages:{ openCalendar:'Calendar' } }, range:{ startLabel:'Depart', messages:{ startLabel:'ignored', endLabel:'Return' } }, toast:{ closeLabel:'Close' } }))),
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
    const error = switching.querySelector('.idsField-error');
    assert.equal(error.textContent, 'Enter a valid date as YYYY-MM-DD.');
    assert.equal(input.validationMessage, 'Enter a valid date as YYYY-MM-DD.');
    await f.render(view('ko'));
    assert.equal(error.textContent, '올바른 날짜를 YYYY-MM-DD 형식으로 입력해주세요.');
    assert.equal(input.validationMessage, '올바른 날짜를 YYYY-MM-DD 형식으로 입력해주세요.');
    assert.equal(input.value, '2024-02-30');
    assert.equal(fixed.querySelector('.idsField-error').hidden, true);
  } finally { await f.dispose(); }
});

test('server markup with locales hydrates without mismatches', async () => {
  const tree = () => h('div', null,
    h(LocaleProvider, { locale:'en-US' }, fields(), h(LocaleProvider, { locale:'ko' }, fields())),
    fields({ toast:{ closeLabel:'닫기' } }));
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

// Content passed in by the app stays English, so any Hangul left in the markup is built-in text.
const widgets = () => h('form', null,
  h(TextField, { label:'Query', type:'search', required:true }),
  h(TextField, { label:h('b', null, 'Code'), type:'search' }),
  h(TextField, { label:h('b', null, 'Note'), clearable:true }),
  h(TextField, { label:'Secret', type:'password' }),
  h(TextField, { label:h('b', null, 'Pin'), type:'password' }),
  h(NumberField, { label:'Amount' }),
  h(NumberField, { label:h('b', null, 'Count') }),
  h(Select, { label:'Fruit', options:[{ value:'a', label:'Apple' }] }),
  h(MultiSelect, { label:'Tags', clearable:true, maxVisibleLabels:1, defaultValue:['a', 'b'], options:[{ value:'a', label:'Apple' }, { value:'b', label:'Banana' }] }),
  h(MultiSelect, { label:'Inline', presentation:'inline', clearable:true, defaultValue:['a'], options:[{ value:'a', label:'Apple' }] }),
  h(FileUpload, {}),
  h(Pagination, { page:2, pageCount:3, onPageChange() {} }),
  h(Tabs, { label:'Docs', onClose() {}, items:[{ value:'a', label:'Intro', content:'Hello', closable:true }, { value:'b', label:h('b', null, 'Icon'), content:'Icon', closable:true }] }),
  h(Table, null, h('tbody', null, h('tr', null, h('td', null, 'Cell')))),
  h(CodeBlock, { code:'const a = 1;', language:'ts' }),
  h(Spinner),
  h(Chip, { closable:true, onClose() {} }, 'Filter'),
  h(Chip, { closable:true, onClose() {}, closeLabel:undefined }, h('b', null, 'Icon')),
  h(Slides, { slides:['One', 'Two'], height:200 }),
  h(DataGrid, { label:'Orders', getRowId:row => row.id, getRowLabel:row => row.name, selectable:true, exportable:true, exportFormats:['csv', 'xlsx'], showColumnFilterToggle:true, defaultSelectedRowIds:['1'], defaultPageSize:5,
    rows:Array.from({ length:6 }, (_, index) => ({ id:String(index + 1), name:`Order ${index + 1}`, total:index })),
    columns:[{ id:'name', header:'Name', accessor:row => row.name, filter:'text' }, { id:'total', header:'Total', accessor:row => row.total, filter:'number' }] }),
  h(DataGrid, { label:'Empty', getRowId:row => row.id, rows:[], columns:[{ id:'name', header:'Name', accessor:row => row.name }] }),
  h(DataState, { load:async () => [], matches:() => true, renderItem:item => item, getKey:item => item }),
  h(TimePicker, { label:'Start time' }),
  h(TimePicker, { label:h('b', null, 'At') }),
  h(DateTimePicker, { label:'Meeting' }),
  h(DateTimeRangePicker, { label:'Stay' }));

test('English replaces the built-in text of every localized component', async () => {
  const korean = renderToString(widgets());
  for (const text of ['aria-label="Query 지우기"', 'aria-label="검색어 지우기"', 'aria-label="입력값 지우기"', 'aria-label="Secret 표시"', 'aria-label="비밀번호 표시"', '>필수<', 'aria-label="Amount 증가"', 'aria-label="값 감소"', '선택하세요', ' 외 1개', '>모두 지우기<', 'Inline 모두 지우기', 'Inline 선택 항목', 'Apple 제거', '첨부 파일', '파일 선택', 'aria-label="페이지 탐색"', '2페이지', 'Intro 탭 닫기', 'aria-label="탭 닫기"', 'aria-label="로딩 중"', 'Filter 제거', 'aria-label="제거"', 'aria-label="슬라이드"', '슬라이드 모음', '슬라이드 내용', '>이전<', '>다음<', 'Order 1 선택', '1–5 / 6개 항목', '1개 선택됨', '현재 페이지 전체 선택', 'Name 열 너비', '정렬 안 함', '페이지당 행 수', 'Orders 페이지 탐색', '검색어를 입력하세요', '등록된 데이터가 없습니다.', '등록된 항목이 없습니다.', '목록 불러오기', 'Start time 선택 열기', '시간 선택 열기', '날짜 및 시간 선택 열기', '기간 및 시간 선택 열기', '>시작 일시<', '>종료 일시<']) assert.ok(korean.includes(text), text);

  const english = renderToString(h(LocaleProvider, { locale:'en' }, widgets()));
  assert.deepEqual(english.match(/[\uac00-\ud7a3]+/g), null, 'no Korean text remains');
  for (const text of ['aria-label="Clear Query"', 'aria-label="Clear search"', 'aria-label="Clear input"', 'aria-label="Show Secret"', 'aria-label="Show Password"', '>Required<', 'aria-label="Increase Amount"', 'aria-label="Decrease Value"', '>Select<', ' and 1 more', '>Clear all<', 'Clear all Inline', 'Selected Inline', 'Remove Apple', 'Attachments', 'Choose files', 'aria-label="Pagination"', 'Page 2', 'Close Intro tab', 'aria-label="Close tab"', 'aria-label="Loading"', 'Remove Filter', 'aria-label="Remove"', 'aria-label="Slides"', 'carousel', 'Slide content', '>Previous<', '>Next<', 'Select Order 1', '1–5 of 6', '1 selected', 'Select all on this page', 'Name column width', 'Not sorted', 'Rows per page', 'Orders pagination', 'Enter a search term', 'No data yet.', 'No items yet.', 'Load list', 'Open Start time picker', 'Open Time picker', 'Open date and time picker', 'Open date and time range picker', '>Start<', '>End<']) assert.ok(english.includes(text), text);
});

test('new action labels inherit defaults and respect nested partial dictionaries', async () => {
  const { useLocale } = await import('../dist/index.js');
  function Labels() {
    const { select, pagination, tabs, fileUpload, dataGrid } = useLocale().messages;
    return h('div', null, [
      select.clearSelection('Team'), select.selectResults(1), select.deselectResults(2),
      pagination.jumpRange(3, 7), pagination.go, tabs.allTabs, tabs.previousTabs, tabs.nextTabs, tabs.menuActions, tabs.closeOthers, tabs.closeAll, fileUpload.addFiles, dataGrid.resetColumns,
    ].join(' / '));
  }
  const labels = locale => renderToString(
    h(LocaleProvider, { locale, messages: { pagination: { go: 'OK' } } },
      h(LocaleProvider, { messages: { pagination: { go: undefined }, select: { selectResults: undefined } } },
        h(Labels))));
  assert.equal(labels('ko'), '<div>Team 선택 지우기 / 검색 결과 1개 선택 / 검색 결과 2개 해제 / 3~7페이지 바로 이동 / OK / 전체 탭 / 이전 탭 보기 / 다음 탭 보기 / 탭 작업 / 다른 탭 닫기 / 모두 닫기 / 파일 추가 / 기본 열 복원</div>');
  assert.equal(labels('en'), '<div>Clear selection for Team / Select 1 result / Deselect 2 results / Jump to a page, 3–7 / OK / All tabs / Show previous tabs / Show next tabs / Tab actions / Close other tabs / Close all tabs / Add files / Restore default columns</div>');
});

test('English validation messages come from the provider', async () => {
  const f = fixture();
  try {
    await f.render(h(LocaleProvider, { locale:'en' }, h('form', null,
      h(NumberField, { label:'Amount', min:'1', max:'9' }),
      h(FileUpload, { accept:'.png', invalidFileBehavior:'keep' }))));
    const input = f.node.querySelector('input[inputmode]') ?? f.node.querySelector('.idsNumberField-input, input:not([type=file])');
    const check = async value => {
      await type(input, value);
      await act(async () => input.dispatchEvent(new FocusEvent('blur', { bubbles:true })));
      await act(async () => input.dispatchEvent(new FocusEvent('focusout', { bubbles:true })));
      return input.validationMessage;
    };
    assert.equal(await check('abc'), 'Enter a number.');
    assert.equal(await check('1.5'), 'Enter a whole number.');
    assert.equal(await check('0'), 'Enter 1 or more.');
    assert.equal(await check('10'), 'Enter 9 or less.');
  } finally { await f.dispose(); }
});

test('English time and date-time popups use the provider text and calendar names', async () => {
  const f = fixture();
  try {
    await f.render(h(LocaleProvider, { locale:'en' }, h('form', null,
      h(TimePicker, { label:'Start time', defaultValue:'09:30' }),
      h(DateTimePicker, { label:'Meeting', defaultValue:'2024-02-29T09:30' }))));
    const popupText = async index => {
      await act(async () => f.node.querySelectorAll('button[aria-haspopup="dialog"]')[index].click());
      const popup = [...f.node.ownerDocument.querySelectorAll('.idsField-pickerPopup')].pop();
      const text = popup.textContent;
      await act(async () => popup.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true })));
      return text;
    };
    const time = await popupText(0);
    for (const label of ['Hour', 'Minute', 'Cancel', 'Done']) assert.ok(time.includes(label), label);
    const dateTime = await popupText(1);
    for (const label of ['February 2024', 'Sun', 'Sat', 'Hour', 'Minute']) assert.ok(dateTime.includes(label), label);
    assert.deepEqual(`${time}${dateTime}`.match(/[\uac00-\ud7a3]+/g), null, 'no Korean text remains');
  } finally { await f.dispose(); }
});

test('useLocale and large components share one text through nested providers', async () => {
  const seen = {};
  const Probe = ({ name }) => { seen[name] = useLocale(); return null; };
  const list = h(TransferList, { label:'권한', items:[] });
  const f = fixture();
  const tree = () => h('div', null, h(Probe, { name:'none' }),
    h(LocaleProvider, { locale:'en-US', messages:{ splitButton:{ menuUnnamed:'Options' }, colorPicker:{ palette:'Colors' }, transferList:{ source:'Unused', target:undefined }, ganttChart:{ today:'Now' } } },
      h(Probe, { name:'outer' }), h('section', { id:'outer' }, list),
      h(LocaleProvider, { messages:{ colorPicker:{ recent:'History' }, transferList:{ target:'Used' }, richTextEditor:{ undo:'Back' } } },
        h(Probe, { name:'inner' }), h('section', { id:'inner' }, list)),
      h(LocaleProvider, { locale:'ko' }, h(Probe, { name:'korean' }))),
    h(LocaleProvider, { locale:'ja' }, h(Probe, { name:'other' })));
  try {
    await f.render(tree());
    const { none, outer, inner, korean, other } = seen;
    for (const { messages } of [none, outer, inner, korean, other])
      for (const group of ['select', 'dataGrid', 'imageViewer', 'kanbanBoard', 'ganttChart', 'transferList', 'richTextEditor']) assert.ok(messages[group], group);
    assert.deepEqual([none.locale, outer.locale, inner.locale, korean.locale, other.locale], ['ko', 'en-US', 'en-US', 'ko', 'ja']);
    assert.equal(inner.messages.splitButton.menuUnnamed, 'Options');
    assert.deepEqual([inner.messages.colorPicker.palette, inner.messages.colorPicker.recent], ['Colors', 'History']);
    assert.equal(outer.messages.colorPicker.recent, 'Recent colors');
    assert.equal(korean.messages.splitButton.menu('저장'), '저장 추가 작업');
    assert.deepEqual([outer.messages.transferList.source, outer.messages.ganttChart.today, outer.messages.richTextEditor.undo], ['Unused', 'Now', 'Undo']);
    assert.notEqual(outer.messages.transferList.target, undefined, 'an undefined entry keeps the built-in text');
    // Without a locale the outer changes stay; another locale starts over.
    assert.deepEqual([inner.messages.transferList.source, inner.messages.transferList.target, inner.messages.ganttChart.today, inner.messages.richTextEditor.undo], ['Unused', 'Used', 'Now', 'Back']);
    assert.deepEqual(korean.messages.ganttChart, none.messages.ganttChart);
    assert.deepEqual([korean.messages.richTextEditor.undo, other.messages.richTextEditor.undo], ['실행 취소', '실행 취소']);
    const shown = id => f.node.querySelector(`#${id}`).textContent;
    assert.match(shown('outer'), /Unused/);
    assert.match(shown('inner'), /Unused/);
    assert.match(shown('inner'), /Used/);
    assert.equal(renderToString(h(LocaleProvider, { locale:'en' }, h(KanbanBoard, { label:'Work', columns:[{ id:'todo', title:'To do' }], cards:[], getColumnId:card => card.columnId, onCardMove() {} }))).match(/[가-힣]/), null);
    // The object stays the same while nothing changes, so apps can depend on it.
    await f.render(tree());
    assert.equal(seen.none, none);
  } finally { await f.dispose(); }
});
