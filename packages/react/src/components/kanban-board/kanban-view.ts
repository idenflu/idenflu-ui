import type { KanbanBoardCard } from "./kanban-cards";

/** 카드를 묶어 보여 주는 가로 영역 하나입니다. */
export interface KanbanBoardLane {
  /** swimlanes.getLaneId가 반환하는 값입니다. 빈 문자열은 쓸 수 없습니다. */
  id: string;
  /** 가로 영역의 제목입니다. */
  title: string;
}

/** 담당자나 프로젝트처럼 카드의 필드로 보드를 가로로 묶는 방법입니다. */
export interface KanbanBoardSwimlanes<Card extends KanbanBoardCard = KanbanBoardCard> {
  /** 위에서부터 표시할 묶음입니다. */
  lanes: readonly KanbanBoardLane[];
  /** 카드가 속한 묶음의 id입니다. lanes에 없는 값이면 맨 아래 ‘기타’에 표시합니다. */
  getLaneId: (card: Card) => string | null | undefined;
  /**
   * 카드를 다른 묶음으로 옮길 때 필드를 바꾼 카드를 반환합니다. 생략하면 같은 묶음
   * 안에서만 옮길 수 있습니다.
   * @defaultValue undefined
   */
  setLaneId?: (card: Card, laneId: string) => Card;
}

export interface Place {
  columnId: string;
  /** Empty without swimlanes, and for the cards of no known lane. */
  laneId: string;
  /** Position among the other cards that the cell shows. */
  index: number;
}

export interface KanbanView {
  /** Always one or more. A board without swimlanes is one lane without a name. */
  lanes: readonly KanbanBoardLane[];
  /** The cards of a column in the order of the app, hidden ones included. */
  all: (columnId: string) => readonly KanbanBoardCard[];
  /** What a column shows in one lane. */
  cell: (columnId: string, laneId: string) => readonly KanbanBoardCard[];
  laneOf: (card: KanbanBoardCard) => string;
  /** The number of cards that a column shows. */
  shown: (columnId: string) => number;
  sorted: boolean;
  /** Where the sort puts a card among the others of a cell. */
  sortedIndex: (card: KanbanBoardCard, others: readonly KanbanBoardCard[]) => number;
}

const none: readonly KanbanBoardCard[] = [];

export function kanbanView(
  cards: readonly KanbanBoardCard[],
  columnIds: readonly string[],
  {
    filter,
    compare,
    swimlanes,
    otherLane,
  }: {
    filter?: (card: KanbanBoardCard) => boolean;
    compare?: (a: KanbanBoardCard, b: KanbanBoardCard) => number;
    swimlanes?: KanbanBoardSwimlanes;
    otherLane: string;
  }
): KanbanView {
  const known = new Set(swimlanes?.lanes.map(({ id }) => id));
  const laneOf = (card: KanbanBoardCard) => {
    const id = swimlanes?.getLaneId(card);
    return id && known.has(id) ? id : "";
  };
  const all = new Map<string, KanbanBoardCard[]>(columnIds.map((id) => [id, []]));
  const cells = new Map<string, Map<string, KanbanBoardCard[]>>();
  let other = false;
  for (const card of cards) {
    const column = all.get(card.columnId);
    if (!column) continue;
    column.push(card);
    if (filter && !filter(card)) continue;
    const lane = laneOf(card);
    if (!lane) other = true;
    let lanes = cells.get(card.columnId);
    if (!lanes) cells.set(card.columnId, (lanes = new Map()));
    const cell = lanes.get(lane);
    if (cell) cell.push(card);
    else lanes.set(lane, [card]);
  }
  // Array.sort is stable, so equal cards keep the order of the app.
  if (compare) for (const lanes of cells.values()) for (const cell of lanes.values()) cell.sort(compare);
  const lanes = swimlanes ? [...swimlanes.lanes] : [];
  if (other || !lanes.length) lanes.push({ id: "", title: otherLane });
  return {
    lanes,
    all: (columnId) => all.get(columnId) ?? none,
    cell: (columnId, laneId) => cells.get(columnId)?.get(laneId) ?? none,
    laneOf,
    shown: (columnId) => {
      let count = 0;
      for (const cell of cells.get(columnId)?.values() ?? []) count += cell.length;
      return count;
    },
    sorted: !!compare,
    sortedIndex: (card, others) => {
      const at = others.findIndex((item) => compare!(card, item) < 0);
      return at < 0 ? others.length : at;
    },
  };
}

/**
 * Turns a place among the shown cards into a position in the whole column, so cards that a
 * filter or a lane hides keep their order.
 */
export function columnIndex(view: KanbanView, card: KanbanBoardCard, to: Place): number {
  const all = view.all(to.columnId).filter(({ id }) => id !== card.id);
  if (view.sorted) return all.length;
  const shown = view.cell(to.columnId, to.laneId).filter(({ id }) => id !== card.id);
  if (!shown.length) return all.length;
  return to.index < shown.length
    ? all.indexOf(shown[to.index])
    : all.indexOf(shown[shown.length - 1]) + 1;
}

/** 열 하나의 변경입니다. 순번은 0부터 시작합니다. */
export type KanbanBoardColumnChange<Column> =
  | { type: "add"; column: Column; index: number }
  | { type: "rename"; column: Column; title: string }
  | { type: "move"; column: Column; fromIndex: number; toIndex: number }
  | { type: "remove"; column: Column; index: number };
