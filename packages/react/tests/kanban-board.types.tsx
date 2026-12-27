import * as React from 'react';
import {
  KanbanBoard, moveKanbanBoardCard,
  type KanbanBoardAssignee, type KanbanBoardCard, type KanbanBoardChange, type KanbanBoardClassNames, type KanbanBoardColumn, type KanbanBoardProps,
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

// @ts-expect-error the board needs a name.
<KanbanBoard columns={columns} />;
// @ts-expect-error every card needs a title.
<KanbanBoard label="작업" columns={columns} cards={[{ id: '1', columnId: 'todo' }]} />;
// @ts-expect-error the board renders its own content.
<KanbanBoard label="작업" columns={columns}>내용</KanbanBoard>;
// @ts-expect-error only documented keys are accepted.
<KanbanBoard label="작업" columns={columns} classNames={{ list: 'list' }} />;
