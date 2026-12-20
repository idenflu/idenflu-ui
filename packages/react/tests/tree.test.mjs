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
const { renderToStaticMarkup } = await import('react-dom/server');
const { Tree } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const fixture = () => {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return {
    node,
    render: async element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
  };
};
const press = async (key, options = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  await act(async () => document.activeElement.dispatchEvent(event));
  return event;
};
// Focusing an item updates the roving tab stop, so it runs inside act like the key presses.
const focus = async element => act(async () => element.focus());
const treeitem = (node, name) => [...node.querySelectorAll('[role=treeitem]')].find(item => item.textContent === name);
const focused = () => document.activeElement.textContent;
const tabStops = node => [...node.querySelectorAll('[role=treeitem]')].filter(item => item.tabIndex === 0).map(item => item.textContent);

const items = [
  { value: 'projects', label: 'Projects', children: [
    { value: 'design', label: 'Design', children: [{ value: 'system', label: 'System' }, { value: 'brand', label: 'Brand' }] },
    { value: 'about', label: 'About' },
    { value: 'archived', label: 'Archived', disabled: true },
  ] },
  { value: 'guide', label: 'Guide', href: '#guide' },
  { value: 'locked', label: 'Locked', disabled: true, children: [{ value: 'secret', label: 'Secret' }] },
];

test('Tree exposes the ARIA tree structure with one tab stop', () => {
  const doc = new JSDOM(renderToStaticMarkup(h(Tree, { label: '프로젝트', items, defaultExpanded: ['projects'], defaultValue: 'about' }))).window.document;
  const tree = doc.querySelector('[role=tree]');
  assert.equal(tree.getAttribute('aria-label'), '프로젝트');
  const projects = treeitem(doc, 'Projects');
  const group = doc.getElementById(projects.getAttribute('aria-owns'));
  assert.equal(group.getAttribute('role'), 'group');
  assert.equal(group.hidden, false);
  assert.equal(projects.getAttribute('aria-expanded'), 'true');
  assert.equal(doc.getElementById(projects.getAttribute('aria-labelledby')).textContent, 'Projects', 'the branch name excludes its children');
  assert.equal(projects.getAttribute('aria-level'), '1');
  const design = treeitem(doc, 'Design');
  assert.equal(design.getAttribute('aria-level'), '2');
  assert.equal(design.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.getElementById(design.getAttribute('aria-owns')).hidden, true);
  assert.equal(treeitem(doc, 'System').getAttribute('aria-level'), '3');
  const guide = treeitem(doc, 'Guide');
  assert.equal(guide.tagName, 'A');
  assert.equal(guide.getAttribute('href'), '#guide');
  assert.equal(treeitem(doc, 'Archived').getAttribute('aria-disabled'), 'true');
  assert.equal(treeitem(doc, 'About').getAttribute('aria-current'), 'true');
  assert.deepEqual(tabStops(doc), ['About'], 'Tab enters at the current item');

  const hiddenCurrent = new JSDOM(renderToStaticMarkup(h(Tree, { label: '프로젝트', items, defaultValue: 'system' }))).window.document;
  assert.deepEqual(tabStops(hiddenCurrent), ['Projects'], 'a collapsed current item leaves the tab stop on the first item');

  const category = new JSDOM(renderToStaticMarkup(h(Tree, { label: '메뉴', variant: 'category', items, defaultExpanded: ['design'] }))).window.document;
  // A tree group may contain only treeitems, so the visible label names the group without being a heading.
  const categoryGroup = category.querySelector('.idsTree-categoryGroup');
  const categoryLabel = categoryGroup.querySelector('.idsTree-categoryLabel');
  assert.equal(categoryLabel.textContent, 'Projects');
  assert.equal(categoryLabel.getAttribute('aria-hidden'), 'true');
  assert.equal(categoryGroup.getAttribute('role'), 'group');
  assert.equal(categoryGroup.getAttribute('aria-labelledby'), categoryLabel.id);
  assert.equal(category.querySelectorAll('[role="tree"] :is(h1, h2, h3, h4, h5, h6, [role="heading"])').length, 0);
  assert.equal(treeitem(category, 'Design').getAttribute('aria-level'), '1', 'items under a category heading start the tree');
  assert.equal(treeitem(category, 'System').getAttribute('aria-level'), '2');
});

test('arrow keys, Home and End move focus between visible items and open or close branches', async () => {
  const f = fixture(), expansion = [];
  try {
    await f.render(h(Tree, { label: '프로젝트', items, defaultExpanded: ['projects'], onExpandedChange: values => expansion.push(values) }));
    await focus(treeitem(f.node, 'Projects'));
    await press('ArrowDown');
    assert.equal(focused(), 'Design');
    await press('ArrowDown');
    assert.equal(focused(), 'About', 'collapsed children are skipped');
    assert.deepEqual(tabStops(f.node), ['About'], 'the tab stop follows focus');
    await press('ArrowDown');
    assert.equal(focused(), 'Archived', 'disabled items stay reachable');
    await press('End');
    assert.equal(focused(), 'Locked');
    await press('ArrowRight');
    assert.equal(treeitem(f.node, 'Locked').getAttribute('aria-expanded'), 'false', 'a disabled branch does not open');
    await press('Home');
    assert.equal(focused(), 'Projects');
    await press('ArrowUp');
    assert.equal(focused(), 'Projects', 'focus stops at the first item');

    await press('ArrowDown');
    await press('ArrowRight');
    assert.equal(treeitem(f.node, 'Design').getAttribute('aria-expanded'), 'true');
    assert.equal(focused(), 'Design', 'opening keeps focus on the branch');
    assert.deepEqual(expansion.at(-1), ['projects', 'design']);
    await press('ArrowRight');
    assert.equal(focused(), 'System', 'a second ArrowRight enters the branch');
    await press('ArrowRight');
    assert.equal(focused(), 'System', 'ArrowRight on a leaf does nothing');
    await press('ArrowLeft');
    assert.equal(focused(), 'Design', 'ArrowLeft on a child returns to its parent');
    await press('ArrowLeft');
    assert.equal(treeitem(f.node, 'Design').getAttribute('aria-expanded'), 'false');
    assert.deepEqual(expansion.at(-1), ['projects']);
    await press('ArrowLeft');
    assert.equal(focused(), 'Projects');
    await press('ArrowLeft');
    assert.equal(treeitem(f.node, 'Projects').getAttribute('aria-expanded'), 'false');
    await press('ArrowLeft');
    assert.equal(focused(), 'Projects', 'a closed top-level branch keeps focus');
    await press('ArrowDown');
    assert.equal(focused(), 'Guide');

    const modified = await press('ArrowUp', { ctrlKey: true });
    assert.equal(modified.defaultPrevented, false, 'browser shortcuts with modifiers are left alone');
    assert.equal(focused(), 'Guide');
  } finally { await f.dispose(); }
});

test('Enter and Space activate items, links keep native Enter and disabled items stay inert', async () => {
  const f = fixture(), changes = [];
  try {
    await f.render(h(Tree, { label: '프로젝트', items, defaultExpanded: ['projects'], onValueChange: value => changes.push(value) }));
    await focus(treeitem(f.node, 'About'));
    const space = await press(' ');
    assert.equal(space.defaultPrevented, true, 'Space does not scroll the page');
    assert.deepEqual(changes, ['about']);
    assert.equal(treeitem(f.node, 'About').getAttribute('aria-current'), 'true');

    await focus(treeitem(f.node, 'Archived'));
    await press('Enter');
    await press(' ');
    assert.deepEqual(changes, ['about']);

    await focus(treeitem(f.node, 'Design'));
    await press('Enter');
    assert.equal(treeitem(f.node, 'Design').getAttribute('aria-expanded'), 'true');
    await press(' ');
    assert.equal(treeitem(f.node, 'Design').getAttribute('aria-expanded'), 'false');

    const guide = treeitem(f.node, 'Guide');
    let clicks = 0;
    guide.addEventListener('click', event => { clicks++; event.preventDefault(); });
    await focus(guide);
    const enter = await press('Enter');
    assert.equal(enter.defaultPrevented, false, 'the browser activates the link itself');
    assert.equal(clicks, 0);
    await press(' ');
    assert.equal(clicks, 1, 'Space activates the link through a click');
    assert.deepEqual(changes, ['about', 'guide']);
    assert.equal(guide.getAttribute('aria-current'), 'page');
  } finally { await f.dispose(); }
});

test('typeahead moves to the next visible item whose name starts with the typed text', async () => {
  const f = fixture();
  const names = [{ value: 'alpha', label: 'Alpha' }, { value: 'beta', label: 'Beta' }, { value: 'bravo', label: 'Bravo' }, { value: 'group', label: 'Box', children: [{ value: 'hidden', label: 'Bonus' }] }];
  try {
    await f.render(h(Tree, { label: '이름', items: names }));
    await focus(treeitem(f.node, 'Alpha'));
    await press('b');
    assert.equal(focused(), 'Beta');
    await new Promise(resolve => setTimeout(resolve, 550));
    await press('b');
    assert.equal(focused(), 'Bravo', 'the same character cycles through matches');
    await new Promise(resolve => setTimeout(resolve, 550));
    await press('B');
    assert.equal(focused(), 'Box', 'matching ignores case and skips collapsed children');
    await new Promise(resolve => setTimeout(resolve, 550));
    await press('b');
    await press('r');
    assert.equal(focused(), 'Bravo', 'quickly typed characters narrow the match');
    const miss = await press('z');
    assert.equal(miss.defaultPrevented, true);
    assert.equal(focused(), 'Bravo');
  } finally { await f.dispose(); }
});

test('* expands every sibling branch and a controlled tree only requests expansion', async () => {
  const f = fixture(), requests = [];
  const siblings = [
    { value: 'one', label: 'One', children: [{ value: 'one-a', label: 'One A' }] },
    { value: 'two', label: 'Two', children: [{ value: 'two-a', label: 'Two A' }] },
    { value: 'off', label: 'Off', disabled: true, children: [{ value: 'off-a', label: 'Off A' }] },
  ];
  try {
    await f.render(h(Tree, { label: '형제', items: siblings }));
    await focus(treeitem(f.node, 'One'));
    await press('*');
    assert.deepEqual([...f.node.querySelectorAll('.idsTree-summary')].map(item => item.getAttribute('aria-expanded')), ['true', 'true', 'false']);

    await f.render(h(Tree, { key: 'controlled', label: '제어', items: siblings, expanded: [], onExpandedChange: values => requests.push(values) }));
    await focus(treeitem(f.node, 'One'));
    await press('ArrowRight');
    assert.deepEqual(requests, [['one']]);
    assert.equal(treeitem(f.node, 'One').getAttribute('aria-expanded'), 'false', 'the parent decides');
    await press('ArrowDown');
    assert.equal(focused(), 'Two');
  } finally { await f.dispose(); }
});
