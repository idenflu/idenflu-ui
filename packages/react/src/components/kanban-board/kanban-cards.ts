/** 열로 나누어 표시할 카드입니다. 앱의 필드를 더해 renderCard에서 읽을 수 있습니다. */
export interface KanbanBoardCard {
  /** 보드 안에서 겹치지 않는 값입니다. */
  id: string;
  /** 카드에 표시하는 제목입니다. 이동 버튼과 담당자 필드의 이름에도 사용합니다. */
  title: string;
  /** 카드가 놓인 열의 id입니다. columns에 없으면 카드를 표시하지 않습니다. */
  columnId: string;
  /**
   * 담당자의 id입니다. null이나 undefined이면 담당자가 없습니다.
   * @defaultValue undefined
   */
  assigneeId?: string | null;
  /**
   * 카드의 이동과 담당자 변경을 막습니다. 마감했거나 권한이 없는 카드에 사용합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 변경을 저장하는 동안 지정합니다. 진행 중으로 표시하고 이 카드의 다음 변경을
   * 막습니다. 포커스는 유지합니다.
   * @defaultValue false
   */
  busy?: boolean;
}

/** 카드 한 장의 이동입니다. 순번은 열 안에서 0부터 시작합니다. */
export interface KanbanBoardMove<Card extends KanbanBoardCard = KanbanBoardCard> {
  type: "move";
  /** 옮기기 전의 카드입니다. */
  card: Card;
  fromColumnId: string;
  fromIndex: number;
  toColumnId: string;
  /**
   * 옮긴 뒤 대상 열에서의 순번입니다. 필터로 숨긴 카드와 다른 가로 묶음의 카드도 함께
   * 셉니다. 정렬 중에 다른 열로 옮기면 cards 순서의 맨 끝입니다.
   */
  toIndex: number;
  /**
   * 옮기기 전의 가로 묶음입니다. swimlanes를 지정했을 때만 있습니다.
   * @defaultValue undefined
   */
  fromLaneId?: string;
  /**
   * 옮긴 뒤의 가로 묶음입니다. swimlanes를 지정했을 때만 있습니다.
   * @defaultValue undefined
   */
  toLaneId?: string;
  /**
   * 가로 묶음을 옮기면서 swimlanes.setLaneId가 필드를 바꾼 카드입니다.
   * @defaultValue undefined
   */
  laneCard?: Card;
}

/** 카드 한 장의 담당자 변경입니다. 담당자가 없으면 null입니다. */
export interface KanbanBoardAssigneeChange<
  Card extends KanbanBoardCard = KanbanBoardCard
> {
  type: "assignee";
  /** 바꾸기 전의 카드입니다. */
  card: Card;
  fromAssigneeId: string | null;
  toAssigneeId: string | null;
}

/** 사용자가 바꾼 내용입니다. type으로 이동과 담당자 변경을 구분합니다. */
export type KanbanBoardChange<Card extends KanbanBoardCard = KanbanBoardCard> =
  | KanbanBoardMove<Card>
  | KanbanBoardAssigneeChange<Card>;

/**
 * 카드 한 장을 옮긴 새 목록을 반환합니다. 다른 카드의 순서는 유지하고, 열의 길이를 넘는
 * 순번은 맨 끝으로 맞춥니다. 저장에 실패한 이동을 되돌릴 때 원래 열과 순번을 전달합니다.
 */
export function moveKanbanBoardCard<Card extends KanbanBoardCard>(
  cards: readonly Card[],
  target: { cardId: string; toColumnId: string; toIndex: number }
): Card[] {
  const card = cards.find(({ id }) => id === target.cardId);
  if (!card) return [...cards];
  const next = cards.filter((other) => other !== card);
  const column = next.filter(({ columnId }) => columnId === target.toColumnId);
  const before = column[Math.max(0, target.toIndex)];
  const last = column[column.length - 1];
  const at = before
    ? next.indexOf(before)
    : last
    ? next.indexOf(last) + 1
    : next.length;
  next.splice(
    at,
    0,
    card.columnId === target.toColumnId ? card : { ...card, columnId: target.toColumnId }
  );
  return next;
}
