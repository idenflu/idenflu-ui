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
const { Pagination } = await import('../dist/index.js');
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
const noop = () => {};
// Visible tokens in order: button text, or … for a hidden-gap marker.
const tokens = nav => [...nav.children].map(child => child.textContent);
const pageButton = (nav, number) => nav.querySelector(`button[aria-label="${number}페이지"]`);
const current = nav => [...nav.querySelectorAll('[aria-current]')].map(button => [button.textContent, button.getAttribute('aria-current')]);

test('Pagination renders a labelled nav with previous, page and next buttons', async () => {
  const f = fixture();
  try {
    await f.render(h(Pagination, { page: 1, pageCount: 3, onPageChange: noop }));
    const nav = f.container.firstElementChild;
    assert.equal(nav.tagName, 'NAV');
    assert.equal(nav.getAttribute('aria-label'), '페이지 탐색');
    assert.equal(nav.className, 'idsPagination-root');
    assert.deepEqual(tokens(nav), ['이전', '1', '2', '3', '다음']);
    const buttons = [...nav.querySelectorAll('button')];
    for (const button of buttons) {
      assert.equal(button.type, 'button');
      assert.equal(button.className, 'idsPagination-button idsControl');
      assert.equal(button.getAttribute('data-size'), 'md');
    }
    assert.deepEqual(buttons.slice(1, -1).map(button => button.getAttribute('aria-label')), ['1페이지', '2페이지', '3페이지']);
    assert.equal(buttons[0].hasAttribute('aria-label'), false);
    assert.equal(buttons.at(-1).hasAttribute('aria-label'), false);
    assert.deepEqual(current(nav), [['1', 'page']]);
    assert.equal(nav.querySelector('[aria-hidden]'), null);
  } finally { await f.dispose(); }
});

test('Pagination disables previous on the first page and next on the last page', async () => {
  const f = fixture();
  try {
    const states = [];
    for (const page of [1, 2, 5]) {
      await f.render(h(Pagination, { page, pageCount: 5, onPageChange: noop }));
      const buttons = f.container.querySelectorAll('button');
      states.push([page, buttons[0].disabled, buttons[buttons.length - 1].disabled]);
    }
    assert.deepEqual(states, [[1, true, false], [2, false, false], [5, false, true]]);

    await f.render(h(Pagination, { page: 1, pageCount: 1, onPageChange: noop }));
    const nav = f.container.firstElementChild;
    assert.deepEqual(tokens(nav), ['이전', '1', '다음']);
    assert.equal(nav.firstElementChild.disabled, true);
    assert.equal(nav.lastElementChild.disabled, true);
  } finally { await f.dispose(); }
});

test('Pagination shows the first, last and neighbouring pages with hidden gap markers', async () => {
  const f = fixture();
  const cases = [
    [1, ['1', '2', '…', '10']],
    [2, ['1', '2', '3', '…', '10']],
    [3, ['1', '2', '3', '4', '…', '10']],
    [5, ['1', '…', '4', '5', '6', '…', '10']],
    [8, ['1', '…', '7', '8', '9', '10']],
    [10, ['1', '…', '9', '10']],
  ];
  try {
    for (const [page, expected] of cases) {
      await f.render(h(Pagination, { page, pageCount: 10, onPageChange: noop }));
      const nav = f.container.firstElementChild;
      assert.deepEqual(tokens(nav).slice(1, -1), expected, `page ${page}`);
      for (const gap of nav.querySelectorAll('span')) {
        assert.equal(gap.getAttribute('aria-hidden'), 'true');
        assert.equal(gap.textContent, '…');
      }
      assert.deepEqual(current(nav), [[String(page), 'page']]);
    }
  } finally { await f.dispose(); }
});

test('Pagination reports the requested page and follows the controlled page', async () => {
  const f = fixture(); const changes = []; let submits = 0;
  function Controlled() {
    const [page, setPage] = React.useState(1);
    return h('form', { onSubmit: event => { event.preventDefault(); submits++; } },
      h(Pagination, { page, pageCount: 6, onPageChange: next => { changes.push(next); setPage(next); } }));
  }
  try {
    await f.render(h(Controlled));
    const nav = f.container.querySelector('nav');
    const next = () => nav.lastElementChild, previous = () => nav.firstElementChild;
    await act(async () => next().click());
    assert.deepEqual(current(nav), [['2', 'page']]);
    await act(async () => pageButton(nav, 6).click());
    assert.deepEqual(current(nav), [['6', 'page']]);
    assert.equal(next().disabled, true);
    await act(async () => next().click());
    await act(async () => previous().click());
    await act(async () => pageButton(nav, 1).click());
    assert.equal(previous().disabled, true);
    await act(async () => previous().click());
    assert.deepEqual(changes, [2, 6, 5, 1]);
    assert.equal(submits, 0);
  } finally { await f.dispose(); }
});

test('Pagination leaves the page unchanged when the caller does not update it', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Pagination, { page: 3, pageCount: 5, onPageChange: page => changes.push(page) }));
    const nav = f.container.firstElementChild;
    await act(async () => nav.lastElementChild.click());
    await act(async () => pageButton(nav, 5).click());
    assert.deepEqual(changes, [4, 5]);
    assert.deepEqual(current(nav), [['3', 'page']]);
  } finally { await f.dispose(); }
});

test('Pagination normalizes out-of-range, fractional and non-finite page values', async () => {
  const f = fixture(); const changes = [];
  const cases = [
    [{ page: 0, pageCount: 5 }, '1', ['1', '2', '…', '5']],
    [{ page: -3, pageCount: 5 }, '1', ['1', '2', '…', '5']],
    [{ page: 99, pageCount: 3 }, '3', ['1', '2', '3']],
    [{ page: 2.8, pageCount: 4 }, '2', ['1', '2', '3', '4']],
    [{ page: NaN, pageCount: 4 }, '1', ['1', '2', '…', '4']],
    [{ page: Infinity, pageCount: 4 }, '1', ['1', '2', '…', '4']],
    [{ page: 2, pageCount: 3.9 }, '2', ['1', '2', '3']],
    [{ page: 1, pageCount: 0 }, '1', ['1']],
    [{ page: 1, pageCount: -4 }, '1', ['1']],
    [{ page: 1, pageCount: NaN }, '1', ['1']],
  ];
  try {
    for (const [props, active, pages] of cases) {
      await f.render(h(Pagination, { ...props, onPageChange: page => changes.push(page) }));
      const nav = f.container.firstElementChild;
      assert.deepEqual(current(nav), [[active, 'page']], JSON.stringify(props));
      assert.deepEqual(tokens(nav).slice(1, -1), pages, JSON.stringify(props));
    }
    await f.render(h(Pagination, { page: 99, pageCount: 3, onPageChange: page => changes.push(page) }));
    const nav = f.container.firstElementChild;
    assert.equal(nav.lastElementChild.disabled, true);
    await act(async () => nav.firstElementChild.click());
    assert.deepEqual(changes, [2]);
  } finally { await f.dispose(); }
});

test('Pagination accepts custom labels and forwards native props to the nav', async () => {
  const f = fixture(); const clicks = [];
  try {
    await f.render(h(Pagination, {
      page: 2, pageCount: 3, onPageChange: noop,
      previousLabel: 'Previous', nextLabel: 'Next', pageLabel: page => `Page ${page}`,
      'aria-label': '검색 결과 페이지', id: 'results-pages', className: 'results-pages',
      style: { marginTop: '8px' }, 'data-total': '30', onClick: () => clicks.push('nav'),
    }));
    const nav = f.container.querySelector('#results-pages');
    assert.equal(nav.getAttribute('aria-label'), '검색 결과 페이지');
    assert.equal(nav.className, 'idsPagination-root results-pages');
    assert.equal(nav.style.marginTop, '8px');
    assert.equal(nav.dataset.total, '30');
    assert.deepEqual(tokens(nav), ['Previous', '1', '2', '3', 'Next']);
    assert.deepEqual([...nav.querySelectorAll('[aria-label^="Page"]')].map(button => button.getAttribute('aria-label')), ['Page 1', 'Page 2', 'Page 3']);
    for (const name of ['page', 'pagecount', 'previouslabel', 'nextlabel', 'pagelabel', 'onpagechange']) assert.equal(nav.hasAttribute(name), false);
    await act(async () => nav.querySelector('[aria-label="Page 3"]').click());
    assert.deepEqual(clicks, ['nav']);
  } finally { await f.dispose(); }
});

test('Pagination server markup marks the current page and disabled ends', () => {
  const markup = new JSDOM(renderToString(h(Pagination, { page: 7, pageCount: 7, onPageChange: noop })));
  try {
    const nav = markup.window.document.querySelector('nav');
    assert.equal(nav.getAttribute('aria-label'), '페이지 탐색');
    assert.deepEqual(tokens(nav), ['이전', '1', '…', '6', '7', '다음']);
    assert.equal(nav.querySelector('[aria-current=page]').getAttribute('aria-label'), '7페이지');
    assert.equal(nav.firstElementChild.hasAttribute('disabled'), false);
    assert.equal(nav.lastElementChild.hasAttribute('disabled'), true);
  } finally { markup.window.close(); }
});
