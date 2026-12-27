import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "prepare", name: "준비" },
  { id: "place", parentId: "prepare", name: "행사장 계약", start: "2027-10-04", end: "2027-10-08", progress: 100 },
  { id: "guide", parentId: "prepare", name: "안내문 발송", start: "2027-10-11", end: "2027-10-15", progress: 50, dependsOn: ["place"] },
  { id: "run", name: "운영" },
  { id: "setup", parentId: "run", name: "장비 설치", start: "2027-10-18", end: "2027-10-20", progress: 0, dependsOn: ["guide"] },
  { id: "event", parentId: "run", name: "채용 설명회", end: "2027-10-21", milestone: true, dependsOn: ["setup"] },
  { id: "report", name: "결과 보고", start: "2027-10-22", end: "2027-10-27", progress: 0, dependsOn: ["run"] },
];

export function EventSchedule() {
  return <GanttChart label="채용 설명회 준비 일정" tasks={tasks} today="2027-10-12" defaultScale="fit" defaultCollapsed={["prepare"]} />;
}
