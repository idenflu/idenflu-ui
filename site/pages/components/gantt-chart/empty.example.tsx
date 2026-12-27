import * as React from "react";
import { Box, Button, EmptyState, GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const template: GanttChartTask[] = [
  { id: "plan", name: "계획 수립", start: "2027-09-06", end: "2027-09-10" },
  { id: "run", name: "실행", start: "2027-09-13", end: "2027-09-24", dependsOn: ["plan"] },
];

export function EmptySchedule() {
  const [tasks, setTasks] = React.useState<GanttChartTask[]>([]);
  const chart = React.useRef<HTMLDivElement>(null);
  return (
    <GanttChart
      ref={chart}
      label="새 프로젝트 일정"
      tasks={tasks}
      today="2027-09-08"
      emptyMessage={
        <EmptyState
          size="sm"
          titleAs="p"
          title="등록된 작업이 없습니다."
          description="기본 일정으로 시작한 뒤 기간을 조정하세요."
          actions={
            <Button
              size="sm"
              onClick={() => {
                setTasks(template);
                // 누른 버튼이 사라지므로 포커스를 차트로 옮깁니다.
                chart.current?.focus();
              }}
            >
              기본 일정 추가
            </Button>
          }
        />
      }
    />
  );
}
