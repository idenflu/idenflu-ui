import * as React from "react";
import { Box, GanttChart, Segmented, type GanttChartScale, type GanttChartTask } from "@idenflu/idf-ui-react";

const months = [
  { value: "2027-04", label: "4월", start: "2027-04-01", end: "2027-04-30" },
  { value: "2027-05", label: "5월", start: "2027-05-01", end: "2027-05-31" },
  { value: "2027-06", label: "6월", start: "2027-06-01", end: "2027-06-30" },
];

const tasks: GanttChartTask[] = [
  { id: "survey", name: "거래처 설문", start: "2027-04-05", end: "2027-04-16", progress: 100 },
  { id: "contract", name: "운송 계약 갱신", start: "2027-04-12", end: "2027-05-14", progress: 50, dependsOn: ["survey"] },
  { id: "route", name: "배송 노선 개편", start: "2027-05-17", end: "2027-06-18", progress: 0, dependsOn: ["contract"] },
  { id: "review", name: "상반기 운임 정산", start: "2027-06-21", end: "2027-06-30", progress: 0, dependsOn: ["route"] },
];

export function MonthlySchedule() {
  const [month, setMonth] = React.useState("2027-05");
  const [scale, setScale] = React.useState<GanttChartScale>("day");
  const range = months.find((item) => item.value === month) ?? months[0];
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <Segmented
        label="조회 월"
        options={months.map(({ value, label }) => ({ value, label }))}
        value={month}
        onValueChange={setMonth}
      />
      <GanttChart
        label={`${range.label} 운송 업무 일정`}
        tasks={tasks}
        rangeStart={range.start}
        rangeEnd={range.end}
        scale={scale}
        onScaleChange={setScale}
        today="2027-05-12"
      />
    </Box>
  );
}
