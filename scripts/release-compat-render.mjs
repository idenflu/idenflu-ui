// Each build gets its own module cache, React instance and DOM. Only app markers
// and documented state attributes cross the process boundary.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const { entry, components } = JSON.parse(readFileSync(0, 'utf8'));
const require = createRequire(new URL('../packages/react/package.json', import.meta.url));
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><style>[popover]{display:block}</style><body></body>', {
  url: 'http://localhost/', pretendToBeVisual: true,
});
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement',
  'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'CustomEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
// Supply a visible anchor for pickers and an overflowing tab list for scroll buttons.
HTMLElement.prototype.getBoundingClientRect = () => ({ top: 100, bottom: 138, left: 100, right: 740, width: 640, height: 38 });
Object.defineProperties(HTMLElement.prototype, {
  clientWidth: { get() { return 640; } },
  offsetWidth: { get() { return this.getAttribute('role') === 'group' ? 640 : 0; } },
  scrollWidth: { get() { return this.getAttribute('role') === 'tablist' ? 1280 : 640; } },
});
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { act, createElement: h } = require('react');
const { createRoot } = require('react-dom/client');
const ui = await import(pathToFileURL(entry).href);

const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }];
const field = { label: '입력', helperText: '도움말', error: '오류' };
const chart = { label: '통계', legend: 'bottom', data: [{ id: 'a', n: 1 }], categoryKey: 'id', series: [{ key: 'n', label: '수량' }] };
const selectableChart = { ...chart, rangeSelection: true, data: [...chart.data, { id: 'b', n: 2 }] };
const shares = { label: '비율', legend: 'bottom', items: [{ id: 'a', label: 'A', value: 1 }] };
const choice = { label: '선택', description: '설명' };
const toggle = { children: '선택', 'aria-pressed': true };
const now = new Date();
const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
const samples = {
  Button: { ...toggle, loading: true }, Chip: toggle,
  SplitButton: { children: '저장', menu: h(ui.DropdownMenuItem, { value: 'copy' }, '복사') },
  ColorPicker: { ...field, defaultValue: '#123456' },
  Table: { interactive: true }, TableRow: { 'data-selected': true },
  Tooltip: { id: 'probe-wrapper', open: true, content: '설명', children: h('button', null, '정보') },
  DataGrid: {
    label: '검사 제목', rows: ['a', 'b'], getRowId: row => row, selectable: true, defaultSelectedRowIds: ['a'],
    toolbarActions: '검사 작업', selectionActions: '검사 승인', searchable: true,
    columns: [
      { id: 'id', header: '번호', accessor: row => row, pinned: 'start', sortable: true, width: 610 },
      { id: 'name', header: '이름', accessor: row => row },
    ],
  },
  Tabs: { label: '작업', items: options.map(item => ({ ...item, content: item.label, closable: true })), onClose() {} },
  Timeline: { items: [{
    id: 'a', title: '검토', time: '14시', dateTime: '14:00', actor: '개발팀',
    description: '요청 확인', action: h('button', null, '상세'),
  }] },
  TreeGrid: {
    label: '조직', rows: ['team'], getRowId: row => row, defaultExpanded: ['team'],
    getChildRows: row => row === 'team' ? ['member'] : [],
    columns: [{ id: 'name', header: '이름', accessor: row => row }],
  },
  Segmented: { label: '분류', options, defaultValue: 'a' },
  Tree: { label: '메뉴', variant: 'category', defaultValue: 'a', defaultExpanded: ['team'],
    items: [{ value: 'root', label: '분류', children: [
      { value: 'team', label: '팀', children: options },
      { value: 'closed', label: '잠김', disabled: true, children: [{ value: 'c', label: 'C' }] },
    ] }] },
  TextField: field, NumberField: field, TextArea: field, FileUpload: field, Slider: { label: '수량' },
  DatePicker: { ...field, defaultValue: month + '-10', isDateDisabled: value => value.endsWith('-18') },
  DateRangePicker: { ...field, isDateDisabled: day => day === month + '-20', defaultValue: [month + '-10', month + '-15'] },
  DateTimePicker: { ...field, defaultValue: month + '-10T12:00' },
  DateTimeRangePicker: { ...field, defaultValue: [month + '-10T12:00', month + '-15T12:00'] }, TimePicker: field,
  Checkbox: choice, Radio: choice, Switch: choice, CheckboxGroup: field, RadioGroup: field,
  Select: { ...field, options }, SearchSelect: { ...field, options }, MultiSelect: { ...field, options },
  TreeSelect: { ...field, items: options },
  CommandPalette: { label: '명령', items: options.map(({ value, label }) => ({ id: value, label, description: '설명' })), onSelect() {} },
  FilterBar: { label: '조회', children: '검사 조건', actions: '검사 검색' },
  DescriptionListItem: { label: '이름', children: '값' },
  Popover: { trigger: h('button', null, '열기'), children: '내용' },
  DropdownMenu: { trigger: h('button', null, '열기') },
  WaterfallChart: shares, GaugeChart: { label: "부하", value: 82 },
  BarChart: selectableChart, LineChart: selectableChart, ProportionBar: shares, PieChart: shares,
  ComboChart: { ...chart, data: [{ id: 'a', n: 1, rate: 20 }], series: [
    { type: 'bar', key: 'n', label: '수량' }, { type: 'line', key: 'rate', label: '비중', axis: 'right' },
  ] },
};

const marker = part => 'probe-' + part;
const find = part => [...document.getElementsByClassName(marker(part))];
function role(node) {
  const explicit = node.getAttribute('role');
  if (explicit) return explicit;
  // Differentiate otherwise identical generic containers by public sample content.
  if (node.localName === 'div') {
    const contents = ['제목', '작업', '승인', '조건', '검색'].filter(text => node.textContent.includes('검사 ' + text));
    if (node.querySelector('input[type=search]')) contents.push('검색 입력');
    if (contents.length) return 'div(' + contents.join(', ') + ')';
  }
  return node.localName;
}
const sorted = values => [...new Set(values)].sort();
function observe(parts, states) {
  const slots = {};
  for (const part of parts) {
    const elements = find(part);
    if (elements.length) slots[part] = sorted(elements.map(role)).join('/') + ' × ' + elements.length;
  }
  const attributes = states.map(({ part, attribute, role: target }) => {
    let nodes = part === 'wrapper' ? [...document.querySelectorAll('#probe-wrapper')] : find(part);
    if (part === 'popup' && (target.includes('날짜 버튼') || target.includes('시·분·초 항목'))) {
      const selector = target.includes('날짜 버튼') ? '[role=gridcell] button' : '[role=option]';
      nodes = nodes.flatMap(node => [...node.querySelectorAll(selector)]);
    }
    const values = sorted(nodes.map(node => node.getAttribute(attribute) ?? '생략'));
    if (!values.length || values.every(value => value === '생략')) {
      const other = parts.filter(key => key !== part && !states.some(row => row.part === key && row.attribute === attribute)
        && find(key).some(node => node.hasAttribute(attribute)));
      return other.length ? { other } : null;
    }
    return { role: sorted(nodes.map(role)).join('/'), values };
  });
  return { slots, attributes };
}

async function render(name, { parts, states }) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    const props = { ...samples[name] };
    if (name === 'ComboChart' && parts.includes('range')) {
      props.rangeSelection = true;
      props.data = [...props.data, { id: 'b', n: 2, rate: 40 }];
    }
    if (parts.length) props.classNames = Object.fromEntries(parts.map(part => [part, marker(part)]));
    if (states.some(row => row.part === 'className')) props.className = marker('className');
    const element = h(ui[name], props);
    await act(async () => root.render(name === 'TableRow' ? h('table', null, h('tbody', null, element)) : element));
    const query = selector => container.querySelector(selector);
    const trigger = name === 'SplitButton' ? query('button[aria-haspopup=menu]')
      : name.endsWith('Picker') ? query('button[aria-haspopup=dialog]')
      : name.endsWith('Select') ? query('[role=combobox],button[aria-expanded]') : null;
    if (trigger) await act(async () => trigger.click());
    if (name.endsWith('Chart')) {
      await act(async () => query('[role=slider]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
    }
    if (name === 'ProportionBar') {
      const event = new MouseEvent('pointermove', { bubbles: true, clientX: 200, clientY: 105 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      await act(async () => find('plot')[0]?.dispatchEvent(event));
    }
    if (name === 'Tabs') {
      await act(async () => query('[role=tab]')?.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
    }
    const result = observe(parts, states);
    function recordStates(...names) {
      const alternate = observe(parts, states);
      states.forEach(({ attribute }, index) => {
        if (names.includes(attribute)) result.attributes[index] = alternate.attributes[index];
      });
    }
    if (name === 'FileUpload') {
      await act(async () => root.render(h(ui.FileUpload, { ...props, error: undefined })));
      Object.assign(result.slots, observe(parts, states).slots);
    }
    if (name === 'TreeGrid' && parts.includes('statusRow')) {
      // Probe optional states separately to preserve the original cell and toggle counts.
      await act(async () => root.render(h(ui.TreeGrid, {
        ...props, selectionMode: 'multiple', selectedRowIds: ['team'], stickyFirstColumn: true,
        columns: props.columns.map(column => ({ ...column, sortable: true })),
        sort: { columnId: 'name', direction: 'asc' },
        getChildRows: () => [], getChildRowsStatus: () => 'loading',
      })));
      recordStates('aria-selected', 'data-selected', 'aria-sort', 'data-status', 'data-pinned');
      Object.assign(result.slots, observe(['statusRow'], []).slots);
    }
    if (name === 'DataGrid') {
      await act(async () => root.render(h(ui.DataGrid, { ...props, selectedRowIds: [], fillHeight: true, virtualized: true })));
      recordStates('aria-hidden', 'data-fill-height', 'data-virtualized');
      await act(async () => root.render(h(ui.DataGrid, { ...props, cardBreakpoint: 800 })));
      recordStates('data-layout');
      const card = observe(['row'], []).slots.row;
      if (query('[data-layout=cards]') && card && result.slots.row) result.slots.row += ' / 카드 ' + card;
    }
    if (name.endsWith('RangePicker')) {
      const [start] = props.defaultValue;
      await act(async () => root.render(h(ui[name], { ...props, key: 'preview', defaultValue: [start, null] })));
      if (name === 'DateRangePicker') await act(async () => query('button[aria-haspopup=dialog]')?.click());
      else {
        const end = container.querySelectorAll('input')[1];
        await act(async () => end?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true })));
      }
      const day = [...document.querySelectorAll('[role=gridcell] button')].find(node => node.textContent === '20');
      await act(async () => day?.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
      recordStates('data-preview-range');
    }
    if (name === 'Tabs') {
      const selected = () => query('[role=tab][aria-selected=true]');
      let closed;
      const items = options.map(({ label, value }) => ({ label, value, closable: true }));
      await act(async () => root.render(h(ui.Tabs, { ...props, items, onClose: value => { closed = value; } })));
      const initial = selected()?.textContent;
      await act(async () => selected()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
      const moved = selected()?.textContent;
      await act(async () => selected()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })));
      await act(async () => root.render(h(ui.Tabs, { ...props, items: items.filter(item => item.value !== closed) })));
      result.behavior = { initial, moved, closed, focused: document.activeElement === selected() };
    }
    return result;
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
}

const results = {};
for (const [name, spec] of Object.entries(components)) {
  if (!ui[name] || !samples[name]) continue;
  try {
    results[name] = await render(name, spec);
  } catch (error) {
    results[name] = { error: error.message };
  }
}
dom.window.close();
process.stdout.write(JSON.stringify(results));
