import * as React from "react";
import { Box, Button, GanttChart, Text, type GanttChartTask, type GanttChartTaskChange } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "contract", name: "공사 계약", description: "확정", start: "2027-05-03", end: "2027-05-07", progress: 100, readOnly: true },
  { id: "removal", name: "기존 배관 철거", start: "2027-05-10", end: "2027-05-14", progress: 40, dependsOn: ["contract"] },
  { id: "install", name: "새 배관 설치", start: "2027-05-17", end: "2027-05-26", progress: 0, dependsOn: ["removal"] },
  { id: "check", name: "누수 검사", start: "2027-05-27", end: "2027-05-28", progress: 0, dependsOn: ["install"] },
];

// 끄는 동안 여러 번 호출하므로 요청을 보내지 않고 계산만 합니다. 서버에서도 같은 기준을 확인하세요.
function validate({ task }: GanttChartTaskChange) {
  if (task.start && task.start < "2027-05-10") return "계약이 끝나는 5월 10일부터 작업할 수 있습니다.";
  return null;
}

export function PipeSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  const [previous, setPrevious] = React.useState<GanttChartTask[] | null>(null);
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <GanttChart
        label="배관 교체 일정"
        tasks={tasks}
        today="2027-05-12"
        editable
        validateTaskChange={validate}
        onTasksChange={(next) => {
          setPrevious(tasks);
          setTasks(next);
        }}
      />
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button
          size="sm"
          variant="outline"
          disabled={!previous}
          onClick={() => {
            if (previous) setTasks(previous);
            setPrevious(null);
          }}
        >
          마지막 변경 되돌리기
        </Button>
        <Text>누수 검사 종료일: {tasks[3].end}</Text>
      </Box>
    </Box>
  );
}
