import * as React from 'react';
import {
  KanbanBoard, assignKanbanBoardCards, moveKanbanBoardCard, moveKanbanBoardCards, undoKanbanBoardChanges,
  type KanbanBoardActions, type KanbanBoardAssignee, type KanbanBoardBulkResult, type KanbanBoardCardDraft, type KanbanBoardColumnChange, type KanbanBoardLane, type KanbanBoardSwimlanes, type KanbanBoardCard, type KanbanBoardChange, type KanbanBoardClassNames, type KanbanBoardColumn, type KanbanBoardProps,
} from '../dist/index.js';

interface Order extends KanbanBoardCard { equipment: string }
const columns = [{ id: 'todo', title: '할 일' }, { id: 'done', title: '완료', limit: 3 }] as const satisfies readonly KanbanBoardColumn[];
const orders: Order[] = [{ id: '1', title: '점검', columnId: 'todo', equipment: 'A-1', assigneeId: null }];
const assignees: KanbanBoardAssignee[] = [{ id: 'kim', name: '김서연', disabled: true }];
const classNames: KanbanBoardClassNames = { column: 'column', card: 'card' };

function App() {
  const [cards, setCards] = React.useState(orders);
  return <KanbanBoard ref={React.createRef<HTMLDivElement>()} label="작업" columns={columns} cards={cards} onCardsChange={setCards} assignees={assignees}
    renderCard={card => card.equipment.trim()} validateMove={move => move.card.equipment ? null : `${move.fromIndex}${move.toIndex}`}
    classNames={classNames} className="board" id="board" data-testid="board" />;
}
<App />;
<KanbanBoard label="작업" columns={columns} defaultCards={orders} readOnly onCardsChange={(cards, change) => {
  cards[0].equipment.trim();
  if (change.type === 'move') change.toIndex.toFixed();
  else change.toAssigneeId?.trim();
  // @ts-expect-error the place exists only for a move.
  change.toIndex;
}} />;

const plain: KanbanBoardProps = { label: '작업', columns };
const moved: Order[] = moveKanbanBoardCard(orders, { cardId: '1', toColumnId: 'done', toIndex: 0 });
const change: KanbanBoardChange<Order> = { type: 'assignee', card: moved[0], fromAssigneeId: null, toAssigneeId: 'kim' };
<KanbanBoard {...plain} key={change.type} />;

interface Stage extends KanbanBoardColumn { owner: string }
const lanes: KanbanBoardLane[] = [{ id: 'A-1', title: 'A-1' }];
const swimlanes: KanbanBoardSwimlanes<Order> = { lanes, getLaneId: card => card.equipment, setLaneId: (card, equipment) => ({ ...card, equipment }) };
const add = (draft: KanbanBoardCardDraft): Order => ({ ...draft, id: draft.laneId ?? '2', equipment: '' });
<KanbanBoard label="작업" columns={[{ id: 'todo', title: '할 일', owner: 'kim', color: 'info', locked: true, hideCardAdd: true }] satisfies Stage[]} defaultCards={orders}
  onColumnsChange={(next, detail: KanbanBoardColumnChange<Stage | KanbanBoardColumn>) => { next.length; if (detail.type === 'move') detail.toIndex.toFixed(); }}
  onCardAdd={draft => { add(draft); }} onCardOpen={card => card.equipment.trim()} filterCard={card => card.equipment !== ''} compareCards={(a, b) => a.equipment.localeCompare(b.equipment)}
  swimlanes={swimlanes} selectable selectedCardIds={[]} onSelectedCardIdsChange={ids => ids.join()} renderCardFooter={card => card.equipment}
  collapsible collapsedColumnIds={[]} onCollapsedColumnIdsChange={ids => ids.join()} columnNavigation={false} virtualized actionsRef={React.createRef<KanbanBoardActions>()} />;
const bulk: KanbanBoardBulkResult<Order> = moveKanbanBoardCards(orders, { cardIds: ['1'], toColumnId: 'done' }, { columns, validateMove: move => move.card.equipment });
const undone: Order[] = undoKanbanBoardChanges(assignKanbanBoardCards(bulk.cards, { cardIds: ['1'], assigneeId: null }).cards, bulk.changes);
undone[0].equipment.trim();
// @ts-expect-error the color is one of the states of the system.
({ id: 'todo', title: '할 일', color: 'pink' }) satisfies KanbanBoardColumn;

// @ts-expect-error the board needs a name.
<KanbanBoard columns={columns} />;
// @ts-expect-error every card needs a title.
<KanbanBoard label="작업" columns={columns} cards={[{ id: '1', columnId: 'todo' }]} />;
// @ts-expect-error the board renders its own content.
<KanbanBoard label="작업" columns={columns}>내용</KanbanBoard>;
// @ts-expect-error only documented keys are accepted.
<KanbanBoard label="작업" columns={columns} classNames={{ list: 'list' }} />;
