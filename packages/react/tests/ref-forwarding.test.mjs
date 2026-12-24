import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const ts = createRequire(import.meta.url)('typescript');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const UI = { ...await import('../dist/index.js'), ...await import('../dist/icons/dynamic.js') };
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
const button = label => h('button', { type: 'button' }, label);
// [name, props, selector of the element the ref must point to, DOM interface]
const cases = [
  ['Dialog', { open: false, onOpenChange: noop, 'aria-label': '대화상자', children: '내용' }, 'dialog', 'HTMLDialogElement'],
  ['Drawer', { open: false, onOpenChange: noop, 'aria-label': '서랍', children: '내용' }, 'dialog.idsDrawer-root', 'HTMLDialogElement'],
  ['Slider', { 'aria-label': '음량' }, 'input[type="range"]', 'HTMLInputElement'],
  ['FileUpload', { label: '첨부 파일' }, 'input[type="file"]', 'HTMLInputElement'],
  ['Segmented', { label: '보기', options: [{ value: 'a', label: '목록' }] }, '.idsSegmented-root', 'HTMLDivElement'],
  ['CheckboxGroup', { label: '알림 채널', children: h(UI.Checkbox, { label: '이메일', value: 'email' }) }, 'fieldset.idsSelectionGroup-root', 'HTMLFieldSetElement'],
  ['RadioGroup', { label: '점검 주기', children: h(UI.Radio, { label: '매일', value: 'daily' }) }, 'fieldset.idsSelectionGroup-root', 'HTMLFieldSetElement'],
  ['Tabs', { label: '탭', items: [{ value: 'a', label: '개요', content: '내용' }] }, '.idsTabs-root', 'HTMLDivElement'],
  ['Alert', { children: '알림' }, '.idsAlert-root', 'HTMLDivElement'],
  ['AlertTitle', { children: '제목' }, 'strong.idsAlert-title', 'HTMLElement'],
  ['AlertDescription', { children: '설명' }, 'p.idsAlert-description', 'HTMLParagraphElement'],
  ['Card', { children: '카드' }, 'article.idsCard-root', 'HTMLElement'],
  ['CardTitle', { children: '제목' }, 'h3.idsCard-title', 'HTMLHeadingElement'],
  ['CardDescription', { children: '설명' }, 'p.idsCard-description', 'HTMLParagraphElement'],
  ['CardLabel', { children: '라벨' }, 'span.idsCard-label', 'HTMLSpanElement'],
  ['CardFooter', { children: '푸터' }, 'div.idsCard-footer', 'HTMLDivElement'],
  ['Heading', { children: '제목' }, 'h2.idsHeading-root', 'HTMLHeadingElement'],
  ['Text', { children: '본문' }, 'span.idsText-root', 'HTMLSpanElement'],
  ['Text', { as: 'p', children: '문단' }, 'p.idsText-root', 'HTMLParagraphElement'],
  ['Caption', { children: '보조 설명' }, 'span.idsCaption-root', 'HTMLSpanElement'],
  ['Caption', { as: 'small', children: '고지' }, 'small.idsCaption-root', 'HTMLElement'],
  ['Badge', { children: 3 }, '.idsBadge-root', 'HTMLSpanElement'],
  ['BadgeAnchor', { children: '알림', badge: h(UI.Badge, { dot: true }) }, '.idsBadgeAnchor-root', 'HTMLSpanElement'],
  ['Badge', { count: 3, children: h('button', { type: 'button' }, '알림') }, '.idsBadge-anchor', 'HTMLSpanElement'],
  ['Chip', { children: '진행 중' }, 'span.idsChip-root', 'HTMLSpanElement'],
  ['Chip', { children: '필터', onClick() {} }, 'button.idsChip-root', 'HTMLButtonElement'],
  ['Chip', { children: '디자인', onClose() {} }, 'button.idsChip-remove', 'HTMLButtonElement'],
  ['ButtonLink', { href: '#a', children: '상세 보기' }, 'a.idsButton-root', 'HTMLAnchorElement'],
  ['ButtonLink', { render: h('a', { href: '#a' }, '상세 보기') }, 'a.idsButton-root', 'HTMLAnchorElement'],
  ['Link', { href: '#a', children: '정산 기준' }, 'a.idsLink-root', 'HTMLAnchorElement'],
  ['Link', { render: h('a', { href: '#a' }, '정산 기준') }, 'a.idsLink-root', 'HTMLAnchorElement'],
  ['Avatar', { children: 'AB' }, '.idsAvatar-root', 'HTMLSpanElement'],
  ['Icon', { name: 'x' }, '.idsIcon-root', 'SVGSVGElement'],
  ['Skeleton', {}, '.idsSkeleton-root', 'HTMLSpanElement'],
  ['Pagination', { page: 1, pageCount: 3, onPageChange: noop }, 'nav.idsPagination-root', 'HTMLElement'],
  ['Tooltip', { content: '도움말', children: button('도움') }, '.idsTooltip-root', 'HTMLSpanElement'],
  ['Popover', { trigger: button('열기'), children: '내용' }, '.idsPopover-root', 'HTMLDivElement'],
  ['DropdownMenu', { trigger: button('메뉴'), onSelect: noop, children: h(UI.DropdownMenuItem, { value: 'a' }, '편집') }, '.idsDropdownMenu-root', 'HTMLDivElement'],
  ['CodeBlock', { code: 'const a = 1;', language: 'ts' }, '.idsCodeBlock-root', 'HTMLDivElement'],
  ['Toast', { children: '저장했습니다.' }, '.idsToast-root', 'HTMLDivElement'],
  ['Stepper', { steps: ['입력', '확인'], currentStep: 0 }, 'ol.idsStepper-root', 'HTMLOListElement'],
  ['CircleProgress', { value: 40, label: '진행률' }, '.idsCircleProgress-root', 'HTMLDivElement'],
  ['SegmentedProgress', { value: 1, total: 3, label: '단계' }, '.idsSegmentedProgress-root', 'HTMLDivElement'],
  ['List', { children: h('li', null, '항목') }, 'ul.idsList-root', 'HTMLUListElement'],
  ['ListItem', { children: '항목' }, 'li.idsList-item', 'HTMLLIElement'],
  ['DescriptionList', {}, 'dl.idsDescriptionList-root', 'HTMLDListElement'],
  ['DescriptionListItem', { label: '이름' }, 'div.idsDescriptionList-item', 'HTMLDivElement'],
  ['SelectableList', { 'aria-label': '목록' }, '.idsSelectableList-root', 'HTMLDivElement'],
  ['DataGrid', { label: '사용자', rows: [], columns: [{ id: 'name', header: '이름', accessor: row => row.name }], getRowId: row => row.id }, '.idsDataGrid-root', 'HTMLDivElement'],
  ['DataGridCellEditor', { value: '홍길동', label: '이름', onCommit: noop, onCancel: noop }, '.idsDataGrid-editor input', 'HTMLInputElement'],
  ['Spinner', {}, 'span.idsSpinner-root', 'HTMLSpanElement'],
  ['RingSpinner', {}, 'span.idsSpinner-ring', 'HTMLSpanElement'],
  ['DualRingSpinner', {}, 'span.idsSpinner-dual', 'HTMLSpanElement'],
  ['DotsSpinner', {}, 'span.idsSpinner-dots', 'HTMLSpanElement'],
  ['BarsSpinner', {}, 'span.idsSpinner-bars', 'HTMLSpanElement'],
  ['Tree', { label: '메뉴', items: [{ value: 'a', label: '개요' }] }, 'div.idsTree-root', 'HTMLDivElement'],
  ['BarChart', { label: '접수', data: [{ id: 'a', n: 1 }], categoryKey: 'id', series: [{ key: 'n', label: '접수' }] }, 'div.idsBarChart-root', 'HTMLDivElement'],
  ['LineChart', { label: '접수', data: [{ id: 'a', n: 1 }], categoryKey: 'id', series: [{ key: 'n', label: '접수' }] }, 'div.idsLineChart-root', 'HTMLDivElement'],
  ['Sparkline', { label: '추이', data: [1, 2] }, 'span.idsSparkline-root', 'HTMLSpanElement'],
  ['ProportionBar', { label: '비중', items: [{ id: 'a', label: '메일', value: 1 }] }, 'div.idsProportionBar-root', 'HTMLDivElement'],
  ['PieChart', { label: '비중', items: [{ id: 'a', label: '메일', value: 1 }] }, 'div.idsPieChart-root', 'HTMLDivElement'],
  ['ChartMarker', { marker: 'circle' }, 'svg.idsChartMarker-root', 'SVGSVGElement'],
  ['Slides', { slides: ['첫 슬라이드', '둘째 슬라이드'] }, 'section.idsSlides-root', 'HTMLElement'],
  ['SlideTitle', { children: '제목' }, 'h3.idsSlides-title', 'HTMLHeadingElement'],
  ['SlideDescription', { children: '설명' }, 'p.idsSlides-description', 'HTMLParagraphElement'],
  ['DataState', { initialItems: ['사과'], load: async () => ['사과'], matches: () => true, renderItem: item => item, getKey: item => item }, 'section.idsDataState-root', 'HTMLElement'],
];

for (const [name, props, selector, type] of cases) {
  test(`${name} forwards its ref to the ${selector} element`, async () => {
    const f = fixture(), ref = React.createRef(), calls = [];
    try {
      await f.render(h(UI[name], { ...props, ref }));
      const element = f.container.querySelector(selector);
      assert.ok(element, `${selector} was not rendered`);
      // Compare identity without letting assert inspect DOM nodes or fibers.
      assert.ok(ref.current === element, `${name} ref points to ${ref.current?.tagName ?? 'nothing'}`);
      assert.ok(ref.current instanceof dom.window[type], `${name} ref is not an ${type}`);
      await f.render(h(UI[name], { ...props, ref: node => calls.push(node) }));
      assert.ok(calls.at(-1) === f.container.querySelector(selector), `${name} callback ref did not receive the element`);
    } finally { await f.dispose(); }
    assert.equal(ref.current, null);
  });
}

test('DropdownMenuItem, DropdownMenuLink and DropdownMenuDivider forward refs inside the menu', async () => {
  const f = fixture(), item = React.createRef(), link = React.createRef(), divider = React.createRef();
  try {
    await f.render(h(UI.DropdownMenu, { trigger: button('메뉴'), onSelect: noop },
      h(UI.DropdownMenuItem, { value: 'edit', ref: item }, '편집'),
      h(UI.DropdownMenuLink, { href: '#history', ref: link }, '변경 이력'),
      h(UI.DropdownMenuDivider, { ref: divider }),
    ));
    assert.ok(item.current === f.container.querySelector('[role="menuitem"]'));
    assert.ok(link.current === f.container.querySelector('a[role="menuitem"]'));
    assert.ok(divider.current === f.container.querySelector('.idsDropdownMenu-divider'));
  } finally { await f.dispose(); }
});

test('forwardRef render functions stay named for React DevTools', () => {
  // The bundler may suffix the inner name (Button2) to avoid shadowing the export.
  for (const name of [...cases.map(([name]) => name), 'DropdownMenuItem', 'DropdownMenuLink', 'DropdownMenuDivider']) {
    assert.match(UI[name].render?.name ?? '', new RegExp(`^${name}\\d*$`), `${name} render name`);
  }
});

test('ref types follow the element each component forwards to', () => {
  const program = ts.createProgram([fileURLToPath(new URL('./ref-forwarding.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
