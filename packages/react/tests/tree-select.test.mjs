// TreeSelect: search hierarchical data, check the parent path and select one leaf.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FocusEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { TreeSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

// Two departments share the name 운영팀; only their parents tell them apart.
const items = [
  { value:'hq', label:'본사', children:[
    { value:'hq-ops', label:'운영팀' },
    { value:'hq-dev', label:'개발팀' },
    { value:'hq-support', label:'경영지원본부', children:[
      { value:'hq-hr', label:'인사팀' },
      { value:'hq-closed', label:'폐지된 팀', disabled:true },
    ] },
  ] },
  { value:'branch', label:'지사', children:[
    { value:'branch-ops', label:'운영팀' },
    { value:'branch-sales', label:'영업팀' },
  ] },
  { value:'lab', label:'연구소', disabled:true, children:[{ value:'lab-ops', label:'운영팀' }] },
];
// Chromium reports a composing Enter with isComposing; Safari ends the composition first and sends keyCode 229.
const composing = [
  ['isComposing', { isComposing:true, keyCode:229 }],
  ['keyCode 229', { isComposing:false, keyCode:229 }],
];

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
async function click(element) { assert.ok(element); await act(async () => element.click()); }
async function focus(element) { assert.ok(element); await act(async () => element.focus()); }
async function type(input, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
async function key(element, value, init = {}, type = 'keydown') {
  const event = new KeyboardEvent(type, { key:value, bubbles:true, cancelable:true, ...init });
  for (const property of ['isComposing', 'keyCode']) {
    if (property in init && event[property] !== init[property]) Object.defineProperty(event, property, { value:init[property] });
  }
  await act(async () => element.dispatchEvent(event));
  return event;
}
const press = (value, init) => key(document.activeElement, value, init);
async function space(element) {
  const down = await key(element, ' ');
  await key(element, ' ', {}, 'keyup');
  return down;
}

const trigger = node => node.querySelector('button[role="combobox"]');
const popup = node => document.getElementById(trigger(node).getAttribute('aria-controls'));
const searchBox = node => popup(node).querySelector('input[type="search"]');
const visibleItems = node => [...popup(node).querySelectorAll('[role="treeitem"]')].filter(item => !item.closest('[hidden]'));
// The item's own name, without the parent path read only by assistive technology.
const labelOf = item => {
  const label = item.querySelector('.idsTreeSelect-label');
  const context = label.querySelector('.idsTreeSelect-context');
  return context ? label.textContent.slice(0, -context.textContent.length) : label.textContent;
};
const pathOf = item => {
  const names = [labelOf(item)];
  for (let group = item.closest('[role="group"]'); group; group = group.parentElement.closest('[role="group"]')) {
    names.unshift(labelOf(group.previousElementSibling));
  }
  return names.join(' › ');
};
const itemAt = (node, path) => visibleItems(node).find(item => pathOf(item) === path);
const isOpen = node => trigger(node).getAttribute('aria-expanded') === 'true';
const errorText = node => node.querySelector('.idsField-error')?.textContent ?? null;

test('the closed field follows Select and names the selected path', async () => {
  const markup = new JSDOM(renderToStaticMarkup(h(TreeSelect, { label:'소속 부서', items, defaultValue:'branch-ops' }))).window.document;
  assert.equal(markup.querySelector('[role="combobox"]').getAttribute('aria-label'), '소속 부서: 지사 › 운영팀', 'the server renders the path');
  assert.equal(markup.querySelector('[role="tree"]'), null, 'the tree renders only while the popup is open');

  const f = fixture();
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, defaultValue:'branch-ops', helperText:'근무하는 부서를 고르세요.' })));
    const form = f.node.querySelector('form');
    const button = trigger(f.node);
    assert.equal(f.node.querySelector(`label[for="${button.id}"]`).textContent, '소속 부서');
    assert.equal(button.type, 'button');
    assert.equal(button.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(button.getAttribute('aria-expanded'), 'false');
    assert.equal(button.getAttribute('aria-label'), '소속 부서: 지사 › 운영팀');
    assert.equal(button.querySelector('.idsTreeSelect-ancestors').textContent, '지사');
    assert.equal(button.querySelector('.idsTreeSelect-separator').getAttribute('aria-hidden'), 'true');
    assert.equal(button.querySelector('.idsTreeSelect-leaf').textContent, '운영팀', 'the leaf keeps its own element so it stays visible when the path is cut');
    assert.equal(button.getAttribute('aria-describedby'), f.node.querySelector('.idsField-helper').id);
    const root = f.node.querySelector('.idsSelect-root');
    assert.ok(root.classList.contains('idsSelect-root') && root.classList.contains('idsControl'), 'the field reuses the Select states');
    assert.equal(popup(f.node).getAttribute('role'), 'dialog');
    assert.equal(popup(f.node).getAttribute('aria-label'), '소속 부서');
    assert.equal(popup(f.node).hidden, true);
    assert.deepEqual(new FormData(form).getAll('department'), ['branch-ops'], 'the form holds the unique value, not the label or the path');

    // A branch or an unknown value is not a selection.
    for (const defaultValue of ['hq', 'missing']) {
      await f.render(h('form', null, h(TreeSelect, { key:defaultValue, label:'소속 부서', name:'department', items, defaultValue })));
      assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 선택하세요', defaultValue);
      assert.equal(new FormData(f.node.querySelector('form')).get('department'), '', defaultValue);
    }
  } finally { await f.dispose(); }
});

test('searching 운영팀 shows each parent path and Enter on 지사 › 운영팀 selects its value once', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, onValueChange:value => changes.push(value) })));
    const form = f.node.querySelector('form');
    await click(trigger(f.node));
    assert.equal(isOpen(f.node), true);
    assert.equal(popup(f.node).hidden, false);
    assert.ok(document.activeElement === searchBox(f.node), 'opening focuses the search box');
    assert.equal(searchBox(f.node).getAttribute('aria-label'), '소속 부서 검색');
    assert.equal(popup(f.node).querySelector('[role="tree"]').getAttribute('aria-label'), '소속 부서');

    await type(searchBox(f.node), '운영팀');
    assert.ok(document.activeElement === searchBox(f.node), 'focus stays in the search box right after the search');
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['본사', '본사 › 운영팀', '지사', '지사 › 운영팀'], 'the disabled 연구소 is not searched');
    assert.deepEqual([...popup(f.node).querySelectorAll('.idsTreeSelect-match')].map(match => match.textContent), ['운영팀', '운영팀']);
    assert.deepEqual([...popup(f.node).querySelectorAll('.idsTreeSelect-context')].map(context => context.textContent), [', 본사', ', 지사'],
      'assistive technology hears the parent of each result');
    assert.deepEqual(changes, [], 'searching does not select');

    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사 › 운영팀', 'ArrowDown moves to the first match');
    await press('ArrowDown');
    await press('ArrowDown');
    assert.equal(pathOf(document.activeElement), '지사 › 운영팀');
    assert.deepEqual(changes, [], 'moving focus does not select');

    await press('Enter');
    assert.deepEqual(changes, ['branch-ops']);
    assert.equal(isOpen(f.node), false);
    assert.ok(document.activeElement === trigger(f.node), 'focus returns to the field');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 지사 › 운영팀');
    assert.deepEqual(new FormData(form).getAll('department'), ['branch-ops'], 'one submitted value, the unique value of the leaf');

    // A pointer selection follows the same path.
    await click(trigger(f.node));
    await type(searchBox(f.node), '운영');
    await click(itemAt(f.node, '본사 › 운영팀'));
    assert.deepEqual(changes, ['branch-ops', 'hq-ops']);
    assert.ok(document.activeElement === trigger(f.node));
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 본사 › 운영팀');
  } finally { await f.dispose(); }
});

test('opening, closing and searching branches keep the value and clearing the search restores the expansion', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(TreeSelect, { label:'소속 부서', items, defaultValue:'hq-hr', onValueChange:value => changes.push(value) }));
    await click(trigger(f.node));
    assert.deepEqual(visibleItems(f.node).map(pathOf), [
      '본사', '본사 › 운영팀', '본사 › 개발팀', '본사 › 경영지원본부', '본사 › 경영지원본부 › 인사팀', '본사 › 경영지원본부 › 폐지된 팀', '지사', '연구소',
    ], 'opening reveals the selected leaf');
    assert.equal(itemAt(f.node, '본사 › 경영지원본부 › 인사팀').getAttribute('aria-current'), 'true');
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사 › 경영지원본부 › 인사팀', 'ArrowDown starts at the selected leaf');

    await click(itemAt(f.node, '지사'));
    await click(itemAt(f.node, '본사'));
    const browsing = ['본사', '지사', '지사 › 운영팀', '지사 › 영업팀', '연구소'];
    assert.deepEqual(visibleItems(f.node).map(pathOf), browsing);

    await type(searchBox(f.node), '영업');
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['지사', '지사 › 영업팀']);
    await click(itemAt(f.node, '지사'));
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['지사'], 'branches still close while searching');

    await click(popup(f.node).querySelector('button[aria-label="검색어 지우기"]'));
    assert.equal(searchBox(f.node).value, '');
    assert.ok(document.activeElement === searchBox(f.node), 'clearing the search keeps focus in the search box');
    assert.deepEqual(visibleItems(f.node).map(pathOf), browsing, 'the expansion from before the search returns');
    assert.deepEqual(changes, [], 'expanding, collapsing and searching never select');

    await press('Escape');
    assert.equal(isOpen(f.node), false);
    await click(trigger(f.node));
    assert.equal(searchBox(f.node).value, '', 'a new popup starts without the old search');
    assert.ok(itemAt(f.node, '본사 › 경영지원본부 › 인사팀'), 'reopening finds the selected leaf again');
    assert.ok(itemAt(f.node, '지사 › 영업팀'), 'and keeps the branches opened while browsing');
  } finally { await f.dispose(); }
});

test('Space selects on keyup, choosing the current leaf again only closes, and Escape keeps the previous value and focus', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(TreeSelect, { label:'소속 부서', items, defaultValue:'hq-ops', onValueChange:value => changes.push(value) }));
    await click(trigger(f.node));
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사 › 운영팀');
    const current = document.activeElement;
    const down = await key(current, ' ');
    assert.equal(down.defaultPrevented, true, 'Space does not scroll the list');
    assert.equal(isOpen(f.node), true, 'the selection waits for keyup');
    await key(current, ' ', {}, 'keyup');
    assert.equal(isOpen(f.node), false);
    assert.ok(document.activeElement === trigger(f.node));
    assert.deepEqual(changes, [], 'the current leaf does not change the value again');

    await click(trigger(f.node));
    await key(searchBox(f.node), 'ArrowDown');
    await press('ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사 › 개발팀');
    await space(document.activeElement);
    assert.deepEqual(changes, ['hq-dev']);
    assert.ok(document.activeElement === trigger(f.node));

    await click(trigger(f.node));
    await type(searchBox(f.node), '영업');
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '지사 › 영업팀');
    await press('Escape');
    assert.equal(isOpen(f.node), false);
    assert.ok(document.activeElement === trigger(f.node), 'Escape returns focus to the field');
    assert.deepEqual(changes, ['hq-dev'], 'Escape keeps the previous value');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 본사 › 개발팀');
  } finally { await f.dispose(); }
});

for (const [name, init] of composing) {
  test(`keys an input method uses while composing stay in the search box (${name})`, async () => {
    const f = fixture(), changes = [];
    try {
      await f.render(h(TreeSelect, { label:'소속 부서', items, onValueChange:value => changes.push(value) }));
      await click(trigger(f.node));
      await type(searchBox(f.node), '영업');
      const enter = await key(searchBox(f.node), 'Enter', init);
      assert.equal(enter.defaultPrevented, false, 'the input method keeps its Enter');
      await key(searchBox(f.node), 'ArrowDown', init);
      assert.ok(document.activeElement === searchBox(f.node), 'a composing key does not move focus');
      assert.equal(isOpen(f.node), true);
      assert.equal(searchBox(f.node).value, '영업');

      const next = await key(searchBox(f.node), 'Enter');
      assert.equal(next.defaultPrevented, true, 'Enter after the composition does not submit the form');
      assert.equal(pathOf(document.activeElement), '지사 › 영업팀', 'Enter in the search box moves to the first match without selecting');
      assert.deepEqual(changes, []);
      await press('Enter');
      assert.deepEqual(changes, ['branch-sales']);
    } finally { await f.dispose(); }
  });
}

test('arrow keys move through the tree, ArrowUp returns to the search box and leaving the field closes the popup', async () => {
  const f = fixture();
  try {
    await f.render(h('div', null,
      h(TreeSelect, { label:'소속 부서', items }),
      h('button', { type:'button', id:'outside' }, '다음 버튼')));
    await focus(trigger(f.node));
    await press('ArrowDown');
    assert.equal(isOpen(f.node), true, 'ArrowDown opens the popup from the field');
    assert.ok(document.activeElement === searchBox(f.node));
    await press('ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사', 'without a value the tree starts at its first item');
    await press('ArrowUp');
    assert.ok(document.activeElement === searchBox(f.node), 'ArrowUp on the first item returns to the search box');

    await press('ArrowDown');
    await press('ArrowRight');
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-expanded'), 'true');
    await press('ArrowRight');
    assert.equal(pathOf(document.activeElement), '본사 › 운영팀');
    await press('ArrowUp');
    assert.equal(pathOf(document.activeElement), '본사', 'ArrowUp below the first item stays in the tree');
    await press('End');
    assert.equal(pathOf(document.activeElement), '연구소');
    await press('ArrowRight');
    assert.equal(itemAt(f.node, '연구소').getAttribute('aria-expanded'), 'false', 'a disabled branch does not open');

    await focus(f.node.querySelector('#outside'));
    assert.equal(isOpen(f.node), false, 'Tab past the tree closes the popup');

    await click(trigger(f.node));
    await act(async () => document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles:true })));
    assert.equal(isOpen(f.node), false, 'a press outside closes the popup');

    await click(trigger(f.node));
    assert.ok(document.activeElement === searchBox(f.node));
    await click(trigger(f.node));
    assert.equal(isOpen(f.node), false);
    assert.ok(document.activeElement === trigger(f.node), 'closing from the field returns focus to it');
  } finally { await f.dispose(); }
});

test('focus stays in the popup while branches open and items change', async () => {
  const f = fixture();
  const render = list => f.render(h(TreeSelect, { label:'소속 부서', items:list }));
  try {
    await render(items);
    await click(trigger(f.node));
    await type(searchBox(f.node), '팀');
    const branch = itemAt(f.node, '지사');
    const pressed = new MouseEvent('mousedown', { bubbles:true, cancelable:true });
    await act(async () => branch.dispatchEvent(pressed));
    assert.equal(pressed.defaultPrevented, true, 'a press on the tree keeps focus in the search box');
    await click(branch);
    assert.equal(branch.getAttribute('aria-expanded'), 'false');
    assert.ok(document.activeElement === searchBox(f.node), 'the search text stays editable');
    const typing = new MouseEvent('mousedown', { bubbles:true, cancelable:true });
    await act(async () => searchBox(f.node).dispatchEvent(typing));
    assert.equal(typing.defaultPrevented, false, 'the search box still takes the caret');

    await type(searchBox(f.node), '');
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사');
    const inTree = new MouseEvent('mousedown', { bubbles:true, cancelable:true });
    await act(async () => itemAt(f.node, '지사').dispatchEvent(inTree));
    assert.equal(inTree.defaultPrevented, false, 'within the tree the pressed item takes focus as in Tree');
    const blank = new MouseEvent('mousedown', { bubbles:true, cancelable:true });
    await act(async () => popup(f.node).querySelector('.idsTreeSelect-tree').dispatchEvent(blank));
    assert.equal(blank.defaultPrevented, true, 'a press on empty space keeps focus');

    await render(items.slice(1));
    assert.equal(isOpen(f.node), true);
    assert.ok(document.activeElement === searchBox(f.node), 'a focused item that leaves the tree hands focus to the search box');
  } finally { await f.dispose(); }
});

test('no results, disabled leaves and disabled branches do not select', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(TreeSelect, { label:'소속 부서', items, onValueChange:value => changes.push(value) }));
    await click(trigger(f.node));
    await type(searchBox(f.node), '연구');
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['연구소']);
    const lab = itemAt(f.node, '연구소');
    assert.equal(lab.getAttribute('aria-disabled'), 'true');
    await click(lab);
    assert.equal(lab.getAttribute('aria-expanded'), 'false', 'a matching disabled branch stays closed');

    await type(searchBox(f.node), '폐지');
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['본사', '본사 › 경영지원본부', '본사 › 경영지원본부 › 폐지된 팀']);
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사 › 경영지원본부 › 폐지된 팀', 'a disabled match still takes focus');
    await press('Enter');
    await space(document.activeElement);
    await click(itemAt(f.node, '본사 › 경영지원본부 › 폐지된 팀'));
    assert.equal(isOpen(f.node), true);
    assert.deepEqual(changes, [], 'a disabled leaf cannot be selected');

    await type(searchBox(f.node), '없는 부서');
    assert.equal(popup(f.node).querySelector('[role="tree"]'), null);
    const empty = popup(f.node).querySelector('.idsSelect-empty');
    assert.equal(empty.textContent, '검색 결과가 없습니다.');
    assert.equal(empty.getAttribute('role'), 'status');
    await key(searchBox(f.node), 'ArrowDown');
    assert.ok(document.activeElement === searchBox(f.node), 'without results focus stays in the search box');
  } finally { await f.dispose(); }
});

test('read-only keeps and submits the value without opening; disabled does not submit', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, defaultValue:'branch-ops', readOnly:true, required:true, onValueChange:value => changes.push(value) })));
    const form = f.node.querySelector('form');
    await click(trigger(f.node));
    await focus(trigger(f.node));
    await press('ArrowDown');
    assert.equal(isOpen(f.node), false);
    assert.equal(trigger(f.node).getAttribute('aria-readonly'), 'true');
    assert.equal(trigger(f.node).hasAttribute('aria-required'), false);
    assert.equal(f.node.querySelector('.idsSelect-root').hasAttribute('data-readonly'), true);
    assert.deepEqual(new FormData(form).getAll('department'), ['branch-ops']);
    assert.equal(form.checkValidity(), true);

    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, defaultValue:'branch-ops', disabled:true })));
    assert.equal(trigger(f.node).disabled, true);
    assert.deepEqual(new FormData(f.node.querySelector('form')).getAll('department'), []);
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('required validation, form reset and the default expansion', async () => {
  const f = fixture();
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, required:true, defaultExpanded:['branch'] })));
    const form = f.node.querySelector('form');
    let valid;
    await act(async () => { valid = form.checkValidity(); });
    assert.equal(valid, false);
    assert.equal(errorText(f.node), '항목을 선택해주세요.');
    assert.equal(f.node.querySelector('.idsField-error').getAttribute('role'), 'alert');
    assert.equal(trigger(f.node).getAttribute('aria-invalid'), 'true');
    assert.equal(trigger(f.node).getAttribute('aria-describedby'), f.node.querySelector('.idsField-error').id);
    assert.ok(document.activeElement === trigger(f.node), 'the first invalid field takes focus');

    await click(trigger(f.node));
    assert.ok(itemAt(f.node, '지사 › 영업팀'), 'defaultExpanded opens branches on first open');
    await click(itemAt(f.node, '지사 › 영업팀'));
    assert.equal(errorText(f.node), null);
    assert.equal(form.checkValidity(), true);
    assert.equal(new FormData(form).get('department'), 'branch-sales');

    await click(trigger(f.node));
    await click(itemAt(f.node, '지사'));
    await click(itemAt(f.node, '본사'));
    await act(async () => form.reset());
    assert.equal(isOpen(f.node), false, 'reset closes the popup');
    assert.equal(new FormData(form).get('department'), '');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 선택하세요');
    assert.equal(errorText(f.node), null, 'reset clears the required error until the next attempt');
    await click(trigger(f.node));
    assert.deepEqual(visibleItems(f.node).map(pathOf), ['본사', '지사', '지사 › 운영팀', '지사 › 영업팀', '연구소'], 'reset restores defaultExpanded');
  } finally { await f.dispose(); }
});

test('a controlled value changes only through the parent', async () => {
  const f = fixture(), changes = [];
  const render = value => f.render(h(TreeSelect, { label:'소속 부서', items, value, onValueChange:next => changes.push(next) }));
  try {
    await render('hq-ops');
    await click(trigger(f.node));
    await type(searchBox(f.node), '운영팀');
    await click(itemAt(f.node, '지사 › 운영팀'));
    assert.deepEqual(changes, ['branch-ops']);
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 본사 › 운영팀', 'the parent has not applied the change');
    await render('branch-ops');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 지사 › 운영팀');
    await render('');
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 선택하세요');
    assert.deepEqual(changes, ['branch-ops'], 'parent updates do not call onValueChange');
  } finally { await f.dispose(); }
});

test('clearable resets the selection once and returns focus to the field', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, defaultValue:'branch-ops', clearable:true, onValueChange:value => changes.push(value) })));
    const form = f.node.querySelector('form');
    const clear = f.node.querySelector('.idsSelect-valueClear');
    assert.equal(clear.getAttribute('aria-label'), '소속 부서 선택 지우기');
    assert.equal(clear.previousElementSibling, trigger(f.node), 'the button stays outside the trigger button');
    assert.equal(clear.hidden, false);
    await focus(clear);
    await click(clear);
    assert.deepEqual(changes, ['']);
    assert.equal(new FormData(form).get('department'), '');
    assert.equal(clear.hidden, true);
    assert.ok(document.activeElement === trigger(f.node));
    assert.equal(isOpen(f.node), false, 'clearing does not open the popup');
    await act(async () => form.reset());
    assert.equal(new FormData(form).get('department'), 'branch-ops');
  } finally { await f.dispose(); }
});

test('selectableParents selects a branch by its name, Enter and Space, and the arrow only opens it', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, selectableParents:true, required:true, onValueChange:value => changes.push(value) })));
    const form = f.node.querySelector('form');
    await click(trigger(f.node));
    const arrow = path => itemAt(f.node, path).querySelector('.idsTree-indicator');
    const pressArrow = path => act(async () => arrow(path).dispatchEvent(new MouseEvent('click', { bubbles:true })));
    await pressArrow('본사');
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-expanded'), 'true');
    await pressArrow('본사');
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-expanded'), 'false');
    assert.deepEqual(changes, [], 'the arrow never selects');

    await click(itemAt(f.node, '본사').querySelector('.idsTreeSelect-label'));
    assert.deepEqual(changes, ['hq']);
    assert.equal(isOpen(f.node), false);
    assert.ok(document.activeElement === trigger(f.node));
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 본사');
    assert.deepEqual(new FormData(form).getAll('department'), ['hq'], 'only the branch is submitted, not its children');
    assert.equal(form.checkValidity(), true);

    await click(trigger(f.node));
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-current'), 'true');
    await key(searchBox(f.node), 'ArrowDown');
    assert.equal(pathOf(document.activeElement), '본사', 'the tree starts at the selected branch');
    await press('ArrowRight');
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-expanded'), 'true');
    await press('ArrowLeft');
    assert.equal(itemAt(f.node, '본사').getAttribute('aria-expanded'), 'false');
    await press('ArrowDown');
    assert.deepEqual(changes, ['hq'], 'arrow keys never select');
    const down = await key(document.activeElement, ' ');
    assert.equal(down.defaultPrevented, true);
    assert.equal(isOpen(f.node), true, 'Space waits for keyup, as on a leaf');
    await key(document.activeElement, ' ', {}, 'keyup');
    assert.deepEqual(changes, ['hq', 'branch']);

    // A nested branch from a search, and a leaf as before.
    await click(trigger(f.node));
    await type(searchBox(f.node), '경영지원');
    await key(searchBox(f.node), 'ArrowDown');
    await press('Enter');
    assert.deepEqual(changes, ['hq', 'branch', 'hq-support']);
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 본사 › 경영지원본부');
    await click(trigger(f.node));
    assert.ok(itemAt(f.node, '본사 › 경영지원본부'), 'opening reveals the selected branch');
    await click(itemAt(f.node, '본사 › 개발팀'));
    assert.deepEqual(changes, ['hq', 'branch', 'hq-support', 'hq-dev']);
    await act(async () => form.reset());
    assert.equal(new FormData(form).get('department'), '');
  } finally { await f.dispose(); }
});

test('a disabled branch is neither selected nor opened with selectableParents', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h('form', null, h(TreeSelect, { label:'소속 부서', name:'department', items, selectableParents:true, defaultValue:'lab', onValueChange:value => changes.push(value) })));
    assert.equal(trigger(f.node).getAttribute('aria-label'), '소속 부서: 연구소', 'the field still names a value that was disabled later');
    assert.equal(new FormData(f.node.querySelector('form')).get('department'), '', 'and does not submit it');
    await click(trigger(f.node));
    const lab = itemAt(f.node, '연구소');
    await click(lab);
    await act(async () => lab.querySelector('.idsTree-indicator').dispatchEvent(new MouseEvent('click', { bubbles:true })));
    await focus(lab);
    await press('Enter');
    await space(lab);
    await press('ArrowRight');
    assert.equal(lab.getAttribute('aria-expanded'), 'false');
    assert.equal(isOpen(f.node), true);
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});

test('without selectableParents the name, Enter and Space of a branch only open and close it', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(TreeSelect, { label:'소속 부서', items, onValueChange:value => changes.push(value) }));
    await click(trigger(f.node));
    const hq = itemAt(f.node, '본사');
    await click(hq.querySelector('.idsTreeSelect-label'));
    assert.equal(hq.getAttribute('aria-expanded'), 'true');
    await focus(hq);
    await press('Enter');
    assert.equal(hq.getAttribute('aria-expanded'), 'false');
    await space(hq);
    assert.equal(hq.getAttribute('aria-expanded'), 'true');
    assert.equal(popup(f.node).querySelector('.idsTree-selectableBranches'), null);
    assert.deepEqual(changes, []);
  } finally { await f.dispose(); }
});
