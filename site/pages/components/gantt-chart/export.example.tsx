import { GanttChart, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "plan", name: "준비" },
  { id: "survey", parentId: "plan", name: "현장 조사", start: "2027-09-01", end: "2027-09-07", progress: 100, status: "done", assignee: "김서윤" },
  { id: "design", parentId: "plan", name: "설비 배치 설계", start: "2027-09-08", end: "2027-09-17", progress: 60, assignee: "박지후", dependencies: [{ taskId: "survey", type: "FS" }] },
  { id: "build", name: "설치" },
  { id: "order", parentId: "build", name: "자재 발주", start: "2027-09-13", end: "2027-09-24", progress: 30, status: "delayed", assignee: "이도현", dependencies: [{ taskId: "design", type: "SS" }] },
  { id: "install", parentId: "build", name: "설비 설치", start: "2027-09-27", end: "2027-10-15", progress: 0, assignee: "박지후", dependencies: [{ taskId: "order", type: "FS" }] },
  { id: "test", parentId: "build", name: "시운전", start: "2027-10-11", end: "2027-10-19", progress: 0, assignee: "김서윤", dependencies: [{ taskId: "install", type: "FF" }] },
  { id: "open", name: "가동 시작", start: "2027-10-20", milestone: true, dependencies: [{ taskId: "test", type: "FS" }] },
];

export function ExportSchedule() {
  return (
    <GanttChart
      label="창고 설비 교체 일정"
      tasks={tasks}
      today="2027-09-15"
      defaultScale="week"
      exportable
      exportFileName="창고 설비 교체 일정"
    />
  );
}
