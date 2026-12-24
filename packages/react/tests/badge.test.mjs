import { assertIcon } from './assert-icon.mjs';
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
const { Badge, BadgeAnchor, Table } = await import('../dist/index.js');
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

test('Badge with count wraps its target, hides the overlay from assistive technology and caps at max', async () => {
  const f = fixture(), ref = React.createRef();
  const anchor = () => f.container.firstElementChild;
  const overlay = () => f.container.querySelector('.idsBadge-overlay');
  const render = props => f.render(h(Badge, { ref, id: 'alerts', className: 'alerts', ...props }, h('button', { type: 'button' }, '알림')));
  try {
    await render({ count: 3 });
    assert.equal(anchor().tagName, 'SPAN');
    assert.equal(ref.current, anchor());
    assert.equal(anchor().className, 'idsBadge-anchor alerts');
    assert.equal(anchor().id, 'alerts');
    assert.equal(anchor().firstElementChild.tagName, 'BUTTON');
    assert.equal(overlay().getAttribute('aria-hidden'), 'true');
    const position = () => [overlay().style.top, overlay().style.right, overlay().style.bottom, overlay().style.left];
    // Without an offset a count moves out of the corner so it covers less of the target.
    assert.deepEqual(position(), ['-6px', '-4px', '', '']);
    // A count defaults to the danger fill, and shows its size only when one is given.
    const indicator = () => overlay().firstElementChild;
    assert.equal(indicator().className, 'idsBadge-root idsBadge-danger idsBadge-fill idsBadge-pill idsBadge-count');
    assert.equal(indicator().hasAttribute('data-size'), false);
    assert.equal(indicator().textContent, '3');
    for (const name of ['count', 'max', 'offset', 'dot']) assert.equal(anchor().hasAttribute(name), false, name);

    // Without max the number is shown as is; max caps only values above it.
    await render({ count: 124 });
    assert.equal(indicator().textContent, '124');
    await render({ count: 99, max: 99 });
    assert.equal(indicator().textContent, '99');
    await render({ count: 124, max: 99, color: 'info', variant: 'default', size: 'sm', offset: { bottom: -2, left: 3 } });
    assert.equal(indicator().textContent, '99+');
    assert.equal(indicator().className, 'idsBadge-root idsBadge-info idsBadge-default idsBadge-pill idsBadge-count');
    assert.equal(indicator().dataset.size, 'sm');
    assert.deepEqual([overlay().style.top, overlay().style.right, overlay().style.bottom, overlay().style.left], ['', '', '-2px', '3px']);
    // A given offset keeps 0px on the axis it leaves out, also when it is empty.
    await render({ count: 3, offset: { top: 2 } });
    assert.deepEqual(position(), ['2px', '0px', '', '']);
    await render({ count: 3, offset: { left: 1 } });
    assert.deepEqual(position(), ['0px', '', '', '1px']);
    await render({ count: 3, offset: {} });
    assert.deepEqual(position(), ['0px', '0px', '', '']);
    // dot with a count shows a dot while the count is above 0. A dot stays in the corner.
    await render({ count: 5, dot: true });
    assert.equal(indicator().className, 'idsBadge-root idsBadge-danger idsBadge-dot');
    assert.equal(indicator().textContent, '');
    assert.deepEqual(position(), ['0px', '0px', '', '']);
    await render({ dot: true });
    assert.deepEqual(position(), ['0px', '0px', '', '']);
    await render({ dot: true, offset: { bottom: 1 } });
    assert.deepEqual(position(), ['', '0px', '1px', '']);
  } finally { await f.dispose(); }
});

test('Badge keeps the same target mounted while its count or dot comes and goes', async () => {
  const f = fixture(); let mounts = 0;
  function Target() {
    React.useEffect(() => { mounts++; }, []);
    return h('button', { type: 'button' }, '알림');
  }
  const overlay = () => f.container.querySelector('.idsBadge-overlay');
  try {
    for (const [name, on, off] of [
      ['dot', { dot: true }, { dot: false }],
      ['count', { count: 2 }, { count: 0 }],
      ['offset', { dot: true, offset: { top: 2 } }, { dot: false, offset: { top: 2 } }],
    ]) {
      mounts = 0;
      await f.render(h(Badge, { key: name, ...off }, h(Target)));
      const button = f.container.querySelector('button');
      button.focus();
      assert.equal(f.container.firstElementChild.className, 'idsBadge-anchor', `${name} off wraps the target`);
      assert.equal(overlay(), null, `${name} off`);
      assert.equal(f.container.querySelector('.idsBadge-root'), null, `${name} off is not a text badge`);
      await f.render(h(Badge, { key: name, ...on }, h(Target)));
      assert.ok(overlay(), `${name} on`);
      await f.render(h(Badge, { key: name, ...off }, h(Target)));
      assert.equal(overlay(), null, `${name} off again`);
      assert.equal(f.container.querySelector('button'), button, `${name} keeps the same element`);
      assert.equal(document.activeElement, button, `${name} keeps focus`);
      assert.equal(mounts, 1, `${name} never remounts the target`);
    }
  } finally { await f.dispose(); }
});

test('Badge keeps text and standalone dot calls unchanged next to the target mode', async () => {
  const f = fixture();
  const root = () => f.container.firstElementChild;
  try {
    // Text, mixed content and an omitted dot stay text badges.
    for (const children of ['완료', 3, [h(Icon, { key: 'icon', name: 'bell' }), '알림']]) {
      await f.render(h(Badge, { color: 'success' }, children));
      assert.equal(root().className, 'idsBadge-root idsBadge-success idsBadge-default');
      assert.equal(f.container.querySelector('.idsBadge-overlay'), null);
    }
    await f.render(h(Badge, { dot: false }, '완료'));
    assert.equal(root().className, 'idsBadge-root idsBadge-neutral idsBadge-default');
    await f.render(h(Badge, null, h(Icon, { name: 'bell' })));
    assert.equal(root().className, 'idsBadge-root idsBadge-neutral idsBadge-default');
    // A dot without a target stands alone in the neutral default.
    await f.render(h(Badge, { dot: true }));
    assert.equal(root().className, 'idsBadge-root idsBadge-neutral idsBadge-dot');
    // A dot over a target defaults to danger and adds no text.
    await f.render(h(Badge, { dot: true }, h('span', { className: 'avatar' }, 'AB')));
    assert.equal(root().className, 'idsBadge-anchor');
    assert.equal(root().firstElementChild.className, 'avatar');
    assert.equal(root().querySelector('.idsBadge-overlay').firstElementChild.className, 'idsBadge-root idsBadge-danger idsBadge-dot');
    assert.equal(root().textContent, 'AB');
    // A count without a target renders only the number, and nothing at 0.
    await f.render(h(Badge, { count: 7 }));
    assert.equal(root().className, 'idsBadge-root idsBadge-danger idsBadge-fill idsBadge-pill idsBadge-count');
    assert.equal(root().textContent, '7');
    await f.render(h(Badge, { count: 0 }));
    assert.equal(root(), null);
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
    assertIcon(f.container.querySelector('svg'), 'bell');
  } finally {
    await f.dispose();
  }
});
