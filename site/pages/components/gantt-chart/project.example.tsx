import * as React from "react";
import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const initialTasks: GanttChartTask[] = [
  { id: "interview", name: "현장 담당자 인터뷰", description: "김서윤", start: "2027-01-04", end: "2027-01-08", progress: 100 },
  { id: "process", name: "입고·출고 업무 흐름 정리", description: "김서윤", start: "2027-01-11", end: "2027-01-15", progress: 60, dependsOn: ["interview"] },
  { id: "design", name: "재고 조회 화면 설계", description: "이도현", start: "2027-01-13", end: "2027-01-21", progress: 20, dependsOn: ["process"] },
  { id: "api", name: "창고 관리 시스템 연동", description: "박지우", start: "2027-01-18", end: "2027-01-29", progress: 0, dependsOn: ["process"] },
  { id: "build", name: "재고 조회 화면 개발", description: "이도현", start: "2027-01-22", end: "2027-02-05", progress: 0, dependsOn: ["design"] },
  { id: "test", name: "물류센터 시범 운영 및 바코드 스캐너 점검", description: "최하은", start: "2027-02-08", end: "2027-02-12", progress: 0, dependsOn: ["build", "api"] },
  { id: "open", name: "정식 오픈", description: "김서윤", end: "2027-02-15", milestone: true, dependsOn: ["test"] },
];

export function ProjectSchedule() {
  const [tasks, setTasks] = React.useState(initialTasks);
  // 실제 앱에서는 today를 생략합니다. 예제의 날짜와 맞추려고 고정했습니다.
  return (
    <GanttChart
      label="재고 조회 시스템 구축 일정"
      tasks={tasks}
      today="2027-01-13"
      defaultScale="fit"
      showIssues
      editable
      onTasksChange={setTasks}
    />
  );
}
