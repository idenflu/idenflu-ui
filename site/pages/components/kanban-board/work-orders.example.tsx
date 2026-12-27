import * as React from "react";
import {
  Box, Chip, KanbanBoard,
  type KanbanBoardAssignee, type KanbanBoardCard, type KanbanBoardColumn,
} from "@idenflu/idf-ui-react";
import { CalendarIcon } from "@idenflu/idf-ui-react/icons";

interface WorkOrder extends KanbanBoardCard {
  equipment: string;
  due: string;
  urgent?: boolean;
}

const columns: KanbanBoardColumn[] = [
  { id: "received", title: "접수", color: "neutral" },
  { id: "working", title: "진행 중", limit: 3, color: "info" },
  { id: "review", title: "검토", color: "warning" },
  { id: "done", title: "완료", color: "success" },
];

const assignees: KanbanBoardAssignee[] = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박준호" },
  { id: "lee", name: "이하늘" },
];

const initialOrders: WorkOrder[] = [
  { id: "W-201", columnId: "received", title: "2번 컨베이어 벨트 장력 조정", equipment: "컨베이어 A-2", due: "1월 6일", urgent: true },
  { id: "W-202", columnId: "received", title: "출고장 바코드 리더 교체", equipment: "출고장 3번", due: "1월 9일" },
  { id: "W-203", columnId: "received", title: "자동 창고 정기 점검", equipment: "자동 창고 1호", due: "1월 14일" },
  { id: "W-198", columnId: "working", title: "분류기 센서 오작동 확인", equipment: "분류기 B-1", due: "1월 5일", assigneeId: "park" },
  { id: "W-199", columnId: "working", title: "지게차 배터리 점검", equipment: "지게차 7호", due: "1월 7일", assigneeId: "kim" },
  { id: "W-195", columnId: "review", title: "비상 정지 버튼 동작 시험", equipment: "컨베이어 A-1", due: "1월 4일", assigneeId: "lee" },
];

export function WorkOrderBoard() {
  const [orders, setOrders] = React.useState(initialOrders);
  return (
    <KanbanBoard
      label="설비 작업 보드"
      columns={columns}
      cards={orders}
      onCardsChange={setOrders}
      assignees={assignees}
      renderCard={(order) => (
        <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-01) var(--ids-space-02)">
          {order.urgent && <Chip size="sm" color="danger">긴급</Chip>}
          <span>{order.equipment}</span>
        </Box>
      )}
      renderCardFooter={(order) => (
        <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-01)">
          <CalendarIcon size={14} />
          {order.due}까지
        </Box>
      )}
    />
  );
}
