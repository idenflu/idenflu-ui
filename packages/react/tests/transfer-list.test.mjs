// TransferList: pick items from one list, keep them in order in the other and submit them.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'FormData']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { LocaleProvider, TransferList } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const items = [
  { value: 'no', label: '접수 번호', disabled: true },
  { value: 'client', label: '거래처명' },
  { value: 'owner', label: '담당자', description: '영업 1팀' },
  { value: 'amount', label: '금액' },
  { value: 'date', label: '접수일' },
  { value: 'secret', label: '내부 메모', disabled: true },
];

function fixture() {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const list = side => node.querySelector(`[data-side="${side}"] [aria-describedby][tabindex], [data-side="${side}"] [role="listbox"]`);
  const options = side => [...node.querySelectorAll(`[data-side="${side}"] [role="option"]`)];
  const name = option => option.querySelector('.idsTransferList-label').textContent;
  return {
    node, list, options,
    render: element => act(async () => root.render(element)),
    dispose: async () => { await act(async () => root.unmount()); node.remove(); },
    names: side => options(side).map(name),
    checked: side => options(side).filter(item => item.getAttribute('aria-selected') === 'true').map(name),
    option: (side, label) => options(side).find(item => name(item) === label),
    button: text => [...node.querySelectorAll('button')].find(item => (item.getAttribute('aria-label') ?? item.textContent).endsWith(text)),
    search: side => node.querySelector(`[data-side="${side}"] input[type="search"]`),
    summary: side => node.querySelector(`[data-side="${side}"] .idsTransferList-summary`).textContent,
    status: () => node.querySelector('[role="status"]').textContent,
  };
}
const click = (element, init = {}) => act(async () => {
  assert.ok(element, 'the element exists');
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
});
const key = async (element, value, init = {}) => {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...init });
  await act(async () => element.dispatchEvent(event));
  return event;
};
const type = (input, value) => act(async () => {
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const base = { items, label: '표시할 열' };
async function run(element, body) {
  const f = fixture();
  try { await f.render(element); await body(f); } finally { await f.dispose(); }
}

test('the target follows the value order and the source keeps the item order', () =>
  run(h(TransferList, { ...base, defaultValue: ['date', 'no', 'client'] }), async f => {
    assert.deepEqual(f.names('target'), ['접수일', '접수 번호', '거래처명']);
    assert.deepEqual(f.names('source'), ['담당자', '금액', '내부 메모']);
    assert.equal(f.summary('source'), '전체 3개');
    const group = f.node.querySelector('fieldset');
    assert.equal(document.getElementById(group.getAttribute('aria-labelledby')).textContent, '표시할 열');
    assert.equal(f.list('target').getAttribute('aria-label'), '선택한 항목');
  }));

test('checked items move in display order, and a returned item takes its old place', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, defaultValue: ['no'], onValueChange: value => changes.push(value) }), async f => {
    assert.equal(f.button('추가').disabled, true);
    await click(f.option('source', '접수일'));
    await click(f.option('source', '담당자'));
    assert.deepEqual(changes, [], 'checking does not change the value');
    assert.equal(f.summary('source'), '전체 5개 · 체크 2개');
    await click(f.button('체크한 항목 2개 추가'));
    assert.deepEqual(changes, [['no', 'owner', 'date']]);
    assert.deepEqual(f.checked('target'), []);
    assert.equal(f.status(), '2개를 추가했습니다. 선택한 항목은 모두 3개입니다.');
    await click(f.option('target', '담당자'));
    await click(f.button('체크한 항목 1개 제거'));
    assert.deepEqual(f.names('source'), ['거래처명', '담당자', '금액', '내부 메모']);
    assert.deepEqual(f.checked('source'), []);
  });
});

test('disabled items stay in their list and still count toward the value', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, defaultValue: ['no'], onValueChange: value => changes.push(value) }), async f => {
    await click(f.option('source', '내부 메모'));
    assert.deepEqual(f.checked('source'), []);
    await click(f.button('4개 모두 추가'));
    assert.deepEqual(changes.at(-1), ['no', 'client', 'owner', 'amount', 'date']);
    assert.deepEqual(f.names('source'), ['내부 메모']);
    await click(f.button('4개 모두 제거'));
    assert.deepEqual(changes.at(-1), ['no']);
    assert.equal(f.button('모두 제거').disabled, true);
  });
});

test('move all covers the search results; checked items keep across searches', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, onValueChange: value => changes.push(value) }), async f => {
    await click(f.option('source', '금액'));
    await type(f.search('source'), '영업1팀');
    assert.deepEqual(f.names('source'), ['담당자'], 'descriptions match without spaces');
    assert.equal(f.summary('source'), '전체 6개 · 검색 결과 1개 · 체크 1개(검색 결과 밖 1개)');
    assert.equal(f.status(), '선택 가능한 항목 검색 결과 1개');
    await click(f.button('검색 결과 1개 모두 추가'));
    assert.deepEqual(changes.at(-1), ['owner']);
    assert.equal(f.list('source').getAttribute('role'), 'group');
    assert.match(f.list('source').textContent, /검색 결과가 없습니다/);
    await click(f.button('체크한 항목 1개 추가'));
    assert.deepEqual(changes.at(-1), ['owner', 'amount']);
  });
});

test('the heading checkbox covers enabled results and shows a partial state', () =>
  run(h(TransferList, base), async f => {
    const all = f.node.querySelector('[data-side="source"] .idsTransferList-heading input');
    await click(f.option('source', '금액'));
    assert.equal(all.indeterminate, true);
    await click(all);
    assert.deepEqual(f.checked('source'), ['거래처명', '담당자', '금액', '접수일']);
    assert.equal(all.checked, true);
    await click(all);
    assert.deepEqual(f.checked('source'), []);
  }));

test('checked items move as a block, stop at the edge and cannot be ordered while filtered', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, defaultValue: ['client', 'owner', 'amount', 'date'], onValueChange: value => changes.push(value) }), async f => {
    await click(f.option('target', '담당자'));
    await click(f.option('target', '접수일'));
    await click(f.button('위로'));
    assert.deepEqual(changes.at(-1), ['owner', 'client', 'date', 'amount']);
    assert.equal(f.status(), '2개의 순서를 바꿨습니다. 첫 항목은 4개 중 1번째입니다.');
    await click(f.button('위로'));
    assert.deepEqual(changes.at(-1), ['owner', 'date', 'client', 'amount']);
    assert.equal(f.button('위로').disabled, true);
    assert.deepEqual(f.checked('target'), ['담당자', '접수일']);
    await type(f.search('target'), '담');
    assert.equal(f.button('아래로').disabled, true);
    assert.match(f.summary('target'), /검색어를 지우면 순서를 바꿀 수 있습니다/);
    const count = changes.length;
    await key(f.list('target'), 'ArrowDown', { altKey: true });
    assert.equal(changes.length, count);
  });
});

test('undo walks back moves and orders one change at a time', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, defaultValue: ['client'], onValueChange: value => changes.push(value) }), async f => {
    assert.equal(f.button('되돌리기').disabled, true);
    await click(f.option('source', '금액'));
    await click(f.button('1개 추가'));
    await click(f.option('target', '금액'));
    await click(f.button('위로'));
    await click(f.button('모두 제거'));
    assert.deepEqual(changes.at(-1), []);
    await click(f.button('되돌리기'));
    assert.deepEqual(changes.at(-1), ['amount', 'client']);
    await click(f.button('되돌리기'));
    assert.deepEqual(changes.at(-1), ['client', 'amount']);
    await click(f.button('되돌리기'));
    assert.deepEqual(changes.at(-1), ['client']);
    assert.equal(f.button('되돌리기').disabled, true);
  });
});

test('a controlled owner may reject a change; undo and checks stay with the value in effect', async () => {
  let reject = false;
  let external;
  const Owner = () => {
    const [value, setValue] = React.useState(['client']);
    external = setValue;
    return h(TransferList, { ...base, value, onValueChange: next => { if (!reject) setValue(next); } });
  };
  await run(h(Owner), async f => {
    await click(f.option('source', '담당자'));
    await click(f.button('1개 추가'));
    reject = true;
    await click(f.option('source', '금액'));
    const status = f.status();
    await click(f.button('1개 추가'));
    assert.deepEqual(f.names('target'), ['거래처명', '담당자']);
    assert.deepEqual(f.checked('source'), ['금액'], 'a rejected move keeps the check');
    assert.equal(f.status(), status, 'nothing is announced');
    reject = false;
    await click(f.button('되돌리기'));
    assert.deepEqual(f.names('target'), ['거래처명']);
    await act(async () => external(['date']));
    assert.equal(f.button('되돌리기').disabled, true, 'a value set by the app is not undone');
  });
});

test('undo does not move an item that was disabled afterwards', () =>
  run(h(TransferList, base), async f => {
    await click(f.option('source', '금액'));
    await click(f.button('1개 추가'));
    assert.equal(f.button('되돌리기').disabled, false);
    await f.render(h(TransferList, { ...base, items: items.map(item => ({ ...item, disabled: true })) }));
    assert.equal(f.button('되돌리기').disabled, true);
  }));

test('values without an item are kept in place but neither shown nor submitted', async () => {
  const changes = [];
  await run(h('form', null, h(TransferList, { ...base, name: 'column', defaultValue: ['client', 'gone', 'date', 'date'], onValueChange: value => changes.push(value) })), async f => {
    const submitted = () => new FormData(f.node.querySelector('form')).getAll('column');
    assert.deepEqual(f.names('target'), ['거래처명', '접수일']);
    assert.deepEqual(submitted(), ['client', 'date']);
    await click(f.option('target', '접수일'));
    await click(f.button('위로'));
    assert.deepEqual(changes.at(-1), ['date', 'gone', 'client']);
    assert.deepEqual(submitted(), ['date', 'client']);
  });
});

test('arrow keys, Space, ranges, Enter and Alt+arrows work without leaving the list', async () => {
  const changes = [];
  await run(h(TransferList, { ...base, onValueChange: value => changes.push(value) }), async f => {
    const list = f.list('source');
    const current = side => document.getElementById(f.list(side).getAttribute('aria-activedescendant')).querySelector('.idsTransferList-label').textContent;
    await act(async () => list.focus());
    assert.equal(current('source'), '접수 번호');
    await key(list, 'Enter');
    assert.deepEqual(changes, [], 'a disabled item does not move');
    await key(list, 'ArrowDown');
    await key(list, 'ArrowDown');
    await key(list, 'Enter');
    assert.deepEqual(changes.at(-1), ['owner'], 'without checks Enter moves the current item');
    assert.equal(document.activeElement, list);
    assert.equal(current('source'), '금액', 'the next item takes its place');
    await key(list, ' ');
    await key(list, 'ArrowUp', { shiftKey: true });
    assert.deepEqual(f.checked('source'), ['거래처명', '금액']);
    await key(list, 'End');
    assert.equal(current('source'), '내부 메모');
    await key(list, 'a', { ctrlKey: true });
    assert.deepEqual(f.checked('source'), ['거래처명', '금액', '접수일']);
    await key(list, 'Enter');
    assert.deepEqual(changes.at(-1), ['owner', 'client', 'amount', 'date']);
    const target = f.list('target');
    await act(async () => target.focus());
    await key(target, 'End');
    const event = await key(target, 'ArrowUp', { altKey: true });
    assert.equal(event.defaultPrevented, true);
    assert.deepEqual(changes.at(-1), ['owner', 'client', 'date', 'amount']);
    assert.equal(current('target'), '접수일');
    assert.equal(f.status(), '4개 중 3번째로 옮겼습니다.');
    await key(target, '거');
    assert.equal(current('target'), '거래처명');
  });
});

test('Shift+click checks the range from the current item', () =>
  run(h(TransferList, base), async f => {
    await click(f.option('source', '거래처명'));
    await click(f.option('source', '내부 메모'), { shiftKey: true });
    assert.deepEqual(f.checked('source'), ['거래처명', '담당자', '금액', '접수일']);
  }));

test('focus returns to the list when a pressed button has nothing left to do', () =>
  run(h(TransferList, { ...base, defaultValue: ['client', 'owner'] }), async f => {
    await click(f.option('source', '금액'));
    const add = f.button('1개 추가');
    await act(async () => add.focus());
    await click(add);
    assert.equal(document.activeElement, f.list('source'));
    await click(f.option('target', '금액'));
    const up = f.button('위로');
    await act(async () => up.focus());
    await click(up);
    assert.equal(document.activeElement, up, 'the button can be pressed again');
    await click(up);
    assert.equal(document.activeElement, f.list('target'));
  }));

test('required blocks an empty submit, explains it and clears with the first item', () =>
  run(h('form', null, h(TransferList, { ...base, name: 'column', required: true, helperText: '도움말' })), async f => {
    const form = f.node.querySelector('form');
    const group = f.node.querySelector('fieldset');
    assert.equal(group.hasAttribute('aria-invalid'), false);
    let valid;
    await act(async () => { valid = form.checkValidity(); });
    assert.equal(valid, false);
    assert.equal(f.node.querySelector('.idsField-error').textContent, '항목을 하나 이상 추가하세요.');
    assert.equal(group.getAttribute('aria-invalid'), 'true');
    assert.equal(document.activeElement, f.list('source'));
    await click(f.option('source', '금액'));
    await click(f.button('1개 추가'));
    assert.equal(f.node.querySelector('.idsField-error'), null);
    assert.equal(form.checkValidity(), true);
  }));

test('a native reset restores the default value, order, checks, searches and history', () =>
  run(h('form', null, h(TransferList, { ...base, name: 'column', defaultValue: ['date', 'client'] })), async f => {
    const form = f.node.querySelector('form');
    await click(f.option('source', '금액'));
    await click(f.button('1개 추가'));
    await click(f.option('target', '접수일'));
    await type(f.search('target'), '접수');
    await act(async () => { form.reset(); await new Promise(resolve => setTimeout(resolve)); });
    assert.deepEqual(f.names('target'), ['접수일', '거래처명']);
    assert.deepEqual(f.checked('target'), []);
    assert.equal(f.search('target').value, '');
    assert.equal(f.button('되돌리기').disabled, true);
    assert.deepEqual([...new FormData(form)], [['column', 'date'], ['column', 'client']], 'searches and checks are not submitted');
  }));

test('read-only keeps browsing and submits; disabled leaves the form', async () => {
  const changes = [];
  const app = props => h('form', null, h(TransferList, { ...base, name: 'column', defaultValue: ['client'], onValueChange: value => changes.push(value), ...props }));
  await run(app({ readOnly: true, required: true }), async f => {
    const submitted = () => new FormData(f.node.querySelector('form')).getAll('column');
    assert.deepEqual([...f.node.querySelectorAll('button:not([hidden])')], []);
    assert.equal(f.node.querySelector('input[type="checkbox"]'), null);
    await key(f.list('source'), 'ArrowDown');
    await key(f.list('source'), ' ');
    await key(f.list('source'), 'Enter');
    await key(f.list('target'), 'Enter');
    await type(f.search('source'), '금액');
    assert.deepEqual(f.names('source'), ['금액']);
    assert.deepEqual(submitted(), ['client']);
    await f.render(app({ disabled: true }));
    await click(f.options('source')[0]);
    assert.deepEqual(f.checked('source'), []);
    assert.deepEqual(submitted(), []);
    assert.ok([...f.node.querySelectorAll('button')].every(button => button.disabled || button.hidden));
    // An outer fieldset disables the controls natively; the list follows it too.
    await f.render(h('fieldset', { disabled: true }, h(TransferList, { ...base, onValueChange: value => changes.push(value) })));
    await click(f.option('source', '금액'));
    await key(f.list('source'), 'Enter');
    assert.deepEqual(f.checked('source'), []);
    assert.deepEqual(changes, []);
  });
});

test('ref, id, data-*, classes, focus events and messages follow the shared contract', async () => {
  const ref = React.createRef();
  const events = [];
  await run(h(LocaleProvider, { locale: 'en', messages: { transferList: { undo: 'Step back' } } }, h(TransferList, {
    ...base, ref, id: 'columns', 'data-testid': 'x', className: 'app', classNames: { list: 'list', item: 'item', error: 'error' }, error: 'Failed',
    'aria-describedby': 'outside', onFocus: () => events.push('focus'), onBlur: () => events.push('blur'),
  })), async f => {
    assert.equal(ref.current, f.node.querySelector('fieldset#columns[data-testid="x"].idsTransferList-root.app'));
    assert.equal(f.node.querySelectorAll('.list').length, 2);
    assert.equal(f.node.querySelectorAll('.item').length, items.length);
    assert.match(ref.current.getAttribute('aria-describedby'), /^outside /);
    assert.equal(f.node.querySelector('.idsField-error.error').textContent, 'Failed');
    assert.ok(f.button('Step back'));
    assert.ok(f.button('Add all 4 items'));
    await act(async () => f.search('source').focus());
    await act(async () => f.list('target').focus());
    await act(async () => f.list('target').blur());
    assert.deepEqual(events, ['focus', 'blur']);
  });
});

test('server markup hydrates without warnings', async () => {
  const node = document.createElement('div');
  document.body.append(node);
  const element = h(React.StrictMode, null, h(TransferList, { ...base, defaultValue: ['client'], required: true }));
  node.innerHTML = renderToString(element);
  const errors = [];
  const { error } = console;
  console.error = (...args) => errors.push(args.join(' '));
  let root;
  try { await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: value => errors.push(String(value)) }); }); }
  finally { console.error = error; }
  assert.deepEqual(errors, []);
  await act(async () => root.unmount());
  node.remove();
});
