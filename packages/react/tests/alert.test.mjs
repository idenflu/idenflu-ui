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
const { Alert, AlertTitle, AlertDescription, Button, Icon } = await import('../dist/index.js');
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

test('Alert defaults to an info message with a decorative info icon and no live region role', async () => {
  const f = fixture();
  try {
    await f.render(h(Alert, null, '변경 사항이 저장되지 않았습니다.'));
    const alert = f.container.firstElementChild;
    assert.equal(alert.tagName, 'DIV');
    assert.equal(alert.className, 'idsAlert-root idsAlert-info');
    assert.equal(alert.hasAttribute('role'), false);
    assert.equal(alert.children.length, 2);
    const [icon, body] = alert.children;
    assert.equal(icon.className, 'idsAlert-icon');
    assert.equal(icon.getAttribute('aria-hidden'), 'true');
    assert.ok(icon.querySelector('.idsIcon-root.icon-info'));
    assert.equal(body.className, 'idsAlert-body');
    assert.equal(body.textContent, '변경 사항이 저장되지 않았습니다.');
    assert.equal(body.querySelector('.idsAlert-action'), null);
  } finally { await f.dispose(); }
});

test('Alert maps every severity and variant to its class and default feedback icon', async () => {
  const f = fixture();
  const icons = { info: 'info', success: 'check-circle', warning: 'warning', danger: 'x-circle' };
  try {
    for (const [severity, iconName] of Object.entries(icons)) {
      for (const variant of ['default', 'outline']) {
        await f.render(h(Alert, { severity, variant }, '안내'));
        const alert = f.container.firstElementChild;
        const expected = variant === 'outline'
          ? `idsAlert-root idsAlert-outline idsAlert-${severity}`
          : `idsAlert-root idsAlert-${severity}`;
        assert.equal(alert.className, expected);
        const icon = alert.querySelector('.idsAlert-icon .idsIcon-root');
        assert.ok(icon.classList.contains(`icon-${iconName}`), `${severity} icon`);
        assert.equal(alert.querySelectorAll('.idsIcon-root').length, 1);
        for (const name of ['severity', 'variant', 'icon', 'action']) assert.equal(alert.hasAttribute(name), false);
      }
    }
  } finally { await f.dispose(); }
});

test('Alert replaces or removes the icon wrapper for custom, null and boolean icons', async () => {
  const f = fixture();
  try {
    await f.render(h(Alert, { severity: 'danger', icon: h(Icon, { name: 'bell', id: 'custom-icon' }) }, '알림'));
    let alert = f.container.firstElementChild;
    const wrapper = alert.querySelector('.idsAlert-icon');
    assert.equal(wrapper.getAttribute('aria-hidden'), 'true');
    assert.equal(wrapper.querySelector('#custom-icon').classList.contains('icon-bell'), true);
    assert.equal(alert.querySelector('.icon-x-circle'), null);

    for (const icon of [null, false, true]) {
      await f.render(h(Alert, { severity: 'warning', icon }, '아이콘 없음'));
      alert = f.container.firstElementChild;
      assert.equal(alert.querySelector('.idsAlert-icon'), null, String(icon));
      assert.equal(alert.children.length, 1);
      assert.equal(alert.firstElementChild.className, 'idsAlert-body');
    }
  } finally { await f.dispose(); }
});

test('Alert renders an action below the content and keeps the action interactive', async () => {
  const f = fixture(); let retries = 0;
  try {
    await f.render(h(Alert, {
      severity: 'danger', variant: 'outline',
      action: h(Button, { type: 'button', size: 'sm', onClick: () => retries++ }, '다시 시도'),
    }, h('div', { role: 'alert' },
      h(AlertTitle, null, '저장 실패'),
      h(AlertDescription, null, '연결을 확인한 뒤 다시 시도해 주세요.'))));
    const body = f.container.querySelector('.idsAlert-body');
    assert.deepEqual([...body.children].map(child => child.className || child.getAttribute('role')), ['alert', 'idsAlert-action']);
    const live = body.querySelector('[role=alert]');
    assert.equal(live.textContent, '저장 실패연결을 확인한 뒤 다시 시도해 주세요.');
    assert.equal(live.querySelector('.idsAlert-action'), null);
    const button = body.querySelector('.idsAlert-action button');
    assert.equal(button.textContent, '다시 시도');
    await act(async () => button.click());
    assert.equal(retries, 1);

    for (const action of [null, false]) {
      await f.render(h(Alert, { action }, '동작 없음'));
      assert.equal(f.container.querySelector('.idsAlert-action'), null);
    }
  } finally { await f.dispose(); }
});

test('Alert forwards role, className, style, events and native attributes to the root', async () => {
  const f = fixture(); const clicks = [];
  try {
    await f.render(h(Alert, {
      id: 'save-status', role: 'status', className: 'page-alert', title: '저장 상태',
      style: { marginTop: '8px' }, 'data-kind': 'save', 'aria-live': 'polite',
      onClick: () => clicks.push('alert'),
    }, '저장했습니다.'));
    const alert = f.container.querySelector('#save-status');
    assert.equal(alert.getAttribute('role'), 'status');
    assert.equal(alert.getAttribute('aria-live'), 'polite');
    assert.equal(alert.className, 'idsAlert-root idsAlert-info page-alert');
    assert.equal(alert.title, '저장 상태');
    assert.equal(alert.style.marginTop, '8px');
    assert.equal(alert.dataset.kind, 'save');
    await act(async () => alert.querySelector('.idsAlert-body').click());
    assert.deepEqual(clicks, ['alert']);
  } finally { await f.dispose(); }
});

test('Alert renders dangerouslySetInnerHTML inside the body instead of replacing the icon', async () => {
  const f = fixture();
  try {
    await f.render(h(Alert, { severity: 'success', dangerouslySetInnerHTML: { __html: '<b>완료</b>' } }));
    const alert = f.container.firstElementChild;
    assert.ok(alert.querySelector('.idsAlert-icon .icon-check-circle'));
    const body = alert.querySelector('.idsAlert-body');
    assert.equal(body.firstElementChild.tagName, 'DIV');
    assert.equal(body.firstElementChild.innerHTML, '<b>완료</b>');
  } finally { await f.dispose(); }
});

test('AlertTitle defaults to strong, accepts heading levels and AlertDescription renders a paragraph', async () => {
  const f = fixture();
  try {
    await f.render(h(Alert, null,
      h(AlertTitle, { id: 'title', className: 'custom-title' }, '제목'),
      h(AlertDescription, { id: 'description', className: 'custom-description', 'data-note': 'yes' }, '설명')));
    const title = f.container.querySelector('#title');
    const description = f.container.querySelector('#description');
    assert.equal(title.tagName, 'STRONG');
    assert.equal(title.className, 'idsAlert-title custom-title');
    assert.equal(description.tagName, 'P');
    assert.equal(description.className, 'idsAlert-description custom-description');
    assert.equal(description.dataset.note, 'yes');

    for (const as of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      await f.render(h(AlertTitle, { as }, '제목'));
      const heading = f.container.firstElementChild;
      assert.equal(heading.tagName, as.toUpperCase());
      assert.equal(heading.className, 'idsAlert-title');
      assert.equal(heading.hasAttribute('as'), false);
    }
    await f.render(h(AlertDescription, null, '설명'));
    assert.equal(f.container.firstElementChild.className, 'idsAlert-description');
  } finally { await f.dispose(); }
});

test('Alert server markup matches the client structure', () => {
  const markup = new JSDOM(renderToString(h(Alert, { severity: 'warning', variant: 'outline', role: 'status', action: h('a', { href: '/help' }, '도움말') },
    h(AlertTitle, { as: 'h2' }, '확인 필요'), h(AlertDescription, null, '입력값을 확인하세요.'))));
  try {
    const alert = markup.window.document.querySelector('.idsAlert-root');
    assert.equal(alert.className, 'idsAlert-root idsAlert-outline idsAlert-warning');
    assert.equal(alert.getAttribute('role'), 'status');
    assert.equal(alert.querySelector('.idsAlert-icon').getAttribute('aria-hidden'), 'true');
    assert.equal(alert.querySelector('h2.idsAlert-title').textContent, '확인 필요');
    assert.equal(alert.querySelector('p.idsAlert-description').textContent, '입력값을 확인하세요.');
    assert.equal(alert.querySelector('.idsAlert-action a').getAttribute('href'), '/help');
  } finally { markup.window.close(); }
});
