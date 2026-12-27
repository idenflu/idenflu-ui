import * as React from "react";
import { Box, Button, GanttChart, Text, findGanttChartIssues, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "design", name: "포장 시안 제작", assignee: "윤서준", description: "윤서준", start: "2027-08-02", end: "2027-08-13", progress: 70 },
  { id: "approve", name: "표시 문구 승인", assignee: "강다은", description: "강다은", start: "2027-08-11", end: "2027-08-12", progress: 0, dependsOn: ["design"] },
  { id: "print", name: "인쇄 발주", assignee: "강다은", description: "강다은", start: "2027-08-12", end: "2027-08-20", progress: 0 },
  { id: "photo", name: "제품 사진 촬영", assignee: "오하늘", description: "오하늘", start: "2027-08-09", end: "2027-08-18", progress: 30 },
];
const today = "2027-08-10";

export function PackagingSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  const [confirmed, setConfirmed] = React.useState(false);
  // 차트와 같은 기준으로 확인하므로 저장하기 전에 막을 때도 사용할 수 있습니다.
  const conflicts = findGanttChartIssues(tasks, { types: ["dateConflict"] });
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <GanttChart
        label="포장 교체 일정"
        tasks={tasks}
        today={today}
        defaultScale="fit"
        showIssues
        editable
        onTasksChange={(next) => {
          setTasks(next);
          setConfirmed(false);
        }}
      />
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button size="sm" disabled={conflicts.length > 0 || confirmed} onClick={() => setConfirmed(true)}>
          일정 확정
        </Button>
        <Text role="status">
          {confirmed
            ? "일정을 확정했습니다."
            : conflicts.length > 0
              ? `날짜 충돌 ${conflicts.length}건을 먼저 고치세요.`
              : "날짜 충돌이 없습니다."}
        </Text>
      </Box>
    </Box>
  );
}
