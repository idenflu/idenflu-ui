import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Box, Button, KanbanBoard, Switch, Text,
  moveKanbanBoardCard,
  type KanbanBoardCard, type KanbanBoardChange, type KanbanBoardColumn,
} from "@idenflu/idf-ui-react";

const columns: KanbanBoardColumn[] = [
  { id: "todo", title: "할 일" },
  { id: "doing", title: "진행 중" },
  { id: "done", title: "완료" },
];

const initialCards: KanbanBoardCard[] = [
  { id: "T-11", columnId: "todo", title: "입고 수량 확인", assigneeId: "kim" },
  { id: "T-12", columnId: "todo", title: "파손 상품 사진 등록" },
  { id: "T-10", columnId: "doing", title: "반품 검수", assigneeId: "park" },
];

const assignees = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박준호" },
];

/** 카드 한 장의 변경만 적용하거나 되돌립니다. 그사이 바뀐 다른 카드는 그대로 둡니다. */
function applyChange(cards: KanbanBoardCard[], change: KanbanBoardChange, undo = false) {
  if (change.type === "move") {
    return moveKanbanBoardCard(cards, {
      cardId: change.card.id,
      toColumnId: undo ? change.fromColumnId : change.toColumnId,
      toIndex: undo ? change.fromIndex : change.toIndex,
    });
  }
  const assigneeId = undo ? change.fromAssigneeId : change.toAssigneeId;
  return cards.map((card) => (card.id === change.card.id ? { ...card, assigneeId } : card));
}

const setBusy = (cards: KanbanBoardCard[], id: string, busy: boolean) =>
  cards.map((card) => (card.id === id ? { ...card, busy } : card));

export function SaveWithRecovery() {
  const [cards, setCards] = React.useState(initialCards);
  const [offline, setOffline] = React.useState(true);
  const [failed, setFailed] = React.useState<KanbanBoardChange | null>(null);
  const [notice, setNotice] = React.useState("변경하면 바로 저장합니다.");
  const status = React.useRef<HTMLParagraphElement>(null);

  // 실제 앱에서는 change의 카드 id, 열과 순번 또는 담당자를 서버에 보냅니다.
  const request = () =>
    new Promise<void>((resolve, reject) => {
      setTimeout(() => (offline ? reject(new Error("offline")) : resolve()), 900);
    });

  const save = async (change: KanbanBoardChange) => {
    const { id, title } = change.card;
    setFailed(null);
    setNotice(`‘${title}’ 카드를 저장하고 있습니다.`);
    setCards((current) => setBusy(applyChange(current, change), id, true));
    try {
      await request();
      setCards((current) => setBusy(current, id, false));
      setNotice(`‘${title}’ 카드를 저장했습니다.`);
    } catch {
      setCards((current) => setBusy(applyChange(current, change, true), id, false));
      setNotice("");
      setFailed(change);
    }
  };

  return (
    <Box display="grid" gap="var(--ids-space-03)">
      <Switch
        label="저장 실패 재현"
        checked={offline}
        onChange={(event) => setOffline(event.target.checked)}
      />
      <KanbanBoard
        label="입고 작업 보드"
        columns={columns}
        cards={cards}
        assignees={assignees}
        onCardsChange={(_, change) => save(change)}
      />
      <Text ref={status} role="status" tabIndex={-1}>{notice}</Text>
      {failed && (
        <Alert
          severity="danger"
          role="alert"
          action={
            <Button
              size="sm"
              variant="outline"
              color="secondary"
              onClick={() => {
                // 버튼이 사라지므로 진행 상황을 알리는 문구로 포커스를 옮깁니다.
                status.current?.focus();
                save(failed);
              }}
            >
              다시 시도
            </Button>
          }
        >
          <AlertTitle>‘{failed.card.title}’ 카드를 저장하지 못했습니다.</AlertTitle>
          <AlertDescription>
            {failed.type === "move" ? "원래 위치로" : "이전 담당자로"} 되돌렸습니다.
          </AlertDescription>
        </Alert>
      )}
    </Box>
  );
}
