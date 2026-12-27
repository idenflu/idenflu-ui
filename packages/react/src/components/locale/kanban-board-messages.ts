/** Text of KanbanBoard. Positions start at 1. */
export interface KanbanBoardMessages {
  /** Name of the drag handle of a card. */
  move: (card: string) => string;
  /** Description of every drag handle. */
  moveHelp: string;
  /** Name of the button and of the menu that move a card without dragging. */
  menu: (card: string) => string;
  moveUp: string;
  moveDown: string;
  moveToTop: string;
  moveToBottom: string;
  /** Menu item that moves a card to the end of another column. */
  moveToColumn: (column: string) => string;
  /** Announced while a card is held with the keyboard. */
  position: (column: string, position: number, count: number) => string;
  /** Announced after a move. */
  moved: (card: string, column: string, position: number, count: number) => string;
  /** Announced when a move is cancelled or the app keeps the card in place. */
  kept: (card: string) => string;
  /** Card count of a column. */
  count: (count: number, limit?: number) => string;
  /** Reason that a full column accepts no card. */
  limitReached: (limit: number) => string;
  empty: string;
  assignee: (card: string) => string;
  unassigned: string;
  /** Added to the name of the drag handle while the card is saved. */
  saving: string;
}

export const koMessages: Required<KanbanBoardMessages> = {
  move: (card) => `‘${card}’ 옮기기`,
  moveHelp:
    "Enter나 Space를 눌러 카드를 잡고 방향키로 위치를 고릅니다. 다시 누르면 옮기고 Escape를 누르면 취소합니다.",
  menu: (card) => `‘${card}’ 이동 메뉴`,
  moveUp: "위로 이동",
  moveDown: "아래로 이동",
  moveToTop: "맨 위로 이동",
  moveToBottom: "맨 아래로 이동",
  moveToColumn: (column) => `‘${column}’ 열로 이동`,
  position: (column, position, count) => `‘${column}’ 열, ${count}장 중 ${position}번째`,
  moved: (card, column, position, count) =>
    `‘${card}’ 카드를 ‘${column}’ 열로 옮겼습니다. ${count}장 중 ${position}번째입니다.`,
  kept: (card) => `‘${card}’ 카드는 원래 위치에 있습니다.`,
  count: (count, limit) => (limit === undefined ? `${count}장` : `${count}장 / 최대 ${limit}장`),
  limitReached: (limit) => `이 열에는 카드를 최대 ${limit}장까지 둘 수 있습니다.`,
  empty: "카드가 없습니다.",
  assignee: (card) => `‘${card}’ 담당자`,
  unassigned: "담당자 없음",
  saving: "저장 중",
};

export const enMessages: Required<KanbanBoardMessages> = {
  move: (card) => `Move ${card}`,
  moveHelp:
    "Press Enter or Space to pick up the card and use the arrow keys to choose a position. Press again to drop it or Escape to cancel.",
  menu: (card) => `Move options for ${card}`,
  moveUp: "Move up",
  moveDown: "Move down",
  moveToTop: "Move to top",
  moveToBottom: "Move to bottom",
  moveToColumn: (column) => `Move to ${column}`,
  position: (column, position, count) => `${column}, position ${position} of ${count}`,
  moved: (card, column, position, count) =>
    `Moved ${card} to ${column}, position ${position} of ${count}.`,
  kept: (card) => `${card} is in its original position.`,
  count: (count, limit) => {
    const cards = `${count} ${count === 1 ? "card" : "cards"}`;
    return limit === undefined ? cards : `${cards} / max ${limit}`;
  },
  limitReached: (limit) =>
    `This column holds up to ${limit} ${limit === 1 ? "card" : "cards"}.`,
  empty: "No cards.",
  assignee: (card) => `Assignee of ${card}`,
  unassigned: "Unassigned",
  saving: "saving",
};
