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
const { Badge, BadgeAnchor, Icon, Table } = await import('../dist/index.js');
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

test('Badge maps each explicit size to data-size while preserving content, variants and native props', async () => {
  const f = fixture(); let clicks = 0;
  try {
    for (const size of ['sm', 'md', 'lg']) {
      await f.render(h(Badge, {
        size, color: 'success', variant: 'fill', shape: 'pill', className: 'custom-badge',
        id: 'status', title: '처리 상태', role: 'status', 'data-record': 'complete',
        onClick: () => clicks++, tabIndex: 0,
      }, h(Icon, { name: 'check' }), '완료'));
      const badge = f.container.querySelector('#status');
      assert.equal(badge.tagName, 'SPAN');
      assert.equal(badge.getAttribute('data-size'), size);
      assert.equal(badge.hasAttribute('size'), false);
      assert.equal(badge.getAttribute('role'), 'status');
      assert.equal(badge.getAttribute('title'), '처리 상태');
      assert.equal(badge.getAttribute('data-record'), 'complete');
      assert.equal(badge.textContent, '완료');
      assert.equal(badge.className, 'idsBadge-root idsBadge-success idsBadge-fill idsBadge-pill custom-badge');
      assert.equal(badge.querySelector('.idsIcon-root').getAttribute('aria-hidden'), 'true');
      assert.equal(badge.hasAttribute('variant'), false);
      assert.equal(badge.hasAttribute('color'), false);
      assert.equal(badge.hasAttribute('shape'), false);
      assert.equal(badge.hasAttribute('tabindex'), false);
      await act(async () => badge.click());
    }
    assert.equal(clicks, 0);
  } finally { await f.dispose(); }
});

test('Badge leaves its size unset for surrounding size inheritance and retains an explicit md override', async () => {
  const f = fixture();
  try {
    const render = size => h('div', { 'data-size': 'lg' },
      h(Badge, { id: 'scoped-badge' }, '기본'),
      h(Table, { size: 'sm' }, h('tbody', null, h('tr', null,
        h('td', null, h(Badge, { id: 'table-badge', size }, '완료')),
      ))),
    );
    await f.render(render('md'));
    assert.equal(f.container.querySelector('#scoped-badge').hasAttribute('data-size'), false);
    const badge = f.container.querySelector('#table-badge');
    assert.equal(badge.closest('table').getAttribute('data-density'), 'sm');
    assert.equal(badge.getAttribute('data-size'), 'md');
    assert.equal(badge.hasAttribute('size'), false);
    await f.render(render(undefined));
    assert.equal(badge.hasAttribute('data-size'), false);
    assert.equal(badge.hasAttribute('size'), false);
    assert.equal(badge.className, 'idsBadge-root idsBadge-neutral idsBadge-default');
  } finally { await f.dispose(); }
});

test('Badge preserves an existing data-size unless the public size prop explicitly overrides it', async () => {
  const f = fixture();
  try {
    await f.render(h(Badge, { 'data-size': 'lg' }, '기존 크기'));
    const badge = f.container.querySelector('.idsBadge-root');
    assert.equal(badge.getAttribute('data-size'), 'lg');
    await f.render(h(Badge, { 'data-size': 'lg', size: 'sm' }, '명시 크기'));
    assert.equal(badge.getAttribute('data-size'), 'sm');
    assert.equal(badge.hasAttribute('size'), false);
    await f.render(h(Badge, null, '기본 크기'));
    assert.equal(badge.hasAttribute('data-size'), false);
  } finally { await f.dispose(); }
});

test('Badge server markup exposes explicit sizes without fixing the default or leaking component props', () => {
  const markup = renderToString(h('div', null,
    h(Badge, { id: 'default' }, '기본'),
    ...['sm', 'md', 'lg'].map(size => h(Badge, {
      key: size, id: size, size, color: 'warning', variant: 'fill',
    }, h(Icon, { name: 'warning' }), size)),
  ));
  const container = document.createElement('div');
  container.innerHTML = markup;
  assert.equal(container.querySelector('#default').hasAttribute('data-size'), false);
  for (const size of ['sm', 'md', 'lg']) {
    const badge = container.querySelector(`#${size}`);
    assert.equal(badge.getAttribute('data-size'), size);
    assert.ok(badge.classList.contains('idsBadge-warning'));
    assert.ok(badge.classList.contains('idsBadge-fill'));
    assert.ok(badge.querySelector('.idsIcon-root'));
  }
  assert.equal(container.querySelector('[size], [variant], [color]'), null);
});

test('Badge keeps info and primary as separate color classes for every variant', async () => {
  const f = fixture();
  try {
    // #32: info marks ongoing and informational states; primary is explicit brand emphasis.
    for (const color of ['info', 'primary']) {
      for (const props of [{}, { variant: 'fill' }, { dot: true, 'aria-label': '상태' }]) {
        await f.render(h(Badge, { id: 'role', color, ...props }, props.dot ? undefined : '진행 중'));
        const badge = f.container.querySelector('#role');
        assert.ok(badge.classList.contains(`idsBadge-${color}`), `${color} ${JSON.stringify(props)}`);
        assert.equal(badge.classList.contains(`idsBadge-${color === 'info' ? 'primary' : 'info'}`), false);
        assert.equal(badge.hasAttribute('color'), false);
      }
    }
  } finally { await f.dispose(); }
});

test('Badge caps a numeric child at max and leaves other content unchanged', async () => {
  const f = fixture();
  try {
    await f.render(h(Badge, { id: 'count', max: 99 }, 124));
    const badge = f.container.querySelector('#count');
    assert.equal(badge.textContent, '99+');
    assert.equal(badge.hasAttribute('max'), false);
    await f.render(h(Badge, { id: 'count', max: 99 }, '99'));
    assert.equal(badge.textContent, '99');
    await f.render(h(Badge, { id: 'count', max: 99 }, '100'));
    assert.equal(badge.textContent, '99+');
    await f.render(h(Badge, { id: 'count', max: 99 }, h(Icon, { name: 'bell' }), '124'));
    assert.equal(badge.textContent, '124');
    assert.ok(badge.querySelector('.idsIcon-root'));
    await f.render(h(Badge, { id: 'count', dot: true, max: 9, color: 'danger' }));
    assert.equal(badge.textContent, '');
    assert.ok(badge.classList.contains('idsBadge-dot'));
  } finally { await f.dispose(); }
});

test('BadgeAnchor defaults each axis and updates opposing offsets when its badge changes', async () => {
  const f = fixture();
  try {
    const dot = h(Badge, { dot: true, color: 'danger', 'aria-hidden': true });
    const count = h(Badge, { variant: 'fill', shape: 'pill' }, '99+');
    const render = (badge, offset) => f.render(h(BadgeAnchor, { badge, offset }, h(Icon, { name: 'bell' })));
    const overlay = () => f.container.querySelector('.idsBadgeAnchor-overlay');

    await render(dot);
    assert.equal(overlay().style.top, '0px');
    assert.equal(overlay().style.right, '0px');
    assert.equal(overlay().textContent, '');
    assert.equal(overlay().querySelector('.idsBadge-dot').getAttribute('aria-hidden'), 'true');

    await render(count, { bottom: -2, left: 3 });
    assert.equal(overlay().style.top, '');
    assert.equal(overlay().style.right, '');
    assert.equal(overlay().style.bottom, '-2px');
    assert.equal(overlay().style.left, '3px');
    assert.equal(overlay().textContent, '99+');

    await render(dot, { left: -1 });
    assert.equal(overlay().style.top, '0px');
    assert.equal(overlay().style.bottom, '');
    assert.equal(overlay().style.left, '-1px');

    await render(null);
    assert.equal(overlay(), null);
    assert.ok(f.container.querySelector('.icon-bell'));
  } finally {
    await f.dispose();
  }
});
