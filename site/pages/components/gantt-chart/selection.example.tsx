import * as React from "react";
import { Box, Button, GanttChart, Text, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "parts", name: "교체 부품 발주", start: "2027-03-02", end: "2027-03-05", progress: 100 },
  { id: "delivery", name: "부품 입고 확인", start: "2027-03-08", end: "2027-03-10", progress: 40, dependsOn: ["parts"] },
  { id: "replace", name: "컨베이어 벨트 교체", start: "2027-03-11", end: "2027-03-12", progress: 0, dependsOn: ["delivery"] },
  { id: "trial", name: "시운전 및 안전 점검", start: "2027-03-15", end: "2027-03-16", progress: 0, dependsOn: ["replace"] },
];

export function MaintenanceSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  const [selectedId, setSelectedId] = React.useState<string | null>("delivery");
  const selected = tasks.find((task) => task.id === selectedId);
  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <GanttChart
        label="3호기 정비 일정"
        tasks={tasks}
        today="2027-03-09"
        selectionMode="single"
        selectedTaskId={selectedId}
        onSelectedTaskIdChange={setSelectedId}
      />
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Text role="status">
          {selected ? `${selected.name}: 진행률 ${selected.progress ?? 0}%` : "작업을 선택하세요."}
        </Text>
        <Button
          size="sm"
          variant="outline"
          disabled={!selected || selected.progress === 100}
          onClick={() =>
            setTasks((current) => current.map((task) => (task.id === selectedId ? { ...task, progress: 100 } : task)))
          }
        >
          완료 처리
        </Button>
      </Box>
    </Box>
  );
}
