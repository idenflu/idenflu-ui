import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// Issue #28: variant="fill" for DatePicker, DateRangePicker, TimePicker, DateTimePicker and DateTimeRangePicker.
// jsdom hides [popover] without implementing showPopover, so show popups as browsers without the Popover API do.
const dom = new JSDOM('<!doctype html><html><head><style>[popover]{display:block}</style></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
// The popups close when their anchor has no layout box, so give every element a visible box.
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 660, width: 560, height: 38, x: 100, y: 100, toJSON() {} });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { DatePicker, DateRangePicker, TimePicker, DateTimePicker, DateTimeRangePicker } = await import('../dist/index.js');
const { createElement: h, act } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    render: element => act(async () => root.render(element)),
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}
const click = async node => { assert.ok(node, 'expected an available control'); await act(async () => node.click()); };
const key = async (node, value, options = {}) => {
  assert.ok(node, 'expected a focused control');
  await act(async () => node.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...options })));
};
const focus = node => act(async () => node.focus());
async function edit(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const formValues = form => Object.fromEntries(new dom.window.FormData(form));
const button = (node, text) => [...node.querySelectorAll('button')].find(element => element.textContent.trim() === text);
const timeOption = (node, column, text) => [...node.querySelectorAll(`.idsTimePicker-list[aria-label="${column}"] [role="option"]`)].find(option => option.textContent.trim() === text);
const day = (node, label) => node.querySelector(`.idsDatePicker-day[aria-label="${label}"]`);

// Removes the single fill class from rendered markup so the rest of the tree can be compared exactly.
function withoutFill(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const filled = template.content.querySelectorAll('.idsField-fill');
  assert.equal(filled.length, 1, 'idsField-fill is applied to exactly one element');
  assert.ok(filled[0].classList.contains('idsField-root'), 'the fill class belongs to the field root');
  filled[0].classList.remove('idsField-fill');
  return template.innerHTML;
}
function normalized(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.innerHTML;
}

const cases = [
  ['DatePicker', DatePicker, [
    { label: '등록일' },
    { label: '마감일', name: 'due', defaultValue: '2026-11-12', min: '2026-11-01', max: '2026-11-30', helperText: '11월 안에서 선택', required: true, size: 'lg' },
    { label: '오류', defaultValue: '2026-11-12', error: '날짜를 확인해주세요.', className: 'app-date', 'aria-describedby': 'external-help' },
    { label: '비활성', disabled: true },
    { label: '읽기 전용', defaultValue: '2026-11-12', readOnly: true, size: 'sm' },
  ]],
  ['DateRangePicker', DateRangePicker, [
    { label: '조회 기간' },
    { label: '계약 기간', name: 'contract', defaultValue: ['2026-01-01', '2026-12-31'], startLabel: '계약 시작일', endLabel: '계약 종료일', helperText: '연 단위' },
    { label: '오류', defaultValue: ['2026-11-12', '2026-11-14'], error: '기간을 확인해주세요.', className: 'app-range' },
    { label: '비활성', disabled: true, size: 'sm' },
    { label: '읽기 전용', defaultValue: ['2026-11-02', '2026-11-06'], readOnly: true },
  ]],
  ['TimePicker', TimePicker, [
    { label: '출근 시간' },
    { label: '회의 시간', name: 'meeting', defaultValue: '10:30', minuteStep: 15, min: '09:00', max: '18:00', helperText: '15분 단위', required: true },
    { label: '정밀 시간', defaultValue: '09:30:15', showSeconds: true, secondStep: 5, error: '시간을 확인해주세요.', className: 'app-time', size: 'lg' },
    { label: '비활성', defaultValue: '09:30', disabled: true },
    { label: '읽기 전용', defaultValue: '18:00', readOnly: true },
  ]],
  ['DateTimePicker', DateTimePicker, [
    { label: '게시 일시' },
    { label: '발송 일시', name: 'sendAt', defaultValue: '2026-11-12T14:30', minuteStep: 15, helperText: '15분 단위', required: true },
    { label: '정밀 일시', defaultValue: '2026-11-12T14:30:15', showSeconds: true, error: '일시를 확인해주세요.', className: 'app-datetime' },
    { label: '비활성', defaultValue: '2026-11-12T18:00', disabled: true, size: 'sm' },
    { label: '읽기 전용', defaultValue: '2026-11-12T18:00', readOnly: true },
  ]],
  ['DateTimeRangePicker', DateTimeRangePicker, [
    { label: '점검 기간' },
    { label: '행사 기간', name: 'event', defaultValue: ['2026-11-12T10:00', '2026-11-14T18:00'], startLabel: '행사 시작', endLabel: '행사 종료', minuteStep: 30 },
    { label: '오류', defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], error: '기간을 확인해주세요.', className: 'app-range', size: 'lg' },
    { label: '비활성', disabled: true },
    { label: '읽기 전용', defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], readOnly: true },
  ]],
];

for (const [name, Component, propsList] of cases) {
  test(`${name} applies the app popup class only to its open dialog`, async () => {
    const f = fixture();
    try {
      await f.render(h(Component, { label: name, classNames: { popup: 'app-dialog' } }));
      const trigger = f.container.querySelector('button[aria-haspopup=dialog]');
      assert.equal(f.container.querySelector('.app-dialog'), null);
      await click(trigger);
      const dialogs = f.container.querySelectorAll('.app-dialog');
      assert.equal(dialogs.length, 1);
      assert.equal(dialogs[0].getAttribute('role'), 'dialog');
      assert.equal(trigger.getAttribute('aria-expanded'), 'true');
      await key(document.activeElement, 'Escape');
      assert.equal(f.container.querySelector('.app-dialog'), null);
      assert.equal(document.activeElement, trigger);
    } finally { await f.dispose(); }
  });

  test(`${name} renders the same markup when variant is omitted or default, and fill only adds its root class`, () => {
    for (const props of propsList) {
      const omitted = renderToStaticMarkup(h(Component, props));
      assert.equal(renderToStaticMarkup(h(Component, { ...props, variant: 'default' })), omitted, `${props.label}: default matches omitted`);
      assert.doesNotMatch(omitted, /idsField-fill/);
      const fill = renderToStaticMarkup(h(Component, { ...props, variant: 'fill' }));
      assert.equal(withoutFill(fill), normalized(omitted), `${props.label}: fill changes only the root class`);
      assert.doesNotMatch(fill, /\svariant=/, 'variant is not forwarded to the DOM');
    }
  });
}

test('fill puts each picker input, range separator and popup button in the one filled group', () => {
  const template = document.createElement('template');
  template.innerHTML = renderToStaticMarkup(h(React.Fragment, null,
    h(DatePicker, { label: '등록일', variant: 'fill', helperText: '도움말', error: '오류' }),
    h(DateRangePicker, { label: '조회 기간', variant: 'fill' }),
    h(TimePicker, { label: '회의 시간', variant: 'fill', helperText: '도움말', error: '오류' }),
    h(DateTimePicker, { label: '게시 일시', variant: 'fill' }),
    h(DateTimeRangePicker, { label: '점검 기간', variant: 'fill' }),
  ));
  const roots = [...template.content.children];
  assert.deepEqual(roots.map(root => root.matches('.idsField-root.idsField-fill')), [true, true, true, true, true]);
  for (const [index, root] of roots.entries()) {
    const range = index === 1 || index === 4;
    assert.ok(root.querySelector(':scope > .idsField-label'), 'the filled root owns the label');
    const groups = root.querySelectorAll('.idsField-group');
    assert.equal(groups.length, 1);
    assert.equal(root.querySelector(':scope > .idsField-body > .idsField-group'), groups[0], 'the filled group sits directly in the field body');
    const parts = [...groups[0].children]
      .filter(node => !node.matches('label'))
      .map(node => node.matches('.idsField-input') ? 'input' : node.matches('.idsField-pickerRangeSeparator') ? 'separator' : node.matches('.idsField-action') ? 'button' : node.tagName);
    assert.deepEqual(parts, range ? ['input', 'separator', 'input', 'button'] : ['input', 'button']);
    assert.equal(root.querySelectorAll('.idsField-fill').length, 0, 'no inner element carries a fill class');
  }
  // Messages are direct children of the root, where the shared fill rules adjust the dark error color.
  assert.ok(roots[0].querySelector(':scope > .idsField-error'));
  assert.ok(roots[2].querySelector(':scope > .idsField-error'));
});

test('fill DatePicker keeps calendar opening, keyboard movement, selection, Escape and focus return', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DatePicker, { label: '등록일', name: 'date', variant: 'fill', defaultValue: '2026-11-12', onValueChange: value => changes.push(value) })));
    const root = f.container.querySelector('.idsField-root'), trigger = root.querySelector('.idsField-action');
    assert.ok(root.classList.contains('idsField-fill'));
    await click(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    const popup = root.querySelector('.idsField-pickerPopup');
    assert.ok(popup);
    assert.equal(popup.closest('.idsField-group'), null, 'the calendar is outside the filled group');
    assert.equal(document.activeElement.getAttribute('aria-label'), '2026년 11월 12일');
    await key(document.activeElement, 'ArrowRight');
    assert.equal(document.activeElement.getAttribute('aria-label'), '2026년 11월 13일');
    await click(document.activeElement);
    assert.deepEqual(changes, ['2026-11-13']);
    assert.equal(root.querySelector('.idsField-pickerPopup'), null);
    assert.equal(document.activeElement, trigger, 'focus returns to the calendar button');
    assert.deepEqual(formValues(f.container.querySelector('form')), { date: '2026-11-13' });

    await click(trigger);
    await key(document.activeElement, 'Escape');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(root.querySelector('.idsField-pickerPopup'), null);
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(changes, ['2026-11-13']);
  } finally { await f.dispose(); }
});

test('fill DateRangePicker keeps focus movement between its inputs, typed values, calendar range and reset', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DateRangePicker, {
      label: '조회 기간', name: 'period', variant: 'fill', startLabel: '조회 시작일', endLabel: '조회 종료일',
      defaultValue: ['2026-11-02', '2026-11-06'], onValueChange: value => changes.push(value),
    })));
    const form = f.container.querySelector('form'), group = form.querySelector('.idsField-group');
    const [start, end] = form.querySelectorAll('.idsField-input');
    assert.deepEqual([start.parentElement, end.parentElement], [group, group]);
    assert.equal(form.querySelector(`label[for="${start.id}"]`).textContent, '조회 시작일');
    assert.equal(form.querySelector(`label[for="${end.id}"]`).textContent, '조회 종료일');
    await focus(start);
    assert.equal(document.activeElement, start);
    await focus(end);
    assert.equal(document.activeElement, end);
    assert.deepEqual([start.value, end.value], ['2026-11-02', '2026-11-06']);
    await edit(end, '20261110');
    await key(end, 'Enter');
    assert.deepEqual(changes.at(-1), ['2026-11-02', '2026-11-10']);
    assert.equal(end.value, '2026-11-10');

    await click(form.querySelector('.idsField-action'));
    assert.equal(form.querySelector('.idsField-pickerPopup').closest('.idsField-group'), null);
    await click(day(form, '2026년 11월 20일'));
    assert.deepEqual(changes.at(-1), ['2026-11-20', null]);
    await click(day(form, '2026년 11월 18일'));
    assert.deepEqual(changes.at(-1), ['2026-11-18', '2026-11-20']);
    assert.equal(form.querySelector('.idsField-pickerPopup'), null);
    assert.deepEqual(formValues(form), { 'period-start': '2026-11-18', 'period-end': '2026-11-20' });

    await act(async () => form.reset());
    assert.deepEqual([start.value, end.value], ['2026-11-02', '2026-11-06']);
  } finally { await f.dispose(); }
});

test('fill TimePicker keeps keyboard opening, pending choices, confirmation and Escape', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TimePicker, { label: '회의 시간', name: 'time', variant: 'fill', defaultValue: '10:30', minuteStep: 15, onValueChange: value => changes.push(value) })));
    const root = f.container.querySelector('.idsField-root');
    const input = root.querySelector('.idsField-input'), trigger = root.querySelector('.idsField-action');
    assert.ok(root.classList.contains('idsField-fill'));
    await focus(input);
    await key(input, 'ArrowDown', { altKey: true });
    const popup = root.querySelector('.idsTimePicker-popup');
    assert.ok(popup);
    assert.equal(popup.closest('.idsField-group'), null, 'the time panel is outside the filled group');
    assert.equal(document.activeElement, timeOption(root, '시', '10'));
    await click(timeOption(root, '시', '14'));
    await click(timeOption(root, '분', '45'));
    assert.deepEqual(changes, [], 'choices stay pending until confirmation');
    await click(button(popup, '확인'));
    assert.deepEqual(changes, ['14:45']);
    assert.equal(input.value, '14:45');
    assert.equal(document.activeElement, trigger);

    await click(trigger);
    await click(timeOption(root, '시', '09'));
    await key(document.activeElement, 'Escape');
    assert.equal(root.querySelector('.idsTimePicker-popup'), null);
    assert.equal(input.value, '14:45');
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(formValues(f.container.querySelector('form')), { time: '14:45' });
  } finally { await f.dispose(); }
});

test('fill DateTimePicker keeps keyboard opening, Escape and pending calendar and time choices', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DateTimePicker, { label: '발송 일시', name: 'sendAt', variant: 'fill', defaultValue: '2026-11-12T14:30', minuteStep: 15, onValueChange: value => changes.push(value) })));
    const root = f.container.querySelector('.idsField-root');
    const input = root.querySelector('.idsField-input'), trigger = root.querySelector('.idsField-action');
    assert.ok(root.classList.contains('idsField-fill'));
    await focus(input);
    await key(input, 'ArrowDown', { altKey: true });
    assert.equal(f.container.querySelector('.idsDateTimePicker-popup').closest('.idsField-group'), null);
    await key(document.activeElement, 'ArrowRight');
    assert.equal(document.activeElement.getAttribute('aria-label'), '2026년 11월 13일');
    await key(document.activeElement, 'Escape');
    assert.equal(f.container.querySelector('.idsDateTimePicker-popup'), null);
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(changes, []);

    await click(trigger);
    await click(day(f.container, '2026년 11월 13일'));
    await click(timeOption(f.container, '시', '15'));
    await click(timeOption(f.container, '분', '45'));
    assert.deepEqual(changes, [], 'choices stay pending until confirmation');
    await click(button(f.container.querySelector('.idsDateTimePicker-popup'), '확인'));
    assert.deepEqual(changes, ['2026-11-13T15:45']);
    assert.equal(f.container.querySelector('.idsDateTimePicker-popup'), null);
    assert.equal(input.value, '2026-11-13 15:45');
    assert.deepEqual(formValues(f.container.querySelector('form')), { sendAt: '2026-11-13T15:45' });
  } finally { await f.dispose(); }
});

test('fill DateTimeRangePicker keeps focus movement between its inputs and confirms both endpoints together', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(DateTimeRangePicker, {
      label: '점검 기간', name: 'check', variant: 'fill', startLabel: '점검 시작 일시', endLabel: '점검 종료 일시',
      defaultValue: ['2026-11-12T09:00', '2026-11-12T17:30'], minuteStep: 30, onValueChange: value => changes.push(value),
    })));
    const form = f.container.querySelector('form'), root = form.querySelector('.idsField-root');
    const group = root.querySelector(':scope > .idsField-body > .idsField-group');
    const [start, end] = group.querySelectorAll('.idsField-input'), trigger = group.querySelector('.idsField-action');
    assert.ok(root.classList.contains('idsField-fill'));
    await focus(start);
    assert.equal(document.activeElement, start);
    await focus(end);
    assert.equal(document.activeElement, end);
    assert.deepEqual([start.value, end.value], ['2026-11-12 09:00', '2026-11-12 17:30']);
    await edit(end, '2026-11-12 12:30');
    await key(end, 'Enter');
    assert.deepEqual(changes.at(-1), ['2026-11-12T09:00', '2026-11-12T12:30']);

    await click(trigger);
    const popup = form.querySelector('.idsDateTimePicker-popup');
    assert.equal(popup.closest('.idsField-group'), null, 'the range panel is outside the filled group');
    const published = changes.length;
    await click(popup.querySelector('.idsDateTimePicker-rangeTab[aria-label="점검 종료 일시"]'));
    await click(timeOption(form, '시', '16'));
    assert.equal(changes.length, published, 'choices stay pending until confirmation');
    await click(button(popup, '확인'));
    assert.deepEqual(changes.at(-1), ['2026-11-12T09:00', '2026-11-12T16:30']);
    assert.deepEqual([start.value, end.value], ['2026-11-12 09:00', '2026-11-12 16:30']);
    assert.deepEqual(formValues(form), { 'check-start': '2026-11-12T09:00', 'check-end': '2026-11-12T16:30' });
  } finally { await f.dispose(); }
});

test('disabled and read-only fill pickers keep the popup button unavailable', async () => {
  const pickers = [
    [DatePicker, '2026-11-12'],
    [DateRangePicker, ['2026-11-02', '2026-11-06']],
    [TimePicker, '10:30'],
    [DateTimePicker, '2026-11-12T14:30'],
    [DateTimeRangePicker, ['2026-11-12T09:00', '2026-11-12T17:30']],
  ];
  for (const [Component, defaultValue] of pickers) {
    for (const state of ['disabled', 'readOnly']) {
      const f = fixture();
      try {
        await f.render(h(Component, { label: '상태', variant: 'fill', defaultValue, [state]: true }));
        const root = f.container.querySelector('.idsField-root'), trigger = root.querySelector('.idsField-action');
        assert.ok(root.classList.contains('idsField-fill'));
        assert.equal(trigger.disabled, true, `${Component.displayName ?? Component.render?.name} ${state} button`);
        await click(trigger);
        assert.equal(trigger.getAttribute('aria-expanded'), 'false');
        assert.equal(root.querySelector('[role="dialog"]'), null);
        for (const input of root.querySelectorAll('.idsField-input')) {
          assert.equal(state === 'disabled' ? input.disabled : input.readOnly, true);
          if (state === 'readOnly') {
            await focus(input);
            assert.equal(document.activeElement, input, 'read-only inputs stay focusable');
          }
        }
      } finally { await f.dispose(); }
    }
  }
});

test('the five pickers accept only the default and fill variants in their public types', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./picker-variant.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
