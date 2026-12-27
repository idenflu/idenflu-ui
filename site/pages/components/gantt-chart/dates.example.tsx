import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "notice", name: "사내 공지", start: "2027-07-05", end: "2027-07-07", progress: 100 },
  { id: "pilot", name: "시범 부서 운영", start: "2027-07-08", end: null, progress: 30, dependsOn: ["notice"] },
  { id: "migration", name: "기존 문서 이전", end: "2027-07-16" },
  { id: "training", name: "사용자 교육" },
  { id: "audit", name: "권한 점검", start: "2027-07-20", end: "2027-07-13" },
  { id: "backup", name: "백업 확인", start: "2027/07/19", end: "2027-07-21" },
];

export function IncompleteSchedule() {
  return <GanttChart label="문서 시스템 전환 일정" tasks={tasks} today="2027-07-09" />;
}
