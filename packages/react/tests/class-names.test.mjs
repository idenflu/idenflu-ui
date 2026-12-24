import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// classNames adds app classes to inner elements. className always targets the
// outer field that holds the label, control and messages, and package classes
// stay first.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const {
  TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, DatePicker, DateRangePicker,
  TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload, Checkbox, Radio, Switch,
} = await import('../dist/index.js');
const { createElement: h, act } = React;
const options = [{ value: 'design', label: '디자인' }, { value: 'dev', label: '개발' }];
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const classList = element => [...element.classList];
// Package classes come first, then className, then the classNames entry for the same element.
function assertClasses(element, expected, label) {
  assert.ok(element, `${label} exists`);
  assert.deepEqual(classList(element), expected, label);
}

test('TextField puts className on the outer field and classNames on each slot', async () => {
  const f = fixture();
  try {
    await f.render(h(TextField, {
      label: '이름', helperText: '두 글자 이상', error: '이름을 입력하세요.', className: 'app-field',
      classNames: { label: 'custom-label', input: 'custom-input', helperText: 'custom-helper', error: 'custom-error' },
    }));
    const input = f.node.querySelector('input');
    assertClasses(f.node.firstElementChild, ['idsField-root', 'app-field'], 'root');
    assertClasses(input, ['idsField-input', 'custom-input'], 'input');
    assertClasses(f.node.querySelector('label'), ['idsField-label', 'custom-label'], 'label');
    const [helper, error] = f.node.querySelectorAll('p');
    assertClasses(helper, ['idsField-helper', 'custom-helper'], 'helper');
    assertClasses(error, ['idsField-helper', 'idsField-error', 'custom-error'], 'error');
    assert.equal(input.getAttribute('aria-describedby'), `${helper.id} ${error.id}`, 'messages stay linked');
    assert.equal(f.node.querySelector('[classnames]'), null, 'classNames is not forwarded to the DOM');

    // Variant, label position and grouped inputs keep their package classes beside the app classes.
    await f.render(h(TextField, {
      label: '검색', type: 'search', variant: 'fill', labelPosition: 'left', alignment: 'end', prefix: '#',
      className: 'app-field', classNames: { input: 'custom-input' },
    }));
    const root = f.node.firstElementChild;
    for (const name of ['idsField-root', 'idsField-horizontal', 'idsControl', 'idsField-fill', 'idsField-alignEnd', 'app-field']) {
      assert.ok(root.classList.contains(name), `root keeps ${name}`);
    }
    assertClasses(f.node.querySelector('input'), ['idsField-input', 'custom-input'], 'grouped input');
    assert.equal(f.node.querySelector('input').parentElement.className, 'idsControl idsField-group', 'the group itself is not a classNames slot');

    // Without the props, the markup keeps only package classes.
    await f.render(h(TextField, { label: '이름', helperText: '도움말' }));
    assertClasses(f.node.querySelector('input'), ['idsField-input'], 'default input');
    assertClasses(f.node.firstElementChild, ['idsField-root'], 'default root');
    assertClasses(f.node.querySelector('label'), ['idsField-label'], 'default label');
    assertClasses(f.node.querySelector('p'), ['idsField-helper'], 'default helper');
  } finally { await f.dispose(); }
});

const selectClassNames = {
  label: 'custom-label', trigger: 'custom-trigger', popup: 'custom-popup',
  option: 'custom-option', helperText: 'custom-helper', error: 'custom-error',
};
const selects = [
  { name: 'Select', Component: Select, props: {}, trigger: ['idsSelect-trigger'] },
  { name: 'SearchSelect', Component: SearchSelect, props: {}, trigger: ['idsField-group', 'idsSelect-searchControl'] },
  { name: 'MultiSelect', Component: MultiSelect, props: { searchable: true }, trigger: ['idsSelect-trigger'] },
  { name: 'inline MultiSelect', Component: MultiSelect, props: { presentation: 'inline', defaultValue: ['design'] }, trigger: ['idsSelect-inlineControl'] },
];

for (const { name, Component, props, trigger } of selects) {
  test(`${name} puts className on the outer field and classNames on the trigger, popup, options and messages`, async () => {
    const f = fixture(), ref = React.createRef();
    try {
      await f.render(h(Component, {
        label: '팀', options, ref, helperText: '팀을 선택하세요.', error: '접근 권한을 확인하세요.',
        className: 'app-select', classNames: selectClassNames, variant: 'fill', ...props,
      }));
      assertClasses(f.node.firstElementChild, ['idsSelect-field', 'app-select'], 'className is on the outer field');
      assertClasses(f.node.querySelector('label'), ['idsField-label', 'custom-label'], 'label');
      const wrapper = f.node.querySelector('.idsSelect-root');
      assert.ok(wrapper.classList.contains('idsSelect-fill'), 'variant class stays');
      assert.equal(wrapper.classList.contains('app-select'), false, 'the selection wrapper no longer takes className');
      const box = f.node.querySelector('.custom-trigger');
      assertClasses(box, [...trigger, 'custom-trigger'], 'trigger is the visible input box');
      assert.equal(f.node.querySelectorAll('.custom-trigger').length, 1);
      assert.ok(box === ref.current || box.contains(ref.current), 'trigger holds the public ref control');
      const [helper, error] = f.node.querySelectorAll('.idsField-helper');
      assertClasses(helper, ['idsField-helper', 'custom-helper'], 'helper');
      assertClasses(error, ['idsField-helper', 'idsField-error', 'custom-error'], 'error');
      const popup = f.node.querySelector('.idsSelect-popup:not(.idsSelect-valuesPopup)');
      assertClasses(popup, ['idsSelect-popup', 'custom-popup'], 'popup');
      // Options exist only while the list is open.
      await act(async () => ref.current.click());
      const items = [...f.node.querySelectorAll('[role="option"]')];
      assert.equal(items.length, options.length);
      for (const item of items) assertClasses(item, ['idsSelect-option', 'custom-option'], 'option');
      assert.equal(f.node.querySelector('[classnames]'), null, 'classNames is not forwarded to the DOM');
    } finally { await f.dispose(); }
  });
}

test('inline read-only tags reuse the popup class for the full value list', async () => {
  const f = fixture();
  try {
    await f.render(h(MultiSelect, {
      label: '팀', options, presentation: 'inline', readOnly: true, maxVisibleTags: 0,
      defaultValue: ['design', 'dev'], classNames: { popup: 'custom-popup' },
    }));
    const values = f.node.querySelector('.idsSelect-valuesPopup');
    assertClasses(values, ['idsSelect-popup', 'idsSelect-valuesPopup', 'custom-popup'], 'values popup');
  } finally { await f.dispose(); }
});

const fieldClassNames = { label: 'custom-label', input: 'custom-input', helperText: 'custom-helper', error: 'custom-error' };
const pickerError = ['idsField-helper', 'idsField-error', 'idsDatePicker-error'];
const fields = [
  { name: 'TextArea', Component: TextArea, root: ['idsControl', 'idsField-root', 'idsTextArea-root'], input: ['idsField-input', 'idsTextArea-input'] },
  { name: 'NumberField', Component: NumberField, root: ['idsField-root', 'idsField-alignEnd'], input: ['idsField-input'] },
  { name: 'DatePicker', Component: DatePicker, root: ['idsField-root', 'idsDatePicker-root'], input: ['idsField-input'], errorBase: pickerError },
  { name: 'DateRangePicker', Component: DateRangePicker, root: ['idsField-root', 'idsDatePicker-root'], input: ['idsField-input'], inputs: 2, errorBase: pickerError },
  { name: 'TimePicker', Component: TimePicker, root: ['idsField-root', 'idsTimePicker-root'], input: ['idsField-input'] },
  { name: 'DateTimePicker', Component: DateTimePicker, root: ['idsField-root', 'idsDateTimePicker-root'], input: ['idsField-input'], errorBase: pickerError },
  { name: 'DateTimeRangePicker', Component: DateTimeRangePicker, root: ['idsField-root', 'idsDateTimePicker-root'], input: ['idsField-input'], inputs: 2, errorBase: pickerError },
  { name: 'FileUpload', Component: FileUpload, root: ['idsField-root', 'idsFileUpload-root'], input: ['idsFileUpload-input'], errorBase: ['idsFileUpload-error', 'idsField-helper', 'idsField-error'] },
];

for (const { name, Component, root, input, inputs = 1, errorBase = ['idsField-helper', 'idsField-error'] } of fields) {
  test(`${name} puts className on the outer field and classNames on the label, input and messages`, async () => {
    const f = fixture();
    try {
      await f.render(h(Component, { label: '항목', helperText: '도움말', className: 'app-field', classNames: fieldClassNames }));
      const field = f.node.firstElementChild;
      assertClasses(field, [...root, 'app-field'], 'className is on the outer field');
      assertClasses(field.querySelector('.idsField-label'), ['idsField-label', 'custom-label'], 'label');
      const controls = [...field.querySelectorAll('input, textarea')].filter(element => element.classList.contains('custom-input'));
      assert.equal(controls.length, inputs, 'every native input takes classNames.input');
      for (const control of controls) assertClasses(control, [...input, 'custom-input'], 'input');
      assertClasses(field.querySelector('.idsField-helper:not(.idsField-error)'), ['idsField-helper', 'custom-helper'], 'helper');
      assert.equal(f.node.querySelectorAll('.app-field').length, 1, 'className is applied once');

      await f.render(h(Component, { label: '항목', error: '확인이 필요합니다.', className: 'app-field', classNames: fieldClassNames }));
      assertClasses(f.node.querySelector('.idsField-error'), [...errorBase, 'custom-error'], 'error');
      assert.equal(f.node.querySelector('[classnames]'), null, 'classNames is not forwarded to the DOM');

      await f.render(h(Component, { label: '항목' }));
      assertClasses(f.node.firstElementChild, root, 'default root');
      assertClasses(f.node.querySelector('.idsField-label'), ['idsField-label'], 'default label');
    } finally { await f.dispose(); }
  });
}

for (const [name, Component] of [['Checkbox', Checkbox], ['Radio', Radio], ['Switch', Switch]]) {
  test(`${name} puts className on the outer element and classNames on the label, input and description`, async () => {
    const f = fixture(), ref = React.createRef();
    try {
      await f.render(h(Component, {
        ref, label: '알림', description: '변경 사항을 알려줍니다.', className: 'app-choice',
        classNames: { label: 'custom-label', input: 'custom-input', description: 'custom-description' },
      }));
      const root = f.node.firstElementChild;
      assertClasses(root, ['idsControl', 'idsSelection', `idsSelection-${name.toLowerCase()}`, 'app-choice'], 'root');
      assertClasses(root.querySelector('label'), ['idsSelection-label', 'custom-label'], 'label');
      assertClasses(ref.current, ['idsSelection-input', 'custom-input'], 'input');
      assertClasses(root.querySelector('.idsSelection-description'), ['idsSelection-description', 'custom-description'], 'description');
      assert.equal(f.node.querySelector('[classnames], [containerclassname]'), null);
    } finally { await f.dispose(); }
  });
}

test('server markup applies the same classes before hydration', () => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(TextField, { label: '이름', className: 'app-field', classNames: { input: 'custom-input' } }),
    h(Select, { label: '팀', options, className: 'app-select', classNames: { trigger: 'custom-trigger', popup: 'custom-popup' } }),
  ));
  assert.match(markup, /class="idsField-root app-field"/);
  assert.match(markup, /class="idsField-input custom-input"/);
  assert.match(markup, /class="idsSelect-field app-select"/);
  assert.match(markup, /class="idsSelect-trigger custom-trigger"/);
  assert.match(markup, /class="idsSelect-popup custom-popup"/);
});

test('classNames accepts only the documented keys for each component', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./class-names.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});

test('slot components add className after their package class and render nothing extra without it', async () => {
  const { AlertTitle, AlertDescription, SlideTitle, SlideDescription } = await import('../dist/index.js');
  const { CheckCircleIcon } = await import('../dist/icons/index.js');
  const markup = element => renderToStaticMarkup(element);
  for (const [component, base] of [[AlertTitle, 'idsAlert-title'], [AlertDescription, 'idsAlert-description'], [SlideTitle, 'idsSlides-title'], [SlideDescription, 'idsSlides-description']]) {
    assert.match(markup(h(component, null, '내용')), new RegExp(`class="${base}"`), base);
    assert.match(markup(h(component, { className: '' }, '내용')), new RegExp(`class="${base}"`), `${base} with an empty className`);
    assert.match(markup(h(component, { className: 'app-slot' }, '내용')), new RegExp(`class="${base} app-slot"`), `${base} with className`);
  }
  assert.match(markup(h(CheckCircleIcon)), /class="idsIcon"/);
  assert.match(markup(h(CheckCircleIcon, { className: '' })), /class="idsIcon"/);
  assert.match(markup(h(CheckCircleIcon, { className: 'app-icon' })), /class="idsIcon app-icon"/);
});
