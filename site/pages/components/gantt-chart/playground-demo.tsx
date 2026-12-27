import * as React from "react";
import { Box, GanttChart, type GanttChartExportFormat, type GanttChartScale, type GanttChartTask } from "@idenflu/idf-ui-react";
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
  /** The next two are callbacks. Passing one turns its tools on. */
  onTaskListChange: boolean;
  onDependenciesChange: boolean;
  exportable: boolean;
  exportFormats: string;
  /** How many tasks there are. More than a few come with virtualized. */
  amount: string;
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
  onTaskListChange: false,
  onDependenciesChange: false,
  exportable: false,
  exportFormats: "all",
  amount: "6",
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
  { name: "onTaskListChange", label: "작업 관리" },
  { name: "onDependenciesChange", label: "작업 연결" },
  { name: "exportable", label: "내보내기" },
  {
    name: "exportFormats",
    label: "파일 형식",
    options: [
      { value: "all", label: "모두" },
      { value: "xlsx", label: "Excel" },
      { value: "pdf", label: "PDF" },
      { value: "png", label: "PNG" },
    ],
    belongsTo: { name: "exportable", values: ["true"] },
  },
  { name: "amount", label: "작업 수", options: [{ value: "6", label: "6건" }, { value: "1000", label: "1,000건" }, { value: "10000", label: "10,000건" }] },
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

const day = (offset: number) => new Date(Date.UTC(2027, 3, 5 + offset)).toISOString().slice(0, 10);
const steps = ["준비", "점검", "보수", "확인"];
/** One parent and four steps for every five tasks. manyTasksSource writes the same function. */
const manyTasks = (count: number): GanttChartTask[] =>
  Array.from({ length: count / 5 }, (_, at) => [
    { id: `g${at}`, name: `${at + 1}구역` },
    ...steps.map((name, step) => ({
      id: `g${at}-${step}`,
      parentId: `g${at}`,
      name,
      start: day((at % 90) + step * 3),
      end: day((at % 90) + step * 3 + 2),
      progress: at < 4 ? 100 : 0,
      dependsOn: step ? [`g${at}-${step - 1}`] : [],
    })),
  ]).flat();
const manyTasksSource = (count: number, name: string) => [
  "const day = (offset: number) => new Date(Date.UTC(2027, 3, 5 + offset)).toISOString().slice(0, 10);",
  `const steps = ${JSON.stringify(steps)};`,
  `// 구역 ${(count / 5).toLocaleString("ko")}곳에 작업을 네 개씩 만듭니다.`,
  `const ${name}: GanttChartTask[] = Array.from({ length: ${count / 5} }, (_, at) => [`,
  "  { id: `g${at}`, name: `${at + 1}구역` },",
  "  ...steps.map((name, step) => ({",
  "    id: `g${at}-${step}`,",
  "    parentId: `g${at}`,",
  "    name,",
  "    start: day((at % 90) + step * 3),",
  "    end: day((at % 90) + step * 3 + 2),",
  "    progress: at < 4 ? 100 : 0,",
  "    dependsOn: step ? [`g${at}-${step - 1}`] : [],",
  "  })),",
  "]).flat();",
];
const labelOf = (many: boolean) => (many ? "시설 점검 일정" : "예약 화면 개편 일정");

function chartProps({ scale, density, editable, showIssues, showCriticalPath, showBaseline, showWeekdays, resizable, exportable, exportFormats, amount }: GanttChartPlaygroundValues) {
  return {
    defaultScale: scale === "day" ? undefined : (scale as GanttChartScale),
    showWeekdays: (scale === "day" && showWeekdays) || undefined,
    density: density === "default" ? undefined : density,
    defaultNameWidth: resizable ? nameWidth : undefined,
    showIssues: showIssues || undefined,
    showBaseline: showBaseline ? undefined : false,
    showCriticalPath: showCriticalPath || undefined,
    virtualized: amount !== "6" || undefined,
    maxHeight: amount !== "6" ? 420 : undefined,
    exportable: exportable || undefined,
    exportFormats: exportable && exportFormats !== "all" ? [exportFormats as GanttChartExportFormat] : undefined,
    editable: editable || undefined,
  };
}

function EditableChart({ values }: { values: GanttChartPlaygroundValues }) {
  const many = values.amount !== "6";
  const [current, setCurrent] = React.useState(() => (many ? manyTasks(Number(values.amount)) : tasks));
  return (
    <Box width="100%" minWidth={0}>
      <GanttChart
        // The first scale and width are read once, so a new choice draws the same tasks in a new chart.
        key={`${values.scale} ${values.resizable}`}
        label={labelOf(many)}
        tasks={current}
        today="2027-04-15"
        onTasksChange={setCurrent}
        onTaskListChange={values.onTaskListChange ? setCurrent : undefined}
        onDependenciesChange={values.onDependenciesChange ? setCurrent : undefined}
        {...chartProps(values)}
      />
    </Box>
  );
}

/** The preview. ganttChartPlaygroundCode writes the same component for the same values. */
export function GanttChartPlaygroundExample({ values }: { values: GanttChartPlaygroundValues }) {
  // Only another number of tasks brings other tasks. Every other setting keeps the ones being edited.
  return <EditableChart key={values.amount} values={values} />;
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function ganttChartPlaygroundCode(values: GanttChartPlaygroundValues) {
  const { editable, exportFormats, ...props } = chartProps(values);
  const callbacks = [
    ...(editable ? ["        editable", "        onTasksChange={setTasks}"] : []),
    ...(values.onTaskListChange ? ["        onTaskListChange={setTasks}"] : []),
    ...(values.onDependenciesChange ? ["        onDependenciesChange={setTasks}"] : []),
  ];
  const stateful = callbacks.length > 0, many = values.amount !== "6", name = stateful ? "initialTasks" : "tasks";
  return [
    ...(stateful ? ["import * as React from 'react';"] : []),
    "import { Box, GanttChart, type GanttChartTask } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    ...(many ? manyTasksSource(Number(values.amount), name) : [`const ${name}: GanttChartTask[] = [`, ...tasks.map(taskSource), "];"]),
    "",
    "export function GanttChartExample() {",
    ...(stateful ? ["  const [tasks, setTasks] = React.useState(initialTasks);"] : []),
    "  return (",
    '    <Box width="100%" minWidth={0}>',
    "      <GanttChart",
    `        label="${labelOf(many)}"`,
    "        tasks={tasks}",
    '        today="2027-04-15"',
    ...Object.entries(props).flatMap(([name, value]) => (value === undefined ? [] : [`       ${jsxAttributes({ [name]: value })}`])),
    ...(exportFormats ? [`        exportFormats={${JSON.stringify(exportFormats)}}`] : []),
    ...callbacks,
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
      description="처음 배율은 defaultScale입니다. 차트 위의 버튼으로 바꾼 배율은 코드에 반영하지 않습니다. 이름 칸 손잡이는 defaultNameWidth를 지정하면 나타납니다. 일정 수정, 작업 관리와 작업 연결은 따로 켤 수 있습니다. 작업 수를 1,000건이나 10,000건으로 바꾸면 virtualized로 보이는 행만 그립니다. 코드 직접 수정을 누르면 작업을 바꿔 볼 수 있습니다."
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
