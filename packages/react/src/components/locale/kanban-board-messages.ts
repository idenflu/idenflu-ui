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
  /** Announced when a move is cancelled. */
  kept: (card: string) => string;
  /** Announced while the app has not moved the card. It may be saving, so this claims no result. */
  moveRequested?: (card: string) => string;
  /** Card count of a column. */
  count: (count: number, limit?: number) => string;
  /** Reason that a full column accepts no card. */
  limitReached: (limit: number) => string;
  empty: string;
  assignee: (card: string) => string;
  unassigned: string;
  /** Added to the name of the drag handle while the card is saved. */
  saving: string;
  /** Shown when a filter leaves a column without cards. */
  emptyFiltered?: string;
  /** Shown beside the count while a filter hides cards. */
  filtered?: (shown: number) => string;
  /** State of a column with a limit: places left, no place left, too many cards. */
  limitNear?: (left: number) => string;
  limitFull?: string;
  limitExceeded?: (over: number) => string;
  /** Reason that a sorted column does not take another order. */
  sorted?: string;
  /** Shown in the column that a card of a sorted board is over. */
  sortedPlace?: string;
  /** Reason that a card stays in its lane. */
  laneFixed?: string;
  /** Lane of the cards that belong to none. */
  otherLane?: string;
  /** Menu item that moves a card to another lane. */
  moveToLane?: (lane: string) => string;
  /** Put before the position while a card is held in a board with lanes. */
  inLane?: (lane: string, position: string) => string;
  /** Name of the selection checkbox of a card. */
  select?: (card: string) => string;
  /** Opens the field for a new card. */
  addCard?: string;
  /** Name of the same button in a column. */
  addCardTo?: (column: string) => string;
  /** Label of the title field of a new card. */
  cardTitle?: string;
  /** Announced once a new card is in the board. */
  cardAdded?: (card: string, column: string) => string;
  /** Button that confirms a new card or column. */
  add?: string;
  cancel?: string;
  /** Name of the buttons that scroll to a column. */
  columnNavigation?: string;
  /** Name of the button and of the menu that change a column. */
  columnMenu?: (column: string) => string;
  addColumn?: string;
  columnTitle?: string;
  renameColumn?: string;
  moveColumnBefore?: string;
  moveColumnAfter?: string;
  removeColumn?: string;
  /** Reason that a column with cards stays. */
  columnNotEmpty?: string;
  columnDuplicate?: string;
  collapseColumn?: (column: string) => string;
  expandColumn?: (column: string) => string;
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
  moveRequested: (card) => `‘${card}’ 카드 이동을 요청했습니다. 반영되면 알려 드립니다.`,
  count: (count, limit) => (limit === undefined ? `${count}장` : `${count}장 / 최대 ${limit}장`),
  limitReached: (limit) => `이 열에는 카드를 최대 ${limit}장까지 둘 수 있습니다.`,
  empty: "카드가 없습니다.",
  assignee: (card) => `‘${card}’ 담당자`,
  unassigned: "담당자 없음",
  saving: "저장 중",
  emptyFiltered: "조건에 맞는 카드가 없습니다.",
  filtered: (shown) => `${shown}장 표시`,
  limitNear: (left) => `${left}장 더 가능`,
  limitFull: "가득 참",
  limitExceeded: (over) => `${over}장 초과`,
  sorted: "정렬 중에는 열 안의 순서를 바꿀 수 없습니다.",
  sortedPlace: "정렬 순서에 맞는 위치에 놓습니다.",
  laneFixed: "이 카드는 다른 묶음으로 옮길 수 없습니다.",
  otherLane: "기타",
  moveToLane: (lane) => `‘${lane}’ 묶음으로 이동`,
  inLane: (lane, position) => `‘${lane}’ 묶음, ${position}`,
  select: (card) => `‘${card}’ 선택`,
  addCard: "카드 추가",
  addCardTo: (column) => `‘${column}’에 카드 추가`,
  cardTitle: "새 카드 제목",
  cardAdded: (card, column) => `‘${column}’ 열에 ‘${card}’ 카드를 추가했습니다.`,
  add: "추가",
  cancel: "취소",
  columnNavigation: "열 바로가기",
  columnMenu: (column) => `‘${column}’ 열 메뉴`,
  addColumn: "열 추가",
  columnTitle: "열 이름",
  renameColumn: "이름 바꾸기",
  moveColumnBefore: "앞으로 이동",
  moveColumnAfter: "뒤로 이동",
  removeColumn: "열 삭제",
  columnNotEmpty: "카드를 모두 옮긴 뒤 삭제할 수 있습니다.",
  columnDuplicate: "이미 있는 열 이름입니다.",
  collapseColumn: (column) => `‘${column}’ 열 접기`,
  expandColumn: (column) => `‘${column}’ 열 펼치기`,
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
  moveRequested: (card) => `Requested the move of ${card}. You will hear when it is applied.`,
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
  emptyFiltered: "No matching cards.",
  filtered: (shown) => `${shown} shown`,
  limitNear: (left) => `${left} left`,
  limitFull: "Full",
  limitExceeded: (over) => `${over} over`,
  sorted: "The order inside a column is fixed while the board is sorted.",
  sortedPlace: "The card takes its sorted place.",
  laneFixed: "This card cannot move to another group.",
  otherLane: "Other",
  moveToLane: (lane) => `Move to group ${lane}`,
  inLane: (lane, position) => `${lane}, ${position}`,
  select: (card) => `Select ${card}`,
  addCard: "Add card",
  addCardTo: (column) => `Add card to ${column}`,
  cardTitle: "New card title",
  cardAdded: (card, column) => `Added ${card} to ${column}.`,
  add: "Add",
  cancel: "Cancel",
  columnNavigation: "Go to column",
  columnMenu: (column) => `Options for column ${column}`,
  addColumn: "Add column",
  columnTitle: "Column name",
  renameColumn: "Rename",
  moveColumnBefore: "Move earlier",
  moveColumnAfter: "Move later",
  removeColumn: "Delete column",
  columnNotEmpty: "Move every card out before deleting the column.",
  columnDuplicate: "A column with this name already exists.",
  collapseColumn: (column) => `Collapse ${column}`,
  expandColumn: (column) => `Expand ${column}`,
};
