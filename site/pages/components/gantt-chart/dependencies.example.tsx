import * as React from "react";
import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "contract", name: "임대차 계약", start: "2027-03-02", end: "2027-03-04", progress: 100, readOnly: true },
  { id: "plan", name: "배치 설계", start: "2027-03-05", end: "2027-03-10", progress: 60, dependencies: [{ taskId: "contract", type: "FS" }] },
  // 설계를 시작하면 견적도 받기 시작합니다.
  { id: "quote", name: "공사 견적", start: "2027-03-08", end: "2027-03-11", progress: 20, dependencies: [{ taskId: "plan", type: "SS" }] },
  { id: "build", name: "내부 공사", start: "2027-03-12", end: "2027-03-23", progress: 0, dependencies: [{ taskId: "quote", type: "FS" }] },
  // 공사가 끝나야 감리도 끝낼 수 있습니다.
  { id: "inspect", name: "공사 감리", start: "2027-03-15", end: "2027-03-24", progress: 0, dependencies: [{ taskId: "build", type: "FF" }] },
  { id: "move", name: "이전", start: "2027-03-25", end: "2027-03-26", progress: 0 },
];

export function DependencySchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  return (
    <GanttChart
      label="사무실 이전 일정"
      tasks={tasks}
      today="2027-03-09"
      showIssues
      showCriticalPath
      onDependenciesChange={setTasks}
    />
  );
}
