import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #43: CheckboxGroup and RadioGroup name a fieldset with its legend, connect required,
// help and error to the group, and either own the selection or leave each item alone.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { CheckboxGroup, RadioGroup, Checkbox, Radio, Switch } = await import('../dist/index.js');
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
const click = element => { assert.ok(element, 'expected an input'); return act(async () => element.click()); };
const input = (container, value) => container.querySelector(`input[value="${value}"]`);
const checkedValues = container => [...container.querySelectorAll('input:checked')].map(item => item.value);
const formValues = (form, name) => new dom.window.FormData(form).getAll(name);
const describedText = element => (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
  .map(id => document.getElementById(id)?.textContent.trim());

test('remounting an item independently keeps its value and group change handler', async () => {
  const f = fixture(), changes = [];
  let remount;
  function Child() {
    const [key, setKey] = React.useState(0);
    remount = () => setKey(1);
    return h(Checkbox, { key, label: 'A', value: 'a' });
  }
  try {
    await f.render(h(React.StrictMode, null, h(CheckboxGroup, {
      label: '선택', defaultValue: ['a'], onValueChange: value => changes.push(value),
    }, h(Child))));
    await act(async () => remount());
    assert.deepEqual(checkedValues(f.container), ['a']);
    await click(input(f.container, 'a'));
    assert.deepEqual(changes, [[]]);
  } finally { await f.dispose(); }
});

test('RadioGroup names a radiogroup with its legend and links required, help and error', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h(RadioGroup, {
      ref, label: '점검 주기', required: true, helperText: '설비 점검 간격입니다.', error: '주기를 선택하세요.',
      'aria-describedby': 'outside-help', className: 'cycle-group', classNames: { label: 'cycle-label', helperText: 'cycle-help', error: 'cycle-error' },
    }, h(Radio, { label: '매일', value: 'daily' }), h(Radio, { label: '매주', value: 'weekly' })));
    const group = f.container.querySelector('fieldset');
    assert.ok(ref.current === group, 'ref points to the fieldset');
    assert.equal(group.getAttribute('role'), 'radiogroup');
    assert.ok(group.matches('.idsSelectionGroup-root.cycle-group'));
    const legend = group.querySelector('legend');
    assert.equal(group.getAttribute('aria-labelledby'), legend.id);
    assert.ok(legend.matches('.idsField-label.idsSelectionGroup-label.cycle-label'));
    // The visible mark is hidden from the name; aria-required carries the state.
    const mark = legend.querySelector('.idsField-required');
    assert.equal(mark.textContent.trim(), '필수');
    assert.equal(mark.getAttribute('aria-hidden'), 'true');
    assert.equal(group.getAttribute('aria-required'), 'true');
    assert.equal(group.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(describedText(group), [undefined, '설비 점검 간격입니다.', '주기를 선택하세요.']);
    assert.equal(group.getAttribute('aria-describedby').split(' ')[0], 'outside-help');
    assert.ok(group.querySelector('.idsField-helper.cycle-help'));
    assert.ok(group.querySelector('.idsField-helper.idsField-error.cycle-error'));

    // Radios share one generated name for arrow keys and a single Tab stop, and are required natively.
    const radios = [...group.querySelectorAll('input[type=radio]')];
    assert.equal(radios.length, 2);
    assert.ok(radios[0].name, 'radios get a name');
    assert.equal(radios[1].name, radios[0].name);
    assert.deepEqual(radios.map(radio => radio.required), [true, true]);
    // The items keep only their own description.
    assert.equal(radios[0].hasAttribute('aria-describedby'), false);
    assert.equal(radios[0].hasAttribute('aria-invalid'), false);
  } finally { await f.dispose(); }
});

test('CheckboxGroup keeps the group role and joins the required text to its description', async () => {
  const f = fixture();
  try {
    await f.render(h(CheckboxGroup, { label: '알림 채널', name: 'channels', required: true, error: '하나 이상 선택하세요.' },
      h(Checkbox, { label: '이메일', value: 'email' }), h(Switch, { label: '푸시', value: 'push' }), h(Checkbox, { label: '문자', value: 'sms', name: 'texts' })));
    const group = f.container.querySelector('fieldset');
    assert.equal(group.hasAttribute('role'), false, 'a fieldset is already a group');
    assert.equal(group.hasAttribute('aria-required'), false, 'group does not take aria-required');
    assert.equal(group.getAttribute('aria-labelledby'), group.querySelector('legend').id);
    assert.deepEqual(describedText(group), ['필수', '하나 이상 선택하세요.']);
    assert.equal(group.getAttribute('aria-invalid'), 'true');
    // Checkbox and Switch take the group name unless they set one; none is required natively.
    const inputs = [...group.querySelectorAll('input')];
    assert.deepEqual(inputs.map(item => item.name), ['channels', 'channels', 'texts']);
    assert.deepEqual(inputs.map(item => item.required), [false, false, false]);
    assert.equal(inputs[1].getAttribute('role'), 'switch');
  } finally { await f.dispose(); }
});

test('a group shows no error for empty values and passes an external aria-invalid', async () => {
  const f = fixture();
  try {
    for (const error of [undefined, null, false, '']) {
      await f.render(h(CheckboxGroup, { label: '채널', error }, h(Checkbox, { label: '이메일', value: 'email' })));
      const group = f.container.querySelector('fieldset');
      assert.equal(group.hasAttribute('aria-invalid'), false, `error ${JSON.stringify(error)}`);
      assert.equal(group.hasAttribute('aria-describedby'), false);
      assert.equal(group.querySelector('.idsField-error'), null);
    }
    await f.render(h(RadioGroup, { label: '주기', 'aria-invalid': true }, h(Radio, { label: '매일', value: 'daily' })));
    assert.equal(f.container.querySelector('fieldset').getAttribute('aria-invalid'), 'true');
  } finally { await f.dispose(); }
});

test('uncontrolled RadioGroup reports the chosen value, submits it and restores defaultValue on reset', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(RadioGroup, { label: '점검 주기', name: 'cycle', defaultValue: 'weekly', onValueChange: next => changes.push(next) },
      h(Radio, { label: '매일', value: 'daily' }), h(Radio, { label: '매주', value: 'weekly', defaultChecked: false }), h(Radio, { label: '매월', value: 'monthly', disabled: true }))));
    const form = f.container.querySelector('form');
    assert.deepEqual(checkedValues(form), ['weekly'], 'defaultValue wins over the item state');
    await click(input(form, 'daily'));
    assert.deepEqual(changes, ['daily']);
    assert.deepEqual(checkedValues(form), ['daily']);
    assert.deepEqual(formValues(form, 'cycle'), ['daily']);
    await act(async () => form.reset());
    assert.deepEqual(checkedValues(form), ['weekly']);
    assert.deepEqual(formValues(form, 'cycle'), ['weekly']);
    assert.deepEqual(changes, ['daily'], 'reset does not report a change');
    // The restored value is the group state too, so the next choice starts from it.
    await click(input(form, 'daily'));
    assert.deepEqual(checkedValues(form), ['daily']);
  } finally { await f.dispose(); }
});

test('controlled RadioGroup follows value, accepts null and keeps the app value after reset', async () => {
  const f = fixture(), changes = [];
  try {
    const render = value => f.render(h('form', null, h(RadioGroup, { label: '주기', name: 'cycle', value, onValueChange: next => changes.push(next) },
      h(Radio, { label: '매일', value: 'daily' }), h(Radio, { label: '매주', value: 'weekly' }))));
    await render('daily');
    const form = f.container.querySelector('form');
    await click(input(form, 'weekly'));
    assert.deepEqual(changes, ['weekly']);
    assert.deepEqual(checkedValues(form), ['daily'], 'the radio stays as the app value');
    await render('weekly');
    assert.deepEqual(checkedValues(form), ['weekly']);
    await act(async () => form.reset());
    assert.deepEqual(checkedValues(form), ['weekly'], 'reset redraws the controlled value');
    await render(null);
    assert.deepEqual(checkedValues(form), []);
  } finally { await f.dispose(); }
});

test('CheckboxGroup owns a value list, submits it and restores defaultValue on reset', async () => {
  const f = fixture(), changes = [], itemChanges = [];
  try {
    await f.render(h('form', null, h(CheckboxGroup, { label: '알림 채널', name: 'channels', defaultValue: ['email'], onValueChange: next => changes.push(next) },
      h(Checkbox, { label: '이메일', value: 'email' }),
      h(Checkbox, { label: '문자', value: 'sms', onChange: event => itemChanges.push(event.currentTarget.checked) }),
      h(Switch, { label: '푸시', value: 'push', defaultChecked: true }))));
    const form = f.container.querySelector('form');
    assert.deepEqual(checkedValues(form), ['email'], 'the group value replaces item defaults');
    await click(input(form, 'sms'));
    await click(input(form, 'push'));
    await click(input(form, 'email'));
    assert.deepEqual(changes, [['email', 'sms'], ['email', 'sms', 'push'], ['sms', 'push']]);
    assert.deepEqual(itemChanges, [true], 'item onChange still runs');
    assert.deepEqual(formValues(form, 'channels'), ['sms', 'push']);
    await act(async () => form.reset());
    assert.deepEqual(formValues(form, 'channels'), ['email']);
    assert.equal(changes.length, 3, 'reset does not report a change');
  } finally { await f.dispose(); }
});

test('controlled CheckboxGroup reports the next list and redraws the app value after reset', async () => {
  const f = fixture(), changes = [];
  function App() {
    const [value, setValue] = React.useState(['email']);
    return h('form', null, h(CheckboxGroup, { label: '채널', name: 'channels', value, onValueChange: next => { changes.push(next); setValue(next); } },
      h(Checkbox, { label: '이메일', value: 'email' }), h(Checkbox, { label: '문자', value: 'sms' })));
  }
  try {
    await f.render(h(App));
    const form = f.container.querySelector('form');
    await click(input(form, 'sms'));
    await click(input(form, 'email'));
    assert.deepEqual(changes, [['email', 'sms'], ['sms']]);
    assert.deepEqual(checkedValues(form), ['sms']);
    await act(async () => form.reset());
    assert.deepEqual(checkedValues(form), ['sms'], 'the controlled list stays after reset');
  } finally { await f.dispose(); }
});

test('without a group value each item keeps its own state and native reset', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null,
      h(CheckboxGroup, { label: '채널', name: 'channels' },
        h(Checkbox, { label: '이메일', value: 'email', defaultChecked: true, onChange: event => changes.push(event.currentTarget.checked) }),
        h(Checkbox, { label: '문자', value: 'sms' }),
        // A Radio inside a checkbox group is not one of its items.
        h(Radio, { label: '다른 라디오', value: 'other' })),
      h(RadioGroup, { label: '연락 방법', name: 'contact' },
        h(Radio, { label: '이메일', value: 'email' }), h(Radio, { label: '전화', value: 'phone', defaultChecked: true }),
        h(Checkbox, { label: '다른 체크박스', value: 'note' }))));
    const form = f.container.querySelector('form');
    assert.equal(input(form, 'other').name, '');
    assert.equal(input(form, 'note').name, '');
    await click(form.querySelector('input[name=channels][value=email]'));
    await click(form.querySelector('input[name=channels][value=sms]'));
    await click(form.querySelector('input[name=contact][value=email]'));
    assert.deepEqual(changes, [false]);
    assert.deepEqual(formValues(form, 'channels'), ['sms']);
    assert.deepEqual(formValues(form, 'contact'), ['email']);
    await act(async () => form.reset());
    assert.deepEqual(formValues(form, 'channels'), ['email']);
    assert.deepEqual(formValues(form, 'contact'), ['phone']);
  } finally { await f.dispose(); }
});

test('groups pass size, orientation, hideLabel and disabled to the fieldset and items', async () => {
  const f = fixture();
  try {
    await f.render(h(CheckboxGroup, { label: '보기', size: 'lg', orientation: 'horizontal', hideLabel: true, disabled: true },
      h(Checkbox, { label: '목록', value: 'list' }), h(Checkbox, { label: '카드', value: 'card', size: 'sm' })));
    const group = f.container.querySelector('fieldset');
    assert.ok(group.matches('.idsSelectionGroup-root.idsSelectionGroup-horizontal.idsSelectionGroup-labelHidden'));
    assert.equal(group.disabled, true);
    assert.equal(group.querySelector('legend').textContent, '보기', 'the hidden legend still names the group');
    const items = group.querySelector('.idsSelectionGroup-items');
    assert.equal(items.dataset.size, 'lg');
    // idsControl gives each item the click height of its own size.
    assert.deepEqual([...group.querySelectorAll('.idsControl.idsSelection-root')].map(item => item.dataset.size), ['lg', 'sm']);

    await f.render(h(RadioGroup, { label: '보기' }, h(Radio, { label: '목록', value: 'list' })));
    const plain = f.container.querySelector('fieldset');
    assert.equal(plain.className, 'idsSelectionGroup-root');
    assert.equal(plain.querySelector('.idsSelectionGroup-items').dataset.size, 'md');
    assert.equal(plain.disabled, false);
    assert.equal(plain.querySelector('.idsField-required'), null);
  } finally { await f.dispose(); }
});

test('group render functions stay named and server markup keeps the legend link', () => {
  for (const name of ['CheckboxGroup', 'RadioGroup']) {
    const Component = { CheckboxGroup, RadioGroup }[name];
    assert.match(Component.render?.name ?? '', new RegExp(`^${name}\\d*$`));
  }
  const container = document.createElement('div');
  container.innerHTML = renderToString(h(RadioGroup, { label: '주기', name: 'cycle', defaultValue: 'daily', required: true },
    h(Radio, { label: '매일', value: 'daily' }), h(Radio, { label: '매주', value: 'weekly' })));
  const group = container.querySelector('fieldset[role=radiogroup]');
  assert.equal(group.getAttribute('aria-labelledby'), group.querySelector('legend').id);
  assert.equal(container.querySelector('input[value=daily]').hasAttribute('checked'), true);
  assert.deepEqual([...container.querySelectorAll('input')].map(item => item.name), ['cycle', 'cycle']);
});

test('readOnly choices keep their value, focus and form entry without change callbacks', async () => {
  const f = fixture(), calls = [];
  const record = name => () => calls.push(name);
  const tree = readOnly => h('form', null,
    h(Checkbox, { label:'동의', name:'agree', value:'yes', defaultChecked:true, readOnly, onChange:record('checkbox'), onClick:record('click') }),
    h(Switch, { label:'알림', name:'alerts', value:'on', readOnly, onChange:record('switch') }),
    h(CheckboxGroup, { label:'채널', name:'channel', defaultValue:['email'], onValueChange:record('group') },
      h(Checkbox, { label:'이메일', value:'email', readOnly }), h(Checkbox, { label:'문자', value:'sms', readOnly })),
    h(RadioGroup, { label:'주기', name:'cycle', defaultValue:'daily', onValueChange:record('radio') },
      h(Radio, { label:'매일', value:'daily', readOnly }), h(Radio, { label:'매주', value:'weekly', readOnly })));
  try {
    await f.render(tree(true));
    const form = f.container.querySelector('form');
    const before = [...new dom.window.FormData(form)];
    for (const value of ['yes', 'on', 'email', 'sms', 'weekly']) {
      input(f.container, value).focus();
      await click(input(f.container, value));
      await act(() => new Promise(resolve => setTimeout(resolve)));
      assert.equal(document.activeElement, input(f.container, value));
    }
    await click(input(f.container, 'yes').closest('label'));
    await act(() => new Promise(resolve => setTimeout(resolve)));
    assert.deepEqual([...new dom.window.FormData(form)], before);
    assert.deepEqual(checkedValues(f.container), ['yes', 'email', 'daily']);
    assert.deepEqual([...new Set(calls)], ['click']);
    assert.equal(input(f.container, 'yes').getAttribute('aria-readonly'), 'true');
    assert.equal(input(f.container, 'daily').hasAttribute('aria-readonly'), false);
    // The first press after readOnly is lifted still counts.
    await f.render(tree(false));
    calls.length = 0;
    for (const value of ['yes', 'on', 'sms', 'weekly']) await click(input(f.container, value));
    assert.deepEqual(calls.filter(name => name !== 'click'), ['checkbox', 'switch', 'group', 'radio']);
    assert.deepEqual(checkedValues(f.container), ['on', 'email', 'sms', 'weekly']);
  } finally { await f.dispose(); }
});
