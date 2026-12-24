import { Icon } from '../dist/icons/dynamic.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { ButtonGroup, Button } = await import('../dist/index.js');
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

test('ButtonGroup renders a group without a size by default so it can inherit the surrounding size', async () => {
  const f = fixture();
  try {
    await f.render(h(ButtonGroup, { 'aria-label': '파일 작업' }, h(Button, null, '열기')));
    const group = f.container.firstElementChild;
    assert.equal(group.tagName, 'DIV');
    assert.equal(group.getAttribute('role'), 'group');
    assert.equal(group.getAttribute('aria-label'), '파일 작업');
    assert.equal(group.className, 'idsControl idsButtonGroup-root');
    assert.equal(group.hasAttribute('data-size'), false);
    assert.equal(group.hasAttribute('size'), false);
  } finally { await f.dispose(); }
});

test('ButtonGroup size applies to its buttons and resets when removed', async () => {
  const f = fixture();
  try {
    for (const size of ['sm', 'md', 'lg']) {
      await f.render(h(ButtonGroup, { size, 'aria-label': `${size} 파일 작업` }, h(Button, { size: 'lg' }, '열기')));
      const group = f.container.firstElementChild;
      assert.equal(group.querySelector('button').dataset.size, size);
      assert.equal(group.getAttribute('data-size'), size);
      assert.equal(group.hasAttribute('size'), false);
    }
    await f.render(h(ButtonGroup, { size: undefined }, h(Button, { size: 'sm' }, '열기')));
    assert.equal(f.container.querySelector('button').dataset.size, 'sm');
    assert.equal(f.container.firstElementChild.hasAttribute('data-size'), false);
  } finally { await f.dispose(); }
});

test('ButtonGroup forwards its ref, className and native attributes while keeping the group role', async () => {
  const f = fixture(); const ref = React.createRef();
  try {
    await f.render(h('div', null,
      h('h2', { id: 'file-actions' }, '파일 작업'),
      h(ButtonGroup, {
        ref, id: 'actions', className: 'toolbar-actions', 'aria-labelledby': 'file-actions',
        style: { marginTop: '4px' }, 'data-region': 'header', role: 'toolbar',
      }, h(Button, null, '열기'))));
    const group = f.container.querySelector('#actions');
    assert.equal(ref.current, group);
    assert.equal(group.getAttribute('role'), 'group');
    assert.equal(group.getAttribute('aria-labelledby'), 'file-actions');
    assert.equal(group.className, 'idsControl idsButtonGroup-root toolbar-actions');
    assert.equal(group.style.marginTop, '4px');
    assert.equal(group.dataset.region, 'header');
    await f.render(null);
    assert.equal(ref.current, null);
  } finally { await f.dispose(); }
});

test('ButtonGroup keeps click and disabled handling on each button', async () => {
  const f = fixture(); const clicks = [];
  try {
    await f.render(h(ButtonGroup, { size: 'sm', 'aria-label': '편집' },
      h(Button, { color: 'secondary', onClick: () => clicks.push('copy') }, '복사'),
      h(Button, { color: 'secondary', disabled: true, onClick: () => clicks.push('paste') }, '붙여넣기'),
      h(Button, { color: 'secondary', iconOnly: true, 'aria-label': '복원', onClick: () => clicks.push('undo') }, h(Icon, { name: 'undo' }))));
    const buttons = [...f.container.querySelectorAll('[role=group] > button')];
    assert.deepEqual(buttons.map(button => button.textContent || button.getAttribute('aria-label')), ['복사', '붙여넣기', '복원']);
    assert.equal(buttons[1].disabled, true);
    for (const button of buttons) await act(async () => button.click());
    assert.deepEqual(clicks, ['copy', 'undo']);
  } finally { await f.dispose(); }
});

test('ButtonGroup server markup exposes the group role and size', () => {
  const markup = new JSDOM(renderToString(h(ButtonGroup, { size: 'lg', 'aria-label': '보기' }, h(Button, null, '목록'), h(Button, null, '카드'))));
  try {
    const group = markup.window.document.querySelector('[role=group]');
    assert.deepEqual([...group.querySelectorAll('button')].map(button => button.dataset.size), ['lg', 'lg']);
    assert.equal(group.getAttribute('data-size'), 'lg');
    assert.equal(group.getAttribute('aria-label'), '보기');
    assert.equal(group.querySelectorAll('button').length, 2);
  } finally { markup.window.close(); }
});
