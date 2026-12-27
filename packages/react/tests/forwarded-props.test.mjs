import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'PointerEvent', 'FocusEvent', 'MutationObserver', 'getComputedStyle']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const ui = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const options = [{ value: 'a', label: '가' }, { value: 'b', label: '나' }];
const button = h(ui.Button, null, '열기');
const items = [{ value: 'a', label: '가', content: '내용' }, { value: 'b', label: '나', content: '내용' }];
const field = { label: '항목' };

/*
 * Every component forwards id and data-* to the element its ref points to.
 * [name, props, children, { id: suffix of a derived id, focus: reports focus for the whole component }]
 */
const cases = [
  ['TextField', field], ['TextArea', field], ['FileUpload', field],
  ['Checkbox', field], ['Radio', field], ['Switch', field], ['Slider', field],
  ['Pagination', { page: 1, pageCount: 3, onPageChange() {} }],
  ['Stepper', { steps: ['가', '나'], currentStep: 0 }],
  ['NumberField', field, null, { focus: true }],
  ['DatePicker', field, null, { focus: true }],
  ['DateRangePicker', field, null, { id: '-start', focus: true }],
  ['TimePicker', field, null, { focus: true }],
  ['DateTimePicker', field, null, { focus: true }],
  ['DateTimeRangePicker', field, null, { id: '-start', focus: true }],
  ['Select', { ...field, options }, null, { focus: true }],
  ['SearchSelect', { ...field, options }, null, { focus: true }],
  ['MultiSelect', { ...field, options }, null, { focus: true }],
  ['TreeSelect', { ...field, items: options }, null, { focus: true }],
  ['CheckboxGroup', field, [h(ui.Checkbox, { key: 'a', label: '가', value: 'a' }), h(ui.Checkbox, { key: 'b', label: '나', value: 'b' })], { focus: true }],
  ['RadioGroup', field, [h(ui.Radio, { key: 'a', label: '가', value: 'a' }), h(ui.Radio, { key: 'b', label: '나', value: 'b' })], { focus: true }],
  ['Segmented', { ...field, options, defaultValue: 'a' }, null, { focus: true }],
  ['FilterBar', {}, h(ui.TextField, field), { focus: true }],
  ['Tabs', { label: '탭', items, defaultValue: 'a' }, null, { focus: true }],
  ['Tree', { label: '트리', items: options }, null, { focus: true }],
  ['DataGrid', { label: '표', rows: [{ id: '1', a: '가' }], columns: [{ id: 'a', header: '이름', accessor: row => row.a }], getRowId: row => row.id }, null, { focus: true }],
  ['DataGridCellEditor', { value: '가', label: '이름', onCommit() {}, onCancel() {} }],
  ['CodeBlock', { code: 'a', language: 'ts', copy: true }, null, { focus: true }],
  ['Slides', { label: '슬라이드', slides: ['가', '나'] }, null, { focus: true }],
  ['DataState', { load: async () => [], matches: () => true, renderItem: () => null, getKey: () => 'a' }, null, { focus: true }],
  ['CommandPalette', { label: '명령', items: [{ id: 'a', label: '가' }], onSelect() {} }, null, { focus: true }],
  ['Splitter', { label: '너비', start: '왼쪽', end: '오른쪽' }, null, { focus: true }],
  ['KanbanBoard', { label: '작업', columns: [{ id: 'a', title: '할 일' }], cards: [{ id: '1', title: '점검', columnId: 'a' }] }],
  ['GanttChart', { label: '일정', tasks: [{ id: 'a', name: '설계', start: '2027-01-04', end: '2027-01-08' }] }, null, { focus: true }],
  ['TransferList', { ...field, items: options }, null, { focus: true }],
  ['RichTextEditor', field, null, { focus: true }],
  ['Popover', { trigger: button, label: '팝오버' }, '내용', {}],
  ['DropdownMenu', { trigger: button, label: '메뉴' }, h(ui.DropdownMenuItem, { value: 'a' }, '가'), {}],
  ['Tooltip', { content: '설명' }, button, {}],
  ['DropdownMenuItem', { value: 'a' }, '가', {}],
  ['DropdownMenuLink', { href: '#a' }, '가', {}],
  ['ButtonLink', { href: '#a' }, '가', {}],
  ['Link', { href: '#a' }, '가', {}],
];

for (const [name, props, children, { id = '', focus = false } = {}] of cases) {
  test(`${name} forwards id and data attributes to its ref element${focus ? ' and reports focus once' : ''}`, async () => {
    const node = document.createElement('div');
    document.body.append(node);
    const root = createRoot(node), ref = React.createRef(), events = [];
    try {
      await act(async () => root.render(h('div', null,
        h('button', { id: 'before' }),
        h(ui[name], {
          ...props, ref, id: 'target', 'data-testid': 'target', 'data-size': 'custom',
          ...(focus && { onFocus: () => events.push('focus'), onBlur: () => events.push('blur') }),
        }, children),
        h('button', { id: 'after' }))));
      assert.ok(ref.current, 'ref');
      assert.equal(ref.current.id, `target${id}`);
      assert.equal(ref.current.getAttribute('data-testid'), 'target');
      assert.equal(document.querySelectorAll('[data-testid="target"]').length, 1);
      if (!focus) return;
      const inside = [...node.querySelectorAll('button, input, a[href], [tabindex]')]
        .filter(element => !['before', 'after'].includes(element.id) && !element.disabled && !element.closest('[hidden]'));
      assert.ok(inside.length, 'focusable');
      await act(async () => document.getElementById('before').focus());
      for (const element of inside) await act(async () => element.focus());
      assert.deepEqual(events, ['focus'], 'moving inside does not leave');
      await act(async () => document.getElementById('after').focus());
      assert.deepEqual(events, ['focus', 'blur']);
    } finally {
      await act(async () => root.unmount());
      node.remove();
    }
  });
}
