import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// #74: a group that owns the selection tells its items apart by value. An item without a
// value, or with a value an earlier item uses, must not be selected together with another
// item, and the developer learns the cause. Valid Checkbox and Switch items keep the #43
// contract, and a group that only gives a title still accepts items without a value.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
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
const item = (container, text) => [...container.querySelectorAll('.idsSelection-label')]
  .find(label => label.querySelector('.idsSelection-labelText')?.textContent === text)?.querySelector('input');
const states = container => [...container.querySelectorAll('.idsSelection-root input')].map(input => input.checked);
const formValues = (form, name) => new dom.window.FormData(form).getAll(name);

// Collects console.error output while `run` executes, including a report the group queues
// after its items register. The report starts with the component name; anything else, such
// as React's controlled/uncontrolled or hydration warning, is a failure.
async function consoleErrors(run) {
  const original = console.error, messages = [];
  console.error = (...args) => { messages.push(args.map(String).join(' ')); };
  try {
    await run();
    await new Promise(resolve => setTimeout(resolve, 0));
  } finally { console.error = original; }
  return messages;
}
const isReport = message => /^(CheckboxGroup|RadioGroup)[ :]/.test(message);
const reports = messages => messages.filter(isReport);
const otherErrors = messages => messages.filter(message => !isReport(message));

test('items without a value in an owning CheckboxGroup are never checked together', async () => {
  // The reported case: onValueChange makes the group own the selection, but no item has a value.
  const f = fixture(), changes = [];
  const tree = () => h('form', null, h(CheckboxGroup, { label: '채널', name: 'channels', onValueChange: next => changes.push(next) },
    h(Checkbox, { label: '이메일' }), h(Checkbox, { label: '문자' })));
  try {
    const errors = await consoleErrors(async () => {
      await f.render(tree());
      const form = f.container.querySelector('form');
      await click(item(form, '이메일'));
      assert.deepEqual(states(form), [true, false], 'only the pressed item is checked');
      await click(item(form, '문자'));
      await click(item(form, '이메일'));
      assert.deepEqual(states(form), [false, true]);
      assert.deepEqual(changes, [], 'the group reports only items it can tell apart');
      // No generated value replaces what the form submits; the item keeps the native "on".
      assert.equal(item(form, '문자').hasAttribute('value'), false);
      assert.deepEqual(formValues(form, 'channels'), ['on']);
      await act(async () => form.reset());
      assert.deepEqual(states(form), [false, false], 'native reset restores each item');
      await f.render(tree());
    });
    const found = reports(errors);
    assert.equal(found.length, 1, 'reported once across renders and a reset');
    assert.match(found[0], /^CheckboxGroup "채널": /);
    assert.match(found[0], /항목마다 고유한 value가 필요합니다/);
    assert.match(found[0], /value가 없는 항목 2개를 묶음 선택에서 제외했습니다/);
    assert.deepEqual(otherErrors(errors), [], 'no input switches between controlled and uncontrolled');
  } finally { await f.dispose(); }
});

test('a repeated value checks only its first item and leaves the others to their own state', async () => {
  const f = fixture(), changes = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h('form', null, h(CheckboxGroup, { label: '알림 채널', name: 'channels', defaultValue: ['email'], onValueChange: next => changes.push(next) },
        h(Checkbox, { label: '이메일', value: 'email' }),
        h(Switch, { label: '이메일 요약', value: 'email' }),
        h(Checkbox, { label: '문자', value: 'sms' }),
        h(Checkbox, { label: '기타' }))));
      const form = f.container.querySelector('form');
      assert.deepEqual(states(form), [true, false, false, false], 'defaultValue checks the first email item only');
      await click(item(form, '이메일 요약'));
      assert.deepEqual(states(form), [true, true, false, false]);
      assert.deepEqual(changes, [], 'the repeated item is not reported');
      await click(item(form, '문자'));
      await click(item(form, '이메일'));
      assert.deepEqual(changes, [['email', 'sms'], ['sms']]);
      assert.deepEqual(states(form), [false, true, true, false], 'the excluded item keeps its own state');
      await act(async () => form.reset());
      assert.deepEqual(states(form), [true, false, false, false]);
    });
    const found = reports(errors);
    assert.equal(found.length, 1);
    assert.match(found[0], /^CheckboxGroup "알림 채널": /);
    assert.match(found[0], /value가 없는 항목 1개와 value가 중복된 항목 1개\("email"\)를 묶음 선택에서 제외했습니다/);
    assert.match(found[0], /같은 value는 처음 항목만 포함하며/);
    assert.deepEqual(otherErrors(errors), []);
  } finally { await f.dispose(); }
});

test('a controlled group shows its value on the first of repeated items only', async () => {
  const f = fixture(), changes = [];
  try {
    const render = value => f.render(h(CheckboxGroup, { label: h('span', null, '채널'), value, onValueChange: next => changes.push(next) },
      h(Checkbox, { label: '이메일', value: 'email' }), h(Checkbox, { label: '이메일 사본', value: 'email' })));
    const errors = await consoleErrors(async () => {
      await render(['email']);
      assert.deepEqual(states(f.container), [true, false]);
      await click(item(f.container, '이메일 사본'));
      assert.deepEqual(changes, []);
      await render([]);
      assert.deepEqual(states(f.container), [false, true], 'the app value moves only the first item');
    });
    const found = reports(errors);
    assert.equal(found.length, 1);
    assert.match(found[0], /^CheckboxGroup: /, 'a label that is not text is left out of the report');
    assert.deepEqual(otherErrors(errors), []);
  } finally { await f.dispose(); }
});

test('RadioGroup applies the same rule to Radio items without a value', async () => {
  const f = fixture(), changes = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h(RadioGroup, { label: '주기', onValueChange: next => changes.push(next) },
        h(Radio, { label: '매일' }), h(Radio, { label: '매주' })));
      await click(item(f.container, '매일'));
      assert.deepEqual(states(f.container), [true, false]);
      await click(item(f.container, '매주'));
      assert.deepEqual(states(f.container), [false, true]);
      assert.deepEqual(changes, []);
    });
    const found = reports(errors);
    assert.equal(found.length, 1);
    assert.match(found[0], /^RadioGroup "주기": .*value가 없는 항목 2개/);
    assert.deepEqual(otherErrors(errors), []);
  } finally { await f.dispose(); }
});

test('RadioGroup selects the first of repeated values and keeps reporting other choices', async () => {
  const f = fixture(), changes = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h(RadioGroup, { label: '점검 주기', defaultValue: 'daily', onValueChange: next => changes.push(next) },
        h(Radio, { label: '매일', value: 'daily' }), h(Radio, { label: '매일 오전', value: 'daily' }), h(Radio, { label: '매주', value: 'weekly' })));
      assert.deepEqual(states(f.container), [true, false, false]);
      await click(item(f.container, '매주'));
      await click(item(f.container, '매일'));
      assert.deepEqual(changes, ['weekly', 'daily']);
      assert.deepEqual(states(f.container), [true, false, false]);
    });
    const found = reports(errors);
    assert.equal(found.length, 1);
    assert.match(found[0], /^RadioGroup "점검 주기": .*value가 중복된 항목 1개\("daily"\)/);
    assert.deepEqual(otherErrors(errors), []);
  } finally { await f.dispose(); }
});

test('the report follows the items: fixing them clears it and a new problem reports again', async () => {
  const f = fixture();
  // New keys mount fresh items, as an app does when it replaces the item list.
  const group = (phase, values) => h(CheckboxGroup, { label: '채널', defaultValue: [] },
    ...values.map((value, index) => h(Checkbox, { key: `${phase}-${index}`, label: `항목 ${index + 1}`, value })));
  try {
    const errors = await consoleErrors(async () => {
      await f.render(group('missing', [undefined, undefined]));
      await f.render(group('valid', ['email', 'sms']));
      await f.render(group('valid-again', ['email', 'sms']));
      await f.render(group('repeated', ['email', 'email']));
    });
    const found = reports(errors);
    assert.equal(found.length, 2);
    assert.match(found[0], /value가 없는 항목 2개/);
    assert.match(found[1], /value가 중복된 항목 1개\("email"\)/);
    assert.deepEqual(otherErrors(errors), []);
  } finally { await f.dispose(); }
});

test('hydrated server markup settles on the first of repeated values without a mismatch', async () => {
  const tree = () => h(CheckboxGroup, { label: '알림 채널', name: 'channels', defaultValue: ['email'] },
    h(Checkbox, { label: '이메일', value: 'email' }),
    h(Switch, { label: '이메일 요약', value: 'email' }),
    h(Checkbox, { label: '기타' }));
  const container = document.createElement('div');
  // Items register after commit, so the server cannot tell repeated values apart yet.
  container.innerHTML = renderToString(tree());
  const inputs = [...container.querySelectorAll('input')];
  assert.deepEqual(inputs.map(input => input.getAttribute('value')), ['email', 'email', null], 'no generated value is rendered');
  document.body.append(container);
  let root;
  try {
    const errors = await consoleErrors(async () => {
      await act(async () => { root = hydrateRoot(container, tree()); });
    });
    assert.deepEqual(otherErrors(errors), [], 'the client claims the same items as the server');
    assert.equal(reports(errors).length, 1);
    assert.deepEqual(states(container), [true, false, false]);
  } finally {
    if (root) await act(async () => root.unmount());
    container.remove();
  }
});

test('valid Checkbox and Switch items in an uncontrolled group report, submit and reset', async () => {
  const f = fixture(), changes = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h('form', null, h(CheckboxGroup, { label: '알림 채널', name: 'channels', defaultValue: ['push'], onValueChange: next => changes.push(next) },
        h(Checkbox, { label: '이메일', value: 'email' }),
        h(Switch, { label: '푸시', value: 'push' }),
        h(Switch, { label: '메신저', value: 'chat' }),
        h(Checkbox, { label: '문자', value: 'sms' }))));
      const form = f.container.querySelector('form');
      assert.equal(item(form, '푸시').getAttribute('role'), 'switch');
      assert.deepEqual(states(form), [false, true, false, false]);
      assert.deepEqual(formValues(form, 'channels'), ['push']);
      await click(item(form, '메신저'));
      await click(item(form, '푸시'));
      await click(item(form, '이메일'));
      assert.deepEqual(changes, [['push', 'chat'], ['chat'], ['chat', 'email']], 'the list follows the order of choices');
      assert.deepEqual(states(form), [true, false, true, false]);
      assert.deepEqual(formValues(form, 'channels'), ['email', 'chat'], 'the form submits in document order');
      await act(async () => form.reset());
      assert.deepEqual(states(form), [false, true, false, false]);
      assert.deepEqual(formValues(form, 'channels'), ['push']);
      assert.equal(changes.length, 3, 'reset does not report a change');
      await click(item(form, '문자'));
      assert.deepEqual(changes.at(-1), ['push', 'sms'], 'the next change starts from the restored defaultValue');
    });
    assert.deepEqual(errors, []);
  } finally { await f.dispose(); }
});

test('valid Checkbox and Switch items in a controlled group follow the app value', async () => {
  const f = fixture(), changes = [], app = {};
  function App() {
    const [value, setValue] = React.useState(['email']);
    app.setValue = setValue;
    return h('form', null, h(CheckboxGroup, { label: '알림 채널', name: 'channels', value, onValueChange: next => { changes.push(next); setValue(next); } },
      h(Checkbox, { label: '이메일', value: 'email' }),
      h(Switch, { label: '푸시', value: 'push' }),
      h(Switch, { label: '메신저', value: 'chat' })));
  }
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h(App));
      const form = f.container.querySelector('form');
      await click(item(form, '푸시'));
      await click(item(form, '이메일'));
      assert.deepEqual(changes, [['email', 'push'], ['push']]);
      assert.deepEqual(states(form), [false, true, false]);
      assert.deepEqual(formValues(form, 'channels'), ['push']);
      await act(async () => app.setValue(['chat', 'email']));
      assert.deepEqual(states(form), [true, false, true]);
      assert.deepEqual(formValues(form, 'channels'), ['email', 'chat']);
      assert.equal(changes.length, 2, 'an app update is not reported back');
      await act(async () => form.reset());
      assert.deepEqual(states(form), [true, false, true], 'reset keeps the controlled value');
      assert.deepEqual(formValues(form, 'channels'), ['email', 'chat']);
    });
    assert.deepEqual(errors, []);
  } finally { await f.dispose(); }
});

test('a controlled group that does not update keeps the app value and still reports requests', async () => {
  const f = fixture(), requests = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h(CheckboxGroup, { label: '고정 채널', value: ['push'], onValueChange: next => requests.push(next) },
        h(Checkbox, { label: '이메일', value: 'email' }), h(Switch, { label: '푸시', value: 'push' })));
      await click(item(f.container, '이메일'));
      await click(item(f.container, '푸시'));
      assert.deepEqual(requests, [['push', 'email'], []]);
      assert.deepEqual(states(f.container), [false, true]);
    });
    assert.deepEqual(errors, []);
  } finally { await f.dispose(); }
});

test('a group that only gives a title still accepts items without a value', async () => {
  const f = fixture(), itemChanges = [];
  try {
    const errors = await consoleErrors(async () => {
      await f.render(h('form', null,
        h(CheckboxGroup, { label: '알림', name: 'alerts' },
          h(Checkbox, { label: '이메일', defaultChecked: true, onChange: event => itemChanges.push(event.currentTarget.checked) }),
          h(Switch, { label: '자동 저장' })),
        h(RadioGroup, { label: '보기', name: 'view' },
          h(Radio, { label: '목록' }), h(Radio, { label: '카드', defaultChecked: true }))));
      const form = f.container.querySelector('form');
      assert.deepEqual(states(form), [true, false, false, true]);
      await click(item(form, '자동 저장'));
      await click(item(form, '이메일'));
      await click(item(form, '목록'));
      assert.deepEqual(states(form), [false, true, true, false]);
      assert.deepEqual(itemChanges, [false]);
      assert.deepEqual(formValues(form, 'alerts'), ['on']);
      assert.deepEqual(formValues(form, 'view'), ['on']);
      await act(async () => form.reset());
      assert.deepEqual(states(form), [true, false, false, true]);
    });
    assert.deepEqual(errors, [], 'nothing is reported');
  } finally { await f.dispose(); }
});
