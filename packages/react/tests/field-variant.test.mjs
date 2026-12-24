import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect } = await import('../dist/index.js');
const { createElement: h, act } = React;
after(() => dom.window.close());

const options = [{ value: 'design', label: '디자인' }, { value: 'development', label: '개발' }, { value: 'operations', label: '운영', disabled: true }];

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
const click = node => { assert.ok(node, 'expected a clickable element'); return act(async () => node.click()); };
const key = (node, value) => act(async () => node.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true })));
const nativeValue = (input, value) => {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set;
  setter.call(input, value);
  return act(async () => input.dispatchEvent(new Event('input', { bubbles: true })));
};

// Removes the single fill class from rendered markup so the rest of the tree can be compared exactly.
function withoutFill(markup, fillClass) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const filled = template.content.querySelectorAll(`.${fillClass}`);
  assert.equal(filled.length, 1, `${fillClass} is applied to exactly one root`);
  filled[0].classList.remove(fillClass);
  return template.innerHTML;
}
function normalized(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.innerHTML;
}

const cases = [
  ['TextField', TextField, 'idsField-fill', [
    { label: '이름', defaultValue: '프로젝트' },
    { label: '검색', type: 'search', defaultValue: '디자인', prefix: h(Icon, { name: 'search' }), prefixDecorative: true },
    { label: '비밀번호', type: 'password', defaultValue: 'secret', action: h('button', { type: 'button' }, '확인') },
    { label: '웹사이트', prefix: 'https://', suffix: '.app', helperText: '주소', error: '주소 확인', labelPosition: 'left', size: 'lg', alignment: 'center' },
    { label: '비활성', disabled: true, placeholder: '입력 불가', prefix: h(Icon, { name: 'user' }), prefixDecorative: true },
    { label: '읽기 전용', readOnly: true, defaultValue: 'IDN-1024', className: 'app-field', classNames: { input: 'app-input' } },
    { label: '숨긴 라벨', hideLabel: true, required: true },
  ]],
  ['TextArea', TextArea, 'idsField-fill', [
    { label: '설명', rows: 4, defaultValue: '여러 줄' },
    { label: '오류', error: '내용 확인', helperText: '도움말', required: true },
    { label: '비활성', disabled: true, placeholder: '입력 불가', className: 'app-field' },
  ]],
  ['NumberField', NumberField, 'idsField-fill', [
    { label: '수량', unit: '개' },
    { label: '좌석', defaultValue: '5', min: '0', max: '5', unit: '석', helperText: '최대 5석' },
    { label: '금액', defaultValue: '12500', grouping: true, error: '금액 확인', prefix: '약', suffix: '이상', labelPosition: 'left', size: 'sm' },
    { label: '비활성', defaultValue: '0', disabled: true, className: 'app-field' },
    { label: '읽기 전용', defaultValue: '3', readOnly: true },
  ]],
  ['Select', Select, 'idsSelect-fill', [
    { label: '담당 팀', options, defaultValue: 'design', prefixIcon: h(Icon, { name: 'list' }) },
    { label: '오류', options, error: '팀 확인', helperText: '도움말', required: true, placeholder: '팀 선택' },
    { label: '비활성', options, disabled: true, className: 'app-select' },
    { label: '읽기 전용', options, defaultValue: 'development', readOnly: true, size: 'sm', hideLabel: true },
  ]],
  ['SearchSelect', SearchSelect, 'idsSelect-fill', [
    { label: '팀 검색', options, defaultValue: 'design', prefixIcon: h(Icon, { name: 'search' }) },
    { label: '오류', options, error: '팀 확인', helperText: '도움말', required: true, placeholder: '팀 검색' },
    { label: '비활성', options, disabled: true, className: 'app-select' },
    { label: '읽기 전용', options, defaultValue: 'development', readOnly: true, size: 'sm', hideLabel: true },
  ]],
  ['MultiSelect', MultiSelect, 'idsSelect-fill', [
    { label: '참여 팀', options, defaultValue: ['design'], clearable: true, prefixIcon: h(Icon, { name: 'list' }) },
    { label: '검색 팀', options, searchable: true, error: '팀 확인', helperText: '도움말', required: true },
    { label: '태그 팀', options, defaultValue: ['design', 'development'], presentation: 'inline', searchable: true, clearable: true },
    { label: '비활성 태그', options, defaultValue: ['design'], presentation: 'inline', disabled: true, className: 'app-select' },
    { label: '읽기 전용 태그', options, defaultValue: ['design'], presentation: 'inline', readOnly: true, size: 'sm', hideLabel: true },
  ]],
];

for (const [name, Component, fillClass, propsList] of cases) {
  test(`${name} renders the same markup when variant is omitted or default, and fill only adds its root class`, () => {
    for (const props of propsList) {
      const omitted = renderToStaticMarkup(h(Component, props));
      assert.equal(renderToStaticMarkup(h(Component, { ...props, variant: 'default' })), omitted, `${props.label}: default matches omitted`);
      assert.doesNotMatch(omitted, new RegExp(fillClass));
      const fill = renderToStaticMarkup(h(Component, { ...props, variant: 'fill' }));
      assert.equal(withoutFill(fill, fillClass), normalized(omitted), `${props.label}: fill changes only the root class`);
      assert.doesNotMatch(fill, /\svariant=/, 'variant is not forwarded to the DOM');
    }
  });
}

test('fill is applied to the field root that owns the label and messages', () => {
  const template = document.createElement('template');
  template.innerHTML = renderToStaticMarkup(h(React.Fragment, null,
    h(TextField, { label: '단독', variant: 'fill' }),
    h(TextField, { label: '그룹', prefix: '약', variant: 'fill' }),
    h(TextArea, { label: '설명', variant: 'fill' }),
    h(NumberField, { label: '수량', variant: 'fill' }),
    h(Select, { label: '팀', options, variant: 'fill' }),
    h(SearchSelect, { label: '팀 검색', options, prefixIcon: h(Icon, { name: 'search' }), variant: 'fill' }),
    h(MultiSelect, { label: '참여 팀', options, searchable: true, clearable: true, variant: 'fill' }),
    h(MultiSelect, { label: '태그 팀', options, defaultValue: ['design'], presentation: 'inline', searchable: true, clearable: true, variant: 'fill' }),
  ));
  const roots = [...template.content.querySelectorAll('.idsField-fill, .idsSelect-fill')];
  assert.deepEqual(roots.map(root => root.classList.contains('idsField-root') || root.classList.contains('idsSelect-root')), [true, true, true, true, true, true, true, true]);
  assert.ok(roots[0].querySelector(':scope > .idsField-body > .idsControl > .idsField-input'));
  assert.ok(roots[1].querySelector(':scope > .idsField-body > .idsField-group > .idsField-input'));
  assert.ok(roots[2].querySelector(':scope > textarea.idsField-input'));
  assert.ok(roots[3].querySelector(':scope > .idsField-body > .idsField-group > .idsField-input'));
  assert.ok(roots[4].querySelector(':scope > .idsSelect-trigger'));
  // The search icon and input share the filled group.
  assert.ok(roots[5].querySelector(':scope > .idsSelect-searchControl > .idsSelect-prefixIcon + .idsField-input'));
  assert.ok(roots[6].querySelector(':scope > .idsSelect-trigger'));
  // Tags, the clear button and the trigger share the filled inline area.
  const inline = roots[7].querySelector(':scope > .idsSelect-inlineControl');
  assert.ok(inline.querySelector(':scope > .idsSelect-tags > .idsSelect-tag'));
  assert.ok(inline.querySelector(':scope > .idsSelect-inlineClear + .idsSelect-inlineTrigger'));
  // Each popup lives inside its root, including the MultiSelect search box, but has no fill class of its own.
  for (const root of roots.slice(4)) {
    assert.ok(root.querySelector(':scope > .idsSelect-popup'));
    assert.equal(root.querySelector('.idsSelect-popup.idsSelect-fill, .idsSelect-popup .idsSelect-fill'), null);
  }
  assert.ok(roots[6].querySelector(':scope > .idsSelect-popup > .idsSelect-popupSearch'));
  assert.ok(roots[7].querySelector(':scope > .idsSelect-popup > .idsSelect-popupSearch'));
});

test('fill TextField keeps clearing, password visibility, ref and controlled value behavior', async () => {
  const f = fixture(), ref = React.createRef(), passwordRef = React.createRef(), changes = [];
  function Search() {
    const [value, setValue] = React.useState('디자인');
    return h(React.Fragment, null,
      h(TextField, { label: '검색', type: 'search', variant: 'fill', ref, value, onChange: event => { changes.push(event.target.value); setValue(event.target.value); } }),
      h(TextField, { label: '비밀번호', type: 'password', variant: 'fill', ref: passwordRef, defaultValue: 'secret' }));
  }
  try {
    await f.render(h(Search));
    const input = f.container.querySelector('input[type="search"]');
    assert.equal(ref.current, input);
    await nativeValue(input, '디자인 시스템');
    assert.equal(input.value, '디자인 시스템');
    const clear = f.container.querySelector('button[aria-label="검색 지우기"]');
    assert.equal(clear.hidden, false);
    await click(clear);
    assert.equal(input.value, '');
    assert.deepEqual(changes, ['디자인 시스템', '']);
    assert.equal(document.activeElement, input);
    assert.equal(clear.hidden, true);

    const toggle = f.container.querySelector('button[aria-label="비밀번호 표시"]');
    await click(toggle);
    assert.equal(passwordRef.current.type, 'text');
    assert.equal(passwordRef.current.value, 'secret');
    assert.equal(f.container.querySelector('button[aria-label="비밀번호 숨기기"]').getAttribute('aria-controls'), passwordRef.current.id);
  } finally { await f.dispose(); }
});

test('fill TextArea keeps rows, ref, descriptions and form submission', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h('form', null, h(TextArea, { label: '설명', name: 'description', variant: 'fill', rows: 4, ref, defaultValue: '처음', helperText: '도움말', error: '확인 필요' })));
    const textarea = f.container.querySelector('textarea');
    assert.equal(ref.current, textarea);
    assert.equal(textarea.getAttribute('rows'), '4');
    assert.equal(textarea.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(textarea.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent), ['도움말', '확인 필요']);
    await nativeValue(textarea, '수정한 설명');
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('description'), '수정한 설명');
  } finally { await f.dispose(); }
});

test('fill NumberField disables only the step at its limit and keeps keyboard, value and reset behavior', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(NumberField, { label: '좌석', name: 'seats', variant: 'fill', defaultValue: '4', min: '0', max: '5', unit: '석', onValueChange: value => changes.push(value) })));
    const input = f.container.querySelector('input[role="spinbutton"]');
    const [increase, decrease] = f.container.querySelectorAll('.idsNumberField-step');
    assert.equal(f.container.querySelector('.idsField-root').classList.contains('idsField-fill'), true);
    await key(input, 'ArrowUp');
    assert.equal(input.value, '5');
    assert.deepEqual(changes, ['5']);
    assert.equal(increase.disabled, true, 'the increase button is disabled at the maximum');
    assert.equal(decrease.disabled, false, 'the decrease button stays available');
    assert.equal(input.disabled, false, 'the field itself stays enabled');
    assert.equal(input.getAttribute('aria-valuenow'), '5');
    await click(decrease);
    assert.equal(input.value, '4');
    assert.deepEqual(changes, ['5', '4']);
    await act(async () => f.container.querySelector('form').reset());
    await act(async () => {});
    assert.equal(input.value, '4');
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('seats'), '4');
  } finally { await f.dispose(); }
});

test('fill Select keeps opening, keyboard selection, focus return, ARIA and form value', async () => {
  const f = fixture(), ref = React.createRef(), changes = [];
  try {
    await f.render(h('form', null, h(Select, { label: '담당 팀', name: 'team', variant: 'fill', options, ref, helperText: '팀을 선택하세요.', error: '팀을 확인하세요.', onValueChange: value => changes.push(value) })));
    const trigger = ref.current;
    assert.equal(trigger.tagName, 'BUTTON');
    assert.equal(trigger.closest('.idsSelect-root').classList.contains('idsSelect-fill'), true);
    assert.equal(trigger.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(trigger.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent), ['팀을 선택하세요.', '팀을 확인하세요.']);
    await act(async () => trigger.focus());
    await key(trigger, 'ArrowDown');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await key(trigger, 'ArrowDown');
    await key(trigger, 'Enter');
    assert.deepEqual(changes, ['development']);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger, 'focus returns to the trigger after selection');
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('team'), 'development');
    await key(trigger, 'ArrowDown');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await key(trigger, 'Escape');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger);
  } finally { await f.dispose(); }
});

test('fill SearchSelect keeps filtering, keyboard selection, focus, ref and form value', async () => {
  const f = fixture(), ref = React.createRef(), changes = [];
  const teams = [...options, { value: 'marketing', label: '마케팅' }];
  try {
    await f.render(h('form', null, h(SearchSelect, { label: '담당 팀', name: 'team', variant: 'fill', options: teams, ref, prefixIcon: h(Icon, { name: 'search' }), onValueChange: value => changes.push(value) })));
    const input = ref.current;
    assert.equal(input.tagName, 'INPUT');
    assert.equal(input.closest('.idsSelect-root').classList.contains('idsSelect-fill'), true);
    await act(async () => input.focus());
    assert.equal(input.getAttribute('aria-expanded'), 'false', 'focus alone leaves the list closed');
    await nativeValue(input, '마케');
    assert.deepEqual([...f.container.querySelectorAll('[role="option"] .idsSelect-optionLabel')].map(label => label.textContent), ['마케팅']);
    await key(input, 'Enter');
    assert.deepEqual(changes, ['marketing']);
    assert.equal(input.getAttribute('aria-expanded'), 'false');
    assert.equal(input.value, '마케팅');
    assert.equal(document.activeElement, input, 'focus stays in the search input after selection');
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('team'), 'marketing');
    await key(input, 'ArrowDown');
    assert.equal(input.getAttribute('aria-expanded'), 'true');
    await key(input, 'ArrowDown');
    await key(input, 'Enter');
    assert.deepEqual(changes, ['marketing', 'design'], 'arrow keys wrap past the selected option');
    await key(input, 'ArrowDown');
    await key(input, 'Escape');
    assert.equal(input.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, input);
    assert.equal(input.value, '디자인');
  } finally { await f.dispose(); }
});

test('fill MultiSelect keeps popup search, keyboard selection and focus return', async () => {
  const f = fixture(), ref = React.createRef(), changes = [];
  try {
    await f.render(h('form', null, h(MultiSelect, { label: '참여 팀', name: 'teams', variant: 'fill', options, ref, searchable: true, clearable: true, defaultValue: ['design'], onValueChange: value => changes.push(value) })));
    const trigger = ref.current;
    assert.equal(trigger.tagName, 'BUTTON');
    assert.equal(trigger.closest('.idsSelect-root').classList.contains('idsSelect-fill'), true);
    await act(async () => trigger.focus());
    await key(trigger, 'ArrowDown');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    const search = f.container.querySelector('.idsSelect-popupInput');
    assert.equal(document.activeElement, search, 'the popup search box receives focus');
    await nativeValue(search, '개');
    assert.deepEqual([...f.container.querySelectorAll('[role="option"] .idsSelect-optionLabel')].map(label => label.textContent), ['개발']);
    await key(search, 'Enter');
    assert.deepEqual(changes, [['design', 'development']]);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'multiple selection keeps the list open');
    await key(search, 'Escape');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(new dom.window.FormData(f.container.querySelector('form')).getAll('teams'), ['design', 'development']);
    await click([...f.container.querySelectorAll('button')].find(button => button.textContent === '모두 지우기'));
    assert.deepEqual(changes.at(-1), []);
    assert.deepEqual(new dom.window.FormData(f.container.querySelector('form')).getAll('teams'), []);
  } finally { await f.dispose(); }
});

test('fill inline MultiSelect keeps tag removal, clearing, popup search and keyboard behavior', async () => {
  const f = fixture(), ref = React.createRef(), changes = [];
  try {
    await f.render(h('form', null, h(MultiSelect, { label: '태그 팀', name: 'teams', variant: 'fill', options, ref, presentation: 'inline', searchable: true, clearable: true, defaultValue: ['design', 'development'], onValueChange: value => changes.push(value) })));
    const trigger = ref.current;
    assert.equal(trigger.closest('.idsSelect-root').classList.contains('idsSelect-fill'), true);
    await click(f.container.querySelector('button[aria-label="디자인 제거"]'));
    assert.deepEqual(changes, [['development']]);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'removing a tag does not open the list');
    assert.equal(document.activeElement, trigger, 'focus moves to the trigger after removing a tag');
    await key(trigger, 'ArrowDown');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    const search = f.container.querySelector('.idsSelect-popupInput');
    assert.equal(document.activeElement, search);
    await nativeValue(search, '디자');
    await key(search, 'Enter');
    assert.deepEqual(changes.at(-1), ['development', 'design']);
    assert.ok(f.container.querySelector('button[aria-label="디자인 제거"]'));
    await key(search, 'Escape');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger);
    assert.deepEqual(new dom.window.FormData(f.container.querySelector('form')).getAll('teams'), ['design', 'development']);
    await click(f.container.querySelector('button[aria-label="태그 팀 모두 지우기"]'));
    assert.deepEqual(changes.at(-1), []);
    assert.equal(f.container.querySelectorAll('.idsSelect-tag').length, 0);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'clearing does not open the list');
    await act(async () => f.container.querySelector('form').reset());
    await act(async () => {});
    assert.deepEqual(new dom.window.FormData(f.container.querySelector('form')).getAll('teams'), ['design', 'development'], 'reset restores the initial tags');
  } finally { await f.dispose(); }
});

test('only default and fill are accepted as a field variant in the public types', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./field-variant.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
