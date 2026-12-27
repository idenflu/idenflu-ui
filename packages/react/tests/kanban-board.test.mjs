import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLDialogElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = await import('react');
const { createRoot, hydrateRoot } = await import('react-dom/client');
const { renderToString } = await import('react-dom/server');
const { KanbanBoard, LocaleProvider, moveKanbanBoardCard } = await import('../dist/index.js');
const { act, createElement: h } = React;
after(() => dom.window.close());

const columns = [{ id: 'todo', title: '할 일' }, { id: 'doing', title: '진행 중' }, { id: 'done', title: '완료' }];
const cards = [
  { id: 'a', title: '입고', columnId: 'todo' },
  { id: 'x', title: '반품', columnId: 'doing' },
  { id: 'b', title: '검수', columnId: 'todo' },
  { id: 'c', title: '포장', columnId: 'todo' },
];
const assignees = [{ id: 'kim', name: '김서연' }, { id: 'lee', name: '이하늘' }];
const ids = (list, columnId) => list.filter(card => card.columnId === columnId).map(card => card.id).join('');

async function using(run) {
  const node = document.createElement('div');
  document.body.append(node);
  const root = createRoot(node);
  const f = {
    node,
    render: element => act(async () => root.render(element)),
    get status() { return node.querySelector('[role="status"]').textContent; },
    /** Card titles of each column, in order. */
    get board() { return [...node.querySelectorAll('ul')].map(list => [...list.querySelectorAll('[data-kanban-card]')].map(card => card.dataset.kanbanCard).join('')); },
    card: id => node.querySelector(`[data-kanban-card="${id}"]`),
    part: (id, part) => f.card(id).querySelector(`[data-kanban-part="${part}"]`),
    click: element => act(async () => element.click()),
    focus: element => act(async () => element.focus()),
    async key(...keys) {
      for (const key of keys) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        await act(async () => { document.activeElement.dispatchEvent(event); });
        // jsdom does not turn Enter on a button into a click.
        if (key === 'Enter' && !event.defaultPrevented) await act(async () => document.activeElement.click());
      }
    },
    async menu(id, name) {
      await f.click(f.part(id, 'menu'));
      const item = [...f.card(id).querySelectorAll('[role="menuitem"]')].find(element => element.textContent.startsWith(name));
      assert.ok(item, name);
      if (!item.disabled) await f.click(item);
      return item;
    },
  };
  try { await run(f); } finally { await act(async () => root.unmount()); node.remove(); }
}

/** An app that keeps the cards and records every change. */
function App({ seen, ...props }) {
  const [value, setValue] = React.useState(props.cards ?? cards);
  App.set = setValue;
  return h(KanbanBoard, { label: '작업', columns, ...props, cards: value, onCardsChange: (next, change) => { seen?.push([next, change]); setValue(next); } });
}

test('moveKanbanBoardCard moves one card and keeps every other card in order', () => {
  const move = (cardId, toColumnId, toIndex) => moveKanbanBoardCard(cards, { cardId, toColumnId, toIndex });
  assert.equal(ids(move('a', 'todo', 1), 'todo'), 'bac');
  assert.equal(ids(move('c', 'todo', 0), 'todo'), 'cab');
  assert.equal(ids(move('a', 'doing', 0), 'doing'), 'ax');
  assert.equal(ids(move('a', 'doing', 9), 'doing'), 'xa');
  assert.equal(ids(move('a', 'done', 0), 'done'), 'a');
  assert.deepEqual(move('missing', 'done', 0), cards);
  assert.equal(move('a', 'todo', 2).find(card => card.id === 'a'), cards[0]);
  assert.equal(cards[0].columnId, 'todo');
  // Taking a move back restores its column even after another card moved.
  const later = moveKanbanBoardCard(move('b', 'done', 0), { cardId: 'x', toColumnId: 'done', toIndex: 1 });
  const back = moveKanbanBoardCard(later, { cardId: 'b', toColumnId: 'todo', toIndex: 1 });
  assert.deepEqual([ids(back, 'todo'), ids(back, 'done')], ['abc', 'x']);
});

test('KanbanBoard server markup hydrates, names its parts and follows the language', async () => {
  const element = h(LocaleProvider, { locale: 'en' }, h(KanbanBoard, { label: 'Work', columns: [{ id: 'todo', title: 'To do', limit: 2 }, { id: 'done', title: 'Done' }], defaultCards: [{ id: 'a', title: 'Receive', columnId: 'todo' }, { id: 'lost', title: 'Lost', columnId: 'none' }], assignees, id: 'board', 'data-kind': 'work' }));
  const node = document.createElement('div');
  node.innerHTML = renderToString(element);
  document.body.append(node);
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(node, element, { onRecoverableError: error => errors.push(error) }); });
  try {
    assert.deepEqual(errors, []);
    const board = node.querySelector('#board[data-kind="work"]');
    assert.equal(board.getAttribute('aria-label'), 'Work');
    const [todo, done] = board.querySelectorAll('[role="group"]');
    assert.equal(todo.getAttribute('aria-labelledby').split(' ').map(id => document.getElementById(id).textContent).join(' '), 'To do 1 card / max 2');
    assert.match(done.textContent, /No cards\./);
    const handle = node.querySelector('[data-kanban-part="handle"]');
    assert.equal(handle.getAttribute('aria-label'), 'Move Receive');
    assert.match(document.getElementById(handle.getAttribute('aria-describedby')).textContent, /arrow keys/);
    assert.equal(node.querySelectorAll('[data-kanban-card]').length, 1);
  } finally { await act(async () => root.unmount()); node.remove(); }
});

test('the handle picks a card up, chooses a place with the arrow keys and drops it once', () => using(async f => {
  const seen = [];
  await f.render(h(App, { seen }));
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter');
  assert.equal(f.part('a', 'handle').getAttribute('aria-pressed'), 'true');
  assert.equal(f.status, '‘할 일’ 열, 3장 중 1번째');
  await f.key('ArrowDown', 'ArrowDown', 'ArrowDown');
  assert.equal(f.status, '‘할 일’ 열, 3장 중 3번째');
  await f.key('ArrowRight');
  assert.equal(f.status, '‘진행 중’ 열, 2장 중 2번째');
  await f.key('Home');
  assert.deepEqual(f.board, ['abc', 'x', '']);
  assert.equal(seen.length, 0);
  await f.key('Enter');
  assert.deepEqual(f.board, ['bc', 'ax', '']);
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0][1], { type: 'move', card: cards[0], fromColumnId: 'todo', fromIndex: 0, toColumnId: 'doing', toIndex: 0 });
  assert.equal(f.status, '‘입고’ 카드를 ‘진행 중’ 열로 옮겼습니다. 2장 중 1번째입니다.');
  assert.equal(document.activeElement, f.part('a', 'handle'));
  // Within a column the place counts without the card itself.
  await f.key('Enter', 'End', 'Enter');
  assert.deepEqual(f.board, ['bc', 'xa', '']);
}));

test('Escape, leaving the handle and dropping in place change nothing', () => using(async f => {
  const seen = [];
  await f.render(h(App, { seen }));
  for (const finish of [() => f.key('Escape'), () => f.focus(f.part('b', 'handle')), () => f.key('ArrowLeft', 'Enter')]) {
    await f.focus(f.part('a', 'handle'));
    await f.key('Enter', 'ArrowRight');
    await finish();
    assert.equal(f.part('a', 'handle').getAttribute('aria-pressed'), 'false');
    assert.equal(f.status, '‘입고’ 카드는 원래 위치에 있습니다.');
    assert.equal(f.node.querySelector('[data-moving]'), null);
  }
  assert.equal(seen.length, 0);
  assert.deepEqual(f.board, ['abc', 'x', '']);
}));

test('the menu offers every move without dragging and keeps the focus on its button', () => using(async f => {
  const seen = [];
  await f.render(h(App, { seen }));
  assert.equal((await f.menu('a', '위로 이동')).disabled, true);
  await f.click(f.part('a', 'menu'));
  await f.menu('b', '위로 이동');
  assert.deepEqual(f.board, ['bac', 'x', '']);
  await f.menu('b', '맨 아래로 이동');
  assert.deepEqual(f.board, ['acb', 'x', '']);
  await f.menu('b', '‘완료’ 열로 이동');
  assert.deepEqual(f.board, ['ac', 'x', 'b']);
  assert.equal(document.activeElement, f.part('b', 'menu'));
  assert.equal(seen.length, 3);
}));

test('a full column and validateMove refuse a card and explain why', () => using(async f => {
  const seen = [];
  const limited = [columns[0], { ...columns[1], limit: 1 }, columns[2]];
  await f.render(h(App, { seen, columns: limited, validateMove: move => move.toColumnId === 'done' ? '검토가 필요합니다.' : null }));
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter', 'ArrowRight');
  assert.match(f.status, /이 열에는 카드를 최대 1장까지 둘 수 있습니다\.$/);
  assert.equal(f.node.querySelectorAll('[data-blocked="true"]').length, 1);
  // A refused drop keeps the card held so that another place can be chosen.
  await f.key('Enter');
  assert.equal(f.part('a', 'handle').getAttribute('aria-pressed'), 'true');
  await f.key('ArrowRight');
  assert.match(f.status, /검토가 필요합니다\.$/);
  await f.key('Escape');
  assert.equal((await f.menu('a', '‘완료’ 열로 이동')).textContent, '‘완료’ 열로 이동검토가 필요합니다.');
  assert.equal(seen.length, 0);
  // Order inside a full column can still change.
  await f.render(h(App, { key: 'full', seen, columns: [{ ...columns[0], limit: 3 }, columns[1], columns[2]] }));
  await f.menu('a', '아래로 이동');
  assert.deepEqual(f.board, ['bac', 'x', '']);
}));

test('a move the app ignores or takes back keeps the focus on the card', () => using(async f => {
  await f.render(h(KanbanBoard, { label: '작업', columns, cards }));
  await f.menu('a', '‘완료’ 열로 이동');
  assert.deepEqual(f.board, ['abc', 'x', '']);
  assert.equal(f.status, '‘입고’ 카드는 원래 위치에 있습니다.');

  await f.render(h(App, {}));
  await f.menu('a', '‘완료’ 열로 이동');
  await act(async () => App.set(current => current.map(card => card.id === 'a' ? { ...card, busy: true } : card)));
  assert.equal(f.card('a').getAttribute('aria-busy'), 'true');
  assert.equal(document.activeElement, f.part('a', 'menu'));
  await f.click(f.part('a', 'menu'));
  assert.equal(f.part('a', 'menu').getAttribute('aria-expanded'), 'false');
  await f.click(f.part('a', 'handle'));
  assert.equal(f.part('a', 'handle').getAttribute('aria-pressed'), 'false');
  await f.focus(f.part('a', 'menu'));
  await act(async () => App.set(cards));
  assert.deepEqual(f.board, ['abc', 'x', '']);
  assert.equal(document.activeElement, f.part('a', 'menu'));
  // A removed card leaves the focus on its column.
  await act(async () => App.set(cards.slice(1)));
  assert.equal(document.activeElement, f.node.querySelectorAll('[role="group"] [role="group"]')[0]);
}));

test('the app taking a held card away ends the move', () => using(async f => {
  await f.render(h(App, {}));
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter', 'ArrowDown');
  await act(async () => App.set(cards.map(card => card.id === 'a' ? { ...card, columnId: 'done' } : card)));
  assert.equal(f.node.querySelector('[data-moving]'), null);
  assert.equal(document.activeElement, f.part('a', 'handle'));
}));

test('an assignee is chosen, changed and cleared without touching other fields', () => using(async f => {
  const seen = [];
  await f.render(h(App, { seen, assignees }));
  const choose = async name => {
    await f.click(f.part('a', 'assignee'));
    await f.click([...document.querySelectorAll('[role="option"]')].find(option => option.textContent === name));
  };
  assert.equal(f.part('a', 'assignee').textContent, '담당자 없음');
  await choose('김서연');
  assert.equal(f.part('a', 'assignee').textContent, '김서연');
  await choose('이하늘');
  await choose('담당자 없음');
  assert.deepEqual(seen.map(([, change]) => [change.type, change.fromAssigneeId, change.toAssigneeId]), [
    ['assignee', null, 'kim'], ['assignee', 'kim', 'lee'], ['assignee', 'lee', null],
  ]);
  assert.deepEqual(seen[2][0][0], { ...cards[0], assigneeId: null });
}));

test('an uncontrolled board keeps its own cards, and disabled or read-only cards cannot move', () => using(async f => {
  const defaultCards = [...cards.slice(0, 3), { ...cards[3], disabled: true }];
  await f.render(h(KanbanBoard, { label: '작업', columns, defaultCards, renderCard: card => h('a', { href: '#' }, card.title), classNames: { column: 'app-column', card: 'app-card' }, className: 'app-board' }));
  await f.menu('a', '‘진행 중’ 열로 이동');
  assert.deepEqual(f.board, ['bc', 'xa', '']);
  assert.equal(f.card('c').querySelector('[data-kanban-part]'), null);
  assert.deepEqual(['.app-board', '.app-column', '.app-card'].map(selector => f.node.querySelectorAll(selector).length), [1, 3, 4]);
  await f.render(h(KanbanBoard, { label: '작업', columns, defaultCards, readOnly: true }));
  assert.equal(f.node.querySelector('button'), null);
  // The keyboard can still scroll a board without controls.
  assert.equal(f.node.querySelectorAll('[tabindex="0"]').length, 1);
}));

test('KanbanBoard types keep the fields of the app and tell the two changes apart', () => {
  const ts = createRequire(import.meta.url)('typescript');
  const program = ts.createProgram([fileURLToPath(new URL('./kanban-board.types.tsx', import.meta.url))], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], strict: true, skipLibCheck: true, noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => process.cwd(), getNewLine: () => '\n',
  }));
});
