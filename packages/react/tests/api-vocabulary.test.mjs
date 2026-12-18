import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const {
  Avatar, Badge, Card, Chip, Dialog, DialogTitle, Drawer, DrawerTitle, DropdownMenu, DropdownMenuItem, IconButton,
  Pagination, Popover, Skeleton, Table, Tabs, Toast, Tooltip, Tree,
} = await import('../dist/index.js');
const { act, createElement: h } = React;
const dialogPrototype = dom.window.HTMLDialogElement.prototype;
dialogPrototype.showModal ??= function () { this.setAttribute('open', ''); };
dialogPrototype.close ??= function () { this.removeAttribute('open'); };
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

test('shape uses one vocabulary and each component keeps its former default look', async () => {
  const f = fixture();
  const root = () => f.container.firstElementChild;
  // [component, props, shape, class added by that shape, default shape]
  const cases = [
    [Avatar, {}, 'square', 'idsAvatar-square', 'square'],
    [Avatar, {}, 'circle', 'idsAvatar-circle', 'square'],
    [Badge, {}, 'rounded', null, 'rounded'],
    [Badge, {}, 'pill', 'idsBadge-pill', 'rounded'],
    [Chip, {}, 'rounded', null, 'rounded'],
    [Chip, {}, 'pill', 'idsChip-pill', 'rounded'],
    [Skeleton, {}, 'square', 'idsSkeleton-square', 'square'],
    [Skeleton, {}, 'rounded', 'idsSkeleton-rounded', 'square'],
    [Skeleton, {}, 'circle', 'idsSkeleton-circle', 'square'],
    [Card, {}, 'square', null, 'square'],
    [Card, {}, 'rounded', 'idsCard-rounded', 'square'],
  ];
  try {
    for (const [Component, props, shape, className, fallback] of cases) {
      const name = `${Component.displayName ?? Component.render?.name} ${shape}`;
      await f.render(h(Component, { ...props, shape }, 'A'));
      const element = root();
      assert.equal(element.hasAttribute('shape'), false, name);
      const shapeClasses = [...element.classList].filter(item => /-(square|rounded|pill|circle)$/.test(item));
      assert.deepEqual(shapeClasses, className ? [className] : [], name);
      const explicit = element.className;
      await f.render(h(Component, props, 'A'));
      if (shape === fallback) assert.equal(root().className, explicit, `${name} is the default`);
      else assert.notEqual(root().className, explicit, `${name} is not the default`);
    }
    // A dot badge has no text to round, so it ignores shape.
    await f.render(h(Badge, { dot: true, shape: 'pill' }));
    assert.equal(root().className, 'idsBadge-root idsBadge-neutral idsBadge-dot');
    // A closable chip keeps the pill class on its wrapper.
    await f.render(h(Chip, { shape: 'pill', closable: true }, '필터'));
    assert.ok(f.container.querySelector('.idsChip-closable').classList.contains('idsChip-pill'));
  } finally { await f.dispose(); }
});

test('Tooltip and IconButton expose placement on the wrapper and default to top', async () => {
  const f = fixture();
  const wrapper = () => f.container.querySelector('.idsTooltip-root');
  try {
    await f.render(h(Tooltip, { content: '설명' }, h('button', { type: 'button' }, '정보')));
    assert.equal(wrapper().dataset.placement, 'top');
    assert.equal(wrapper().hasAttribute('data-position'), false);
    for (const placement of ['top', 'bottom', 'left', 'right']) {
      await f.render(h(Tooltip, { content: '설명', placement }, h('button', { type: 'button' }, '정보')));
      assert.equal(wrapper().dataset.placement, placement);
      await f.render(h(IconButton, { label: '설정', tooltip: '설정', tooltipPlacement: placement }, 'i'));
      assert.equal(wrapper().dataset.placement, placement);
      assert.equal(f.container.querySelector('button').hasAttribute('tooltipplacement'), false);
    }
  } finally { await f.dispose(); }
});

test('size takes sm, md or lg on Table, DropdownMenu, Tabs, Tree and Pagination and defaults to md', async () => {
  const f = fixture();
  const query = selector => [...f.container.querySelectorAll(selector)];
  const tabs = [{ value: 'a', label: 'A', content: 'a' }, { value: 'b', label: 'B', content: 'b' }];
  try {
    for (const size of [undefined, 'sm', 'md', 'lg']) {
      const expected = size ?? 'md';
      await f.render(h(Table, { size }, h('tbody')));
      const table = f.container.querySelector('table');
      assert.equal(table.className, `idsTable-root idsTable-${expected}`);
      // Cell badges keep their own size, so the table does not set data-size.
      assert.equal(table.dataset.density, expected);
      assert.equal(table.hasAttribute('data-size'), false);
      assert.equal(table.hasAttribute('size'), false);

      await f.render(h(DropdownMenu, { trigger: h('button', { type: 'button' }, '열기'), size, onSelect() {} },
        h(DropdownMenuItem, { value: 'edit' }, '편집')));
      assert.deepEqual(query('[role=menuitem]').map(item => item.dataset.size), [expected]);

      await f.render(h(Tabs, { label: '설정', items: tabs, size }));
      assert.deepEqual(query('[role=tab]').map(tab => tab.dataset.size), [expected, expected]);

      await f.render(h(Tree, { label: '메뉴', items: [{ value: 'home', label: '홈' }], size }));
      assert.equal(f.container.querySelector('[role=tree]').dataset.size, expected);

      await f.render(h(Pagination, { page: 2, pageCount: 3, onPageChange() {}, size }));
      const buttons = query('nav button');
      assert.equal(buttons.length, 5);
      for (const button of buttons) assert.equal(button.dataset.size, expected);
      assert.equal(f.container.querySelector('nav').hasAttribute('size'), false);
    }
  } finally { await f.dispose(); }
});

test('closable components name the close button with closeLabel and report it through onClose', async () => {
  const f = fixture();
  const calls = [];
  const closeButton = name => [...f.container.querySelectorAll('button')].find(button => button.getAttribute('aria-label') === name);
  try {
    await f.render(h(Chip, { closable: true, closeLabel: '디자인 필터 제거', onClose: event => calls.push(['chip', event.currentTarget.tagName]) }, '디자인'));
    const chip = f.container.querySelector('.idsChip-closable');
    for (const name of ['closelabel', 'onclose']) assert.equal(chip.querySelector('button').hasAttribute(name), false);
    await act(async () => closeButton('디자인 필터 제거').click());

    await f.render(h(Tabs, { label: '문서', onClose: value => calls.push(['tabs', value]), items: [
      { value: 'intro', label: '소개', content: '소개', closable: true, closeLabel: '소개 탭 닫기' },
      { value: 'guide', label: '안내', content: '안내' },
    ] }));
    await act(async () => closeButton('소개 탭 닫기').click());
    // Without onClose a closable tab has no close button.
    await f.render(h(Tabs, { label: '문서', items: [{ value: 'intro', label: '소개', content: '소개', closable: true, closeLabel: '소개 탭 닫기' }] }));
    assert.equal(closeButton('소개 탭 닫기'), undefined);

    await f.render(h(Toast, { closeLabel: '저장 알림 닫기', onClose: () => calls.push(['toast']) }, '저장했습니다.'));
    await act(async () => closeButton('저장 알림 닫기').click());
    assert.equal(f.container.querySelector('.idsToast-root').hasAttribute('closelabel'), false);
    // Without onClose a toast has no close button.
    await f.render(h(Toast, { closeLabel: '저장 알림 닫기' }, '저장했습니다.'));
    assert.equal(closeButton('저장 알림 닫기'), undefined);

    assert.deepEqual(calls, [['chip', 'BUTTON'], ['tabs', 'intro'], ['toast']]);
  } finally { await f.dispose(); }
});

test('overlays take open, defaultOpen and onOpenChange and report only real changes', async () => {
  const f = fixture();
  const changes = [];
  const record = name => next => changes.push([name, next]);
  const escape = target => act(async () => target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
  const mouse = (target, type) => act(async () => target.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body })));
  const blur = target => act(async () => target.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body })));
  const take = () => changes.splice(0);
  try {
    // Dialog and Drawer keep their own state when open is left out, so onOpenChange is optional.
    await f.render(h(Dialog, { key: 'dialog', defaultOpen: true, onOpenChange: record('dialog') }, h(DialogTitle, null, '설정')));
    const dialog = () => f.container.querySelector('dialog');
    assert.equal(dialog().open, true);
    await escape(dialog());
    assert.equal(dialog().open, false);
    assert.deepEqual(take(), [['dialog', false]]);
    await f.render(h(Drawer, { key: 'drawer', defaultOpen: true }, h(DrawerTitle, null, '필터')));
    await escape(dialog());
    assert.equal(dialog().open, false);
    // A controlled dialog only reports the request and stays as given.
    await f.render(h(Dialog, { key: 'controlled', open: true, onOpenChange: record('dialog') }, h(DialogTitle, null, '설정')));
    await escape(dialog());
    assert.equal(dialog().open, true);
    assert.deepEqual(take(), [['dialog', false]]);

    const menu = props => h(DropdownMenu, { trigger: h('button', { type: 'button' }, '작업'), onSelect: () => {}, onOpenChange: record('menu'), ...props },
      h(DropdownMenuItem, { value: 'copy' }, '복사'));
    const popup = () => f.container.querySelector('[role="menu"]');
    await f.render(menu({ key: 'default-open', defaultOpen: true }));
    assert.equal(popup().hidden, false);
    await act(async () => popup().querySelector('[role="menuitem"]').click());
    assert.equal(popup().hidden, true);
    assert.deepEqual(take(), [['menu', false]]);
    // Leaving a closed menu reports nothing.
    await blur(f.container.querySelector('[aria-haspopup="menu"]'));
    assert.deepEqual(take(), []);
    await act(async () => f.container.querySelector('[aria-haspopup="menu"]').click());
    assert.deepEqual(take(), [['menu', true]]);
    await f.render(menu({ key: 'controlled', open: true }));
    await act(async () => popup().querySelector('[role="menuitem"]').click());
    assert.equal(popup().hidden, false);
    assert.deepEqual(take(), [['menu', false]]);

    const tooltip = props => h(Tooltip, { content: '도움말', onOpenChange: record('tooltip'), ...props }, h('button', { type: 'button' }, '정보'));
    const wrapper = () => f.container.querySelector('.idsTooltip-root');
    const shown = () => wrapper().classList.contains('idsTooltip-open');
    await f.render(tooltip({ key: 'default-open', defaultOpen: true }));
    assert.equal(shown(), true);
    await escape(wrapper());
    assert.equal(shown(), false);
    await mouse(wrapper().firstElementChild, 'mouseout');
    await mouse(wrapper().firstElementChild, 'mouseover');
    assert.equal(shown(), true);
    assert.deepEqual(take(), [['tooltip', false], ['tooltip', true]]);
    await f.render(tooltip({ key: 'controlled-open', open: true }));
    assert.equal(shown(), true);
    await escape(wrapper());
    assert.equal(shown(), true);
    await f.render(tooltip({ key: 'controlled-closed', open: false }));
    await mouse(wrapper().firstElementChild, 'mouseover');
    assert.equal(shown(), false);
    assert.deepEqual(take(), [['tooltip', false], ['tooltip', true]]);

    await f.render(h(Popover, { key: 'popover', trigger: h('button', { type: 'button' }, '설정'), defaultOpen: true, onOpenChange: record('popover') }, '내용'));
    assert.equal(f.container.querySelector('[role="dialog"]').hidden, false);
    await escape(f.container.querySelector('[aria-haspopup="dialog"]'));
    assert.equal(f.container.querySelector('[role="dialog"]').hidden, true);
    assert.deepEqual(take(), [['popover', false]]);
  } finally { await f.dispose(); }
});

test('public prop types accept the unified vocabulary and reject the former names', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./api-vocabulary.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
