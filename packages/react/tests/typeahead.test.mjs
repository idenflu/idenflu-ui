// Typing the start of a name moves to it in lists without a search box, in Korean too.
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
const { DropdownMenu, DropdownMenuItem, MultiSelect, SearchSelect, Select, Tree } = await import('../dist/index.js');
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
let clock = 0;
/** Presses each key in turn, as fast typing. A leading pause starts a new word. */
async function press(keys, init = {}) {
  clock += 1000;
  let event;
  for (const key of keys) {
    event = new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true, ...init });
    Object.defineProperty(event, 'timeStamp', { value:clock += 50 });
    await act(async () => document.activeElement.dispatchEvent(event));
  }
  return event;
}
const options = ['강남', '강동', '강북', '한글', '화성', '까치', '앉은뱅이', '폐지', 'Gwangju', 'Busan'].map(label => ({ value:label, label, disabled:label === '폐지' }));
const isOpen = node => node.querySelector('[role=combobox]').getAttribute('aria-expanded') === 'true';
const active = node => document.getElementById(node.querySelector('[role=combobox]').getAttribute('aria-activedescendant'))?.textContent;

test('a closed Select opens on the option the typed text starts and leaves the value alone', async t => {
  const changes = [];
  const node = await mount(t, h(Select, { label:'지점', options, onValueChange:value => changes.push(value) }));
  await act(async () => node.querySelector('[role=combobox]').focus());
  assert.equal((await press('b')).defaultPrevented, true);
  assert.equal(isOpen(node), true);
  assert.equal(active(node), 'Busan');
  assert.deepEqual(changes, []);
  await press(['Enter']);
  assert.deepEqual(changes, ['Busan']);
  assert.equal(isOpen(node), false);

  await press('GW');
  assert.equal(active(node), 'Gwangju', 'case does not matter');
  await press(['Escape']);
  assert.equal(isOpen(node), false);
});

test('Korean names follow the letters in the order they are typed', async t => {
  const node = await mount(t, h(Select, { label:'지점', options, defaultValue:'Busan' }));
  await act(async () => node.querySelector('[role=combobox]').focus());
  for (const [keys, expected] of [
    ['ㅎ', '한글'], ['ㅎㅗㅏ', '화성'], ['ㅎㅏㄴㄱ', '한글'],
    ['ㄱㅏㅇㅂ', '강북'], ['ㄲ', '까치'], ['ㅇㅏㄴㅈㅇ', '앉은뱅이'],
  ]) {
    await press(keys);
    assert.equal(active(node), expected, keys);
  }
  // Windows reports the Latin letter on the key while the Korean input method is on.
  for (const [keys, expected] of [['gksrmf', '한글'], ['rkdeh', '강동'], ['dkswdms', '앉은뱅이'], ['g', 'Gwangju']]) {
    await press(keys);
    assert.equal(active(node), expected, keys);
  }
  await press('ㅠㅕ');
  assert.equal(active(node), 'Busan', 'a Latin name is found with the Korean layout on');
});

test('one repeated letter cycles, disabled options are skipped and unknown text stays put', async t => {
  const node = await mount(t, h(Select, { label:'지점', options, defaultValue:'강남' }));
  await act(async () => node.querySelector('[role=combobox]').focus());
  const visited = [];
  for (let i = 0; i < 4; i++) { await press('ㄱ'); visited.push(active(node)); }
  assert.deepEqual(visited, ['강동', '강북', '강남', '강동']);
  await press('ㄱㄱ');
  assert.equal(active(node), '강남', 'quick repeats cycle too');
  await press('ㅍ');
  assert.equal(active(node), '강남', 'the only ㅍ option is disabled');
  await press('b', { ctrlKey:true });
  assert.equal(active(node), '강남', 'shortcuts keep their own meaning');
});

test('MultiSelect without a search types ahead, and lists with a search keep typing for it', async t => {
  const changes = [];
  const multi = await mount(t, h(MultiSelect, { label:'지점', options, onValueChange:value => changes.push(value) }));
  await act(async () => multi.querySelector('[role=combobox]').focus());
  await press('ㅎ');
  assert.equal(active(multi), '한글');
  await press(' ');
  assert.deepEqual(changes, [['한글']], 'Space still selects');
  assert.equal(isOpen(multi), true);

  const readOnly = await mount(t, h(Select, { label:'지점', options, readOnly:true }));
  await act(async () => readOnly.querySelector('[role=combobox]').focus());
  await press('b');
  assert.equal(isOpen(readOnly), false);

  const search = await mount(t, h(SearchSelect, { label:'지점', options }));
  await act(async () => search.querySelector('[role=combobox]').focus());
  assert.equal((await press('b')).defaultPrevented, false, 'the letter reaches the search input');
});

test('menus and trees find Korean names the same way', async t => {
  const menu = await mount(t, h(DropdownMenu, { label:'작업', trigger:h('button', { type:'button' }, '작업') },
    ...['복사', '한 번에 옮기기', '하위 항목', '삭제'].map(label => h(DropdownMenuItem, { key:label, value:label }, label))));
  await act(async () => menu.querySelector('button').focus());
  await press(['ArrowDown']);
  await press('ㅎ');
  assert.equal(document.activeElement.textContent, '한 번에 옮기기');
  await press('ㅎㅏㅇ');
  assert.equal(document.activeElement.textContent, '하위 항목');
  await press('gksq');
  assert.equal(document.activeElement.textContent, '한 번에 옮기기', 'spaces are not typed');

  const tree = await mount(t, h(Tree, { label:'조직', items:['본사', '한국지사', '해외지사'].map(label => ({ value:label, label })) }));
  await act(async () => tree.querySelector('[role=treeitem]').focus());
  await press('ㅎㅐ');
  assert.equal(document.activeElement.textContent, '해외지사');
  await press('qhs');
  assert.equal(document.activeElement.textContent, '본사');
});
