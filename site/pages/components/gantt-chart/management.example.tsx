import * as React from "react";
import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "contract", name: "시공 계약", start: "2027-03-02", end: "2027-03-05", progress: 100, status: "done", readOnly: true },
  { id: "design", name: "매장 설계" },
  { id: "layout", parentId: "design", name: "진열대 배치", start: "2027-03-08", end: "2027-03-12", progress: 60, assignee: "이도현", dependsOn: ["contract"] },
  { id: "light", parentId: "design", name: "조명 선정", start: "2027-03-10", end: "2027-03-16", progress: 20, assignee: "김서윤" },
  { id: "build", name: "내부 공사", start: "2027-03-17", end: "2027-03-31", progress: 0, dependsOn: ["layout", "light"] },
  { id: "open", name: "재개장", end: "2027-04-02", milestone: true, dependsOn: ["build"] },
];

export function StoreSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  // 저장에 실패하면 이전 tasks를 다시 전달해 되돌립니다. 막대도 끌 수 있게 하려면 editable과 onTasksChange를 함께 지정합니다.
  return (
    <GanttChart
      label="매장 새 단장 일정"
      tasks={tasks}
      today="2027-03-11"
      defaultScale="week"
      onTaskListChange={setTasks}
      editable
      onTasksChange={setTasks}
    />
  );
}
