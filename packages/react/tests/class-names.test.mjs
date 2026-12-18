import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// #44: classNames adds app classes to inner elements. Existing className and
// containerClassName keep their elements, and package classes stay first.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { TextField, Select, SearchSelect, MultiSelect } = await import('../dist/index.js');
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

test('TextField classNames reach each slot and keep className and containerClassName in place', async () => {
  const f = fixture();
  try {
    await f.render(h(TextField, {
      label: '이름', helperText: '두 글자 이상', error: '이름을 입력하세요.',
      className: 'app-input', containerClassName: 'app-field',
      classNames: { root: 'custom-root', label: 'custom-label', input: 'custom-input', helperText: 'custom-helper', error: 'custom-error' },
    }));
    const input = f.node.querySelector('input');
    assertClasses(input, ['idsField-input', 'app-input', 'custom-input'], 'input');
    assertClasses(f.node.firstElementChild, ['idsField-root', 'app-field', 'custom-root'], 'root');
    assertClasses(f.node.querySelector('label'), ['idsField-label', 'custom-label'], 'label');
    const [helper, error] = f.node.querySelectorAll('p');
    assertClasses(helper, ['idsField-helper', 'custom-helper'], 'helper');
    assertClasses(error, ['idsField-helper', 'idsField-error', 'custom-error'], 'error');
    assert.equal(input.getAttribute('aria-describedby'), `${helper.id} ${error.id}`, 'messages stay linked');
    assert.equal(f.node.querySelector('[classnames]'), null, 'classNames is not forwarded to the DOM');

    // Variant, label position and grouped inputs keep their package classes beside the app classes.
    await f.render(h(TextField, {
      label: '검색', type: 'search', variant: 'fill', labelPosition: 'left', alignment: 'end', prefix: '#',
      className: 'app-input', classNames: { root: 'custom-root', input: 'custom-input' },
    }));
    const root = f.node.firstElementChild;
    for (const name of ['idsField-root', 'idsField-horizontal', 'idsControl', 'idsField-fill', 'idsField-alignEnd', 'custom-root']) {
      assert.ok(root.classList.contains(name), `root keeps ${name}`);
    }
    assertClasses(f.node.querySelector('input'), ['idsField-input', 'app-input', 'custom-input'], 'grouped input');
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
  root: 'custom-root', label: 'custom-label', trigger: 'custom-trigger', popup: 'custom-popup',
  option: 'custom-option', helperText: 'custom-helper', error: 'custom-error',
};
const selects = [
  { name: 'Select', Component: Select, props: {}, trigger: ['idsSelect-trigger'] },
  { name: 'SearchSelect', Component: SearchSelect, props: {}, trigger: ['idsField-group', 'idsSelect-searchControl'] },
  { name: 'MultiSelect', Component: MultiSelect, props: { searchable: true }, trigger: ['idsSelect-trigger'] },
  { name: 'inline MultiSelect', Component: MultiSelect, props: { presentation: 'inline', defaultValue: ['design'] }, trigger: ['idsSelect-inlineControl'] },
];

for (const { name, Component, props, trigger } of selects) {
  test(`${name} classNames reach the root, trigger, popup, options and messages`, async () => {
    const f = fixture(), ref = React.createRef();
    try {
      await f.render(h(Component, {
        label: '팀', options, ref, helperText: '팀을 선택하세요.', error: '접근 권한을 확인하세요.',
        className: 'app-select', classNames: selectClassNames, variant: 'fill', ...props,
      }));
      assertClasses(f.node.firstElementChild, ['idsSelect-field', 'custom-root'], 'root is the outer field');
      assertClasses(f.node.querySelector('label'), ['idsField-label', 'custom-label'], 'label');
      const wrapper = f.node.querySelector('.idsSelect-root');
      assert.ok(wrapper.classList.contains('app-select'), 'className stays on the selection wrapper');
      assert.ok(wrapper.classList.contains('idsSelect-fill'), 'variant class stays');
      assert.equal(wrapper.classList.contains('custom-root'), false);
      const box = f.node.querySelector('.custom-trigger');
      assertClasses(box, [...trigger, 'custom-trigger'], 'trigger is the visible input box');
      assert.equal(f.node.querySelectorAll('.custom-trigger').length, 1);
      assert.ok(box === ref.current || box.contains(ref.current), 'trigger holds the public ref control');
      const [helper, error] = f.node.querySelectorAll('.idsField-helper');
      assertClasses(helper, ['idsField-helper', 'custom-helper'], 'helper');
      assertClasses(error, ['idsField-helper', 'idsField-error', 'custom-error'], 'error');
      const popup = f.node.querySelector('.idsSelect-popup:not(.idsSelect-valuesPopup)');
      assertClasses(popup, ['idsSelect-popup', 'custom-popup'], 'popup');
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

test('server markup applies the same classes before hydration', () => {
  const markup = renderToStaticMarkup(h(React.Fragment, null,
    h(TextField, { label: '이름', className: 'app-input', classNames: { input: 'custom-input', root: 'custom-root' } }),
    h(Select, { label: '팀', options, classNames: { trigger: 'custom-trigger', option: 'custom-option' } }),
  ));
  assert.match(markup, /class="idsField-root custom-root"/);
  assert.match(markup, /class="idsField-input app-input custom-input"/);
  assert.match(markup, /class="idsSelect-trigger custom-trigger"/);
  assert.match(markup, /class="idsSelect-option custom-option"/);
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
