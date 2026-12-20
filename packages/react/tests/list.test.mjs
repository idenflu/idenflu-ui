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
const { List, ListItem, SelectableList, SelectableListItem } = await import('../dist/index.js');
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

test('List and ListItem render a static ul and li without focus or scroll by default', async () => {
  const f = fixture();
  try {
    await f.render(h(List, { 'aria-label': '프로젝트', id: 'projects', className: 'projects', 'data-kind': 'static' },
      h(ListItem, { className: 'project', value: 1 }, '디자인 시스템'),
      h(ListItem, null, '브랜드 가이드')));
    const list = f.container.querySelector('#projects');
    assert.equal(list.tagName, 'UL');
    assert.equal(list.className, 'idsList-root projects');
    assert.equal(list.getAttribute('aria-label'), '프로젝트');
    assert.equal(list.dataset.kind, 'static');
    assert.equal(list.hasAttribute('tabindex'), false);
    assert.equal(list.getAttribute('style'), null);
    const items = [...list.children];
    assert.deepEqual(items.map(item => [item.tagName, item.className, item.textContent]), [
      ['LI', 'idsList-item project', '디자인 시스템'],
      ['LI', 'idsList-item', '브랜드 가이드'],
    ]);
    assert.equal(items[0].getAttribute('value'), '1');
  } finally { await f.dispose(); }
});

test('List maxHeight makes the list a focusable scroll region with a pixel or CSS cap', async () => {
  const f = fixture();
  try {
    await f.render(h(List, { maxHeight: 128, style: { marginTop: '4px' } }, h(ListItem, null, '항목')));
    const list = f.container.firstElementChild;
    assert.equal(list.className, 'idsList-root idsList-scrollable');
    assert.equal(list.style.maxHeight, '128px');
    assert.equal(list.style.marginTop, '4px');
    assert.equal(list.tabIndex, 0);
    for (const name of ['maxheight', 'fillheight']) assert.equal(list.hasAttribute(name), false);

    await f.render(h(List, { maxHeight: '50vh' }, h(ListItem, null, '항목')));
    assert.equal(list.style.maxHeight, '50vh');

    await f.render(h(List, { maxHeight: 0 }, h(ListItem, null, '항목')));
    assert.equal(list.className, 'idsList-root idsList-scrollable');
    assert.equal(list.tabIndex, 0);

    await f.render(h(List, { maxHeight: 128, tabIndex: -1 }, h(ListItem, null, '항목')));
    assert.equal(list.tabIndex, -1);

    await f.render(h(List, null, h(ListItem, null, '항목')));
    assert.equal(list.className, 'idsList-root');
    assert.equal(list.hasAttribute('tabindex'), false);
    assert.equal(list.style.maxHeight, '');
  } finally { await f.dispose(); }
});

test('List fillHeight adds the fill and scroll classes without an inline height cap', async () => {
  const f = fixture();
  try {
    await f.render(h(List, { fillHeight: true, className: 'panel-list' }, h(ListItem, null, '항목')));
    const list = f.container.firstElementChild;
    assert.equal(list.className, 'idsList-root idsList-fillHeight idsList-scrollable panel-list');
    assert.equal(list.tabIndex, 0);
    assert.equal(list.getAttribute('style'), null);

    await f.render(h(List, { fillHeight: true, maxHeight: 200 }, h(ListItem, null, '항목')));
    assert.equal(list.className, 'idsList-root idsList-fillHeight idsList-scrollable');
    assert.equal(list.style.maxHeight, '200px');

    await f.render(h(List, { fillHeight: false }, h(ListItem, null, '항목')));
    assert.equal(list.className, 'idsList-root');
    assert.equal(list.hasAttribute('tabindex'), false);
  } finally { await f.dispose(); }
});

test('SelectableList renders a named group and accepts an explicit role', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h('h3', { id: 'projects-title' }, '프로젝트'),
      h(SelectableList, { 'aria-labelledby': 'projects-title', id: 'projects', className: 'picker', 'data-kind': 'select' },
        h(SelectableListItem, null, '디자인 시스템'))));
    const list = f.container.querySelector('#projects');
    assert.equal(list.tagName, 'DIV');
    assert.equal(list.getAttribute('role'), 'group');
    assert.equal(list.getAttribute('aria-labelledby'), 'projects-title');
    assert.equal(list.className, 'idsSelectableList-root picker');
    assert.equal(list.dataset.kind, 'select');
    assert.equal(list.hasAttribute('tabindex'), false);

    await f.render(h(SelectableList, { role: 'toolbar', 'aria-label': '보기' }, h(SelectableListItem, null, '목록')));
    assert.equal(f.container.firstElementChild.getAttribute('role'), 'toolbar');
  } finally { await f.dispose(); }
});

test('SelectableList height props add scroll classes and leave focus to its buttons', async () => {
  const f = fixture();
  try {
    await f.render(h(SelectableList, { maxHeight: 96, style: { padding: '2px' } }, h(SelectableListItem, null, '항목')));
    const list = f.container.firstElementChild;
    assert.equal(list.className, 'idsSelectableList-root idsSelectableList-scrollable');
    assert.equal(list.style.maxHeight, '96px');
    assert.equal(list.style.padding, '2px');
    assert.equal(list.hasAttribute('tabindex'), false);

    await f.render(h(SelectableList, { fillHeight: true }, h(SelectableListItem, null, '항목')));
    assert.equal(list.className, 'idsSelectableList-root idsSelectableList-fillHeight idsSelectableList-scrollable');
    assert.equal(list.style.maxHeight, '');
    for (const name of ['maxheight', 'fillheight']) assert.equal(list.hasAttribute(name), false);
  } finally { await f.dispose(); }
});

test('SelectableListItem is a non-submitting button that reports pressed state and clicks', async () => {
  const f = fixture(); let submits = 0; const ref = React.createRef();
  const items = ['디자인 시스템', '브랜드 가이드', '보관된 프로젝트'];
  function Picker() {
    const [selected, setSelected] = React.useState(items[0]);
    return h('form', { onSubmit: event => { event.preventDefault(); submits++; } },
      h(SelectableList, { 'aria-label': '프로젝트' }, items.map((item, index) => h(SelectableListItem, {
        key: item, ref: index === 1 ? ref : undefined, className: 'project',
        disabled: index === 2, 'aria-pressed': selected === item, onClick: () => setSelected(item),
      }, item))),
      h('output', null, selected));
  }
  try {
    await f.render(h(Picker));
    const buttons = [...f.container.querySelectorAll('button')];
    assert.equal(ref.current, buttons[1]);
    for (const button of buttons) {
      assert.equal(button.type, 'button');
      assert.equal(button.className, 'idsSelectableList-item project');
    }
    assert.deepEqual(buttons.map(button => button.getAttribute('aria-pressed')), ['true', 'false', 'false']);
    assert.equal(buttons[2].disabled, true);

    await act(async () => buttons[1].click());
    assert.deepEqual(buttons.map(button => button.getAttribute('aria-pressed')), ['false', 'true', 'false']);
    assert.equal(f.container.querySelector('output').textContent, '브랜드 가이드');

    await act(async () => buttons[2].click());
    assert.equal(f.container.querySelector('output').textContent, '브랜드 가이드');
    assert.equal(submits, 0);

    ref.current.focus();
    assert.equal(document.activeElement, buttons[1]);
  } finally { await f.dispose(); }
});

test('SelectableListItem accepts an explicit submit type and native attributes', async () => {
  const f = fixture(); let submits = 0;
  try {
    await f.render(h('form', { onSubmit: event => { event.preventDefault(); submits++; } },
      h(SelectableList, null, h(SelectableListItem, { type: 'submit', name: 'project', value: 'ds', 'aria-current': 'true', id: 'submit-item' }, '선택'))));
    const button = f.container.querySelector('#submit-item');
    assert.equal(button.type, 'submit');
    assert.equal(button.name, 'project');
    assert.equal(button.value, 'ds');
    assert.equal(button.getAttribute('aria-current'), 'true');
    await act(async () => button.click());
    assert.equal(submits, 1);
  } finally { await f.dispose(); }
});

test('List and SelectableList server markup keeps roles, classes and scroll focus', () => {
  const markup = new JSDOM(renderToString(h('div', null,
    h(List, { maxHeight: 120, 'aria-label': '알림' }, h(ListItem, null, '새 댓글')),
    h(SelectableList, { fillHeight: true, 'aria-label': '프로젝트' }, h(SelectableListItem, { 'aria-pressed': true }, '디자인 시스템')))));
  try {
    const document = markup.window.document;
    const list = document.querySelector('ul');
    assert.equal(list.className, 'idsList-root idsList-scrollable');
    assert.equal(list.getAttribute('tabindex'), '0');
    assert.equal(list.style.maxHeight, '120px');
    const group = document.querySelector('[role=group]');
    assert.equal(group.className, 'idsSelectableList-root idsSelectableList-fillHeight idsSelectableList-scrollable');
    const button = group.querySelector('button');
    assert.equal(button.getAttribute('type'), 'button');
    assert.equal(button.getAttribute('aria-pressed'), 'true');
  } finally { markup.window.close(); }
});
