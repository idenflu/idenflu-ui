import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'FocusEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { SplitButton, DropdownMenuItem, LocaleProvider } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: async element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const menu = [
  h(DropdownMenuItem, { key: 'continue', value: 'continue' }, '저장 후 계속 등록'),
  h(DropdownMenuItem, { key: 'copy', value: 'copy', disabled: true }, '사본으로 저장'),
];
const click = element => act(async () => element.click());
const key = (element, name) => act(async () => {
  element.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
});
const parts = node => {
  const [action, trigger] = node.querySelectorAll('.idsSplitButton-root button');
  const popup = node.querySelector('[role=menu]');
  return { action, trigger, popup, items: [...popup.querySelectorAll('[role=menuitem]')] };
};

test('SplitButton runs the primary action once and opening the menu never submits the form', async () => {
  const f = fixture(), calls = [];
  const view = type => h('form', { onSubmit: event => { event.preventDefault(); calls.push('submit'); } },
    h(SplitButton, { type, menu, onClick: () => calls.push('action'), onSelect: value => calls.push(value) }, '저장'));
  try {
    await f.render(view('submit'));
    const { action, trigger, popup } = parts(f.node);
    assert.equal(action.type, 'submit');
    assert.equal(trigger.type, 'button');
    await click(trigger);
    assert.equal(popup.hidden, false);
    await click(trigger);
    assert.equal(popup.hidden, true);
    assert.deepEqual(calls, []);
    await click(action);
    assert.deepEqual(calls, ['action', 'submit']);
    calls.length = 0;
    await f.render(view(undefined));
    await click(parts(f.node).action);
    assert.deepEqual(calls, ['action'], 'the default type does not submit');
  } finally { await f.dispose(); }
});

test('SplitButton runs only the chosen menu action and respects disabled items', async () => {
  const f = fixture(), calls = [];
  try {
    await f.render(h('form', { onSubmit: event => { event.preventDefault(); calls.push('submit'); } },
      h(SplitButton, { type: 'submit', menu, onClick: () => calls.push('action'), onSelect: value => calls.push(value) }, '저장')));
    const { action, trigger, popup, items } = parts(f.node);
    await click(trigger);
    await click(items[1]);
    assert.deepEqual(calls, []);
    assert.equal(popup.hidden, false, 'a disabled item keeps the menu open');
    await click(items[0]);
    assert.deepEqual(calls, ['continue']);
    assert.equal(popup.hidden, true);
    assert.equal(action.textContent, '저장', 'choosing an item keeps the primary action');
  } finally { await f.dispose(); }
});

test('SplitButton locks both buttons while disabled or loading and works again for a retry', async () => {
  const f = fixture();
  let count = 0;
  const view = props => h(SplitButton, { menu, onClick: () => count++, ...props }, '저장');
  try {
    await f.render(view({}));
    await click(parts(f.node).trigger);
    await f.render(view({ loading: true }));
    let { action, trigger, popup } = parts(f.node);
    assert.equal(popup.hidden, true, 'the open menu closes');
    assert.equal(action.disabled, true);
    assert.equal(trigger.disabled, true);
    assert.equal(action.getAttribute('aria-busy'), 'true');
    await click(action);
    await click(trigger);
    assert.equal(count, 0);
    assert.equal(popup.hidden, true);
    await f.render(view({}));
    ({ action, trigger, popup } = parts(f.node));
    assert.equal(popup.hidden, true, 'the menu does not reopen by itself');
    await click(action);
    assert.equal(count, 1);
    await f.render(view({ disabled: true }));
    ({ action, trigger } = parts(f.node));
    assert.equal(action.disabled && trigger.disabled, true);
    await click(action);
    assert.equal(count, 1);
  } finally { await f.dispose(); }
});

test('SplitButton names both buttons and forwards the ref and native props to the action', async () => {
  const f = fixture(), ref = React.createRef();
  try {
    await f.render(h(SplitButton, {
      menu, ref, id: 'save', name: 'intent', value: 'save', 'data-testid': 'save', className: 'mine',
      classNames: { action: 'mine-action', trigger: 'mine-trigger', popup: 'mine-popup' },
    }, '저장'));
    const { action, trigger, popup } = parts(f.node);
    assert.equal(ref.current, action);
    assert.equal(action.id, 'save');
    assert.equal(action.name, 'intent');
    assert.equal(action.value, 'save');
    assert.equal(action.dataset.testid, 'save');
    assert.match(f.node.querySelector('.idsSplitButton-root').className, /\bmine\b/);
    assert.match(action.className, /\bmine-action\b/);
    assert.match(trigger.className, /\bmine-trigger\b/);
    assert.match(popup.className, /\bmine-popup\b/);
    assert.equal(action.textContent, '저장');
    assert.equal(trigger.getAttribute('aria-label'), '저장 추가 작업');
    assert.equal(popup.getAttribute('aria-labelledby'), trigger.id);
    assert.equal(trigger.getAttribute('aria-haspopup'), 'menu');

    await f.render(h(SplitButton, { menu, menuLabel: '저장 방식' }, '저장'));
    assert.equal(parts(f.node).trigger.getAttribute('aria-label'), '저장 방식');
    await f.render(h(SplitButton, { menu }, h('span', null, '저장')));
    assert.equal(parts(f.node).trigger.getAttribute('aria-label'), '추가 작업');
    await f.render(h(LocaleProvider, { locale: 'en' }, h(SplitButton, { menu }, 'Save')));
    assert.equal(parts(f.node).trigger.getAttribute('aria-label'), 'More actions for Save');
  } finally { await f.dispose(); }
});

test('SplitButton opens its menu by keyboard and Escape returns focus to the menu button', async () => {
  const f = fixture();
  let choose;
  function Saving() {
    const [loading, setLoading] = React.useState(false);
    choose = setLoading;
    return h(SplitButton, { menu, loading, onSelect: () => setLoading(true) }, '저장');
  }
  try {
    await f.render(h(Saving));
    const { trigger, popup, items } = parts(f.node);
    await act(async () => trigger.focus());
    await key(trigger, 'ArrowDown');
    assert.equal(popup.hidden, false);
    assert.equal(document.activeElement, items[0]);
    await key(items[0], 'ArrowDown');
    assert.equal(document.activeElement, items[0], 'the disabled item is skipped');
    await key(items[0], 'Escape');
    assert.equal(popup.hidden, true);
    assert.equal(document.activeElement, trigger);

    await key(trigger, 'ArrowDown');
    await click(items[0]);
    assert.equal(trigger.disabled, true);
    await act(async () => choose(false));
    assert.equal(document.activeElement, trigger, 'focus comes back after the busy state');
  } finally { await f.dispose(); }
});

test('SplitButton server markup hydrates', async () => {
  const element = h(SplitButton, { menu }, '저장');
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  const errors = [];
  let root;
  try {
    await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(String(error)) }); });
    assert.deepEqual(errors, []);
    await click(parts(node).trigger);
    assert.equal(parts(node).popup.hidden, false);
  } finally {
    await act(async () => root?.unmount());
    node.remove();
  }
});
