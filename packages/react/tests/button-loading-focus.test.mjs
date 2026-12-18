import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const { implForWrapper } = require('jsdom/lib/jsdom/living/generated/utils.js');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLButtonElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { Button, IconButton } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
// Browsers move focus from a button that becomes disabled to the body and fire blur. jsdom keeps it, so do the same here.
const dropFocus = button => act(async () => {
  assert.equal(document.activeElement, button);
  implForWrapper(document)._lastFocusedElement = null;
  button.dispatchEvent(new FocusEvent('blur'));
  button.dispatchEvent(new FocusEvent('focusout', { bubbles:true }));
});
const view = (props = {}, withButton = true) => h('form', { onSubmit:event => { event.preventDefault(); props.onSave?.(); } },
  h('input', { 'aria-label':'메모' }),
  withButton && h(Button, { type:'submit', loading:props.loading, disabled:props.disabled, onClick:props.onClick }, '저장하기'),
  h('button', { type:'button' }, '다른 동작'));
const parts = node => ({ input:node.querySelector('input'), button:node.querySelector('button[type=submit]'), other:node.querySelector('button[type=button]') });

test('focus returns to the button after loading settles when activated from the keyboard', async () => {
  const f = fixture();
  try {
    await f.render(view());
    const { button } = parts(f.node);
    // Success and failure both end with loading=false; run the cycle twice.
    for (let cycle = 0; cycle < 2; cycle++) {
      await act(async () => button.focus());
      await f.render(view({ loading:true }));
      assert.equal(button.disabled, true);
      assert.equal(button.getAttribute('aria-busy'), 'true');
      await dropFocus(button);
      assert.equal(document.activeElement, document.body);
      await f.render(view({ loading:false }));
      assert.equal(button.disabled, false);
      assert.equal(document.activeElement, button, `cycle ${cycle + 1}`);
    }
  } finally { await f.dispose(); }
});

test('focus stays where the user moved it during loading, including a pointer press elsewhere', async () => {
  const f = fixture();
  try {
    await f.render(view());
    const { input, button } = parts(f.node);
    await act(async () => button.focus());
    await f.render(view({ loading:true }));
    await dropFocus(button);
    await act(async () => input.focus());
    await f.render(view({ loading:false }));
    assert.equal(document.activeElement, input);

    await act(async () => button.focus());
    await f.render(view({ loading:true }));
    await dropFocus(button);
    await act(async () => document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles:true })));
    await f.render(view({ loading:false }));
    assert.equal(document.activeElement, document.body);
  } finally { await f.dispose(); }
});

test('a removed button or a button that stays disabled does not take focus', async () => {
  const f = fixture();
  try {
    await f.render(view());
    let { button } = parts(f.node);
    await act(async () => button.focus());
    await f.render(view({ loading:true }));
    await dropFocus(button);
    await f.render(view({ loading:true }, false));
    assert.equal(document.activeElement, document.body);
    await f.render(view({ loading:false }, false));
    assert.equal(document.activeElement, document.body);

    await f.render(view());
    ({ button } = parts(f.node));
    await act(async () => button.focus());
    await f.render(view({ loading:true }));
    await dropFocus(button);
    await f.render(view({ loading:false, disabled:true }));
    assert.equal(button.disabled, true);
    assert.equal(document.activeElement, document.body);
  } finally { await f.dispose(); }
});

test('loading changed elsewhere never takes focus, even after an earlier keyboard cycle or a disabled blur', async () => {
  const f = fixture();
  try {
    await f.render(view());
    const { input, button } = parts(f.node);
    // An earlier cycle in which the user moved on, then left the input.
    await act(async () => button.focus());
    await f.render(view({ loading:true }));
    await dropFocus(button);
    await act(async () => input.focus());
    await f.render(view({ loading:false }));
    await act(async () => input.blur());
    assert.equal(document.activeElement, document.body);
    await f.render(view({ loading:true }));
    await f.render(view({ loading:false }));
    assert.equal(document.activeElement, document.body);

    // An explicit disabled change that took focus is not a loading cycle.
    await act(async () => button.focus());
    await f.render(view({ disabled:true }));
    await dropFocus(button);
    await f.render(view());
    await f.render(view({ loading:true }));
    await f.render(view({ loading:false }));
    assert.equal(document.activeElement, document.body);
  } finally { await f.dispose(); }
});

test('loading blocks repeated clicks and form submission and keeps the name, aria-busy and explicit disabled', async () => {
  const f = fixture();
  let clicks = 0, saves = 0;
  const props = extra => ({ onClick:() => clicks++, onSave:() => saves++, ...extra });
  try {
    await f.render(view(props({ loading:true })));
    const { button } = parts(f.node);
    await act(async () => { button.click(); button.click(); });
    assert.deepEqual([clicks, saves], [0, 0]);
    assert.equal(button.querySelector('.idsButton-loadingLabel').textContent, '저장하기');
    assert.equal(button.getAttribute('aria-busy'), 'true');
    await f.render(view(props({ loading:false })));
    assert.equal(button.hasAttribute('aria-busy'), false);
    await act(async () => button.click());
    assert.deepEqual([clicks, saves], [1, 1]);
    await f.render(view(props({ disabled:true })));
    assert.equal(button.disabled, true);
    await act(async () => button.click());
    assert.deepEqual([clicks, saves], [1, 1]);
  } finally { await f.dispose(); }
});

test('Button and IconButton still pass the native button to object and callback refs', async () => {
  const f = fixture(), object = React.createRef(), calls = [];
  try {
    await f.render(h('div', null, h(Button, { ref:object }, '저장'), h(IconButton, { ref:node => { calls.push(node); }, label:'설정' }, 'icon')));
    const [button, icon] = f.node.querySelectorAll('button');
    assert.equal(object.current, button);
    assert.equal(calls.at(-1), icon);
  } finally { await f.dispose(); }
  assert.equal(object.current, null);
  assert.equal(calls.at(-1), null);
});
