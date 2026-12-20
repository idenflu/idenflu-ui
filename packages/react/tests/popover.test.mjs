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
const { createRoot } = await import('react-dom/client');
const { createPortal } = await import('react-dom');
const { renderToString } = await import('react-dom/server');
const { Popover } = await import('../dist/index.js');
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
const focus = element => act(async () => element.focus());
const button = (container, name) => [...container.querySelectorAll('button')].find(element => element.textContent === name);
const parse = markup => new JSDOM(markup).window.document;

test('the popup is a non-modal dialog named by its label or its trigger', () => {
  const labelled = parse(renderToString(h(Popover, { trigger: h('button', null, '설정'), label: '표시 설정' }, '내용')));
  const trigger = labelled.querySelector('button'), popup = labelled.querySelector('.idsPopover-content');
  assert.equal(popup.getAttribute('role'), 'dialog');
  assert.equal(popup.hasAttribute('aria-modal'), false);
  assert.equal(popup.getAttribute('aria-label'), '표시 설정');
  assert.equal(popup.hasAttribute('aria-labelledby'), false);
  assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(trigger.getAttribute('aria-controls'), popup.id);
  assert.equal(trigger.hasAttribute('id'), false);

  const unlabelled = parse(renderToString(h(Popover, { trigger: h('button', { 'aria-label': '필터' }, 'F') }, '내용')));
  const iconTrigger = unlabelled.querySelector('button'), named = unlabelled.querySelector('[role=dialog]');
  assert.ok(iconTrigger.id);
  assert.equal(named.getAttribute('aria-labelledby'), iconTrigger.id);
  assert.equal(named.hasAttribute('aria-label'), false);

  const custom = parse(renderToString(h(Popover, { trigger: h('button', { id: 'filters' }, '필터') }, '내용')));
  assert.equal(custom.querySelector('button').id, 'filters');
  assert.equal(custom.querySelector('[role=dialog]').getAttribute('aria-labelledby'), 'filters');
});

test('focus leaving both the trigger and the content closes the popover', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('div', null,
      h('button', null, '이전'),
      h(Popover, { trigger: h('button', null, '설정'), onOpenChange: open => changes.push(open) },
        h('button', null, '적용'), h('button', null, '취소')),
      h('button', null, '다음')));
    const trigger = f.node.querySelector('[aria-haspopup=dialog]');
    await focus(trigger);
    await act(async () => trigger.click());
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await focus(button(f.node, '적용'));
    await focus(button(f.node, '취소'));
    await focus(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'moving inside keeps it open');
    await focus(button(f.node, '이전'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'Shift+Tab out of the trigger closes it');
    assert.equal(document.activeElement, button(f.node, '이전'), 'focus stays where it went');

    await act(async () => trigger.click());
    await focus(button(f.node, '취소'));
    await focus(button(f.node, '다음'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'Tab out of the content closes it');
    assert.equal(document.activeElement, button(f.node, '다음'));
    assert.deepEqual(changes, [true, false, true, false]);
  } finally { await f.dispose(); }
});

test('focus that goes nowhere, or never entered, leaves the popover open', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h('button', null, '바깥'),
      h('button', null, '다른 바깥'),
      h(Popover, { trigger: h('button', null, '설정'), defaultOpen: true }, h('button', null, '적용'))));
    const trigger = f.node.querySelector('[aria-haspopup=dialog]');
    await focus(button(f.node, '바깥'));
    await focus(button(f.node, '다른 바깥'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await focus(button(f.node, '적용'));
    await act(async () => button(f.node, '적용').blur());
    assert.equal(document.activeElement, document.body);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  } finally { await f.dispose(); }
});

// #35: a press on a label, text or a gap moves focus to the nearest focusable
// ancestor. The open content is that ancestor, not a grid or page with tabIndex={-1}.
test('the open content takes focus from presses inside it, even within a tabIndex={-1} ancestor', async () => {
  const f = fixture();
  try {
    await f.render(h('div', {tabIndex:-1, 'data-ancestor':''},
      h(Popover, { trigger: h('button', null, '설정') },
        h('label', null, h('input', {type:'checkbox'}), '담당 팀'), h('p', null, '안내'))));
    const trigger = f.node.querySelector('[aria-haspopup=dialog]');
    const popup = f.node.querySelector('.idsPopover-content');
    assert.equal(popup.hasAttribute('tabindex'), false, 'a closed popover adds no focus target');
    await focus(trigger);
    await act(async () => trigger.click());
    assert.equal(popup.tabIndex, -1);
    const checkbox = popup.querySelector('input');
    await focus(checkbox);
    await focus(popup);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'focus on the content keeps it open');
    await focus(checkbox);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await focus(f.node.querySelector('[data-ancestor]'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'focus on the ancestor itself still leaves');
  } finally { await f.dispose(); }
});

test('focus and presses inside a portal rendered by the content keep the popover open', async () => {
  const f = fixture(), layer = document.createElement('div');
  document.body.append(layer);
  try {
    await f.render(h('div', null,
      h(Popover, { trigger: h('button', null, '설정') },
        h('button', null, '적용'),
        createPortal(h('button', null, '포털 항목'), layer)),
      h('button', null, '다음')));
    const trigger = f.node.querySelector('[aria-haspopup=dialog]');
    await act(async () => trigger.click());
    await focus(button(f.node, '적용'));
    const portal = button(layer, '포털 항목');
    await act(async () => portal.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await focus(portal);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await focus(button(f.node, '적용'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    await focus(portal);
    await focus(button(f.node, '다음'));
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  } finally { await f.dispose(); layer.remove(); }
});
