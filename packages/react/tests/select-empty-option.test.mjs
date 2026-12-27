// emptyOptionLabel adds an item that selects the empty value.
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
const { SearchSelect, Select } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const options = [
  { value:'design', label:'디자인' },
  { value:'development', label:'개발' },
];
const singles = [{ name:'Select', Component:Select }, { name:'SearchSelect', Component:SearchSelect }];

async function mount(element) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  await act(async () => root.render(element));
  const control = node.querySelector('[id$="-trigger"]');
  return {
    node, control,
    render:next => act(async () => root.render(next)),
    dispose:async () => { await act(async () => root.unmount()); node.remove(); },
    click:element => act(async () => element.click()),
    key:key => act(async () => control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true }))),
    type:value => act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(control, value);
      control.dispatchEvent(new Event('input', { bubbles:true }));
    }),
    rows:() => [...node.querySelectorAll('[role=option]')].map(row => `${row.textContent}${row.getAttribute('aria-selected') === 'true' ? ' *' : ''}${row.hasAttribute('data-active') ? ' <' : ''}`),
    shown:() => control.tagName === 'INPUT' ? control.value : control.querySelector('.idsSelect-valueText').textContent,
    submitted:() => [...new FormData(node.querySelector('form'))].map(entry => entry.join('=')),
  };
}

for (const { name, Component } of singles) {
  test(`${name} selects, shows, submits and resets the empty item`, async () => {
    const changes = [];
    const f = await mount(h('form', null, h(Component, { label:'담당 팀', name:'team', options, defaultValue:'design', placeholder:'팀 검색', emptyOptionLabel:'지정 안 함', onValueChange:value => changes.push(value) })));
    try {
      await f.click(f.control);
      assert.deepEqual(f.rows(), ['지정 안 함', '디자인 * <', '개발']);
      await f.key('ArrowUp');
      await f.key('Enter');
      assert.deepEqual(changes, ['']);
      assert.equal(f.control.getAttribute('aria-expanded'), 'false');
      assert.equal(f.shown(), '지정 안 함');
      assert.equal(f.node.querySelector('[data-placeholder]'), null);
      assert.deepEqual(f.submitted(), ['team=']);
      // Opening an empty field starts from its own item, and choosing another one leaves it.
      await f.click(f.control);
      assert.deepEqual(f.rows(), ['지정 안 함 * <', '디자인', '개발']);
      await f.click(f.node.querySelectorAll('[role=option]')[2]);
      assert.deepEqual(f.submitted(), ['team=development']);
      await act(async () => { f.node.querySelector('form').reset(); await new Promise(resolve => setTimeout(resolve, 10)); });
      assert.deepEqual(f.submitted(), ['team=design']);
      assert.equal(f.shown(), '디자인');
    } finally { await f.dispose(); }
  });

  test(`${name} never hands the empty item to the renderers and leaves it out without the label`, async () => {
    const seen = [];
    const props = { label:'담당 팀', options, renderOption:option => { seen.push(option.value); return option.label; }, renderValue:option => { seen.push(option.value); return option.label; } };
    const f = await mount(h(Component, { ...props, emptyOptionLabel:'지정 안 함' }));
    try {
      await f.click(f.control);
      assert.equal(f.rows().length, 3);
      assert.ok(!seen.includes(''));
      await f.render(h(Component, props));
      assert.deepEqual(f.rows().map(row => row.replace(/ [*<]/g, '')), ['디자인', '개발']);
    } finally { await f.dispose(); }
  });

  test(`${name} keeps required validation for the empty item`, async () => {
    const f = await mount(h('form', null, h(Component, { label:'담당 팀', name:'team', options, emptyOptionLabel:'지정 안 함', required:true })));
    try { await act(async () => assert.equal(f.node.querySelector('form').checkValidity(), false)); }
    finally { await f.dispose(); }
  });
}

test('typing a letter moves to the empty item in Select', async () => {
  const f = await mount(h(Select, { label:'담당 팀', options, defaultValue:'design', emptyOptionLabel:'지정 안 함' }));
  try {
    await f.key('지');
    assert.deepEqual(f.rows(), ['지정 안 함 <', '디자인 *', '개발']);
  } finally { await f.dispose(); }
});

test('SearchSelect searches the empty item by its label and never starts from it while a value is selected', async () => {
  const changes = [];
  const f = await mount(h(SearchSelect, { label:'담당 팀', options, defaultValue:'development', emptyOptionLabel:'지정 안 함', onValueChange:value => changes.push(value) }));
  try {
    await f.type('디');
    assert.deepEqual(f.rows(), ['디자인 <']);
    await f.type('');
    assert.deepEqual(f.rows(), ['지정 안 함', '디자인 <', '개발 *']);
    await f.type('안함');
    assert.deepEqual(f.rows(), ['지정 안 함 <']);
    await f.key('Enter');
    assert.deepEqual(changes, ['']);
    assert.equal(f.control.value, '지정 안 함');
  } finally { await f.dispose(); }
});

test('server search offers the empty item only without search text', async () => {
  const element = props => h(SearchSelect, { label:'거래처', searchMode:'server', options:[], selectedOptions:[{ value:'p9', label:'저장한 거래처' }], defaultValue:'p9', emptyOptionLabel:'지정 안 함', ...props });
  const f = await mount(element());
  try {
    await f.click(f.control);
    assert.deepEqual(f.rows(), ['지정 안 함']);
    assert.equal(f.node.querySelector('.idsSelect-empty').textContent, '검색어를 입력하세요.');
    // Enter pressed before any result arrives keeps the saved value.
    await f.key('Enter');
    assert.equal(f.control.getAttribute('aria-expanded'), 'true');
    await f.render(element({ options }));
    assert.deepEqual(f.rows(), ['지정 안 함', '디자인 <', '개발']);
    await f.type('디');
    assert.deepEqual(f.rows(), ['디자인 <', '개발']);
    await f.render(element({ options:[], searchStatus:'loading' }));
    assert.deepEqual(f.rows(), []);
  } finally { await f.dispose(); }
});

test('a list without any item says so without mentioning a search', async () => {
  const f = await mount(h(Select, { label:'상태', options:[] }));
  try {
    await act(async () => f.node.querySelector('[role="combobox"]').click());
    assert.equal(document.querySelector('.idsSelect-empty').textContent, '선택할 항목이 없습니다.');
  } finally { await f.dispose(); }
});
