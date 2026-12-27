import * as React from "react";
import {
  Box, GanttChart, NumberField, Text, addGanttChartWorkdays, countGanttChartWorkdays, type GanttChartCalendar,
} from "@idenflu/idf-ui-react";

const calendar: GanttChartCalendar = {
  holidays: [
    { date: "2027-03-01", name: "삼일절" },
    { date: "2027-03-05", name: "창립기념일" },
  ],
};
const start = "2027-02-25";

export function AuditSchedule() {
  const [days, setDays] = React.useState<string | null>("6");
  // 시작일도 하루로 세므로 필요한 영업일에서 1을 뺀 만큼 더합니다.
  const end = addGanttChartWorkdays(start, Math.max(1, Number(days ?? 1)) - 1, calendar) ?? start;
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-03)">
        <NumberField label="현장 점검에 필요한 영업일" min="1" max="20" value={days} onValueChange={setDays} />
        <Text role="status">
          종료일 {end}, 영업일 {countGanttChartWorkdays(start, end, calendar)}일
        </Text>
      </Box>
      <GanttChart
        label="정기 감사 일정"
        tasks={[
          { id: "field", name: "현장 점검", start, end },
          { id: "report", name: "보고서 작성", start: addGanttChartWorkdays(end, 1, calendar), end: addGanttChartWorkdays(end, 3, calendar), dependsOn: ["field"] },
        ]}
        today="2027-02-26"
        calendar={calendar}
        showWeekdays
      />
    </Box>
  );
}
