import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// Every field takes a React node as error. The message never reaches native
// validation, so the app decides whether its own error blocks submitting.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const {
  TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, DatePicker, DateRangePicker,
  TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload,
} = await import('../dist/index.js');
const { createElement: h, act } = React;
const options = [{ value: 'design', label: '디자인' }];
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

const message = () => h(React.Fragment, null, h('strong', null, '날짜'), '를 ', h('em', null, '다시'), ' 확인하세요.');
const fields = [
  ['TextField', TextField, {}],
  ['TextArea', TextArea, {}],
  ['NumberField', NumberField, {}, true],
  ['Select', Select, { options }],
  ['SearchSelect', SearchSelect, { options }],
  ['MultiSelect', MultiSelect, { options }],
  ['DatePicker', DatePicker, {}, true],
  ['DateRangePicker', DateRangePicker, {}, true],
  ['TimePicker', TimePicker, {}, true],
  ['DateTimePicker', DateTimePicker, {}, true],
  ['DateTimeRangePicker', DateTimeRangePicker, {}, true],
  ['FileUpload', FileUpload, {}],
];
// The controls that carry the error description and invalid state.
const controlsOf = node => [...node.querySelectorAll('[aria-describedby]')].filter(element => element.matches('input, textarea, button[role=combobox]'));

for (const [name, Component, props, validates] of fields) {
  test(`${name} renders a React node error and links it to the control`, async () => {
    const f = fixture();
    try {
      await f.render(h(Component, { ...props, label: name, error: message() }));
      const error = f.node.querySelector('.idsField-error');
      assert.ok(error && !error.hidden, 'the error is visible');
      assert.equal(error.querySelector('strong')?.textContent, '날짜', 'markup inside the error is kept');
      assert.equal(error.textContent, '날짜를 다시 확인하세요.');
      const controls = controlsOf(f.node);
      assert.ok(controls.length > 0);
      for (const control of controls) {
        assert.equal(control.getAttribute('aria-invalid'), 'true', 'the control is invalid');
        assert.ok(control.getAttribute('aria-describedby').split(' ').includes(error.id), 'the error describes the control');
        if (validates) assert.equal(control.validationMessage, '', 'native validation ignores the error');
      }

      if (validates) {
        for (const other of ['형식을 확인하세요.', h(Icon, { name: 'warning' })]) {
          await f.render(h(Component, { ...props, label: name, error: other }));
          for (const control of controlsOf(f.node)) {
            assert.equal(control.getAttribute('aria-invalid'), 'true');
            assert.equal(control.validationMessage, '', 'text and icon errors stay out of native validation');
          }
        }
      }

      for (const empty of [undefined, null, false, '']) {
        await f.render(h(Component, { ...props, label: name, error: empty }));
        const shown = f.node.querySelector('.idsField-error');
        assert.ok(!shown || shown.hidden, `${String(empty)} shows no error`);
        for (const control of controlsOf(f.node)) {
          assert.notEqual(control.getAttribute('aria-invalid'), 'true', `${String(empty)} keeps the control valid`);
          if (validates) assert.equal(control.validationMessage, '', `${String(empty)} sets no custom validity`);
        }
      }
    } finally { await f.dispose(); }
  });
}

test('error accepts a React node on every field', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./field-error.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
