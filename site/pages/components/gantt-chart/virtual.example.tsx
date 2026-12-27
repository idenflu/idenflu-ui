import * as React from "react";
import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const day = (offset: number) => new Date(Date.UTC(2027, 0, 4 + offset)).toISOString().slice(0, 10);

// 점검 구역 2,000곳에 작업을 네 개씩 만듭니다. 상위 작업까지 모두 10,000건이므로 화면을 열 때만 만듭니다.
const initialTasks = (): GanttChartTask[] => Array.from({ length: 2000 }, (_, zone) => [
  { id: `z${zone}`, name: `${zone + 1}구역` },
  ...["전원 차단", "소화 설비 점검", "감지기 교체", "결과 확인"].map((name, step) => ({
    id: `z${zone}-${step}`,
    parentId: `z${zone}`,
    name,
    start: day((zone % 300) + step * 2),
    end: day((zone % 300) + step * 2 + 1),
    progress: zone < 2 ? 100 : 0,
    dependsOn: step ? [`z${zone}-${step - 1}`] : [],
  })),
]).flat();

export function InspectionSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  return (
    <GanttChart
      label="소방 점검 일정"
      tasks={tasks}
      today="2027-01-07"
      defaultScale="week"
      virtualized
      maxHeight={420}
      editable
      onTasksChange={setTasks}
      onDependenciesChange={setTasks}
    />
  );
}
