import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
// jsdom has no layout. Every element is treated as rendered here.
dom.window.HTMLElement.prototype.getClientRects = function () { return [{}]; };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { ConfirmDialog, LocaleProvider } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    get dialog() { return node.querySelector('dialog'); },
    get cancel() { return node.querySelectorAll('dialog button')[0]; },
    get confirm() { return node.querySelectorAll('dialog button')[1]; },
    render:element => act(async () => root.render(element)),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const click = (element, detail = 1) => act(async () => {
  element.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true, detail }));
});
const escape = () => act(async () => {
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true }));
});

/** Owns the open, pending and error state like an app would. */
function Owner({ log, start = true, ...props }) {
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState('');
  Owner.fail = () => { setPending(false); setError('서버에 연결할 수 없습니다.'); };
  Owner.done = () => { setPending(false); setOpen(false); };
  return h('div', null,
    h('button', { id:'opener', type:'button', onClick:() => { setError(''); setOpen(true); } }, '삭제'),
    h(ConfirmDialog, {
      title:'파일을 삭제할까요?', description:'되돌릴 수 없습니다.', destructive:true, ...props,
      open, pending, error,
      onOpenChange:next => { log.push(`open:${next}`); setOpen(next); },
      onConfirm:() => { log.push('confirm'); if (start) { setError(''); setPending(true); } },
    }));
}
async function open(f) {
  const opener = f.node.querySelector('#opener');
  opener.focus();
  await click(opener);
  return opener;
}

test('ConfirmDialog sends one confirm request for repeated clicks and key repeats', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log }));
    await open(f);
    // Two clicks before React renders again, then clicks while the request runs.
    await act(async () => { f.confirm.click(); f.confirm.click(); });
    await click(f.confirm);
    await click(f.confirm, 2);
    assert.deepEqual(log, ['confirm']);
    await act(async () => Owner.fail());
    const repeated = new KeyboardEvent('keydown', { key:'Enter', repeat:true, bubbles:true, cancelable:true });
    await act(async () => { f.confirm.dispatchEvent(repeated); });
    assert.equal(repeated.defaultPrevented, true, 'a held Enter does not press the button again');
    const first = new KeyboardEvent('keydown', { key:'Enter', bubbles:true, cancelable:true });
    await act(async () => { f.confirm.dispatchEvent(first); });
    assert.equal(first.defaultPrevented, false);
    await click(f.confirm, 2);
    assert.deepEqual(log, ['confirm'], 'the second click of a double click is ignored');
    await click(f.confirm);
    assert.deepEqual(log, ['confirm', 'confirm']);
  } finally { await f.dispose(); }
});

test('ConfirmDialog puts initial focus on cancel for destructive actions and on confirm otherwise', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log }));
    await open(f);
    assert.equal(document.activeElement, f.cancel);
    assert.equal(f.dialog.getAttribute('role'), 'alertdialog');
    await click(f.cancel);
    await f.render(h(Owner, { log, destructive:false }));
    await open(f);
    assert.equal(document.activeElement, f.confirm);
    assert.equal(f.dialog.getAttribute('role'), null);
  } finally { await f.dispose(); }
});

test('ConfirmDialog blocks closing while pending and shows the error with a retry', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log, closeOnBackdrop:true }));
    await open(f);
    f.confirm.focus();
    await click(f.confirm);
    assert.equal(f.confirm.getAttribute('aria-busy'), 'true');
    assert.equal(f.cancel.disabled, true);
    assert.equal(f.node.querySelector('[role="status"]').textContent, '처리하고 있습니다.');
    await escape();
    await click(f.cancel);
    await act(async () => { f.dialog.dispatchEvent(new Event('cancel', { cancelable:true })); });
    assert.equal(f.dialog.open, true);
    assert.deepEqual(log, ['confirm']);
    await act(async () => Owner.fail());
    const alert = f.node.querySelector('[role="alert"]');
    assert.equal(alert.textContent, '서버에 연결할 수 없습니다.');
    assert.equal(f.confirm.textContent, '다시 시도');
    assert.equal(f.confirm.getAttribute('aria-describedby'), alert.id);
    assert.equal(f.cancel.disabled, false);
    await click(f.confirm);
    assert.equal(f.node.querySelector('[role="alert"]'), null);
    assert.deepEqual(log, ['confirm', 'confirm']);
    await act(async () => Owner.done());
    assert.equal(f.dialog.open, false);
  } finally { await f.dispose(); }
});

test('ConfirmDialog cancel and Escape do not confirm and return focus to the opener', async () => {
  const f = fixture(), log = [];
  try {
    await f.render(h(Owner, { log }));
    for (const close of [() => click(f.cancel), escape]) {
      const opener = await open(f);
      await close();
      assert.equal(f.dialog.open, false);
      assert.equal(document.activeElement, opener);
    }
    assert.deepEqual(log, ['open:false', 'open:false']);
  } finally { await f.dispose(); }
});

test('ConfirmDialog server markup hydrates and is named by its title and description', async () => {
  const element = h(LocaleProvider, { locale:'en' },
    h(ConfirmDialog, { open:false, onOpenChange() {}, onConfirm() {}, title:'Discard changes?', description:'Unsaved input is lost.', 'aria-describedby':'extra' }));
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(node, element, { onRecoverableError:error => errors.push(error) }); });
  try {
    const dialog = node.querySelector('dialog');
    const read = attribute => dialog.getAttribute(attribute).split(' ').map(id => document.getElementById(id)?.textContent ?? id);
    assert.deepEqual(errors, []);
    assert.deepEqual(read('aria-labelledby'), ['Discard changes?']);
    assert.deepEqual(read('aria-describedby'), ['extra', 'Unsaved input is lost.']);
    assert.deepEqual([...dialog.querySelectorAll('button')].map(button => button.textContent), ['Cancel', 'Confirm']);
  } finally { await act(async () => root.unmount()); node.remove(); }
});

test('without pending a confirmation that fails at once can be retried', async () => {
  const f = fixture(), log = [];
  const props = { title:'삭제', open:true, onOpenChange() {} };
  function Failing() {
    const [error, setError] = React.useState('');
    return h(ConfirmDialog, { ...props, error, onConfirm:() => { log.push('confirm'); setError('실패'); } });
  }
  try {
    await f.render(h(Failing));
    for (let count = 1; count <= 3; count++) {
      await click(f.confirm);
      assert.equal(log.length, count, 'the same error again does not lock the button');
    }
    await click(f.confirm, 2);
    assert.equal(log.length, 3, 'the second click of a double click is still ignored');
    await act(async () => { f.confirm.click(); f.confirm.click(); });
    assert.equal(log.length, 4, 'clicks before the next render send one request');
    await f.render(h(ConfirmDialog, { ...props, onConfirm:() => { log.push('quiet'); } }));
    await click(f.confirm);
    await click(f.confirm);
    assert.equal(log.filter(entry => entry === 'quiet').length, 2, 'a handler that changes nothing can run again');
  } finally { await f.dispose(); }
});

test('a pending confirmation survives unrelated renders but cannot lock a reopened dialog', async () => {
  const f = fixture();
  const finishes = [];
  const props = {
    title:'삭제', open:true, onOpenChange() {},
    onConfirm:() => new Promise(resolve => finishes.push(resolve)),
  };
  try {
    await f.render(h(ConfirmDialog, props));
    await click(f.confirm);
    await f.render(h(ConfirmDialog, { ...props, description:'삭제하는 중' }));
    await click(f.confirm);
    assert.equal(finishes.length, 1);
    await f.render(h(ConfirmDialog, { ...props, open:false }));
    await f.render(h(ConfirmDialog, props));
    await click(f.confirm);
    assert.equal(finishes.length, 2);
    await act(async () => finishes[0]());
    await click(f.confirm);
    assert.equal(finishes.length, 2, 'the first request belongs to the previous dialog');
    await act(async () => finishes[1]());
    await click(f.confirm);
    assert.equal(finishes.length, 3, 'a completed request can be retried');
    finishes[2]();
  } finally { await f.dispose(); }
});

test('a rejected confirmation can be retried with pending explicitly false', async () => {
  const f = fixture();
  let calls = 0;
  try {
    await f.render(h(ConfirmDialog, {
      title:'삭제', open:true, pending:false, onOpenChange() {},
      onConfirm:async () => { calls++; throw new Error('offline'); },
    }));
    await click(f.confirm);
    await click(f.confirm);
    assert.equal(calls, 2);
  } finally { await f.dispose(); }
});
