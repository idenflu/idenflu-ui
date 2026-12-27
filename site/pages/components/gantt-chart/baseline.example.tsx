import * as React from "react";
import { Box, GanttChart, Switch, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "quote", name: "설비 견적 비교", start: "2027-06-01", end: "2027-06-04", progress: 100, baselineStart: "2027-06-01", baselineEnd: "2027-06-04" },
  { id: "order", name: "설비 발주와 제작", start: "2027-06-07", end: "2027-06-23", progress: 70, dependsOn: ["quote"], baselineStart: "2027-06-07", baselineEnd: "2027-06-18" },
  { id: "floor", name: "바닥 보강 공사", start: "2027-06-07", end: "2027-06-11", progress: 100, dependsOn: ["quote"], baselineStart: "2027-06-07", baselineEnd: "2027-06-11" },
  { id: "install", name: "설치와 시운전", start: "2027-06-24", end: "2027-06-30", progress: 0, dependsOn: ["order", "floor"], baselineStart: "2027-06-21", baselineEnd: "2027-06-25" },
  { id: "start", name: "생산 시작", end: "2027-07-01", milestone: true, dependsOn: ["install"], baselineStart: "2027-06-28", baselineEnd: "2027-06-28" },
];

export function EquipmentSchedule() {
  const [baseline, setBaseline] = React.useState(true);
  const [critical, setCritical] = React.useState(true);
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-04)">
        <Switch label="기준 일정" checked={baseline} onChange={(event) => setBaseline(event.target.checked)} />
        <Switch label="핵심 경로" checked={critical} onChange={(event) => setCritical(event.target.checked)} />
      </Box>
      <GanttChart
        label="포장 설비 교체 일정"
        tasks={tasks}
        today="2027-06-16"
        defaultScale="fit"
        showBaseline={baseline}
        showCriticalPath={critical}
      />
    </Box>
  );
}
