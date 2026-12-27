/** TransferList text. Counts exclude items the search hides unless a message says otherwise. */
export interface TransferListMessages {
  /** Default name of the list items are taken from. */
  source: string;
  /** Default name of the list that holds the value. */
  target: string;
  /** Name of the group of buttons between the lists. */
  actions: string;
  add: string;
  addAll: string;
  remove: string;
  removeAll: string;
  undo: string;
  /** Accessible names of the buttons. Each contains the visible text above. */
  addChecked: (count: number) => string;
  addEvery: (count: number, filtered: boolean) => string;
  removeChecked: (count: number) => string;
  removeEvery: (count: number, filtered: boolean) => string;
  moveUp: string;
  moveDown: string;
  search: (list: string) => string;
  searchPlaceholder: string;
  checkAll: (list: string, filtered: boolean) => string;
  /** Line below a list. `shown` is undefined without a search; `hidden` counts checked items outside its results. */
  summary: (counts: {
    total: number;
    shown?: number;
    checked: number;
    hidden: number;
  }) => string;
  reorderFiltered: string;
  emptySource: string;
  emptyTarget: string;
  noResults: string;
  required: string;
  /** Announcements for assistive technology. `total` is the size of the target list. */
  added: (count: number, total: number) => string;
  removed: (count: number, total: number) => string;
  /** `position` is the 1-based position of the first moved item. */
  reordered: (count: number, position: number, total: number) => string;
  undone: (total: number) => string;
  found: (list: string, count: number) => string;
}

export const koMessages: TransferListMessages = {
  source: "선택 가능한 항목",
  target: "선택한 항목",
  actions: "항목 이동",
  add: "추가",
  addAll: "모두 추가",
  remove: "제거",
  removeAll: "모두 제거",
  undo: "되돌리기",
  addChecked: (count) =>
    count ? `체크한 항목 ${count}개 추가` : "체크한 항목 추가",
  addEvery: (count, filtered) =>
    `${filtered ? "검색 결과 " : ""}${count}개 모두 추가`,
  removeChecked: (count) =>
    count ? `체크한 항목 ${count}개 제거` : "체크한 항목 제거",
  removeEvery: (count, filtered) =>
    `${filtered ? "검색 결과 " : ""}${count}개 모두 제거`,
  moveUp: "체크한 항목 위로",
  moveDown: "체크한 항목 아래로",
  search: (list) => `${list} 검색`,
  searchPlaceholder: "검색",
  checkAll: (list, filtered) =>
    filtered ? `${list} 검색 결과 모두 체크` : `${list} 모두 체크`,
  summary: ({ total, shown, checked, hidden }) =>
    [
      `전체 ${total}개`,
      shown !== undefined && `검색 결과 ${shown}개`,
      checked > 0 &&
        `체크 ${checked}개${hidden > 0 ? `(검색 결과 밖 ${hidden}개)` : ""}`,
    ]
      .filter(Boolean)
      .join(" · "),
  reorderFiltered: "검색어를 지우면 순서를 바꿀 수 있습니다.",
  emptySource: "추가할 항목이 없습니다.",
  emptyTarget: "추가한 항목이 없습니다.",
  noResults: "검색 결과가 없습니다.",
  required: "항목을 하나 이상 추가하세요.",
  added: (count, total) =>
    `${count}개를 추가했습니다. 선택한 항목은 모두 ${total}개입니다.`,
  removed: (count, total) =>
    `${count}개를 제거했습니다. 선택한 항목은 모두 ${total}개입니다.`,
  reordered: (count, position, total) =>
    count === 1
      ? `${total}개 중 ${position}번째로 옮겼습니다.`
      : `${count}개의 순서를 바꿨습니다. 첫 항목은 ${total}개 중 ${position}번째입니다.`,
  undone: (total) =>
    `직전 변경을 되돌렸습니다. 선택한 항목은 모두 ${total}개입니다.`,
  found: (list, count) => `${list} 검색 결과 ${count}개`,
};

const items = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

export const enMessages: TransferListMessages = {
  source: "Available items",
  target: "Selected items",
  actions: "Move items",
  add: "Add",
  addAll: "Add all",
  remove: "Remove",
  removeAll: "Remove all",
  undo: "Undo",
  addChecked: (count) =>
    count ? `Add ${count} checked` : "Add checked items",
  addEvery: (count, filtered) =>
    `Add all ${filtered ? `${count} search results` : items(count)}`,
  removeChecked: (count) =>
    count ? `Remove ${count} checked` : "Remove checked items",
  removeEvery: (count, filtered) =>
    `Remove all ${filtered ? `${count} search results` : items(count)}`,
  moveUp: "Move checked items up",
  moveDown: "Move checked items down",
  search: (list) => `Search ${list}`,
  searchPlaceholder: "Search",
  checkAll: (list, filtered) =>
    filtered ? `${list}: check all search results` : `${list}: check all`,
  summary: ({ total, shown, checked, hidden }) =>
    [
      `${total} total`,
      shown !== undefined && `${shown} found`,
      checked > 0 &&
        `${checked} checked${hidden > 0 ? ` (${hidden} outside results)` : ""}`,
    ]
      .filter(Boolean)
      .join(" · "),
  reorderFiltered: "Clear the search to change the order.",
  emptySource: "No items to add.",
  emptyTarget: "No items added.",
  noResults: "No results found.",
  required: "Add at least one item.",
  added: (count, total) => `Added ${items(count)}. ${total} selected.`,
  removed: (count, total) => `Removed ${items(count)}. ${total} selected.`,
  reordered: (count, position, total) =>
    count === 1
      ? `Moved to position ${position} of ${total}.`
      : `Moved ${items(count)}. The first is at position ${position} of ${total}.`,
  undone: (total) => `Undid the last change. ${total} selected.`,
  found: (list, count) => `${list}: ${count} found`,
};
