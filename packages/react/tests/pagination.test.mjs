import { assertIcon } from './assert-icon.mjs';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { DataGrid, Pagination } = await import('../dist/index.js');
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
// Visible tokens in order: button text, or … for a gap that opens the jump field.
const tokens = nav => [...nav.children].map(child =>
  child.querySelector('svg') ? '…' : child.textContent
);
const pageButton = (nav, number) => nav.querySelector(`button[aria-label="${number}페이지"]`);
const current = nav => [...nav.querySelectorAll('[aria-current]')].map(button => [button.textContent, button.getAttribute('aria-current')]);
const gaps = nav => [...nav.querySelectorAll('.idsPagination-gap')];
const named = (node, name) => [...node.querySelectorAll('button')].find(button => button.textContent === name);
const press = async button => { assert.ok(button, 'expected a button'); button.focus(); await act(async () => button.click()); };
const key = async (target, value) => {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
  await act(async () => target.dispatchEvent(event));
  return event;
};
const type = async (input, value) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const jumpInput = nav => [...nav.querySelectorAll('input')].find(input => input.labels?.[0]?.textContent === '페이지 번호');

/** A parent that applies every request unless `hold` is set, as an async owner would. */
function Controlled({ start = 1, count = 100, changes, hold = false, children }) {
  const [page, setPage] = React.useState(start);
  return h(React.Fragment, null,
    h(Pagination, { page, pageCount: count, onPageChange: next => { changes.push(next); if (!hold) setPage(next); } }),
    h('button', { type: 'button', id: 'apply', onClick: () => setPage(changes.at(-1)) }, 'apply'),
    h('button', { type: 'button', id: 'external', onClick: () => setPage(count) }, 'external'),
    children);
}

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

test('Pagination shows every page up to seven and never hides a single page behind a gap', async () => {
  const f = fixture();
  try {
    await f.render(h(Pagination, { page: 1, pageCount: 4, onPageChange: noop }));
    assert.deepEqual(tokens(f.container.firstElementChild).slice(1, -1), ['1', '2', '3', '4'], 'a four-page list offers every page at once');
    await f.render(h(Pagination, { page: 1, pageCount: 7, onPageChange: noop }));
    assert.deepEqual(tokens(f.container.firstElementChild).slice(1, -1), ['1', '2', '3', '4', '5', '6', '7']);
    assert.equal(gaps(f.container.firstElementChild).length, 0);

    const cases = [
      [1, ['1', '2', '3', '4', '5', '…', '10'], ['6~9페이지 바로 이동']],
      [4, ['1', '2', '3', '4', '5', '…', '10'], ['6~9페이지 바로 이동']],
      [5, ['1', '…', '4', '5', '6', '…', '10'], ['2~3페이지 바로 이동', '7~9페이지 바로 이동']],
      [6, ['1', '…', '5', '6', '7', '…', '10'], ['2~4페이지 바로 이동', '8~9페이지 바로 이동']],
      [7, ['1', '…', '6', '7', '8', '9', '10'], ['2~5페이지 바로 이동']],
      [10, ['1', '…', '6', '7', '8', '9', '10'], ['2~5페이지 바로 이동']],
    ];
    for (const [page, expected, labels] of cases) {
      await f.render(h(Pagination, { page, pageCount: 10, onPageChange: noop }));
      const nav = f.container.firstElementChild;
      assert.deepEqual(tokens(nav).slice(1, -1), expected, `page ${page}`);
      assert.deepEqual(gaps(nav).map(gap => gap.getAttribute('aria-label')), labels, `page ${page}`);
      for (const gap of gaps(nav)) {
        assert.equal(gap.type, 'button');
        assert.ok(gap.matches('.idsPagination-button.idsControl[data-size="md"]'), 'a gap keeps the page button size');
        assert.equal(gap.getAttribute('aria-haspopup'), 'dialog');
        assert.equal(gap.getAttribute('aria-expanded'), 'false');
        assertIcon(gap.querySelector('svg[aria-hidden="true"]'), 'more-horizontal');
      }
      assert.deepEqual(current(nav), [[String(page), 'page']]);
    }
    // Paging keeps seven items, so the row does not grow or shrink under the pointer.
    for (const count of [8, 24, 100]) {
      for (let page = 1; page <= count; page++) {
        await f.render(h(Pagination, { page, pageCount: count, onPageChange: noop }));
        const nav = f.container.firstElementChild;
        assert.equal(tokens(nav).length - 2, 7, `${page}/${count}`);
        for (const gap of gaps(nav)) {
          const [, from, to] = /^(\d+)~(\d+)/.exec(gap.getAttribute('aria-label')).map(Number);
          assert.ok(to - from >= 1, `${page}/${count}: a gap hides at least two pages`);
        }
      }
    }
  } finally { await f.dispose(); }
});

test('Pagination reports the requested page and follows the controlled page', async () => {
  const f = fixture(); const changes = []; let submits = 0;
  function Form() {
    const [page, setPage] = React.useState(1);
    return h('form', { onSubmit: event => { event.preventDefault(); submits++; } },
      h(Pagination, { page, pageCount: 6, onPageChange: next => { changes.push(next); setPage(next); } }));
  }
  try {
    await f.render(h(Form));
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
    [{ page: 0, pageCount: 5 }, '1', ['1', '2', '3', '4', '5']],
    [{ page: -3, pageCount: 5 }, '1', ['1', '2', '3', '4', '5']],
    [{ page: 99, pageCount: 3 }, '3', ['1', '2', '3']],
    [{ page: 2.8, pageCount: 4 }, '2', ['1', '2', '3', '4']],
    [{ page: NaN, pageCount: 12 }, '1', ['1', '2', '3', '4', '5', '…', '12']],
    [{ page: Infinity, pageCount: 12 }, '1', ['1', '2', '3', '4', '5', '…', '12']],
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

test('Pagination server markup marks the current page, disabled ends and closed gaps', () => {
  const markup = new JSDOM(renderToString(h(Pagination, { page: 9, pageCount: 9, onPageChange: noop })));
  try {
    const nav = markup.window.document.querySelector('nav');
    assert.equal(nav.getAttribute('aria-label'), '페이지 탐색');
    assert.deepEqual(tokens(nav), ['이전', '1', '…', '5', '6', '7', '8', '9', '다음']);
    assert.equal(nav.querySelector('[aria-current=page]').getAttribute('aria-label'), '9페이지');
    assert.equal(nav.firstElementChild.hasAttribute('disabled'), false);
    assert.equal(nav.lastElementChild.hasAttribute('disabled'), true);
    const gap = nav.querySelector('.idsPagination-gap');
    assert.equal(gap.getAttribute('aria-label'), '2~4페이지 바로 이동');
    assert.equal(gap.getAttribute('aria-expanded'), 'false');
    assert.equal(nav.querySelector('input'), null, 'the jump field takes no room until it opens');
  } finally { markup.window.close(); }
});

test('issue #92: a previous or next button that reaches an end hands focus to the current page', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Controlled, { start: 1, count: 4, changes }));
    const nav = f.container.querySelector('nav');
    for (const page of [2, 3]) {
      await press(named(nav, '다음'));
      assert.deepEqual(current(nav), [[String(page), 'page']]);
      assert.equal(document.activeElement, named(nav, '다음'), 'a middle page keeps focus on the pressed button');
    }
    await press(named(nav, '다음'));
    assert.equal(named(nav, '다음').disabled, true);
    assert.equal(document.activeElement, pageButton(nav, 4), 'the last page takes focus from the disabled next button');
    await press(named(nav, '이전'));
    assert.equal(document.activeElement, named(nav, '이전'));
    await press(named(nav, '이전'));
    await press(named(nav, '이전'));
    assert.equal(named(nav, '이전').disabled, true);
    assert.equal(document.activeElement, pageButton(nav, 1), 'the first page takes focus from the disabled previous button');
    await press(pageButton(nav, 3));
    assert.equal(document.activeElement, pageButton(nav, 3), 'a page button keeps its own focus');
    assert.deepEqual(changes, [2, 3, 4, 3, 2, 1, 3]);
  } finally { await f.dispose(); }
});

test('issue #92: focus is not taken back after the user moves away or the parent changes the page', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Controlled, { start: 2, count: 3, changes, hold: true }));
    const nav = f.container.querySelector('nav');
    await press(named(nav, '다음'));
    assert.deepEqual(current(nav), [['2', 'page']], 'the parent has not applied the request yet');
    const elsewhere = f.container.querySelector('#external');
    elsewhere.focus();
    await act(async () => f.container.querySelector('#apply').click());
    assert.deepEqual(current(nav), [['3', 'page']]);
    assert.equal(document.activeElement, elsewhere, 'focus that moved on stays where the user put it');
  } finally { await f.dispose(); }
  const g = fixture();
  try {
    await g.render(h(Controlled, { start: 1, count: 3, changes: [] }));
    const nav = g.container.querySelector('nav');
    await press(pageButton(nav, 2));
    assert.equal(document.activeElement, pageButton(nav, 2));
    await act(async () => g.container.querySelector('#external').click());
    assert.deepEqual(current(nav), [['3', 'page']]);
    assert.equal(document.activeElement, pageButton(nav, 2), 'an outside change of page leaves focus alone');
  } finally { await g.dispose(); }
});

test('issue #94: a gap opens a page field that jumps once and lands focus on the new page', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Controlled, { start: 1, count: 100, changes }));
    const nav = f.container.querySelector('nav');
    const [gap] = gaps(nav);
    assert.equal(gap.getAttribute('aria-label'), '6~99페이지 바로 이동');
    await press(gap);
    assert.equal(gap.getAttribute('aria-expanded'), 'true');
    const dialog = document.getElementById(gap.getAttribute('aria-controls'));
    assert.equal(dialog.getAttribute('role'), 'dialog');
    assert.equal(dialog.getAttribute('aria-label'), '페이지 바로 이동');
    assert.equal(dialog.hidden, false);
    const input = jumpInput(nav);
    assert.equal(document.activeElement, input, 'the field takes focus when it opens');
    assert.equal(input.getAttribute('inputmode'), 'numeric');
    assert.ok(named(dialog, '이동'));
    await type(input, '57');
    const enter = await key(input, 'Enter');
    assert.equal(enter.defaultPrevented, true, 'Enter never reaches a surrounding form');
    assert.deepEqual(changes, [57]);
    assert.deepEqual(current(nav), [['57', 'page']]);
    assert.deepEqual(tokens(nav).slice(1, -1), ['1', '…', '56', '57', '58', '…', '100']);
    assert.equal(document.activeElement, pageButton(nav, 57));
    assert.equal(jumpInput(nav), undefined, 'the field closes after the jump');

    const end = gaps(nav)[1];
    await press(end);
    await type(jumpInput(nav), ' 100 ');
    await act(async () => named(nav, '이동').click());
    assert.deepEqual(changes, [57, 100]);
    assert.equal(gaps(nav).length, 1, 'the used gap leaves at the last page');
    assert.equal(document.activeElement, pageButton(nav, 100));

    await press(gaps(nav)[0]);
    await type(jumpInput(nav), '100');
    await key(jumpInput(nav), 'Enter');
    assert.deepEqual(changes, [57, 100], 'the current page does not report a change');
    assert.equal(document.activeElement, pageButton(nav, 100));
  } finally { await f.dispose(); }
});

test('issue #94: invalid numbers and Escape keep the page and explain the range', async () => {
  const f = fixture(); const changes = [];
  try {
    await f.render(h(Controlled, { start: 1, count: 100, changes }));
    const nav = f.container.querySelector('nav');
    const [gap] = gaps(nav);
    await press(gap);
    const input = jumpInput(nav);
    for (const value of ['', '   ', '5.5', '0', '101', '-3', '1e2', 'abc', '５']) {
      await type(input, value);
      await key(input, 'Enter');
      const error = nav.querySelector('[role="alert"]');
      assert.equal(error?.textContent, '1부터 100까지의 정수를 입력하세요.', JSON.stringify(value));
      assert.equal(input.getAttribute('aria-invalid'), 'true');
      assert.ok(input.getAttribute('aria-describedby').split(' ').includes(error.id));
      assert.equal(document.activeElement, input);
    }
    await type(input, '4');
    assert.equal(nav.querySelector('[role="alert"]'), null, 'editing clears the error');
    assert.equal(input.hasAttribute('aria-invalid'), false);
    await key(input, 'Escape');
    assert.equal(jumpInput(nav), undefined);
    assert.equal(gap.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, gap, 'Escape returns focus to the gap');
    assert.deepEqual(changes, []);
    assert.deepEqual(current(nav), [['1', 'page']]);
    await press(gap);
    assert.equal(jumpInput(nav).value, '', 'a reopened field starts empty');
  } finally { await f.dispose(); }
});

test('issue #94: a page count that shrinks while typing validates against the new count and keeps focus', async () => {
  const f = fixture(); const changes = [];
  const render = count => f.render(h(Pagination, { page: 1, pageCount: count, onPageChange: page => changes.push(page) }));
  try {
    await render(100);
    const nav = f.container.querySelector('nav');
    await press(gaps(nav)[0]);
    await type(jumpInput(nav), '57');
    await render(40);
    assert.equal(document.activeElement, jumpInput(nav), 'the field stays open while its gap remains');
    await key(jumpInput(nav), 'Enter');
    assert.equal(nav.querySelector('[role="alert"]').textContent, '1부터 40까지의 정수를 입력하세요.');
    await render(30);
    assert.equal(nav.querySelector('[role="alert"]').textContent, '1부터 30까지의 정수를 입력하세요.', 'the message follows the count');
    await render(6);
    assert.equal(gaps(nav).length, 0);
    assert.equal(jumpInput(nav), undefined);
    assert.equal(document.activeElement, pageButton(nav, 1), 'losing the gap hands focus to the current page');
    await render(100);
    assert.equal(jumpInput(nav), undefined, 'a returning gap stays closed');
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('issue #94: Enter in the jump field does not submit a surrounding form', async () => {
  const f = fixture(); const changes = []; let submits = 0;
  try {
    await f.render(h('form', { onSubmit: event => { event.preventDefault(); submits++; } },
      h(Controlled, { start: 1, count: 30, changes })));
    const nav = f.container.querySelector('nav');
    await press(gaps(nav)[0]);
    await type(jumpInput(nav), '12');
    await key(jumpInput(nav), 'Enter');
    assert.deepEqual(changes, [12]);
    assert.equal(submits, 0);
  } finally { await f.dispose(); }
});

test('issue #92 and #94: DataGrid jumps and reaches its ends without losing search, filter, sort, selection or focus', async () => {
  const f = fixture(); const events = [];
  const data = Array.from({ length: 300 }, (_, index) => ({
    id: `r${index + 1}`, name: `항목 ${String(index + 1).padStart(3, '0')}`, team: index % 2 ? '개발' : '디자인',
  }));
  const record = name => value => events.push([name, value]);
  try {
    await f.render(h(DataGrid, {
      label: '작업 목록', rows: data, getRowId: row => row.id, getRowLabel: row => row.name,
      columns: [
        { id: 'name', header: '이름', accessor: row => row.name },
        { id: 'team', header: '팀', accessor: row => row.team, filter: 'select', filterOptions: [{ value: '디자인', label: '디자인' }, { value: '개발', label: '개발' }] },
      ],
      selectable: true, defaultSelectedRowIds: ['r1'], defaultQuery: '항목', defaultFilters: { team: '디자인' },
      defaultSort: { columnId: 'name', direction: 'desc' }, defaultPageSize: 5,
      onPageChange: record('page'), onQueryChange: record('query'), onFiltersChange: record('filters'),
      onSortChange: record('sort'), onSelectedRowIdsChange: record('selection'),
    }));
    const nav = f.container.querySelector('nav[aria-label="작업 목록 페이지 탐색"]');
    const shown = () => [...f.container.querySelectorAll('tbody tr[data-grid-row-id]')].map(row => row.dataset.gridRowId);
    assert.deepEqual(tokens(nav).slice(1, -1), ['1', '2', '3', '4', '5', '…', '30']);
    await press(gaps(nav)[0]);
    await type(jumpInput(nav), '17');
    await key(jumpInput(nav), 'Enter');
    assert.deepEqual(current(nav), [['17', 'page']]);
    assert.equal(document.activeElement, pageButton(nav, 17));
    // 150 design rows sorted by name, descending: page 17 holds rows 81–85 of that order.
    assert.deepEqual(shown(), ['r139', 'r137', 'r135', 'r133', 'r131']);
    await press(gaps(nav)[1]);
    await type(jumpInput(nav), '29');
    await key(jumpInput(nav), 'Enter');
    await press(named(nav, '다음'));
    assert.deepEqual(current(nav), [['30', 'page']]);
    assert.equal(document.activeElement, pageButton(nav, 30), 'the last page takes focus from next');
    assert.deepEqual(shown(), ['r9', 'r7', 'r5', 'r3', 'r1']);
    assert.equal(f.container.querySelector('tr[data-grid-row-id="r1"] input[type="checkbox"]').checked, true);
    await press(gaps(nav)[0]);
    await type(jumpInput(nav), '2');
    await key(jumpInput(nav), 'Enter');
    await press(named(nav, '이전'));
    assert.deepEqual(current(nav), [['1', 'page']]);
    assert.equal(document.activeElement, pageButton(nav, 1), 'the first page takes focus from previous');
    assert.deepEqual(events, [['page', 17], ['page', 29], ['page', 30], ['page', 2], ['page', 1]],
      'paging never resets the query, filters, sort or selection');
    const search = [...f.container.querySelectorAll('input')].find(input => input.getAttribute('type') === 'search');
    assert.equal(search.value, '항목');

    await f.render(h(DataGrid, { key: 'single', label: '한 페이지', rows: data.slice(0, 3), getRowId: row => row.id, columns: [{ id: 'name', header: '이름', accessor: row => row.name }], defaultPageSize: 5 }));
    const single = f.container.querySelector('nav[aria-label="한 페이지 페이지 탐색"]');
    assert.deepEqual(tokens(single), ['이전', '1', '다음']);
    assert.equal(gaps(single).length, 0);
  } finally { await f.dispose(); }
});
