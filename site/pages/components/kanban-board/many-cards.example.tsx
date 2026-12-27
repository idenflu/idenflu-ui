import * as React from "react";
import {
  KanbanBoard,
  type KanbanBoardCard, type KanbanBoardColumn,
} from "@idenflu/idf-ui-react";

interface Shipment extends KanbanBoardCard {
  memo?: string;
}

const columns: KanbanBoardColumn[] = [
  { id: "waiting", title: "대기", color: "neutral" },
  { id: "packing", title: "포장", color: "info" },
  { id: "shipped", title: "출고", color: "success" },
];

// 세 장마다 메모를 붙여 카드 높이를 다르게 합니다.
const initialCards: Shipment[] = Array.from({ length: 1500 }, (_, index) => ({
  id: `S-${index + 1}`,
  title: `출고 ${index + 1}번`,
  columnId: columns[index % 3].id,
  memo: index % 9 < 3 ? "파손 주의 상품이 있어 완충재를 두 겹으로 넣고 상자에 표시합니다." : undefined,
}));

const memo = (card: Shipment) => card.memo;

export function ManyCards() {
  const [cards, setCards] = React.useState(initialCards);
  return (
    <KanbanBoard
      label="출고 보드"
      virtualized
      columns={columns}
      cards={cards}
      onCardsChange={setCards}
      renderCard={memo}
      style={{ height: 480 }}
    />
  );
}
