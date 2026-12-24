// Tree expandToCurrent: the groups around the current item open at first and when it changes.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'http://localhost/', pretendToBeVisual:true });
for (const name of ['window','document','navigator','HTMLElement','Node','Event','MouseEvent','KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable:true, value:dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { Tree } = await import('../dist/index.js');
const { act, createElement:h } = React;
after(() => dom.window.close());

const items = [
  { value:'base', label:'기준 정보', children:[
    { value:'equipment', label:'설비' },
    { value:'site', label:'사업장', children:[{ value:'line', label:'생산 라인' }, { value:'cell', label:'작업장' }] },
  ] },
  { value:'check', label:'점검 관리', children:[
    { value:'plan', label:'점검 계획' },
    { value:'closed', label:'마감', disabled:true, children:[{ value:'archive', label:'지난 점검' }] },
  ] },
  { value:'history', label:'이력 조회' },
];
function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  return { node, render:element => act(async () => root.render(element)), dispose:async () => { await act(async () => root.unmount()); node.remove(); } };
}
const branch = (node, label) => [...node.querySelectorAll('[role=treeitem][aria-expanded]')]
  .find(item => item.textContent === label);
const open = node => [...node.querySelectorAll('[aria-expanded=true]')].map(item => item.textContent);
const shown = node => { const item = node.querySelector('[aria-current]'); return !!item && !item.closest('[hidden]'); };
const click = element => act(async () => element.click());
const tree = props => h(Tree, { items, label:'메뉴', ...props });

test('the current item is shown from the first render, including on the server', async () => {
  const html = renderToString(tree({ defaultValue:'cell', expandToCurrent:true }));
  const server = document.createElement('div');
  server.innerHTML = html;
  assert.deepEqual(open(server), ['기준 정보', '사업장']);
  assert.ok(shown(server));
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(server, tree({ defaultValue:'cell', expandToCurrent:true }), { onRecoverableError:error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  assert.deepEqual(open(server), ['기준 정보', '사업장']);
  await act(async () => root.unmount());

  const fixtures = [
    [{ value:'cell' }, ['기준 정보', '사업장']],
    [{ value:'archive' }, ['점검 관리', '마감']],
    [{ value:'site' }, ['기준 정보']],
    [{ value:'history' }, []],
    [{ value:null }, []],
    [{ value:'missing' }, []],
    [{ value:'equipment', defaultExpanded:['check'] }, ['기준 정보', '점검 관리']],
    [{ value:'cell', variant:'category' }, ['사업장']],
    // Off by default.
    [{ value:'cell', expandToCurrent:undefined }, []],
    [{ defaultValue:'cell', expandToCurrent:false }, []],
  ];
  for (const [props, expected] of fixtures) {
    const calls = [];
    const f = fixture();
    await f.render(tree({ expandToCurrent:true, onExpandedChange:values => calls.push(values), ...props }));
    assert.deepEqual(open(f.node), expected, JSON.stringify(props));
    assert.deepEqual(calls, []);
    await f.dispose();
  }
});

test('a new current item opens its groups and keeps the ones the user changed', async () => {
  const f = fixture(), calls = [];
  const render = value => f.render(tree({ value, expandToCurrent:true, onExpandedChange:values => calls.push(values) }));
  await render('cell');
  // The user closes the group of the current item, and it stays closed through re-renders.
  await click(branch(f.node, '사업장'));
  assert.deepEqual(calls, [['base']]);
  await render('cell');
  await f.render(tree({ value:'cell', items:structuredClone(items), expandToCurrent:true, onExpandedChange:values => calls.push(values) }));
  assert.deepEqual(open(f.node), ['기준 정보']);
  assert.equal(shown(f.node), false);

  await render('plan');
  assert.deepEqual(open(f.node), ['기준 정보', '점검 관리']);
  assert.ok(shown(f.node));
  assert.deepEqual(calls.at(-1), ['base', 'check']);
  // 사업장 stays closed until the current item moves back into it.
  await click(branch(f.node, '기준 정보'));
  await render('history');
  assert.deepEqual(open(f.node), ['점검 관리']);
  await render('line');
  assert.deepEqual(open(f.node), ['기준 정보', '사업장', '점검 관리']);
  assert.equal(calls.length, 4);
  await f.dispose();
});

test('selecting an item and keyboard moves do not reopen a closed group', async () => {
  const f = fixture();
  await f.render(tree({ defaultValue:'equipment', defaultExpanded:['check'], expandToCurrent:true }));
  await click([...f.node.querySelectorAll('.idsTree-item')].find(item => item.textContent === '점검 계획'));
  await click(branch(f.node, '점검 관리'));
  assert.deepEqual(open(f.node), ['기준 정보']);
  const group = branch(f.node, '기준 정보');
  await act(async () => group.focus());
  for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowUp']) {
    await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true, cancelable:true })));
  }
  assert.deepEqual(open(f.node), []);
  assert.equal(document.activeElement, group);
  await f.dispose();
});

test('items that load later open once, and a form reset returns to the initial groups', async () => {
  const f = fixture();
  const render = props => f.render(h('form', null, tree({ expandToCurrent:true, ...props })));
  await render({ defaultValue:'cell', items:[] });
  await render({ defaultValue:'cell' });
  assert.deepEqual(open(f.node), ['기준 정보', '사업장']);
  await click(branch(f.node, '기준 정보'));
  await render({ defaultValue:'cell', items:[...items] });
  assert.deepEqual(open(f.node), ['사업장']);
  await click([...f.node.querySelectorAll('.idsTree-item')].find(item => item.textContent === '이력 조회'));
  await act(async () => { f.node.querySelector('form').reset(); });
  assert.deepEqual(open(f.node), ['기준 정보', '사업장']);
  assert.ok(shown(f.node));
  // The restored groups belong to the user again.
  await click(branch(f.node, '사업장'));
  await render({ defaultValue:'cell' });
  assert.deepEqual(open(f.node), ['기준 정보']);
  await f.dispose();
});

test('a controlled expanded list receives one request per current item', async () => {
  const f = fixture(), calls = [];
  const render = (value, expanded) => f.render(h(React.StrictMode, null,
    tree({ value, expanded, expandToCurrent:true, onExpandedChange:values => calls.push(values) })));
  await render('cell', ['check']);
  assert.deepEqual(calls, [['check', 'base', 'site']]);
  // The app decides: without an update the tree keeps the list it was given.
  assert.deepEqual(open(f.node), ['점검 관리']);
  await render('cell', ['check']);
  assert.equal(calls.length, 1);
  await render('cell', calls[0]);
  assert.ok(shown(f.node));
  await render('cell', ['base']);
  assert.equal(calls.length, 1);
  await render('plan', ['base']);
  assert.deepEqual(calls.at(-1), ['base', 'check']);
  await f.dispose();
});
