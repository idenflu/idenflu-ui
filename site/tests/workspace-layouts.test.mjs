import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { format } from 'node:util';
import { publicAliases, requirePackage, siteRoot } from '../scripts/runtime.mjs';
const { build } = requirePackage('esbuild');
const { JSDOM } = requirePackage('jsdom');

// Mounts the real Layout samples: which menu is current, what Back restores and where focus goes.
// Widths, themes and the Drawer need a browser and are covered by layout-navigation.spec.cjs.
const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'http://localhost/index.html', pretendToBeVisual:true, runScripts:'outside-only'});
const { window } = dom;
for (const name of ['window', 'document', 'navigator', 'location', 'history', 'sessionStorage', 'HTMLElement', 'HTMLInputElement', 'HTMLDialogElement', 'Element', 'Node', 'Event', 'KeyboardEvent', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame'])
  Object.defineProperty(globalThis, name, {configurable:true, value:typeof window[name] === 'function' && /^[a-z]/.test(name) ? window[name].bind(window) : window[name]});
window.matchMedia = () => ({matches:false, addEventListener() {}, removeEventListener() {}});
window.HTMLDialogElement.prototype.showModal = window.HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };
window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
window.Element.prototype.scrollIntoView = window.Element.prototype.scrollTo = window.Element.prototype.scrollBy = () => {};
// index.html loads these before the app; the samples read the theme and screen settings from them.
for (const name of ['theme.js', 'preferences.js']) window.eval(await readFile(new URL(`../${name}`, import.meta.url), 'utf8'));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The sample waits 1–3 seconds for a query; the shortest wait keeps the test quick.
Math.random = () => 0;

// React stays outside the bundle: its act() needs Node's require, or it leaves a MessageChannel open and the run never ends.
const bundled = await build({
  stdin:{contents:`
    export { WorkspaceLayoutSample } from './layout-samples';
    export { workspaceLayouts, isWorkspaceLayout } from './layout-variants';`, resolveDir:siteRoot, loader:'ts'},
  bundle:true, write:false, format:'cjs', platform:'browser', target:'es2022', jsx:'automatic', logLevel:'silent',
  alias:publicAliases, external:['react', 'react/*', 'react-dom', 'react-dom/*'],
});
const sampleModule = {exports:{}};
new Function('module', 'exports', 'require', bundled.outputFiles[0].text)(sampleModule, sampleModule.exports, requirePackage);
const { WorkspaceLayoutSample, workspaceLayouts, isWorkspaceLayout } = sampleModule.exports;
const { act, createElement } = requirePackage('react');
const { createRoot } = requirePackage('react-dom/client');
after(() => window.close());

// An update outside act() or any other React warning fails the test that caused it.
const reportError = console.error;
let warnings = [];
console.error = (...args) => { warnings.push(format(...args)); reportError(...args); };
beforeEach(() => { sessionStorage.clear(); warnings = []; });

const newLayouts = workspaceLayouts.map(item => item.value).filter(value => value !== 'sidebar');
const wait = ms => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });

async function open(layout, hash = '') {
  history.pushState(null, '', `/index.html?layout=${layout}${hash}`);
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(createElement(WorkspaceLayoutSample, {layout})));
  const panel = () => node.querySelector('.layout-workspace-tabs > .idsTabs-panel:not([hidden])');
  const byText = (selector, text, scope = node) => {
    const found = [...scope.querySelectorAll(selector)].find(item => item.textContent.trim() === text);
    assert.ok(found, `${selector} "${text}"`);
    return found;
  };
  const press = element => act(async () => { element.focus(); element.click(); });
  const key = (name, target = document.activeElement) => act(async () => { target.dispatchEvent(new window.KeyboardEvent('keydown', {key:name, bubbles:true, cancelable:true})); });
  return {
    node, panel, byText, press, key,
    blur:() => act(async () => document.activeElement.blur()),
    title:() => panel().querySelector('h1').textContent,
    rows:() => panel().querySelectorAll('.layout-project-link').length,
    keyword:() => panel().querySelector('.layout-project-keyword input'),
    tabsSwitch:() => node.querySelector('.layout-topbar-tools .layout-work-tabs-switch input'),
    async search(value) {
      const input = panel().querySelector('.layout-project-keyword input');
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value);
        input.dispatchEvent(new window.Event('input', {bubbles:true}));
      });
      await press(byText('button', '검색', panel()));
      await wait(1100);
    },
    async travel(delta) { await act(async () => { history.go(delta); await new Promise(resolve => setTimeout(resolve, 60)); }); },
    /** Opens a page through the layout's own menu. */
    async choose(category, page) {
      if (layout === 'full-menu') await press(byText('nav button', '전체 메뉴'));
      else if (layout === 'top-side') await press(byText('.layout-top-menu-item', category));
      else await press(byText('.layout-top-menu-item, .layout-rail-item', category));
      if (page) await press(byText('.layout-nav-link', page));
    },
    /** The page the open menu marks as current. */
    async currentPage(category) {
      if (layout === 'top-side') return node.querySelector('.layout-side-menu [aria-current="page"]')?.textContent;
      const trigger = layout === 'full-menu' ? byText('nav button', '전체 메뉴') : byText('.layout-top-menu-item, .layout-rail-item', category);
      await press(trigger);
      const current = node.querySelector('.layout-nav-panel [aria-current="page"]')?.textContent;
      await key('Escape');
      return current;
    },
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
  };
}
async function within(layout, hash, run) {
  const sample = await open(layout, hash);
  try { await run(sample); } finally { await sample.dispose(); }
  assert.deepEqual(warnings, []);
}

test('only the documented layout values open a sample', () => {
  assert.deepEqual(workspaceLayouts.map(item => item.value), ['sidebar', 'top-menu', 'top-side', 'icon-rail', 'full-menu']);
  for (const value of ['', 'sidebarddd', null, 'toString']) assert.equal(isWorkspaceLayout(value), false, String(value));
});

test('the sidebar sample keeps its tabs, its detail dialog and no work tab switch', () => within('sidebar', '', async sample => {
  assert.equal(sample.node.querySelector('.layout-sample-app').dataset.workTabs, 'on');
  assert.equal(sample.node.querySelectorAll('.layout-work-tabs-switch').length, 0);
  assert.ok(sample.node.querySelector('.layout-workspace-sidebar [role="tree"]'));
  assert.equal(sample.title(), '전체 프로젝트');
  assert.equal(location.hash, '');
  await sample.press(sample.panel().querySelector('.layout-project-link'));
  assert.ok(document.querySelector('.layout-project-detail-dialog[open]'));
  assert.equal(sample.title(), '전체 프로젝트');
}));

for (const [layout, menu] of [['sidebar', '.layout-workspace-sidebar [role="treeitem"]'], ['top-side', '.layout-nav-link']])
  test(`${layout}: closing the active tab moves focus on from the menu but from no other control`, () => within(layout, '', async sample => {
    if (layout !== 'sidebar') await sample.press(sample.tabsSwitch());
    const openReviews = () => sample.press(sample.byText(menu, '검토 요청'));
    const selected = () => sample.node.querySelector('.layout-workspace-tabs > .idsTabs-list [aria-selected="true"]');
    const close = () => act(async () => sample.node.querySelector('[aria-label="검토 요청 탭 닫기"]').click());
    await openReviews();
    assert.equal(document.activeElement.textContent, '검토 요청');
    // The × button keeps focus where it was, as a real press does.
    await close();
    assert.equal(selected().textContent, '전체 프로젝트');
    assert.equal(document.activeElement, selected());
    // On a narrow screen the Drawer has returned focus to its button.
    await openReviews();
    await act(async () => sample.node.querySelector('.layout-mobile-menu').focus());
    await close();
    assert.equal(document.activeElement, selected());
    // Another control in use keeps focus.
    await openReviews();
    const search = sample.node.querySelector('.layout-quick-search');
    await act(async () => search.focus());
    await close();
    assert.equal(document.activeElement, search);
    // Closing a tab in the background leaves the menu alone.
    await openReviews();
    await sample.press(sample.byText(menu, '전체 프로젝트'));
    const item = document.activeElement;
    await close();
    assert.equal(selected().textContent, '전체 프로젝트');
    assert.equal(document.activeElement, item);
  }));

for (const layout of newLayouts) {
  const project = layout === 'top-menu' || layout === 'top-side' || layout === 'icon-rail' ? '프로젝트' : undefined;
  const equipment = layout === 'icon-rail' ? '설비' : '설비 관리';

  test(`${layout}: starts without work tabs and the menu moves the page, the address and the current mark together`, () => within(layout, '', async sample => {
    assert.equal(sample.node.querySelector('.layout-sample-app').dataset.workTabs, 'off');
    assert.equal(sample.tabsSwitch().checked, false);
    assert.equal(sample.node.querySelector('.layout-tabs-toolbar'), null);
    assert.equal(sample.title(), '전체 프로젝트');
    await sample.choose(equipment, '점검 일정');
    assert.equal(sample.title(), '점검 일정');
    assert.equal(location.hash, '#/equipment/inspections');
    assert.equal(await sample.currentPage(equipment), '점검 일정');
    assert.equal(sample.node.querySelectorAll('.layout-nav-panel').length, 0, 'choosing a page closes the menu');
  }));

  test(`${layout}: a detail opened from a searched list returns to that list by button, Back and Forward`, () => within(layout, '', async sample => {
    await sample.choose(project, '검토 요청');
    const all = sample.rows();
    await sample.search('모바일');
    const found = sample.rows();
    assert.ok(found > 0 && found < all, `${found} of ${all}`);
    const row = sample.panel().querySelector('.layout-project-link');
    const name = row.querySelector('.layout-project-link-title').textContent;
    const assertList = async how => {
      assert.equal(sample.title(), '검토 요청', how);
      assert.equal(location.hash, '#/projects/reviews', how);
      assert.equal(sample.keyword().value, '모바일', how);
      assert.equal(sample.rows(), found, how);
      assert.equal(document.activeElement, row, `${how}: focus returns to the project`);
      assert.equal(await sample.currentPage(project), '검토 요청', how);
    };
    await sample.press(row);
    assert.equal(document.querySelector('.layout-project-detail-dialog[open]'), null);
    assert.equal(sample.title(), name);
    assert.equal(document.activeElement, sample.panel(), 'focus moves to the detail');
    assert.equal(await sample.currentPage(project), '검토 요청', 'the detail belongs to the list it came from');
    await sample.blur();
    await sample.travel(-1);
    await assertList('Back');
    await sample.blur();
    await sample.travel(1);
    assert.equal(sample.title(), name, 'Forward');
    assert.equal(await sample.currentPage(project), '검토 요청', 'Forward keeps the original list current');
    await sample.press(sample.byText('button', '프로젝트 목록', sample.panel()));
    await assertList('list button');
  }));

  test(`${layout}: switching work tabs on and off keeps the active page and its search`, () => within(layout, '', async sample => {
    await sample.choose(project, '검토 요청');
    await sample.search('모바일');
    const found = sample.rows(), input = sample.keyword();
    await sample.press(sample.tabsSwitch());
    assert.equal(sample.node.querySelector('.layout-sample-app').dataset.workTabs, 'on');
    assert.equal(sample.title(), '검토 요청');
    assert.equal(sample.keyword(), input, 'the same mounted page stays');
    assert.equal(sample.rows(), found);
    assert.deepEqual([...sample.node.querySelectorAll('.layout-workspace-tabs > .idsTabs-list [role="tab"]')].map(tab => tab.textContent), ['대시보드 (고정)', '전체 프로젝트', '검토 요청']);
    await sample.press(sample.byText('[role="tab"]', '전체 프로젝트'));
    assert.equal(sample.title(), '전체 프로젝트');
    await sample.press(sample.byText('[role="tab"]', '검토 요청'));
    await sample.press(sample.tabsSwitch());
    assert.equal(sample.node.querySelector('.layout-sample-app').dataset.workTabs, 'off');
    assert.equal(sample.title(), '검토 요청');
    assert.equal(sample.keyword().value, '모바일');
    assert.equal(sample.rows(), found);
  }));

  if (layout !== 'top-side') test(`${layout}: the menu opens, moves and closes from the keyboard`, () => within(layout, '#/projects/reviews', async sample => {
    const trigger = layout === 'full-menu' ? sample.byText('nav button', '전체 메뉴') : sample.byText('nav button', project);
    await act(async () => trigger.focus());
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    await sample.key('ArrowDown');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(document.activeElement.textContent, '검토 요청', 'entering starts at the current page');
    await sample.key('ArrowDown');
    assert.equal(document.activeElement.textContent, '완료된 프로젝트');
    await sample.key('Escape');
    assert.equal(document.activeElement, trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(sample.title(), '검토 요청', 'closing does not move the page');
    await sample.key('ArrowDown');
    await sample.key('ArrowUp');
    await act(async () => document.activeElement.click());
    assert.equal(sample.title(), '진행 중 프로젝트');
    assert.equal(document.activeElement, trigger);
    await sample.press(trigger);
    await act(async () => sample.node.querySelector('.layout-quick-search').focus());
    assert.equal(trigger.getAttribute('aria-expanded'), 'false', 'leaving the menu closes it');
  }));
}

test('each layout keeps its own screens and a reload keeps the detail with its list', async () => {
  await within('top-menu', '', async sample => {
    await sample.choose('프로젝트', '검토 요청');
    await sample.press(sample.panel().querySelector('.layout-project-link'));
  });
  const detail = location.hash;
  // The plain address reopens the last screen of this browser tab; an address with a screen always wins.
  for (const hash of [detail, '']) await within('top-menu', hash, async sample => {
    assert.equal(location.hash, detail);
    assert.equal(await sample.currentPage('프로젝트'), '검토 요청');
  });
  await within('top-menu', '#/projects', async sample => {
    assert.equal(sample.title(), '전체 프로젝트');
    assert.equal(await sample.currentPage('프로젝트'), '전체 프로젝트');
  });
  await within('sidebar', '', async sample => {
    assert.equal(sample.title(), '전체 프로젝트');
    assert.equal(sample.node.querySelectorAll('.layout-workspace-tabs > .idsTabs-list [role="tab"]').length, 2);
  });
});
