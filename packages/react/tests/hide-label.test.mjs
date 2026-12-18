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
const {
  TextField, TextArea, NumberField, Select, SearchSelect, MultiSelect, DatePicker, DateRangePicker,
  TimePicker, DateTimePicker, DateTimeRangePicker, FileUpload, Checkbox, Radio, Switch,
} = await import('../dist/index.js');
const { act, createElement: h } = React;
const options = [{ value: 'a', label: '디자인' }, { value: 'b', label: '개발' }];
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
async function click(element) { assert.ok(element); await act(async () => element.click()); }

function linkedLabel(container, control, hidden) {
  const label = container.querySelector('label');
  assert.equal(label.control, control);
  assert.equal(label.htmlFor, control.id);
  assert.equal(label.matches('.idsField-labelHidden > .idsField-label'), hidden);
  assert.equal(label.hasAttribute('hidden'), false);
  assert.equal(label.hasAttribute('aria-hidden'), false);
  assert.equal(control.hasAttribute('aria-hidden'), false);
  assert.equal(container.querySelector('[hidelabel]'), null);
  return label;
}

test('TextField hides only its label and removes the horizontal label column', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    const render = hideLabel => h(TextField, {
      id: 'email', ref, label: h('span', null, '이메일'), hideLabel, required: true,
      type: 'email', labelPosition: 'left', alignment: 'end',
      className: 'email-field', classNames: { input: 'email-input' },
      defaultValue: 'ui@example.com', prefix: '@', helperText: '업무 이메일',
      error: '주소를 확인해주세요', 'aria-describedby': 'external-help',
    });
    await f.render(render(undefined));
    const input = f.container.querySelector('input');
    const label = linkedLabel(f.container, input, false);
    const mark = label.querySelector('.idsField-required');
    assert.equal(mark?.textContent.trim(), '필수');
    assert.equal(mark?.getAttribute('aria-hidden'), 'true');
    const root = f.container.querySelector('.idsField-root');
    assert.ok(root.matches('.idsField-horizontal.idsField-alignEnd.email-field'));
    assert.ok(label.classList.contains('idsField-label'));
    assert.ok(input.matches('.idsField-input.email-input'));

    await f.render(render(true));
    assert.equal(linkedLabel(f.container, input, true).textContent, '이메일');
    assert.equal(input.required, true);
    assert.equal(ref.current, input);
    assert.equal(input.type, 'email');
    assert.equal(input.value, 'ui@example.com');
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.equal(input.getAttribute('aria-describedby'), 'external-help email-prefix email-help email-error');
    assert.ok(root.matches('.idsField-labelHidden.idsField-alignEnd.email-field'));
    assert.equal(root.classList.contains('idsField-horizontal'), false);
    assert.ok(label.classList.contains('idsField-label'));

    await f.render(render(false));
    linkedLabel(f.container, input, false);
    assert.ok(f.container.querySelector('.idsField-horizontal'));
  } finally { await f.dispose(); }
});

test('TextField with hideLabel preserves edits, action callbacks and native form reset', async () => {
  const f = fixture(), edits = []; let actions = 0;
  try {
    await f.render(h('form', null, h(TextField, {
      label: '검색', hideLabel: true, name: 'query', defaultValue: '초기',
      onChange: event => edits.push(event.target.value),
      action: h('button', { type: 'button', onClick: () => actions++ }, '검색'),
    })));
    const input = f.container.querySelector('input');
    linkedLabel(f.container, input, true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, '변경');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click(f.container.querySelector('button'));
    assert.deepEqual(edits, ['변경']);
    assert.equal(actions, 1);
    assert.equal(new dom.window.FormData(f.container.querySelector('form')).get('query'), '변경');
    await act(async () => f.container.querySelector('form').reset());
    assert.equal(input.value, '초기');
  } finally { await f.dispose(); }
});

const selectVariants = [
  ['Select', Select, {}],
  ['SearchSelect', SearchSelect, {}],
  ['MultiSelect', MultiSelect, {}],
  ['searchable MultiSelect', MultiSelect, { searchable: true }],
  ['inline MultiSelect', MultiSelect, { presentation: 'inline', clearable: true }],
  ['searchable inline MultiSelect', MultiSelect, { presentation: 'inline', searchable: true, clearable: true }],
];

for (const [name, Component, variant] of selectVariants) {
  test(`${name} supports hidden linked labels, selection callbacks and form reset`, async () => {
    const f = fixture(), changes = [], multiple = Component === MultiSelect;
    try {
      const render = hideLabel => h('form', null, h(Component, {
        ...variant, options, label: '팀', hideLabel, name: 'team', required: true,
        defaultValue: multiple ? ['a'] : 'a', onValueChange: next => changes.push(next),
        'aria-describedby': 'team-help',
      }));
      await f.render(render(undefined));
      const control = f.container.querySelector('[role=combobox]');
      assert.equal(linkedLabel(f.container, control, false).querySelector('.idsField-required')?.textContent.trim(), '필수');

      await f.render(render(true));
      assert.equal(linkedLabel(f.container, control, true).textContent, '팀');
      assert.equal(control.getAttribute('aria-required'), 'true');
      assert.equal(control.getAttribute('aria-describedby'), 'team-help');
      assert.equal(control.getAttribute('aria-label'), Component === SearchSelect ? '팀' : '팀: 디자인');
      if (control.tagName === 'BUTTON') assert.equal(control.type, 'button');

      await click(control);
      if (multiple && variant.searchable) {
        const search = f.container.querySelector('.idsSelect-popupInput');
        assert.equal(search.getAttribute('aria-label'), '팀 검색');
        assert.equal(document.activeElement, search);
      }
      await click([...f.container.querySelectorAll('[role=option]')].find(option => option.textContent.includes('개발')));
      assert.deepEqual(changes, [multiple ? ['a', 'b'] : 'b']);
      const form = f.container.querySelector('form');
      assert.deepEqual(new dom.window.FormData(form).getAll('team'), multiple ? ['a', 'b'] : ['b']);
      if (multiple && variant.presentation === 'inline') assert.ok(f.container.querySelector('[aria-label="개발 제거"]'));

      await act(async () => form.reset());
      assert.deepEqual(new dom.window.FormData(form).getAll('team'), ['a']);
      assert.equal(control.getAttribute('aria-expanded'), 'false');
      assert.deepEqual(changes, [multiple ? ['a', 'b'] : 'b']);
      linkedLabel(f.container, control, true);
    } finally { await f.dispose(); }
  });
}

// Fields whose label is a <label> linked to one control.
const labelledFields = [
  ['TextArea', TextArea, {}],
  ['NumberField', NumberField, { labelPosition: 'left' }],
  ['DatePicker', DatePicker, {}],
  ['TimePicker', TimePicker, {}],
  ['DateTimePicker', DateTimePicker, {}],
  ['FileUpload', FileUpload, { labelPosition: 'left' }],
];

for (const [name, Component, extra] of labelledFields) {
  test(`${name} hides only its label and keeps the required mark out of a hidden label`, async () => {
    const f = fixture();
    try {
      const render = hideLabel => h(Component, { ...extra, label: '항목', hideLabel, required: true, helperText: '도움말', className: 'app-field' });
      await f.render(render(undefined));
      const control = f.container.querySelector('.idsField-label').control;
      assert.ok(control, 'the label names a control');
      const label = linkedLabel(f.container, control, false);
      assert.ok(label.querySelector('.idsField-required'), 'a visible label shows the required mark');
      if (extra.labelPosition === 'left') assert.ok(f.container.querySelector('.idsField-horizontal'));

      await f.render(render(true));
      const hidden = linkedLabel(f.container, control, true);
      assert.equal(hidden.textContent, '항목', 'the hidden label keeps only its text');
      assert.equal(control.required, true, 'the control stays required');
      assert.equal(f.container.querySelector('.idsField-horizontal'), null, 'a hidden label drops the label column');
      assert.ok(f.container.firstElementChild.matches('.idsField-root.idsField-labelHidden.app-field'));
      assert.ok(f.container.querySelector('.idsField-label').control === control, 'the same control stays linked');
    } finally { await f.dispose(); }
  });
}

for (const [name, Component] of [['DateRangePicker', DateRangePicker], ['DateTimeRangePicker', DateTimeRangePicker]]) {
  test(`${name} hides the group label and keeps it as the group's accessible name`, async () => {
    const f = fixture();
    try {
      await f.render(h(Component, { label: '기간', hideLabel: true, required: true }));
      const label = f.container.querySelector('.idsField-label');
      assert.ok(label.matches('.idsField-labelHidden > .idsField-label'));
      assert.equal(label.textContent, '기간');
      const group = f.container.querySelector('[role=group]');
      assert.equal(group.getAttribute('aria-labelledby'), label.id);
      assert.equal(f.container.querySelectorAll('input[required]').length, 2);
    } finally { await f.dispose(); }
  });
}

for (const [name, Component] of [['Checkbox', Checkbox], ['Radio', Radio], ['Switch', Switch]]) {
  test(`${name} hides its label text and keeps it as the input name`, async () => {
    const f = fixture(), ref = React.createRef();
    try {
      await f.render(h(Component, { ref, label: '알림 받기', hideLabel: true, description: '설명' }));
      const root = f.container.firstElementChild;
      assert.ok(root.classList.contains('idsSelection-labelHidden'));
      const label = root.querySelector('label');
      assert.ok(label.control === ref.current, 'the label names the input');
      assert.equal(label.querySelector('.idsSelection-labelText').textContent, '알림 받기');
      assert.equal(f.container.querySelector('[hidelabel]'), null);

      await f.render(h(Component, { ref, label: '알림 받기' }));
      assert.equal(f.container.firstElementChild.classList.contains('idsSelection-labelHidden'), false);
    } finally { await f.dispose(); }
  });
}

test('hidden labels retain their control connections in server markup', () => {
  const markup = renderToString(h('form', null,
    h(TextField, { label: '이름', hideLabel: true, labelPosition: 'left' }),
    ...selectVariants.map(([name, Component, variant]) => h(Component, { key: name, ...variant, options, label: name, hideLabel: true })),
  ));
  const container = document.createElement('div');
  container.innerHTML = markup;
  const labels = [...container.querySelectorAll('.idsField-label')];
  assert.equal(labels.length, 7);
  const controlIds = new Set();
  for (const label of labels) {
    assert.ok(label.control);
    assert.equal(label.matches('.idsField-labelHidden > .idsField-label'), true);
    assert.equal(label.hasAttribute('hidden'), false);
    assert.equal(label.hasAttribute('aria-hidden'), false);
    controlIds.add(label.control.id);
  }
  assert.equal(controlIds.size, labels.length);
  assert.equal(container.querySelector('.idsField-horizontal'), null);
  assert.equal(container.querySelector('[hidelabel]'), null);
});
