import * as React from "react";
import { GanttChart, type GanttChartScale, type GanttChartTask } from "@idenflu/idf-ui-react";

const tasks: GanttChartTask[] = [
  { id: "target", name: "교육 대상자와 직무별 필수 과정 확정", start: "2027-02-01", end: "2027-02-12", progress: 100 },
  { id: "material", name: "신규 입사자 안전 교육 자료 개정", start: "2027-02-15", end: "2027-03-19", progress: 55, dependsOn: ["target"] },
  { id: "online", name: "온라인 과정 등록과 수강 안내", start: "2027-03-22", end: "2027-04-09", progress: 0, dependsOn: ["material"] },
  { id: "class", name: "사업장별 집합 교육", start: "2027-04-12", end: "2027-06-25", progress: 0, dependsOn: ["online"] },
];

export function TrainingSchedule() {
  // 사용자 설정에 두 값을 저장하면 다음에 열 때도 같은 배율과 너비로 시작합니다.
  const [scale, setScale] = React.useState<GanttChartScale>("month");
  const [nameWidth, setNameWidth] = React.useState(200);
  return (
    <GanttChart
      label="상반기 교육 일정"
      tasks={tasks}
      today="2027-03-03"
      scale={scale}
      onScaleChange={setScale}
      nameWidth={nameWidth}
      defaultNameWidth={200}
      onNameWidthChange={setNameWidth}
    />
  );
}
