import * as React from "react";
import { Box, GanttChart, Heading, KanbanBoard, type GanttChartTask, type KanbanBoardAssignee, type KanbanBoardCard, type KanbanBoardColumn } from "@idenflu/idf-ui-react";
import { boardPages, ganttPages } from "../../../../templates/projects/output-drawing";
import { ExportMenu, ExportStatus, useExport } from "../../../../templates/projects/ExportMenu";

const releaseTasks: GanttChartTask[] = [
  { id: "spec", name: "요구 사항 정리", start: "2026-12-07", end: "2026-12-11", progress: 100, assignee: "김민수", status: "done" },
  { id: "design", name: "화면 설계", start: "2026-12-14", end: "2026-12-23", progress: 60, dependsOn: ["spec"], assignee: "이서연" },
  { id: "build", name: "화면 개발", start: "2026-12-24", end: "2027-01-08", progress: 0, dependsOn: ["design"], assignee: "박지훈" },
];

/** 간트 차트에 전달한 작업을 그대로 내보냅니다. */
export function GanttExportExample() {
  const exporter = useExport("배포-일정", () => ({
    heading: { title: "배포 일정", notes: [`작업 ${releaseTasks.length}건`] },
    draw: (options) => ganttPages({ tasks: releaseTasks, scale: "day", today: "2026-12-16" }, options),
    rows: [["작업", "담당자", "시작일", "종료일", "진행률(%)"],
      ...releaseTasks.map(({ name, assignee, start, end, progress }) => [name, assignee, start, end, progress])],
  }));
  return (
    <Box display="grid" gap="var(--ids-space-03)" gridTemplateColumns="minmax(0, 1fr)">
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02)">
        <Heading as="h3" size="sm">배포 일정</Heading>
        <ExportMenu exporter={exporter} size="sm" />
      </Box>
      <ExportStatus exporter={exporter} />
      <GanttChart label="배포 일정" tasks={releaseTasks} today="2026-12-16" />
    </Box>
  );
}

type InspectionCard = KanbanBoardCard & { due: string };
const inspectionColumns: KanbanBoardColumn[] = [{ id: "wait", title: "점검 대기" }, { id: "work", title: "점검 중", limit: 2 }, { id: "done", title: "점검 완료" }];
const inspectors: KanbanBoardAssignee[] = [{ id: "kim", name: "김민수" }, { id: "lee", name: "이서연" }];
const inspectionCards: InspectionCard[] = [
  { id: "I-1", columnId: "wait", title: "1호기 윤활 상태", assigneeId: "kim", due: "2026-12-29" },
  { id: "I-2", columnId: "wait", title: "비상 정지 버튼", due: "2026-12-30" },
  { id: "I-3", columnId: "work", title: "2호기 벨트 장력", assigneeId: "lee", due: "2026-12-28" },
];

/** renderCard에 그린 내용은 describe에서 글로 적습니다. */
export function BoardExportExample() {
  const [cards, setCards] = React.useState(inspectionCards);
  const exporter = useExport("설비-점검", () => ({
    heading: { title: "설비 점검", notes: [`카드 ${cards.length}장`] },
    draw: (options) => boardPages({ columns: inspectionColumns, cards, assignees: inspectors, describe: ({ due }) => [`마감 ${due}`] }, options),
    rows: [["상태", "점검 항목", "담당자", "마감일"],
      ...inspectionColumns.flatMap((column) => cards.filter(({ columnId }) => columnId === column.id)
        .map(({ title, assigneeId, due }) => [column.title, title, inspectors.find(({ id }) => id === assigneeId)?.name, due]))],
  }));
  return (
    <Box display="grid" gap="var(--ids-space-03)" gridTemplateColumns="minmax(0, 1fr)">
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-02)">
        <Heading as="h3" size="sm">설비 점검</Heading>
        <ExportMenu exporter={exporter} size="sm" />
      </Box>
      <ExportStatus exporter={exporter} />
      <KanbanBoard label="설비 점검" columns={inspectionColumns} cards={cards} assignees={inspectors}
        renderCard={({ due }) => `마감 ${due}`} onCardsChange={setCards} />
    </Box>
  );
}

export function PlanningExportExample() {
  return (
    <Box display="grid" gap="var(--ids-space-08)" gridTemplateColumns="minmax(0, 1fr)">
      <GanttExportExample />
      <BoardExportExample />
    </Box>
  );
}
