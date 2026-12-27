import * as React from "react";
import { Box, GanttChart, Segmented, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "count", name: "재고 실사", description: "정수빈", start: "2027-11-01", end: "2027-11-05", progress: 100, status: "done" },
  { id: "label", name: "품목 라벨 교체", description: "한지우", start: "2027-11-03", end: "2027-11-09", progress: 45, status: "delayed" },
  { id: "rack", name: "적재대 재배치", description: "윤서준", start: "2027-11-08", end: "2027-11-17", progress: 20, status: "normal" },
  { id: "robot", name: "운반 로봇 시험", description: "부품 입고 대기", start: "2027-11-15", end: "2027-11-24", progress: 0, status: "onHold" },
];

export function WarehouseSchedule() {
  const [density, setDensity] = React.useState<"default" | "compact">("default");
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <Segmented
        label="행 간격"
        options={[{ value: "default", label: "기본" }, { value: "compact", label: "좁게" }]}
        value={density}
        onValueChange={(value) => setDensity(value as "default" | "compact")}
      />
      <GanttChart label="창고 정비 일정" tasks={tasks} today="2027-11-10" density={density} />
    </Box>
  );
}
