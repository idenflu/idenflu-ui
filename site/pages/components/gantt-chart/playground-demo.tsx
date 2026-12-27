import * as React from "react";
import { Box, GanttChart, type GanttChartScale, type GanttChartTask } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, jsxAttributes, type PlaygroundControl } from "../../../components/PropsPlayground";

export type GanttChartPlaygroundValues = {
  scale: string;
  density: "default" | "compact";
  editable: boolean;
  showIssues: boolean;
  showCriticalPath: boolean;
  showBaseline: boolean;
  showWeekdays: boolean;
  /** Not a prop of its own: the handle comes with defaultNameWidth. */
  resizable: boolean;
};

export const ganttChartPlaygroundDefaults: GanttChartPlaygroundValues = {
  scale: "week",
  density: "default",
  editable: true,
  showIssues: true,
  showCriticalPath: false,
  showBaseline: true,
  showWeekdays: false,
  resizable: false,
};

export const ganttChartPlaygroundControls: readonly PlaygroundControl<GanttChartPlaygroundValues>[] = [
  {
    name: "scale",
    label: "처음 배율",
    options: [
      { value: "day", label: "일" },
      { value: "week", label: "주" },
      { value: "month", label: "월" },
      { value: "quarter", label: "분기" },
      { value: "fit", label: "전체" },
    ],
  },
  { name: "showWeekdays", label: "요일 표시", belongsTo: { name: "scale", values: ["day"] } },
  { name: "density", label: "행 간격", options: [{ value: "default", label: "기본" }, { value: "compact", label: "좁게" }] },
  { name: "editable", label: "일정 수정" },
  { name: "resizable", label: "이름 칸 손잡이" },
  { name: "showIssues", label: "문제 표시" },
  { name: "showBaseline", label: "기준 일정" },
  { name: "showCriticalPath", label: "핵심 경로" },
];

// The copied code writes the same tasks.
const tasks: GanttChartTask[] = [
  { id: "plan", name: "기획" },
  { id: "survey", parentId: "plan", name: "사용자 조사", start: "2027-04-05", end: "2027-04-09", progress: 100, status: "done", baselineStart: "2027-04-05", baselineEnd: "2027-04-08" },
  { id: "scope", parentId: "plan", name: "범위 확정", start: "2027-04-12", end: "2027-04-16", progress: 60, status: "delayed", dependsOn: ["survey"], baselineStart: "2027-04-09", baselineEnd: "2027-04-13" },
  { id: "design", name: "화면 설계", start: "2027-04-15", end: "2027-04-23", progress: 10, dependsOn: ["scope"], baselineStart: "2027-04-14", baselineEnd: "2027-04-21" },
  { id: "build", name: "개발", start: "2027-04-26", end: "2027-05-07", progress: 0, dependsOn: ["design"] },
  { id: "open", name: "공개", end: "2027-05-10", milestone: true, dependsOn: ["build"] },
];
const nameWidth = 200;

/** Written like an object literal, without quotes around the names. */
const taskSource = (task: GanttChartTask) =>
  `  { ${Object.entries(task).map(([name, value]) => `${name}: ${JSON.stringify(value)}`).join(", ")} },`;

function chartProps({ scale, density, editable, showIssues, showCriticalPath, showBaseline, showWeekdays, resizable }: GanttChartPlaygroundValues) {
  return {
    defaultScale: scale === "day" ? undefined : (scale as GanttChartScale),
    showWeekdays: (scale === "day" && showWeekdays) || undefined,
    density: density === "default" ? undefined : density,
    defaultNameWidth: resizable ? nameWidth : undefined,
    showIssues: showIssues || undefined,
    showBaseline: showBaseline ? undefined : false,
    showCriticalPath: showCriticalPath || undefined,
    editable: editable || undefined,
  };
}

function EditableChart({ values }: { values: GanttChartPlaygroundValues }) {
  const [current, setCurrent] = React.useState(tasks);
  return (
    <Box width="100%" minWidth={0}>
      <GanttChart label="예약 화면 개편 일정" tasks={current} today="2027-04-15" onTasksChange={setCurrent} {...chartProps(values)} />
    </Box>
  );
}

/** The preview. ganttChartPlaygroundCode writes the same component for the same values. */
export function GanttChartPlaygroundExample({ values }: { values: GanttChartPlaygroundValues }) {
  // The first scale and width are read once, so a new choice starts over.
  return <EditableChart key={`${values.scale} ${values.resizable}`} values={values} />;
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function ganttChartPlaygroundCode(values: GanttChartPlaygroundValues) {
  const { editable, ...props } = chartProps(values);
  return [
    ...(editable ? ["import * as React from 'react';"] : []),
    "import { Box, GanttChart, type GanttChartTask } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    `const ${editable ? "initialTasks" : "tasks"}: GanttChartTask[] = [`,
    ...tasks.map(taskSource),
    "];",
    "",
    "export function GanttChartExample() {",
    ...(editable ? ["  const [tasks, setTasks] = React.useState(initialTasks);"] : []),
    "  return (",
    '    <Box width="100%" minWidth={0}>',
    "      <GanttChart",
    '        label="예약 화면 개편 일정"',
    "        tasks={tasks}",
    '        today="2027-04-15"',
    ...Object.entries(props).flatMap(([name, value]) => (value === undefined ? [] : [`       ${jsxAttributes({ [name]: value })}`])),
    ...(editable ? ["        editable", "        onTasksChange={setTasks}"] : []),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function GanttChartPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="gantt-chart-playground"
      numbered={false}
      title="GanttChart 조합 편집기"
      description="처음 배율은 defaultScale입니다. 차트 위의 버튼으로 바꾼 배율은 코드에 반영하지 않습니다. 이름 칸 손잡이는 defaultNameWidth를 지정하면 나타납니다. 일정 수정을 켜고 막대를 끌거나 작업에서 F2를 눌러 보세요. 코드 직접 수정을 누르면 작업을 바꿔 볼 수 있습니다."
    >
      <PropsPlayground
        label="GanttChart"
        minPreviewWidth={256}
        controls={ganttChartPlaygroundControls}
        defaults={ganttChartPlaygroundDefaults}
        code={ganttChartPlaygroundCode}
        editable
      >
        {(values) => <GanttChartPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
