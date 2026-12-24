import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// #148: required decides whether a field is required; requiredMark only decides what is shown
// beside the label, in the order field, closest LocaleProvider that sets it, field.required.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const {
  LocaleProvider, TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, TreeSelect, DatePicker, DateRangePicker,
  TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload, CheckboxGroup, RadioGroup, Checkbox, Radio,
} = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return {
    container,
    async render(element) { await act(async () => root.render(element)); },
    async dispose() { await act(async () => root.unmount()); container.remove(); },
  };
}

const options = [{ value: 'a', label: '디자인' }, { value: 'b', label: '개발' }];
const fields = [
  ['TextField', TextField],
  ['TextArea', TextArea],
  ['NumberField', NumberField],
  ['Select', Select, { options }],
  ['SearchSelect', SearchSelect, { options }],
  ['MultiSelect', MultiSelect, { options }],
  ['inline MultiSelect', MultiSelect, { options, presentation: 'inline' }],
  ['TreeSelect', TreeSelect, { items: options }],
  ['DatePicker', DatePicker],
  ['DateRangePicker', DateRangePicker],
  ['TimePicker', TimePicker],
  ['DateTimePicker', DateTimePicker],
  ['DateTimeRangePicker', DateTimeRangePicker],
  ['FileUpload', FileUpload],
  ['CheckboxGroup', CheckboxGroup, { children: h(Checkbox, { label: '메일', value: 'mail' }) }],
  ['RadioGroup', RadioGroup, { children: h(Radio, { label: '매일', value: 'daily' }) }],
];
const label = container => container.querySelector('.idsField-label');
const mark = container => container.querySelector('.idsField-required');
/** Text of the visible mark, or null when neither the mark nor its spacing is rendered. */
const markText = container => mark(container)?.textContent.trim() ?? null;
/** Label text without aria-hidden parts: what the accessible name is built from. */
const nameText = container => {
  const copy = label(container).cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach(node => node.remove());
  return copy.textContent;
};
const described = element => (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
  .map(id => document.getElementById(id).textContent.trim());
const invalid = container => [...container.querySelectorAll(':invalid')].filter(node => node.matches('input, textarea, select')).length;

for (const [name, Component, extra] of fields) {
  test(`${name} resolves requiredMark from the field, the provider and the locale text`, async () => {
    const f = fixture();
    const field = props => h(Component, { ...extra, label: '항목', required: true, ...props });
    const under = (provider, props) => f.render(h(LocaleProvider, provider, field(props)));
    try {
      await f.render(field());
      assert.equal(markText(f.container), '필수');
      assert.equal(nameText(f.container), '항목');
      const invalidCount = invalid(f.container);
      const states = () => [
        nameText(f.container),
        invalid(f.container),
        f.container.querySelectorAll('[aria-required="true"], input:required, textarea:required, select:required').length,
      ];
      const expected = states();
      const check = (text, message) => {
        assert.equal(markText(f.container), text, message);
        assert.deepEqual(states(), expected, `${message}: name and validation stay the same`);
        assert.equal(f.container.querySelector('[requiredmark]'), null, `${message}: the prop never reaches the DOM`);
      };
      // The mark is not a stand-in for the state: groups of checkboxes are validated by the app.
      if (name !== 'CheckboxGroup') assert.ok(invalidCount > 0 || expected[2] > 0, 'required reaches a control');

      await under({ locale: 'en' });
      check('Required', 'English');
      await under({ messages: { field: { required: '꼭 입력' } } });
      check('꼭 입력', 'an existing translation');
      await under({ requiredMark: '*' });
      check('*', 'the provider mark');
      await under({ requiredMark: '*' }, { requiredMark: '(필수)' });
      check('(필수)', 'the field mark');
      await under({ requiredMark: '*' }, { requiredMark: undefined });
      check('*', 'undefined follows the provider');
      await under({ requiredMark: '*' }, { requiredMark: 0 });
      check('0', '0 is content');
      for (const hidden of [false, null, '']) {
        await under({ requiredMark: '*' }, { requiredMark: hidden });
        check(null, `field ${JSON.stringify(hidden)}`);
        await under({ requiredMark: hidden });
        check(null, `provider ${JSON.stringify(hidden)}`);
        await under({ requiredMark: hidden }, { requiredMark: '*' });
        check('*', `field over provider ${JSON.stringify(hidden)}`);
      }

      await under({ requiredMark: '*' }, { requiredMark: h(Icon, { name: 'asterisk-square' }) });
      check('', 'a decorative icon');
      assert.ok(mark(f.container).querySelector('.idsIcon-root'));
      assert.equal(mark(f.container).getAttribute('aria-hidden'), 'true');

      await under({ requiredMark: '*' }, { required: false, requiredMark: '(필수)' });
      assert.equal(mark(f.container), null, 'an optional field shows no mark');
      await under({ requiredMark: '*' }, { hideLabel: true, requiredMark: '(필수)' });
      check(null, 'a hidden label');
    } finally { await f.dispose(); }
  });
}

test('nested providers inherit requiredMark until one sets it', async () => {
  const f = fixture();
  const field = h(TextField, { label: '이름', required: true });
  const nested = (outer, inner) => f.render(h(LocaleProvider, outer, h(LocaleProvider, inner, field)));
  try {
    for (const inner of [{}, { requiredMark: undefined }, { locale: 'en' }, { messages: { field: { required: '꼭 입력' } } }]) {
      await nested({ requiredMark: '*' }, inner);
      assert.equal(markText(f.container), '*', JSON.stringify(inner));
    }
    await nested({ requiredMark: '*' }, { requiredMark: '(필수)' });
    assert.equal(markText(f.container), '(필수)');
    await nested({ requiredMark: false }, { locale: 'en' });
    assert.equal(markText(f.container), null, 'a hidden mark is inherited too');
    await nested({ requiredMark: '*' }, { requiredMark: null });
    assert.equal(markText(f.container), null);
    await nested({ requiredMark: 0 }, {});
    assert.equal(markText(f.container), '0');
    await nested({ messages: { field: { required: '꼭 입력' } } }, {});
    assert.equal(markText(f.container), '꼭 입력', 'translations keep their own inheritance');
  } finally { await f.dispose(); }
});

test('one field can differ while its neighbours keep the shared mark', async () => {
  const f = fixture();
  try {
    await f.render(h(LocaleProvider, { requiredMark: '*' },
      h(TextField, { label: '이름', required: true }),
      h(TextField, { label: '이메일', required: true, requiredMark: '(필수)' }),
      h(TextField, { label: '회사' }),
      h(TextField, { label: '주소', required: true, requiredMark: false }),
      h(DateRangePicker, { label: '기간', required: true })));
    assert.deepEqual([...f.container.querySelectorAll('.idsField-label')].map(node => node.textContent.replace(/\s+/g, ' ')),
      ['이름 *', '이메일 (필수)', '회사', '주소', '기간 *']);
  } finally { await f.dispose(); }
});

test('CheckboxGroup keeps the translated required text once in its description whatever the mark shows', async () => {
  const f = fixture();
  const group = (provider, props) => f.render(h(LocaleProvider, provider,
    h('p', { id: 'policy' }, '알림 정책'),
    h(CheckboxGroup, { label: '알림 채널', required: true, helperText: '중복 선택할 수 있습니다.', error: '하나 이상 선택하세요.', 'aria-describedby': 'policy', ...props },
      h(Checkbox, { label: '이메일', value: 'email' }))));
  const description = () => described(f.container.querySelector('fieldset'));
  const expected = ['알림 정책', '필수', '중복 선택할 수 있습니다.', '하나 이상 선택하세요.'];
  try {
    for (const [provider, props] of [
      [{}, {}], [{ requiredMark: '*' }, {}], [{ requiredMark: false }, {}], [{}, { requiredMark: false }],
      [{ requiredMark: '*' }, { requiredMark: h(Icon, { name: 'asterisk-square' }) }], [{}, { requiredMark: '필수' }], [{ requiredMark: '*' }, { hideLabel: true }],
    ]) {
      await group(provider, props);
      assert.deepEqual(description(), expected);
      assert.equal(nameText(f.container), '알림 채널');
      assert.equal(f.container.querySelector('fieldset').hasAttribute('aria-required'), false);
    }
    await group({ locale: 'en', requiredMark: '*' });
    assert.equal(description()[1], 'Required');
    await group({ requiredMark: '*', messages: { field: { required: '꼭 선택' } } });
    assert.equal(description()[1], '꼭 선택');

    await group({ requiredMark: '*' }, { required: false });
    assert.deepEqual(description(), expected.filter(text => text !== '필수'), 'an optional group has no required text');
    assert.equal(mark(f.container), null);
  } finally { await f.dispose(); }
});

test('RadioGroup states required with aria-required and adds nothing to its description', async () => {
  const f = fixture();
  try {
    await f.render(h(RadioGroup, { label: '주기', name: 'cycle', required: true, requiredMark: false, helperText: '점검 간격' },
      h(Radio, { label: '매일', value: 'daily' })));
    const group = f.container.querySelector('fieldset');
    assert.equal(group.getAttribute('aria-required'), 'true');
    assert.deepEqual(described(group), ['점검 간격']);
    assert.equal(group.querySelector('input').required, true);
  } finally { await f.dispose(); }
});

test('changing the mark keeps the typed value, focus and submit checks', async () => {
  const f = fixture();
  const render = requiredMark => f.render(h(LocaleProvider, { requiredMark },
    h('form', null, h(TextField, { label: '이름', name: 'name', required: true }))));
  try {
    await render(undefined);
    const form = f.container.querySelector('form'), input = form.querySelector('input');
    assert.equal(form.checkValidity(), false);
    await act(async () => {
      input.focus();
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, '김민수');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    for (const requiredMark of ['*', false, undefined]) {
      await render(requiredMark);
      assert.equal(form.querySelector('input'), input);
      assert.equal(document.activeElement, input);
      assert.equal(form.checkValidity(), true);
      assert.equal(new dom.window.FormData(form).get('name'), '김민수');
    }
  } finally { await f.dispose(); }
});

test('server markup hydrates with a provider mark and an icon', async () => {
  const element = h(LocaleProvider, { requiredMark: h(Icon, { name: 'asterisk-square', size: 12 }) },
    h(TextField, { label: '이름', required: true }),
    h(CheckboxGroup, { label: '채널', required: true, requiredMark: '*' }, h(Checkbox, { label: '이메일', value: 'email' })));
  const container = document.createElement('div');
  document.body.append(container);
  container.innerHTML = renderToString(element);
  const errors = [], original = console.error;
  let root;
  console.error = (...args) => errors.push(args.map(String).join(' '));
  try {
    await act(async () => { root = hydrateRoot(container, element, { onRecoverableError: error => errors.push(String(error)) }); });
    assert.deepEqual(errors, []);
    assert.equal(container.querySelectorAll('.idsField-required').length, 2);
  } finally {
    console.error = original;
    await act(async () => root?.unmount());
    container.remove();
  }
});

test('requiredMark is public on LocaleProvider, every field and both groups', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./required-mark.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
