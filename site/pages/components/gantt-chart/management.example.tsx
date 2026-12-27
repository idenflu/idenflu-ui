import * as React from "react";
import { Box, GanttChart, Text, type GanttChartTask, type GanttChartTaskListChange } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "contract", name: "시공 계약", start: "2027-03-02", end: "2027-03-05", progress: 100, status: "done", readOnly: true },
  { id: "design", name: "매장 설계" },
  { id: "layout", parentId: "design", name: "진열대 배치", start: "2027-03-08", end: "2027-03-12", progress: 60, assignee: "이도현", dependsOn: ["contract"] },
  { id: "light", parentId: "design", name: "조명 선정", start: "2027-03-10", end: "2027-03-16", progress: 20, assignee: "김서윤" },
  { id: "build", name: "내부 공사", start: "2027-03-17", end: "2027-03-31", progress: 0, dependsOn: ["layout", "light"] },
  { id: "open", name: "재개장", end: "2027-04-02", milestone: true, dependsOn: ["build"] },
];

// 서버에는 목록 전체 대신 바뀐 작업만 보낼 수 있습니다.
function describe(change: GanttChartTaskListChange) {
  switch (change.type) {
    case "add": return `${change.task.name} 추가`;
    case "edit": return `${change.task.name} 수정`;
    case "duplicate": return `${change.source.name} 복제, 새 작업 ${change.tasks.length}개`;
    case "remove": return `${change.task.name} 삭제, 삭제한 작업 ${change.tasks.length}개`;
    case "reorder": return `${change.task.name} 이동`;
  }
}

export function StoreSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  const [last, setLast] = React.useState("없음");
  // 저장에 실패하면 이전 tasks를 다시 전달해 되돌립니다. 막대도 끌 수 있게 하려면 editable과 onTasksChange를 함께 지정합니다.
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <GanttChart
        label="매장 새 단장 일정"
        tasks={tasks}
        today="2027-03-11"
        defaultScale="week"
        onTaskListChange={(next, change) => {
          setTasks(next);
          setLast(describe(change));
        }}
        editable
        onTasksChange={setTasks}
      />
      <Text>마지막 작업 변경: {last}</Text>
    </Box>
  );
}
