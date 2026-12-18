import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Dialog, DialogTitle, DialogContent, Drawer, DrawerTitle } = await import('../dist/index.js');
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
const closed = { open: false, onOpenChange() {} };
const labelOf = dialog => {
  const ids = dialog.getAttribute('aria-labelledby')?.split(' ') ?? [];
  return ids.map(id => document.getElementById(id)?.textContent).join(' ');
};

test('DialogTitle names its Dialog and Drawer without an explicit aria-labelledby', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h(Dialog, closed, h(DialogTitle, null, '프로젝트 안내'), h(DialogContent, null, '본문')),
      h(Drawer, closed, h(DrawerTitle, null, '알림 설정')),
      h(Dialog, closed, h('header', null, h(DialogTitle, { id: 'custom-title', as: 'h3' }, '직접 지정한 제목')))));
    const [dialog, drawer, custom] = f.node.querySelectorAll('dialog');
    assert.ok(dialog.querySelector('h2').id);
    assert.equal(labelOf(dialog), '프로젝트 안내');
    assert.equal(labelOf(drawer), '알림 설정');
    assert.equal(custom.getAttribute('aria-labelledby'), 'custom-title');
    assert.equal(custom.querySelector('h3').id, 'custom-title');
  } finally { await f.dispose(); }
});

test('an explicit aria-label or aria-labelledby on the Dialog wins over the title link', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h('p', { id: 'outside-name' }, '외부 이름'),
      h(Dialog, { ...closed, 'aria-labelledby': 'outside-name' }, h(DialogTitle, null, '제목')),
      h(Dialog, { ...closed, 'aria-label': '직접 이름' }, h(DialogTitle, null, '제목')),
      h(Dialog, { ...closed, 'aria-describedby': 'outside-name' }, h(DialogTitle, null, '설명 있는 제목'))));
    const [labelled, named, described] = f.node.querySelectorAll('dialog');
    assert.equal(labelled.getAttribute('aria-labelledby'), 'outside-name');
    assert.equal(named.getAttribute('aria-label'), '직접 이름');
    assert.equal(named.hasAttribute('aria-labelledby'), false);
    assert.equal(labelOf(described), '설명 있는 제목');
    assert.equal(described.getAttribute('aria-describedby'), 'outside-name');
  } finally { await f.dispose(); }
});

test('the link follows the title as it changes, and nested dialogs keep their own titles', async () => {
  const f = fixture();
  try {
    const view = title => h(Dialog, closed,
      title && h(DialogTitle, { key: title, id: title === '두 번째' ? 'second-title' : undefined }, title),
      h(Dialog, closed, h(DialogTitle, null, '내부 제목')));
    await f.render(view('첫 번째'));
    const [outer, inner] = f.node.querySelectorAll('dialog');
    assert.equal(labelOf(outer), '첫 번째');
    assert.equal(labelOf(inner), '내부 제목');
    await f.render(view('두 번째'));
    assert.equal(outer.getAttribute('aria-labelledby'), 'second-title');
    await f.render(view(null));
    assert.equal(outer.hasAttribute('aria-labelledby'), false);
    assert.equal(labelOf(inner), '내부 제목');
  } finally { await f.dispose(); }
});

test('DialogTitle outside a Dialog adds no ID and server markup hydrates before linking', async () => {
  assert.doesNotMatch(renderToString(h(DialogTitle, null, '단독 제목')), /id=/);
  const element = h(Dialog, closed, h(DialogTitle, null, '서버 제목'));
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  assert.equal(node.querySelector('dialog').hasAttribute('aria-labelledby'), false);
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  let root;
  try {
    await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(String(error)) }); });
    assert.deepEqual(errors, []);
    assert.equal(labelOf(node.querySelector('dialog')), '서버 제목');
  } finally {
    console.error = original;
    await act(async () => root?.unmount());
    node.remove();
  }
});
