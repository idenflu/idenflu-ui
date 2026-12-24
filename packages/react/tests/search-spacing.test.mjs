// People space Korean compounds differently, so every local search ignores spaces and case.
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
const { CommandPalette, DataGrid, MultiSelect, SearchSelect, TreeSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

async function mount(t, element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(element));
  t.after(async () => { await act(async () => root.unmount()); node.remove(); });
  return node;
}
async function type(input, value) {
  await act(async () => input.focus());
  await act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles:true }));
  });
}
const options = [
  { value:'gangnam', label:'서울 강남 점' },
  { value:'gangdong', label:'서울강동점' },
  { value:'cold', label:'Cold Chain 센터' },
];
const texts = (node, selector) => [...node.querySelectorAll(selector)].map(item => item.textContent.trim());
// Typed text and the labels it finds.
const cases = [
  ['강남점', ['서울 강남 점']],
  ['서울 강동점', ['서울강동점']],
  [' coldchain ', ['Cold Chain 센터']],
  ['서 울', ['서울 강남 점', '서울강동점']],
  ['   ', options.map(option => option.label)],
  ['강북', []],
];

test('SearchSelect and MultiSelect find labels spaced differently from the query', async t => {
  const search = await mount(t, h(SearchSelect, { label:'지점', options }));
  const multi = await mount(t, h(MultiSelect, { label:'지점', options, searchable:true }));
  await act(async () => multi.querySelector('button[role=combobox]').click());
  for (const [query, expected] of cases) {
    await type(search.querySelector('input[role=combobox]'), query);
    assert.deepEqual(texts(search, '[role=option]'), expected, `SearchSelect ${JSON.stringify(query)}`);
    await type(multi.querySelector('.idsSelect-popupSearch input'), query);
    assert.deepEqual(texts(multi, '[role=option]'), expected, `MultiSelect ${JSON.stringify(query)}`);
  }
});

test('the first match is active, so Enter chooses it', async t => {
  const changes = [];
  const node = await mount(t, h(SearchSelect, { label:'지점', options, onValueChange:value => changes.push(value) }));
  const input = node.querySelector('input[role=combobox]');
  await type(input, '강남점');
  await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', bubbles:true, cancelable:true })));
  assert.deepEqual(changes, ['gangnam']);
});

test('TreeSelect marks the matched part of the label with the spaces inside it', async t => {
  const node = await mount(t, h(TreeSelect, { label:'지점', items:[{ value:'all', label:'전체', children:options }] }));
  await act(async () => node.querySelector('[role=combobox]').click());
  const input = document.querySelector('input[type=search]');
  for (const [query, marked] of [['강남점', '강남 점'], ['강남', '강남'], ['서울강', '서울 강'], ['COLDCHAIN', 'Cold Chain']]) {
    await type(input, query);
    assert.equal(texts(document, '.idsTreeSelect-match')[0], marked, query);
    assert.equal(document.querySelector('.idsTreeSelect-match').textContent, marked, `${query} leaves out the space after it`);
  }
});

test('DataGrid search, search accessor and text filters ignore spacing', async t => {
  const columns = [
    { id:'name', header:'지점', accessor:row => row.label, filter:'text' },
    { id:'code', header:'코드', accessor:row => row.value, searchAccessor:row => `코드 ${row.value}` },
  ];
  const grid = props => h(DataGrid, { rows:options, columns, getRowId:row => row.value, getRowLabel:row => row.label, label:'지점', ...props });
  const names = node => [...node.querySelectorAll('tbody tr')].map(row => row.querySelector('td:not(:has(input)), th')?.textContent.trim());
  for (const [query, expected] of cases.slice(0, 5)) {
    const searched = await mount(t, grid({ defaultQuery:query }));
    assert.deepEqual(names(searched), expected, `search ${JSON.stringify(query)}`);
    const filtered = await mount(t, grid({ defaultFilters:{ name:query } }));
    assert.deepEqual(names(filtered), expected, `filter ${JSON.stringify(query)}`);
  }
  assert.deepEqual(names(await mount(t, grid({ defaultQuery:'코드gangdong' }))), ['서울강동점']);
});

test('CommandPalette keeps ignoring spacing', async t => {
  const node = await mount(t, h(CommandPalette, { label:'명령', items:options.map(({ value, label }) => ({ id:value, label })), onSelect() {} }));
  await type(node.querySelector('input'), '강남점');
  assert.deepEqual(texts(node, '[role=option]'), ['서울 강남 점']);
});
