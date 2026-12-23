import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { IconButton } = await import('../dist/index.js');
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
const icon = () => h('svg', { 'data-icon': 'settings', role: 'img', 'aria-label': '장식 아이콘', viewBox: '0 0 16 16' }, h('path', { d: 'M2 8h12' }));
const tooltipText = (container, button) => button.getAttribute('aria-describedby')?.split(' ').map(id => container.querySelector(`[id="${id}"]`)?.textContent).filter(Boolean);

test('IconButton supplies its name and button semantics without a default tooltip while forwarding refs and native props', async () => {
  const f = fixture(), ref = React.createRef(); let clicks = 0;
  try {
    await f.render(h(IconButton, {
      ref, id: 'settings-button', label: '설정', name: 'action', value: 'settings',
      className: 'custom-action', 'data-action': 'settings', 'aria-label': '다른 이름',
      iconOnly: false, tooltipPlacement: 'bottom', tooltipEnterDelay: 500, tooltipLeaveDelay: 300,
      onClick: () => clicks++,
    }, icon()));
    const button = f.container.querySelector('button');
    assert.equal(ref.current, button);
    assert.equal(button.id, 'settings-button');
    assert.equal(button.type, 'button');
    assert.equal(button.name, 'action');
    assert.equal(button.value, 'settings');
    assert.equal(button.getAttribute('data-action'), 'settings');
    assert.equal(button.getAttribute('aria-label'), '설정');
    assert.equal(button.classList.contains('idsButton-ghost'), true);
    assert.equal(button.classList.contains('idsButton-icon'), true);
    assert.equal(button.classList.contains('idsButton-root'), true);
    assert.equal(button.classList.contains('idsButton-secondary'), true);
    assert.equal(button.classList.contains('idsControl'), true);
    assert.equal(button.classList.contains('idsIconButton-root'), true);
    assert.equal(button.classList.contains('custom-action'), true);
    const content = button.querySelector('.idsIconButton-content');
    assert.equal(content.getAttribute('aria-hidden'), 'true');
    assert.ok(content.querySelector('[data-icon]'));
    assert.ok(button.querySelector('[data-icon]').closest('[aria-hidden="true"]'));
    assert.equal(button.getAttribute('aria-describedby'), null);
    assert.equal(f.container.querySelector('[role=tooltip]'), null);
    assert.equal(f.container.querySelector('.idsTooltip-root'), null);
    assert.equal(button.hasAttribute('label'), false);
    assert.equal(button.hasAttribute('tooltip'), false);
    assert.equal(button.hasAttribute('tooltipplacement'), false);
    assert.equal(button.hasAttribute('tooltipenterdelay'), false);
    assert.equal(button.hasAttribute('tooltipleavedelay'), false);
    assert.equal(button.hasAttribute('icononly'), false);
    await act(async () => button.click());
    assert.equal(clicks, 1);
  } finally { await f.dispose(); }
});

test('IconButton preserves native disabled behavior and caller event handlers', async () => {
  const f = fixture(); let clicks = 0, focuses = 0; const keys = [];
  try {
    const render = disabled => h(IconButton, {
      label: '다운로드', disabled, tooltip: false,
      onClick: () => clicks++, onFocus: () => focuses++,
      onKeyDown: event => keys.push(event.key),
    }, icon());
    await f.render(render(false));
    const button = f.container.querySelector('button');
    await act(async () => {
      button.focus();
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      button.click();
    });
    assert.equal(document.activeElement, button);
    assert.equal(focuses, 1);
    assert.deepEqual(keys, ['Enter']);
    assert.equal(clicks, 1);
    await f.render(render(true));
    assert.equal(button.disabled, true);
    await act(async () => button.click());
    assert.equal(clicks, 1);
  } finally { await f.dispose(); }
});

test('IconButton shares Button variants, sizes and explicit native button types', async () => {
  const f = fixture();
  try {
    for (const size of ['sm', 'md', 'lg']) {
      await f.render(h(IconButton, { label: '저장', variant: 'default', color: 'primary', size, type: 'submit', tooltip: false }, icon()));
      const button = f.container.querySelector('button');
      assert.equal(button.type, 'submit');
      assert.equal(button.getAttribute('data-size'), size);
      assert.equal(button.classList.contains('idsButton-icon'), true);
      assert.equal(button.classList.contains('idsButton-ghost'), false);
      assert.equal(button.classList.contains('idsButton-default'), true);
      assert.equal(button.classList.contains('idsButton-primary'), true);
    }
    await f.render(h(IconButton, { label: '초기화', variant: 'outline', type: 'reset', tooltip: false }, icon()));
    assert.equal(f.container.querySelector('button').type, 'reset');
    assert.ok(f.container.querySelector('.idsButton-outline'));
  } finally { await f.dispose(); }
});

test('IconButton merges custom tooltip descriptions, updates its label and can omit the tooltip', async () => {
  const f = fixture();
  try {
    const render = props => h('div', null,
      h('p', { id: 'action-help' }, '사용자 설명'),
      h(IconButton, { label: '도움말', 'aria-describedby': 'action-help', ...props }, icon()),
    );
    await f.render(render({ tooltip: h('strong', null, '자세한 안내') }));
    let button = f.container.querySelector('button');
    assert.equal(button.getAttribute('aria-label'), '도움말');
    assert.deepEqual(tooltipText(f.container, button), ['사용자 설명', '자세한 안내']);
    assert.equal(f.container.querySelector('[role=tooltip] strong').textContent, '자세한 안내');

    await f.render(render({ label: '검색' }));
    button = f.container.querySelector('button');
    assert.equal(button.getAttribute('aria-label'), '검색');
    assert.equal(button.getAttribute('aria-describedby'), 'action-help');
    assert.equal(f.container.querySelector('[role=tooltip]'), null);

    await f.render(render({ label: '닫기', tooltip: false }));
    button = f.container.querySelector('button');
    assert.equal(button.getAttribute('aria-label'), '닫기');
    assert.equal(button.getAttribute('aria-describedby'), 'action-help');
    assert.equal(f.container.querySelector('[role=tooltip]'), null);
    assert.equal(f.container.querySelector('.idsTooltip-root'), null);
  } finally { await f.dispose(); }
});

test('IconButton shows its label with the tooltip shorthand without repeating it as a description', async () => {
  const f = fixture();
  try {
    const render = props => h('div', null,
      h('p', { id: 'action-help' }, '사용자 설명'),
      h(IconButton, { label: '삭제', tooltipPlacement: 'left', ...props }, icon()));
    const state = () => {
      const button = f.container.querySelector('button');
      return [button.getAttribute('aria-label'), f.container.querySelector('[role=tooltip]')?.textContent, button.getAttribute('aria-describedby')];
    };
    await f.render(render({ tooltip: true }));
    assert.deepEqual(state(), ['삭제', '삭제', null]);
    assert.equal(f.container.querySelector('.idsTooltip-root').dataset.placement, 'left');
    await f.render(render({ tooltip: true, label: '선택 삭제' }));
    assert.deepEqual(state(), ['선택 삭제', '선택 삭제', null]);
    // Writing the same text out is no different, and other descriptions stay.
    await f.render(render({ tooltip: '삭제', 'aria-describedby': 'action-help' }));
    assert.deepEqual(state(), ['삭제', '삭제', 'action-help']);
    await f.render(render({ tooltip: '선택한 파일 삭제' }));
    assert.deepEqual(tooltipText(f.container, f.container.querySelector('button')), ['선택한 파일 삭제']);
    for (const tooltip of [undefined, false, null]) {
      await f.render(render({ tooltip }));
      assert.deepEqual(state(), ['삭제', undefined, null]);
      assert.equal(f.container.querySelector('.idsTooltip-root'), null);
    }
  } finally { await f.dispose(); }
});

test('the tooltip shorthand opens on hover after its delay, on focus at once, and closes on Escape', async context => {
  const f = fixture();
  try {
    await f.render(h(IconButton, { label: '삭제', tooltip: true, tooltipEnterDelay: 500, tooltipLeaveDelay: 300 }, icon()));
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const button = f.container.querySelector('button'), wrapper = f.container.querySelector('.idsTooltip-root');
    const isOpen = () => wrapper.classList.contains('idsTooltip-open');
    const pointer = type => act(async () => button.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })));
    const wait = ms => act(async () => context.mock.timers.tick(ms));
    await pointer('mouseover');
    await wait(499);
    assert.equal(isOpen(), false);
    await wait(1);
    assert.equal(isOpen(), true);
    await pointer('mouseout');
    await wait(299);
    assert.equal(isOpen(), true);
    await wait(1);
    assert.equal(isOpen(), false);
    await act(async () => button.focus());
    assert.equal(isOpen(), true);
    await act(async () => button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    assert.equal(isOpen(), false);
    assert.equal(document.activeElement, button);
  } finally { context.mock.timers.reset(); await f.dispose(); }
});

test('IconButton default names and custom or omitted tooltips are present in server markup', () => {
  const markup = renderToString(h('div', null,
    h(IconButton, { label: '설정' }, icon()),
    h(IconButton, { label: '다운로드', tooltip: h('strong', null, '파일 받기') }, icon()),
    h(IconButton, { label: '닫기', tooltip: false }, icon()),
    h(IconButton, { label: '삭제', tooltip: true }, icon()),
  ));
  const container = document.createElement('div');
  container.innerHTML = markup;
  const buttons = [...container.querySelectorAll('button')];
  assert.deepEqual(buttons.map(button => button.getAttribute('aria-label')), ['설정', '다운로드', '닫기', '삭제']);
  assert.deepEqual(buttons.map(button => button.type), ['button', 'button', 'button', 'button']);
  assert.deepEqual([...container.querySelectorAll('[role=tooltip]')].map(element => element.textContent), ['파일 받기', '삭제']);
  for (const button of buttons) assert.ok(button.querySelector('[data-icon]').closest('[aria-hidden="true"]'));
});
