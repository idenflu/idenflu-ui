import * as React from "react";
import {
  KanbanBoard,
  type KanbanBoardCard, type KanbanBoardColumn, type KanbanBoardMove,
} from "@idenflu/idf-ui-react";

const columns: KanbanBoardColumn[] = [
  { id: "request", title: "요청" },
  { id: "approval", title: "승인 대기", limit: 2 },
  { id: "ordered", title: "발주" },
  { id: "hold", title: "보류" },
];

const initialCards: KanbanBoardCard[] = [
  { id: "P-31", columnId: "request", title: "포장 상자 400개" },
  { id: "P-32", columnId: "request", title: "라벨 용지 20롤" },
  { id: "P-28", columnId: "approval", title: "안전 장갑 100켤레", assigneeId: "kim" },
  { id: "P-29", columnId: "approval", title: "컨베이어 롤러 12개" },
  { id: "P-25", columnId: "ordered", title: "제어 보드 6개", disabled: true },
];

const assignees = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박준호" },
];

// 이유를 반환하면 이동을 막고 그 문구를 열과 이동 메뉴에 표시합니다.
function checkMove({ card, fromColumnId, toColumnId }: KanbanBoardMove) {
  if (toColumnId !== "ordered" || fromColumnId === "ordered") return null;
  if (fromColumnId !== "approval") return "승인 대기를 거친 요청만 발주할 수 있습니다.";
  if (!card.assigneeId) return "담당자를 지정한 뒤 발주하세요.";
  return null;
}

export function PurchaseRules() {
  const [cards, setCards] = React.useState(initialCards);
  return (
    <KanbanBoard
      label="구매 요청 보드"
      columns={columns}
      cards={cards}
      onCardsChange={setCards}
      assignees={assignees}
      validateMove={checkMove}
    />
  );
}
