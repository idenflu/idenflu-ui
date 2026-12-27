import * as React from "react";
import { Box, GanttChart, Text, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "MOV-100", name: "이전 계획" },
  { id: "MOV-110", parentId: "MOV-100", name: "새 사무실 계약", description: "확정", start: "2027-11-01", end: "2027-11-05", progress: 100, status: "done", readOnly: true },
  { id: "MOV-120", parentId: "MOV-100", name: "좌석 배치", start: "2027-11-08", end: "2027-11-12", progress: 60, dependsOn: ["MOV-110"] },
  { id: "MOV-200", name: "이사 준비" },
  { id: "MOV-210", parentId: "MOV-200", name: "네트워크 공사", start: "2027-11-15", end: "2027-11-24", progress: 0, dependsOn: ["MOV-120"] },
  { id: "MOV-220", parentId: "MOV-200", name: "가구 발주", start: "2027-11-15", end: "2027-11-19", progress: 0 },
  { id: "MOV-300", name: "이사" },
  { id: "MOV-310", parentId: "MOV-300", name: "짐 포장", start: "2027-11-25", end: "2027-11-26", progress: 0 },
  { id: "MOV-320", parentId: "MOV-300", name: "장비 이전", start: "2027-11-29", end: "2027-11-30", progress: 0, dependsOn: ["MOV-210", "MOV-310"] },
  { id: "MOV-400", name: "직원 안내", start: "2027-11-22", end: "2027-11-24", progress: 0 },
];

export function OfficeMoveSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  const parentId = tasks.find(({ id }) => id === "MOV-400")?.parentId;
  const parent = tasks.find(({ id }) => id === parentId);
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <GanttChart
        label="사무실 이전 일정"
        tasks={tasks}
        today="2027-11-10"
        defaultScale="fit"
        defaultColumns={["id"]}
        reorderable
        onTaskListChange={setTasks}
      />
      <Text>직원 안내(MOV-400)의 상위 작업: {parent?.name ?? "없음"}</Text>
    </Box>
  );
}
