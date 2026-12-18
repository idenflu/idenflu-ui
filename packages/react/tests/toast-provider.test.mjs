import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { renderToString } from 'react-dom/server';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'FocusEvent', 'MouseEvent', 'KeyboardEvent']) Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { ToastProvider, useToast, Toast } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

let api;
function Capture() {
  api = useToast();
  return h('input', { 'aria-label':'메모' });
}
function fixture(props = {}) {
  const node = document.createElement('div'); document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    mount:() => act(async () => root.render(h(ToastProvider, props, h(Capture)))),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
const run = callback => act(async () => { callback(); });
const messages = node => [...node.querySelectorAll('.idsToast-message')].map(item => item.textContent);
const toastOf = (node, text) => [...node.querySelectorAll('.idsToast-root')].find(item => item.textContent.includes(text));

test('consecutive toasts keep their order, queue beyond max and change only through their id', async () => {
  const f = fixture({ max:2, duration:null });
  try {
    await f.mount();
    let first, upload;
    await run(() => {
      first = api.show({ message:'저장 완료' });
      api.show({ message:'두 번째 저장' });
      upload = api.show({ id:'upload', message:'업로드 중', severity:'info' });
    });
    assert.equal(upload, 'upload');
    assert.deepEqual(messages(f.node), ['저장 완료', '두 번째 저장'], 'a third toast waits instead of replacing one');
    await run(() => assert.equal(api.show({ id:'upload', message:'업로드 실패', severity:'danger' }), 'upload'));
    await run(() => api.update(first, { message:'저장 완료 (2건)', severity:'danger' }));
    assert.equal(toastOf(f.node, '저장 완료 (2건)').getAttribute('role'), 'alert');
    await run(() => api.update('missing', { message:'무시' }));
    await run(() => api.dismiss(first));
    assert.deepEqual(messages(f.node), ['두 번째 저장', '업로드 실패'], 'the queued toast appears once, already updated');

    // A generated id never takes over an explicit id that looks generated.
    let probe, generated;
    await run(() => { probe = api.show({ message:'확인' }); });
    const next = `ids-toast-${Number(probe.split('-').pop()) + 1}`;
    await run(() => { api.dismiss(); api.show({ id:next, message:'명시 ID' }); generated = api.show({ message:'자동 ID' }); });
    assert.notEqual(generated, next);
    assert.deepEqual(messages(f.node), ['명시 ID', '자동 ID']);
  } finally { await f.dispose(); }
});

test('closing is idempotent and onClose runs once for the close button, dismiss and dismiss all', async () => {
  const f = fixture({ duration:null });
  const closed = [];
  try {
    await f.mount();
    let id;
    await run(() => { id = api.show({ message:'보관함', onClose:() => closed.push('보관함') }); });
    const close = toastOf(f.node, '보관함').querySelector('.idsToast-dismiss');
    assert.equal(close.getAttribute('aria-label'), '알림 닫기');
    await act(async () => close.click());
    await run(() => { api.dismiss(id); api.dismiss(id); });
    assert.deepEqual(closed, ['보관함']);
    await run(() => {
      api.show({ message:'하나', onClose:() => closed.push('하나') });
      api.show({ message:'둘', dismissible:false, onClose:() => closed.push('둘') });
    });
    assert.equal(toastOf(f.node, '둘').querySelector('.idsToast-dismiss'), null);
    await run(() => { api.dismiss(); api.dismiss(); });
    assert.deepEqual(closed, ['보관함', '하나', '둘']);
    assert.equal(f.node.querySelector('.idsToast-root'), null);
  } finally { await f.dispose(); }
});

test('auto close follows each duration, can be turned off and pauses while focus is inside', async () => {
  mock.timers.enable({ apis:['setTimeout', 'Date'] });
  const f = fixture({ duration:1000 });
  const tick = ms => act(async () => mock.timers.tick(ms));
  try {
    await f.mount();
    await run(() => {
      api.show({ message:'기본' });
      api.show({ message:'유지', duration:null });
      api.show({ message:'긴 알림', duration:3000 });
    });
    await tick(999);
    assert.deepEqual(messages(f.node), ['기본', '유지', '긴 알림']);
    await tick(1);
    assert.deepEqual(messages(f.node), ['유지', '긴 알림']);
    await tick(2000);
    assert.deepEqual(messages(f.node), ['유지']);

    let retry;
    await run(() => { retry = api.show({ message:'저장 실패', severity:'danger', duration:1000, action:h('button', { type:'button' }, '다시 시도') }); });
    await tick(600);
    const action = toastOf(f.node, '저장 실패').querySelector('.idsToast-action button');
    await act(async () => action.focus());
    await tick(5000);
    assert.ok(toastOf(f.node, '저장 실패'), 'the action stays while it has focus');
    await act(async () => f.node.querySelector('input').focus());
    await tick(399);
    assert.ok(toastOf(f.node, '저장 실패'), 'the remaining time resumes');
    await tick(1);
    assert.equal(toastOf(f.node, '저장 실패'), undefined);

    // An update restarts the full time.
    await run(() => { retry = api.show({ id:'sync', message:'동기화 중', duration:1000 }); });
    await tick(800);
    await run(() => api.update(retry, { message:'동기화 완료' }));
    await tick(800);
    assert.ok(toastOf(f.node, '동기화 완료'));
    await tick(200);
    assert.equal(toastOf(f.node, '동기화 완료'), undefined);
  } finally { await f.dispose(); mock.timers.reset(); }
});

test('timers stop when the provider unmounts', async () => {
  mock.timers.enable({ apis:['setTimeout', 'Date'] });
  const f = fixture({ duration:1000 });
  let closed = 0;
  try {
    await f.mount();
    await run(() => { api.show({ message:'정리', onClose:() => closed++ }); });
    await f.dispose();
    mock.timers.tick(5000);
    assert.equal(closed, 0);
  } finally { mock.timers.reset(); }
});

test('hovering pauses auto close, and a toast closed under the pointer leaves the next one running', async () => {
  mock.timers.enable({ apis:['setTimeout', 'Date'] });
  const f = fixture({ duration:1000 });
  const tick = ms => act(async () => mock.timers.tick(ms));
  // React derives pointerenter/pointerleave from pointerover/pointerout.
  const pointer = (type, target, relatedTarget = null) => act(async () => { target.dispatchEvent(new MouseEvent(type, { bubbles:true, relatedTarget })); });
  try {
    await f.mount();
    await run(() => { api.show({ message:'머무름' }); });
    await tick(400);
    await pointer('pointerover', toastOf(f.node, '머무름'));
    await tick(5000);
    assert.ok(toastOf(f.node, '머무름'), 'hovering keeps the toast');
    await pointer('pointerout', toastOf(f.node, '머무름'), document.body);
    await tick(599);
    assert.ok(toastOf(f.node, '머무름'), 'the remaining time resumes');
    await tick(1);
    assert.equal(toastOf(f.node, '머무름'), undefined);

    // Removing the hovered toast fires no pointerleave; the empty region must not stay paused.
    await run(() => { api.show({ message:'닫힘' }); });
    await pointer('pointerover', toastOf(f.node, '닫힘'));
    await act(async () => toastOf(f.node, '닫힘').querySelector('.idsToast-dismiss').click());
    assert.equal(toastOf(f.node, '닫힘'), undefined);
    await run(() => { api.show({ message:'다음' }); });
    await tick(999);
    assert.ok(toastOf(f.node, '다음'));
    await tick(1);
    assert.equal(toastOf(f.node, '다음'), undefined);
  } finally { await f.dispose(); mock.timers.reset(); }
});

test('toasts never take focus, and closing or updating the focused toast returns focus', async () => {
  const f = fixture({ duration:null });
  try {
    await f.mount();
    const input = f.node.querySelector('input');
    await act(async () => input.focus());
    await run(() => {
      api.show({ message:'저장되었습니다.' });
      api.show({
        id:'retry', message:'업로드하지 못했습니다.', severity:'danger',
        action:h('button', { type:'button', onClick:() => api.update('retry', { message:'다시 업로드했습니다.', severity:'success', action:undefined }) }, '다시 시도'),
      });
    });
    assert.equal(document.activeElement, input);

    await act(async () => toastOf(f.node, '업로드하지').querySelector('.idsToast-action button').focus());
    await act(async () => document.activeElement.click());
    assert.equal(toastOf(f.node, '다시 업로드').getAttribute('role'), 'status');
    assert.equal(document.activeElement, input, 'focus returns when the focused action disappears');

    await act(async () => toastOf(f.node, '저장되었습니다').querySelector('.idsToast-dismiss').focus());
    await act(async () => document.activeElement.click());
    assert.equal(toastOf(f.node, '저장되었습니다'), undefined);
    assert.equal(document.activeElement, input, 'focus returns after the focused toast closes');
  } finally { await f.dispose(); }
});

test('the region is a named landmark only with toasts and leaves announcements to each toast', async () => {
  const f = fixture({ duration:null });
  try {
    await f.mount();
    const region = f.node.querySelector('.idsToastRegion-root');
    assert.equal(region.getAttribute('role'), null);
    await run(() => { api.show({ message:'저장됨', severity:'success' }); api.show({ message:'실패', severity:'danger' }); });
    assert.equal(region.getAttribute('role'), 'region');
    assert.equal(region.getAttribute('aria-label'), '알림');
    assert.equal(region.hasAttribute('aria-live'), false);
    assert.deepEqual([...region.children].map(item => item.getAttribute('role')), ['status', 'alert']);
    assert.equal(region.querySelectorAll('[aria-live], [role=status] [role=status], [role=alert] [role=alert]').length, 0, 'no nested live regions');
  } finally { await f.dispose(); }
});

test('ToastProvider renders on the server and useToast requires a provider', () => {
  const markup = renderToString(h(ToastProvider, { label:'Notifications' }, h('main', null, '본문'), h(Toast, null, '단독')));
  assert.match(markup, /<main>본문<\/main>/);
  assert.match(markup, /class="idsToastRegion-root"/);
  assert.doesNotMatch(markup, /role="region"/);
  assert.throws(() => renderToString(h(function Orphan() { useToast(); return null; })), /ToastProvider/);
});
