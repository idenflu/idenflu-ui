import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { Dialog, DialogTitle, Popover, Tooltip } = await import('../dist/index.js');
const { act, createElement: h } = React;
const prototype = dom.window.HTMLDialogElement.prototype;
prototype.showModal ??= function () { this.setAttribute('open', ''); };
prototype.close ??= function () { this.removeAttribute('open'); };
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
const escape = async target => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  await act(async () => target.dispatchEvent(event));
  return event;
};
const isOpen = wrapper => wrapper.classList.contains('idsTooltip-open');

test('a Tooltip inside a Dialog closes on the first Escape and the Dialog on the next', async () => {
  const f = fixture(), requests = [];
  try {
    function Example() {
      const [open, setOpen] = React.useState(true);
      return h(Dialog, { open, onOpenChange: next => { requests.push(next); setOpen(next); } },
        h(DialogTitle, null, '설정'),
        h(Tooltip, { content: '변경 사항을 저장합니다.' }, h('button', { type: 'button' }, '저장')));
    }
    await f.render(h(Example));
    const dialog = f.node.querySelector('dialog'), button = dialog.querySelector('button');
    const wrapper = dialog.querySelector('.idsTooltip-root');
    await act(async () => button.focus());
    assert.equal(isOpen(wrapper), true);
    const first = await escape(button);
    assert.equal(first.defaultPrevented, true);
    assert.equal(isOpen(wrapper), false);
    assert.equal(dialog.open, true);
    assert.deepEqual(requests, []);
    await escape(button);
    assert.deepEqual(requests, [false]);
    assert.equal(dialog.open, false);
  } finally { await f.dispose(); }
});

test('a hovered Tooltip closes on Escape without focus and shows again on the next hover', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null, h(Tooltip, { content: '도움말' }, h('button', { type: 'button' }, '정보')), h('p', null, '바깥')));
    const button = f.node.querySelector('button'), wrapper = f.node.querySelector('.idsTooltip-root');
    await act(async () => button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body })));
    assert.equal(isOpen(wrapper), true);
    assert.equal((await escape(document.body)).defaultPrevented, true);
    assert.equal(isOpen(wrapper), false);
    assert.equal((await escape(document.body)).defaultPrevented, false, 'a hidden tooltip leaves Escape to others');
    await act(async () => button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })));
    await act(async () => button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body })));
    assert.equal(isOpen(wrapper), true);
  } finally { await f.dispose(); }
});

test('Escape follows the layer order: a Tooltip in a Popover closes before the Popover', async () => {
  const f = fixture();
  try {
    await f.render(h(Popover, { trigger: h('button', { type: 'button' }, '설정'), defaultOpen: true },
      h(Tooltip, { content: '적용 설명' }, h('button', { type: 'button' }, '적용'))));
    const trigger = f.node.querySelector('[aria-haspopup]'), apply = f.node.querySelector('.idsTooltip-root button');
    const wrapper = f.node.querySelector('.idsTooltip-root');
    await act(async () => apply.focus());
    assert.equal(isOpen(wrapper), true);
    await escape(apply);
    assert.equal(isOpen(wrapper), false);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await escape(apply);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  } finally { await f.dispose(); }
});

test('an inner control that handles Escape keeps the Tooltip open', async () => {
  const f = fixture();
  try {
    await f.render(h(Tooltip, { content: '입력 설명' }, h('input', { 'aria-label': '이름', onKeyDown: event => { if (event.key === 'Escape') event.preventDefault(); } })));
    const input = f.node.querySelector('input'), wrapper = f.node.querySelector('.idsTooltip-root');
    await act(async () => input.focus());
    assert.equal(isOpen(wrapper), true);
    await escape(input);
    assert.equal(isOpen(wrapper), true);
  } finally { await f.dispose(); }
});

test('a Tooltip describes its trigger only when it adds to the name', async () => {
  const f = fixture();
  try {
    const render = (content, props) => h(Tooltip, { content }, h('button', { type: 'button', 'aria-label': '삭제', ...props }));
    const described = () => f.node.querySelector('button').getAttribute('aria-describedby');
    const id = () => f.node.querySelector('[role=tooltip]').id;
    await f.render(render('삭제'));
    assert.equal(described(), null);
    await f.render(render('삭제', { 'aria-describedby': 'help' }));
    assert.equal(described(), 'help');
    await f.render(render('선택한 파일 삭제', { 'aria-describedby': 'help' }));
    assert.equal(described(), `help ${id()}`);
    await f.render(render(h('b', null, '삭제')));
    assert.equal(described(), id());
  } finally { await f.dispose(); }
});
