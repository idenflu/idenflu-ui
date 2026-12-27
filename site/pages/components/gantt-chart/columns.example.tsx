import * as React from "react";
import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "WEB-100", name: "기획과 준비" },
  { id: "WEB-110", parentId: "WEB-100", name: "이용자 인터뷰", assignee: "김서윤", start: "2027-10-04", end: "2027-10-08", progress: 100, status: "done" },
  { id: "WEB-120", parentId: "WEB-100", name: "개편 범위 확정", assignee: "이도현", start: "2027-10-11", end: "2027-10-13", progress: 90, dependsOn: ["WEB-110"] },
  { id: "WEB-200", name: "제작" },
  { id: "WEB-210", parentId: "WEB-200", name: "화면 디자인", assignee: "박지우", start: "2027-10-14", end: "2027-10-22", progress: 40, dependsOn: ["WEB-120"] },
  { id: "WEB-220", parentId: "WEB-200", name: "화면 개발", assignee: "이도현", start: "2027-10-25", end: "2027-11-05", progress: 0, dependsOn: ["WEB-210"] },
  { id: "WEB-300", name: "이용자 안내", assignee: "최하은" },
];

export function RenewalSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  return (
    <GanttChart
      label="도서관 홈페이지 개편 일정"
      tasks={tasks}
      today="2027-10-18"
      defaultScale="fit"
      defaultColumns={["id", "assignee", "start", "end", "duration", "progress"]}
      editable
      onTasksChange={setTasks}
      onDependenciesChange={setTasks}
    />
  );
}
