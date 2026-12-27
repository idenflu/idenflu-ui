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
const { KanbanBoard, LocaleProvider, assignKanbanBoardCards, moveKanbanBoardCard, moveKanbanBoardCards, undoKanbanBoardChanges } = await import('../dist/index.js');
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
    /** Prints one tag on a failure. The whole document takes minutes. */
    focused: element => assert.ok(document.activeElement === element, `focus is on ${document.activeElement.outerHTML.slice(0, 160)}`),
    column: id => node.querySelector(`[data-kanban-column="${id}"]`),
    async type(value) {
      const input = document.activeElement;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      await act(async () => { input.dispatchEvent(new Event('input', { bubbles: true })); });
    },
    async columnMenu(id, name) {
      await f.click(f.column(id).querySelector('[data-kanban-part="columnMenu"]'));
      const item = [...f.column(id).querySelectorAll('[role="menuitem"]')].find(element => element.textContent.startsWith(name));
      assert.ok(item, name);
      if (item.disabled) await f.click(f.column(id).querySelector('[data-kanban-part="columnMenu"]'));
      else await f.click(item);
      return item;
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
  f.focused(f.part('a', 'handle'));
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
  f.focused(f.part('b', 'menu'));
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
  assert.equal(f.status, '‘입고’ 카드 이동을 요청했습니다. 반영되면 알려 드립니다.', 'the app may still be saving');

  await f.render(h(App, {}));
  await f.menu('a', '‘완료’ 열로 이동');
  await act(async () => App.set(current => current.map(card => card.id === 'a' ? { ...card, busy: true } : card)));
  assert.equal(f.card('a').getAttribute('aria-busy'), 'true');
  f.focused(f.part('a', 'menu'));
  await f.click(f.part('a', 'menu'));
  assert.equal(f.part('a', 'menu').getAttribute('aria-expanded'), 'false');
  await f.click(f.part('a', 'handle'));
  assert.equal(f.part('a', 'handle').getAttribute('aria-pressed'), 'false');
  await f.focus(f.part('a', 'menu'));
  await act(async () => App.set(cards));
  assert.deepEqual(f.board, ['abc', 'x', '']);
  f.focused(f.part('a', 'menu'));
  // A removed card leaves the focus on its column.
  await act(async () => App.set(cards.slice(1)));
  f.focused(f.node.querySelectorAll('[role="group"] [role="group"]')[0]);
}));

test('the app taking a held card away ends the move', () => using(async f => {
  await f.render(h(App, {}));
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter', 'ArrowDown');
  await act(async () => App.set(cards.map(card => card.id === 'a' ? { ...card, columnId: 'done' } : card)));
  assert.equal(f.node.querySelector('[data-moving]'), null);
  f.focused(f.part('a', 'handle'));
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

test('a bulk move gives the result of single moves, stops at the limit and is undone at once', () => {
  const list = [...cards, { id: 'd', title: '출고', columnId: 'todo', disabled: true }, { id: 'e', title: '보관', columnId: 'todo', busy: true }];
  const result = moveKanbanBoardCards(list, { cardIds: ['c', 'a', 'x', 'd', 'e'], toColumnId: 'done' });
  assert.equal(ids(result.cards, 'done'), 'axc');
  assert.deepEqual(result.refused.map(({ card, reason }) => [card.id, reason]), [['d', 'locked'], ['e', 'locked']]);
  let single = list;
  for (const { card, toColumnId, toIndex, fromIndex } of result.changes) {
    assert.equal(single.filter(item => item.columnId === card.columnId).findIndex(item => item.id === card.id), fromIndex);
    single = moveKanbanBoardCard(single, { cardId: card.id, toColumnId, toIndex });
  }
  for (const { id } of columns) assert.equal(ids(result.cards, id), ids(single, id));
  // Another card arrives before the undo, and stays.
  const later = [...result.cards, { id: 'n', title: '신규', columnId: 'todo' }];
  const back = undoKanbanBoardChanges(later, result.changes);
  assert.deepEqual(columns.map(({ id }) => ids(back, id)), ['abcden', 'x', '']);

  const limited = moveKanbanBoardCards(cards, { cardIds: ['a', 'b', 'c', 'x'], toColumnId: 'doing' }, {
    columns: [{ id: 'doing', limit: 2 }], validateMove: ({ card }) => card.id === 'a' ? '검토가 필요합니다.' : null,
  });
  assert.equal(ids(limited.cards, 'doing'), 'xb');
  assert.deepEqual(limited.refused.map(({ card, reason, message }) => [card.id, reason, message]), [['a', 'rule', '검토가 필요합니다.'], ['c', 'limit', undefined]]);
  // Ten thousand cards take one pass.
  const many = Array.from({ length: 10000 }, (_, index) => ({ id: String(index), title: '카드', columnId: index % 2 ? 'todo' : 'done' }));
  const moved = moveKanbanBoardCards(many, { cardIds: many.map(card => card.id), toColumnId: 'done' });
  assert.equal(ids(moved.cards, 'todo'), '');
  const restored = undoKanbanBoardChanges(moved.cards, moved.changes);
  for (const id of ['todo', 'done']) assert.equal(ids(restored, id), ids(many, id));
});

test('bulk undo keeps intervening changes and matches reversing the moves individually', () => {
  const list = Array.from({ length: 30 }, (_, index) => ({
    id: String(index), columnId: ['todo', 'doing', 'done'][index % 3], title: String(index),
  }));
  const result = moveKanbanBoardCards(list, {
    cardIds: list.filter((_, i) => i % 4 !== 0).map(card => card.id), toColumnId: 'done',
  });
  const edited = result.cards.filter(card => card.id !== '3').map(card => ({ ...card, title: card.title + '!' }));
  for (const current of [edited, edited.filter(card => card.columnId === 'done')]) {
    let expected = current;
    for (const move of [...result.changes].reverse()) {
      expected = moveKanbanBoardCard(expected, {
        cardId: move.card.id, toColumnId: move.fromColumnId, toIndex: move.fromIndex,
      });
    }
    assert.deepEqual(undoKanbanBoardChanges(current, result.changes), expected);
  }
});

test('a bulk assignment skips locked cards and its undo keeps later edits', () => {
  const list = [{ ...cards[0], assigneeId: 'kim' }, { ...cards[1], disabled: true }, cards[2], { ...cards[3], assigneeId: 'lee' }];
  const result = assignKanbanBoardCards(list, { cardIds: ['a', 'x', 'b', 'c'], assigneeId: 'lee' });
  assert.deepEqual(result.cards.map(card => card.assigneeId), ['lee', undefined, 'lee', 'lee']);
  assert.deepEqual([result.changes.length, result.refused.map(({ card }) => card.id).join('')], [2, 'x']);
  const back = undoKanbanBoardChanges(result.cards.map(card => ({ ...card, title: `${card.title}!` })), result.changes);
  assert.deepEqual(back.map(card => [card.title, card.assigneeId ?? null]), [['입고!', 'kim'], ['반품!', null], ['검수!', null], ['포장!', 'lee']]);
  // A deleted card stays deleted.
  assert.equal(undoKanbanBoardChanges([], result.changes).length, 0);
});

test('a filter hides cards but keeps their order and the limit of the column', () => using(async f => {
  const seen = [];
  const props = { seen, columns: [columns[0], { ...columns[1], limit: 1 }, columns[2]], filterCard: card => card.id !== 'b' && card.id !== 'x' };
  await f.render(h(App, props));
  assert.deepEqual(f.board, ['ac', '', '']);
  assert.match(f.column('todo').textContent, /3장.*2장 표시/);
  assert.match(f.column('doing').textContent, /1장 \/ 최대 1장.*가득 참.*조건에 맞는 카드가 없습니다\./);
  assert.equal((await f.menu('a', '‘진행 중’ 열로 이동')).disabled, true);
  await f.click(f.part('a', 'menu'));
  await f.menu('a', '아래로 이동');
  // The hidden card keeps its place before the last shown one.
  assert.equal(ids(seen[0][0], 'todo'), 'bca');
  assert.equal(seen[0][1].toIndex, 2);
}));

test('a sorted board shows its own order and still moves cards between columns', () => using(async f => {
  const seen = [];
  const compareCards = (a, b) => b.id.localeCompare(a.id);
  await f.render(h(App, { seen, compareCards }));
  assert.deepEqual(f.board, ['cba', 'x', '']);
  await f.click(f.part('a', 'menu'));
  assert.doesNotMatch(f.card('a').querySelector('[role="menu"]').textContent, /위로 이동/);
  await f.click(f.part('a', 'menu'));
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter', 'ArrowUp', 'Enter');
  assert.equal(seen.length, 0);
  if (f.part('a', 'handle').getAttribute('aria-pressed') === 'true') await f.key('Escape');
  await f.menu('b', '‘진행 중’ 열로 이동');
  // The sort decides the place on screen. The app keeps the card at the end of the column.
  assert.deepEqual(f.board, ['ca', 'xb', '']);
  assert.equal(ids(seen[0][0], 'doing'), 'xb');
  await f.render(h(App, { seen }));
  assert.deepEqual(f.board, ['ac', 'xb', '']);
}));

test('swimlanes group the cards, and another lane changes the field of the card', () => using(async f => {
  const seen = [];
  const list = [{ ...cards[0], team: 'in' }, { ...cards[1], team: 'out' }, { ...cards[2], team: 'out' }, cards[3]];
  const swimlanes = { lanes: [{ id: 'in', title: '입고팀' }, { id: 'out', title: '출고팀' }], getLaneId: card => card.team, setLaneId: (card, team) => ({ ...card, team }) };
  await f.render(h(App, { seen, cards: list, swimlanes }));
  // Lanes of the first column, then of the second. Cards of no lane come last.
  assert.deepEqual(f.board, ['a', 'b', 'c', '', 'x', '', '', '', '']);
  assert.equal(f.node.querySelector('ul').getAttribute('aria-labelledby').split(' ').map(id => document.getElementById(id).textContent).join(' '), '입고팀 할 일');
  // Every column has its own grid column, or the headings of the lanes push them aside.
  assert.deepEqual([...f.node.querySelectorAll('[data-kanban-column]')].map(column => column.style.gridColumn), ['1', '2', '3']);
  await f.menu('a', '‘출고팀’ 묶음으로 이동');
  assert.deepEqual(f.board.slice(0, 3), ['', 'ba', 'c']);
  const [after, change] = seen[0];
  assert.deepEqual([change.fromLaneId, change.toLaneId, change.laneCard.team, change.card.team], ['in', 'out', 'out', 'in']);
  const back = undoKanbanBoardChanges(after, [change]);
  assert.deepEqual(columns.map(({ id }) => ids(back, id)), ['abc', 'x', '']);
  assert.deepEqual(back.find(card => card.id === 'a'), list[0]);
  await f.focus(f.part('a', 'handle'));
  await f.key('Enter', 'ArrowRight');
  assert.match(f.status, /^‘출고팀’ 묶음, ‘진행 중’ 열/);
  await f.key('Enter');
  assert.equal(seen[1][0].find(card => card.id === 'a').columnId, 'doing');

  // Without setLaneId a card stays in its lane.
  await f.render(h(App, { key: 'fixed', seen, cards: list, swimlanes: { ...swimlanes, setLaneId: undefined } }));
  await f.click(f.part('a', 'menu'));
  assert.doesNotMatch(f.card('a').querySelector('[role="menu"]').textContent, /묶음으로/);
}));

test('a new card is typed below its column, one after another', () => using(async f => {
  const drafts = [];
  const Board = () => {
    const [value, setValue] = React.useState(cards);
    return h(KanbanBoard, { label: '작업', columns: [{ ...columns[0], limit: 5 }, columns[1], { ...columns[2], hideCardAdd: true }], cards: value, onCardsChange: setValue,
      onCardAdd: draft => { drafts.push(draft); setValue([...value, { id: `n${drafts.length}`, ...draft }]); } });
  };
  await f.render(h(Board));
  const add = id => f.column(id).querySelector('[data-kanban-part^="add:"]');
  assert.equal(add('done'), null);
  assert.equal(add('todo').getAttribute('aria-label'), '‘할 일’에 카드 추가');
  await f.click(add('todo'));
  assert.equal(document.activeElement.placeholder, '새 카드 제목');
  await f.key('Enter');
  assert.equal(drafts.length, 0);
  // Enter that ends a Korean composition adds nothing.
  await f.type('  라벨 확인 ');
  const composing = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true });
  await act(async () => { document.activeElement.dispatchEvent(composing); });
  assert.equal(drafts.length, 0);
  await f.key('Enter');
  assert.deepEqual(drafts, [{ title: '라벨 확인', columnId: 'todo' }]);
  assert.equal(f.status, '‘할 일’ 열에 ‘라벨 확인’ 카드를 추가했습니다.');
  assert.equal(document.activeElement.value, '');
  await f.type('송장 확인');
  await f.key('Enter');
  assert.deepEqual(f.board, ['abcn1n2', 'x', '']);
  // The column is full now. The text stays until the user gives it up.
  await f.type('하나 더');
  await f.key('Enter');
  assert.equal(drafts.length, 2);
  assert.match(f.column('todo').textContent, /최대 5장까지/);
  await f.key('Escape');
  f.focused(add('todo'));
  assert.equal(add('todo').getAttribute('aria-disabled'), 'true');
  await f.click(add('todo'));
  assert.equal(f.column('todo').querySelector('input'), null);
}));

test('columns are renamed, ordered, added and removed, and cards are never lost', () => using(async f => {
  const seen = [];
  const Board = props => {
    const [value, setValue] = React.useState([columns[0], { ...columns[1], locked: true }, columns[2]]);
    return h(KanbanBoard, { label: '작업', columns: value, defaultCards: cards, onColumnsChange: (next, change) => { seen.push(change); setValue(next); }, ...props });
  };
  await f.render(h(Board, { filterCard: () => false }));
  const titles = () => [...f.node.querySelectorAll('.idsKanbanBoard-columnTitle')].map(title => title.textContent).join(' ');
  // Hidden cards still protect the column.
  const remove = await f.columnMenu('todo', '열 삭제');
  assert.deepEqual([remove.disabled, remove.textContent], [true, '열 삭제카드를 모두 옮긴 뒤 삭제할 수 있습니다.']);
  assert.equal((await f.columnMenu('doing', '이름 바꾸기')).disabled, true);
  assert.equal((await f.columnMenu('todo', '앞으로 이동')).disabled, true);

  await f.columnMenu('todo', '이름 바꾸기');
  assert.equal(document.activeElement.value, '할 일');
  await f.type('완료');
  await f.key('Enter');
  assert.match(f.column('todo').textContent, /이미 있는 열 이름입니다\./);
  await f.type('접수');
  await f.key('Enter');
  f.focused(f.column('todo').querySelector('[data-kanban-part="columnMenu"]'));
  await f.columnMenu('todo', '뒤로 이동');
  assert.equal(titles(), '진행 중 접수 완료');
  await f.columnMenu('done', '열 삭제');
  assert.equal(titles(), '진행 중 접수');
  assert.ok(f.node.contains(document.activeElement));
  await f.click(f.node.querySelector('[data-kanban-part="addColumn"]'));
  await f.type('보류');
  await f.key('Enter');
  assert.equal(titles(), '진행 중 접수 보류');
  assert.equal(document.activeElement.getAttribute('aria-label'), '‘보류’ 열 메뉴');
  assert.deepEqual(seen.map(change => change.type), ['rename', 'move', 'remove', 'add']);
  assert.deepEqual([seen[0].title, seen[1].fromIndex, seen[1].toIndex, seen[2].index, seen[3].index], ['접수', 0, 1, 2, 2]);
  await f.render(h(Board, { readOnly: true }));
  assert.equal(f.node.querySelector('[data-kanban-part="columnMenu"], [data-kanban-part="addColumn"]'), null);
}));

test('a collapsed column hides its cards, still takes one and gives the focus back', () => using(async f => {
  const seen = [];
  const changed = [];
  await f.render(h(App, { seen, collapsible: true, defaultCollapsedColumnIds: ['doing', 'gone'], onCollapsedColumnIdsChange: next => changed.push(next) }));
  assert.deepEqual(f.board, ['abc', '']);
  await f.menu('a', '‘진행 중’ 열로 이동');
  assert.equal(ids(seen[0][0], 'doing'), 'xa');
  const button = f.column('doing').querySelector('[data-kanban-part="expand"]');
  assert.deepEqual([button.getAttribute('aria-label'), button.getAttribute('aria-expanded')], ['‘진행 중’ 열 펼치기', 'false']);
  f.focused(button);
  await f.click(button);
  assert.deepEqual(f.board, ['bc', 'xa', '']);
  const collapse = f.column('done').querySelector('[data-kanban-part="collapse"]');
  await f.focus(collapse);
  await f.click(collapse);
  assert.deepEqual(changed, [[], ['done']]);
  f.focused(f.column('done').querySelector('[data-kanban-part="expand"]'));
}));

test('cards are selected and opened, and actionsRef moves the focus', () => using(async f => {
  const selected = [];
  const opened = [];
  const actionsRef = React.createRef();
  const list = cards.map(card => card.id === 'c' ? { ...card, disabled: true } : card);
  const props = { cards: list, selectable: true, defaultSelectedCardIds: ['b', 'gone'], onSelectedCardIdsChange: next => selected.push(next), onCardOpen: card => opened.push(card.id), actionsRef, collapsible: true, defaultCollapsedColumnIds: ['doing'], filterCard: card => card.id !== 'b' };
  await f.render(h(App, props));
  assert.equal(f.part('c', 'select').disabled, true);
  await f.click(f.part('a', 'select'));
  assert.deepEqual(selected, [['b', 'a']]);
  assert.equal(f.card('a').dataset.selected, 'true');
  await f.click(f.part('a', 'title'));
  await f.click(f.part('c', 'title'));
  assert.deepEqual(opened, ['a', 'c']);
  let result;
  await act(async () => { result = ['c', 'b', 'x', 'missing'].map(id => actionsRef.current.focusCard(id)); });
  // A hidden card, a card in a collapsed column and an unknown one keep the focus.
  assert.deepEqual(result, [true, false, false, false]);
  f.focused(f.part('c', 'title'));
  await act(async () => { result = [actionsRef.current.focusColumn('missing'), actionsRef.current.focusColumn('done')]; });
  assert.deepEqual(result, [false, true]);
  f.focused(f.column('done'));
}));

test('a column tells how close it is to its limit in words', () => using(async f => {
  const at = limit => f.render(h(KanbanBoard, { label: '작업', columns: [{ ...columns[0], limit }], cards }));
  for (const [limit, state, words] of [[9, null, null], [4, 'near', '1장 더 가능'], [3, 'full', '가득 참'], [2, 'exceeded', '1장 초과']]) {
    await at(limit);
    const column = f.column('todo');
    assert.equal(column.getAttribute('data-limit'), state);
    const id = column.getAttribute('aria-describedby');
    assert.equal(id && document.getElementById(id).textContent, words);
  }
}));

test('the new controls follow the language', () => using(async f => {
  await f.render(h(LocaleProvider, { locale: 'en' }, h(KanbanBoard, { label: 'Work', columns: [{ id: 'todo', title: 'To do', limit: 2 }], defaultCards: [{ id: 'a', title: 'Receive', columnId: 'todo' }], onCardAdd() {}, onColumnsChange() {}, selectable: true, collapsible: true })));
  assert.doesNotMatch(f.node.innerHTML, /[가-힣]/);
  assert.match(f.node.textContent, /1 left.*Add card.*Add column/);
  assert.match(f.card('a').textContent, /Select Receive/);
}));

/** A board whose app stores nothing by itself. */
function Later({ seen = [], ...props }) {
  const [value, setValue] = React.useState(props.cards ?? cards);
  Later.set = next => act(async () => setValue(next));
  return h(KanbanBoard, { label: '작업', columns, ...props, cards: value, onCardsChange: (...args) => seen.push(args) });
}

test('a move that is stored later is announced then, whatever else changes before', () => using(async f => {
  const seen = [];
  await f.render(h(Later, { seen }));
  await f.menu('a', '‘완료’ 열로 이동');
  const asked = '‘입고’ 카드 이동을 요청했습니다. 반영되면 알려 드립니다.';
  assert.equal(f.status, asked);
  await Later.set(current => current.map(card => card.id === 'x' ? { ...card, title: '반품 2' } : card));
  assert.equal(f.status, asked);
  await act(async () => document.activeElement.blur());
  const other = document.createElement('input');
  document.body.append(other);
  await f.focus(other);
  await Later.set(seen[0][0]);
  assert.equal(f.status, '‘입고’ 카드를 ‘완료’ 열로 옮겼습니다. 1장 중 1번째입니다.');
  assert.equal(f.card('a').dataset.landed, 'true');
  f.focused(other);
  other.remove();
  // Another card above pushes this one, which is not the move that was asked for.
  await f.menu('b', '아래로 이동');
  await Later.set(current => [{ id: 'n', title: '신규', columnId: 'todo' }, ...current]);
  assert.match(f.status, /‘검수’ 카드 이동을 요청했습니다/);
  await Later.set(current => moveKanbanBoardCard(current, { cardId: 'b', toColumnId: 'todo', toIndex: 2 }));
  assert.equal(f.status, '‘검수’ 카드를 ‘할 일’ 열로 옮겼습니다. 3장 중 3번째입니다.');
}));

test('a held card keeps its place among the same cards while others change', () => using(async f => {
  const list = 'pabcd'.split('').map(id => ({ id, title: id, columnId: 'todo' }));
  const seen = [];
  const hold = async (...keys) => {
    seen.length = 0;
    await f.render(h(App, { key: Math.random(), seen, cards: list }));
    await f.focus(f.part('b', 'handle'));
    await f.key('Enter', ...keys);
  };
  const held = () => f.part('b', 'handle').getAttribute('aria-pressed') === 'true';
  const change = next => act(async () => App.set(next));
  // The card above leaves, another one comes, and one is only renewed.
  await hold('ArrowDown');
  await change(current => current.filter(({ id }) => id !== 'p'));
  assert.equal(held(), true);
  await change(current => [{ id: 'n', title: 'n', columnId: 'todo' }, { id: 'm', title: 'm', columnId: 'todo' }, ...current.map(card => ({ ...card }))]);
  assert.equal(held(), true);
  await f.key('Enter');
  assert.equal(ids(seen[0][0], 'todo'), 'nmacbd');
  assert.deepEqual([seen[0][1].fromIndex, seen[0][1].toIndex], [3, 4]);
  // Another column keeps the place too.
  await hold('ArrowRight', 'Home');
  await change(current => [{ id: 'x', title: 'x', columnId: 'doing' }, ...current.filter(({ id }) => id !== 'a')]);
  await f.key('Enter');
  assert.equal(ids(seen[0][0], 'doing'), 'bx');
  // A card that was not moved yet stays where it is.
  await hold();
  await change(current => current.filter(({ id }) => id !== 'p'));
  assert.equal(held(), true);
  await f.key('Enter');
  assert.equal(seen.length, 0);
}));

test('a real conflict ends the move without a change', () => using(async f => {
  const list = 'pabcd'.split('').map(id => ({ id, title: id, columnId: 'todo' }));
  const conflicts = {
    'moved in its column by someone else': current => moveKanbanBoardCard(current, { cardId: 'b', toColumnId: 'todo', toIndex: 0 }),
    'moved to another column': current => moveKanbanBoardCard(current, { cardId: 'b', toColumnId: 'done', toIndex: 0 }),
    locked: current => current.map(card => (card.id === 'b' ? { ...card, disabled: true } : card)),
    'both neighbours of the place are gone': current => current.filter(({ id }) => id !== 'c' && id !== 'd'),
    'the neighbours changed places': current => moveKanbanBoardCard(current, { cardId: 'd', toColumnId: 'todo', toIndex: 0 }).flatMap(card => card.id === 'c' ? [] : [card]).concat(list[3]),
  };
  for (const [name, change] of Object.entries(conflicts)) {
    const seen = [];
    await f.render(h(App, { key: name, seen, cards: list }));
    await f.focus(f.part('b', 'handle'));
    await f.key('Enter', 'ArrowDown');
    await act(async () => App.set(change));
    assert.equal(f.node.querySelector('[data-kanban-marker]'), null, name);
    assert.equal(f.status, '‘b’ 카드는 원래 위치에 있습니다.', name);
    assert.equal(seen.length, 0, name);
  }
}));

test('a dragged card survives a change above it', () => using(async f => {
  const seen = [];
  await f.render(h(App, { seen }));
  const box = (element, left, top, width, height) => { element.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }); };
  const place = () => {
    box(f.node.querySelector('.idsKanbanBoard-columns'), 0, 0, 300, 300);
    columns.forEach(({ id }, at) => {
      box(f.column(id), at * 100, 0, 100, 300);
      box(f.column(id).querySelector('ul'), at * 100, 0, 100, 300);
      [...f.column(id).querySelectorAll('[data-kanban-card]')].forEach((card, row) => box(card, at * 100, row * 40, 100, 40));
    });
  };
  const send = (target, type, clientX, clientY) => act(async () => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, buttons: type === 'pointerup' ? 0 : 1 });
    Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } });
    target.dispatchEvent(event);
  });
  place();
  await send(f.card('c'), 'pointerdown', 50, 100);
  await send(document, 'pointermove', 150, 10);
  assert.ok(f.node.querySelector('[data-moving]'));
  await act(async () => App.set(current => current.filter(({ id }) => id !== 'a')));
  assert.ok(f.node.querySelector('[data-moving]'), 'the drag goes on');
  await send(document, 'pointerup', 150, 10);
  assert.deepEqual(f.board, ['b', 'cx', '']);
  assert.deepEqual([seen.length, seen[0][1].fromIndex], [1, 1]);
}));

test('readOnly closes a title that is typed and leaves viewing alone', () => using(async f => {
  const seen = [], opened = [];
  const board = readOnly => f.render(h(App, {
    seen, readOnly, assignees, selectable: true, collapsible: true, onCardOpen: card => opened.push(card.id),
    onCardAdd: draft => seen.push(draft), onColumnsChange: (...args) => seen.push(args),
  }));
  for (const open of [() => f.columnMenu('todo', '이름 바꾸기'), () => f.click(f.column('todo').querySelector('[data-kanban-part^="add:"]'))]) {
    await board(false);
    await open();
    await f.type('바꾼 이름');
    await board(true);
    assert.equal(f.node.querySelector('.idsKanbanBoard-composer'), null);
    await board(false);
    assert.equal(f.node.querySelector('.idsKanbanBoard-composer'), null, 'it does not come back');
  }
  await f.click(f.part('a', 'menu'));
  await board(true);
  await board(false);
  assert.equal(f.part('a', 'menu').getAttribute('aria-expanded'), 'false');
  await board(true);
  assert.equal(f.node.querySelector('[data-kanban-part="handle"], [data-kanban-part="columnMenu"], .idsKanbanBoard-add'), null);
  await f.click(f.part('a', 'title'));
  await f.click(f.part('a', 'select'));
  await f.click(f.column('todo').querySelector('[data-kanban-part="collapse"]'));
  assert.deepEqual(opened, ['a']);
  assert.equal(f.column('todo').dataset.collapsed, 'true');
  assert.equal(seen.length, 0);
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
