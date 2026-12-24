// allowCustomValue accepts typed text that names no option.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','FormData']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { LocaleProvider, MultiSelect, SearchSelect } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const options = [
  { value:'EA', label:'EA' },
  { value:'BOX', label:'박스' },
  { value:'BOX-L', label:'박스(대)' },
  { value:'SET', label:'세트', disabled:true },
];

async function mount(Component, props, wrap = child => child) {
  const node = document.createElement('div'), changes = [], root = createRoot(node);
  document.body.append(node);
  const element = extra => wrap(h('form', null, h(Component, { label:'단위', name:'unit', options, allowCustomValue:true, onValueChange:value => changes.push(value), ...props, ...extra }), h('button', { type:'button', className:'outside' })));
  await act(async () => root.render(element()));
  const trigger = node.querySelector('[id$="-trigger"]');
  const input = () => node.querySelector('.idsSelect-popupInput') ?? trigger;
  return {
    node, changes, trigger, input,
    render:extra => act(async () => root.render(element(extra))),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
    click:element => act(async () => element.click()),
    key:(key, init) => act(async () => { input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true, ...init })); }),
    type:value => act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input(), value);
      input().dispatchEvent(new Event('input', { bubbles:true }));
    }),
    leave:() => act(async () => { node.querySelector('.outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles:true })); }),
    reset:() => act(async () => { node.querySelector('form').reset(); await new Promise(resolve => setTimeout(resolve, 10)); }),
    rows:() => [...node.querySelectorAll('[role=option]')].map(row => `${row.textContent}${row.getAttribute('aria-selected') === 'true' ? ' *' : ''}${row.hasAttribute('data-active') ? ' <' : ''}`),
    submitted:() => [...new FormData(node.querySelector('form'))].map(entry => entry[1]),
  };
}

test('SearchSelect offers the typed text after the matching options and submits it', async () => {
  const f = await mount(SearchSelect, { defaultValue:'EA' });
  try {
    await f.type('박스');
    assert.deepEqual(f.rows(), ['박스 <', '박스(대)'], 'the same name is the option itself');
    await f.type('박');
    assert.deepEqual(f.rows(), ['박스 <', '박스(대)', '‘박’ 직접 입력']);
    await f.type('  팔레트 ');
    assert.deepEqual(f.rows(), ['‘팔레트’ 직접 입력 <']);
    assert.equal(f.node.querySelector('.idsSelect-empty'), null);
    await f.key('Enter', { keyCode:229 });
    assert.deepEqual(f.changes, [], 'Enter that ends a composition is not a choice');
    await f.key('Enter');
    assert.deepEqual(f.changes, ['팔레트']);
    assert.equal(f.trigger.value, '팔레트');
    assert.equal(f.trigger.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(f.submitted(), ['팔레트']);
    await f.click(f.trigger);
    assert.deepEqual(f.rows(), ['EA', '박스', '박스(대)', '세트', '팔레트 * <']);
    await f.reset();
    assert.deepEqual(f.submitted(), ['EA']);
    assert.equal(f.trigger.value, 'EA');
  } finally { await f.dispose(); }
});

test('leaving SearchSelect keeps the typed text and Escape goes back', async () => {
  const f = await mount(SearchSelect, { defaultValue:'EA' });
  try {
    await f.type('박');
    await f.key('Escape');
    assert.deepEqual([f.changes, f.trigger.value], [[], 'EA']);
    await f.type('박');
    await f.key('Tab');
    assert.deepEqual([f.changes, f.trigger.value], [['박'], '박'], 'not the highlighted option');
    await f.type('롤');
    await f.leave();
    assert.deepEqual([f.changes.at(-1), f.trigger.value], ['롤', '롤']);
    // The name of an option, whatever its case and spacing, selects that option.
    await f.type('박 스');
    await f.key('Tab');
    assert.deepEqual([f.changes.at(-1), f.trigger.value], ['BOX', '박스']);
    const count = f.changes.length;
    for (const text of ['박스', '세트', 'SET', '   ', '']) {
      await f.type(text);
      await f.leave();
      assert.equal(f.trigger.value, '박스', `${JSON.stringify(text)} changes nothing`);
    }
    assert.equal(f.changes.length, count);
    // The submitted code of an option is that option too, not a second value that looks the same.
    await f.type('BOX-L');
    assert.deepEqual(f.rows(), []);
    await f.leave();
    assert.deepEqual([f.changes.at(-1), f.trigger.value], ['BOX-L', '박스(대)']);
  } finally { await f.dispose(); }
});

test('SearchSelect without allowCustomValue drops the typed text and an unknown value', async () => {
  const f = await mount(SearchSelect, { defaultValue:'팔레트', allowCustomValue:undefined });
  try {
    assert.deepEqual([f.trigger.value, f.submitted()], ['', ['']]);
    await f.type('팔');
    assert.deepEqual(f.rows(), []);
    await f.key('Tab');
    assert.deepEqual(f.changes, []);
    await f.render({ allowCustomValue:true, required:true });
    assert.deepEqual([f.trigger.value, f.submitted()], ['팔레트', ['팔레트']]);
    assert.equal(f.node.querySelector('form').checkValidity(), true);
  } finally { await f.dispose(); }
});

test('MultiSelect adds several texts in a row and lists them for removal', async () => {
  const seen = new Set(), renderer = option => { seen.add(option.value); return option.label; };
  const f = await mount(MultiSelect, { searchable:true, showSelectAll:true, defaultValue:['EA'], presentation:'inline', renderOption:renderer, renderValue:renderer });
  try {
    await f.click(f.trigger);
    await f.type('롤');
    assert.equal(f.node.querySelector('.idsSelect-bulkAction').disabled, true, 'the new text is not a search result');
    await f.key('Enter');
    assert.deepEqual(f.changes.at(-1), ['EA', '롤']);
    assert.equal(f.input().value, '');
    await f.key('Enter');
    assert.equal(f.changes.length, 1, 'a second Enter keeps the added value');
    await f.type('묶음');
    await f.key('Enter');
    assert.deepEqual(f.submitted(), ['EA', '롤', '묶음']);
    assert.deepEqual(f.rows().slice(-2), ['롤 *', '묶음 *']);
    // Deselected by mistake, it can be chosen again until the list closes.
    await f.click([...f.node.querySelectorAll('[role=option]')].at(-1));
    assert.deepEqual(f.submitted(), ['EA', '롤']);
    assert.deepEqual(f.rows().slice(-2).map(row => row.replace(' <', '')), ['롤 *', '묶음']);
    await f.type('버릴 문구');
    await f.leave();
    assert.deepEqual(f.submitted(), ['EA', '롤']);
    await f.click(f.trigger);
    assert.deepEqual(f.rows().length, 5);
    assert.ok(!seen.has('롤') && !seen.has('묶음'), 'renderers only receive provided options');
  } finally { await f.dispose(); }
});

test('server search accepts text without waiting for results and keeps it across results', async () => {
  const queries = [];
  const f = await mount(SearchSelect, { searchMode:'server', options:[], onQueryChange:query => queries.push(query) });
  try {
    await f.type('팔레트');
    assert.deepEqual(f.rows(), ['‘팔레트’ 직접 입력 <']);
    await f.render({ searchStatus:'loading' });
    assert.deepEqual(f.rows(), []);
    await f.key('Enter');
    assert.deepEqual(f.changes, []);
    await f.render({ options:[{ value:'p1', label:'팔레트(소)' }] });
    assert.deepEqual(f.rows(), ['팔레트(소) <', '‘팔레트’ 직접 입력']);
    await f.render({ searchStatus:'loading' });
    await f.key('Tab');
    assert.deepEqual([f.changes, f.trigger.value, f.submitted()], [['팔레트'], '팔레트', ['팔레트']]);
    assert.deepEqual(queries, ['팔레트', '']);
    await f.render({ options });
    await f.type('박');
    assert.ok(!f.rows().includes('팔레트 *'), 'the selected text is not a result of another search');
  } finally { await f.dispose(); }
});

test('read-only keeps a custom value, and the action follows the language', async () => {
  const f = await mount(SearchSelect, { defaultValue:'롤', readOnly:true }, child => h(LocaleProvider, { locale:'en' }, child));
  try {
    await f.key('Tab');
    assert.deepEqual([f.trigger.value, f.submitted(), f.changes], ['롤', ['롤'], []]);
    await f.render({ readOnly:false });
    await f.type('pallet');
    assert.deepEqual(f.rows(), ['Use “pallet” <']);
  } finally { await f.dispose(); }
});
