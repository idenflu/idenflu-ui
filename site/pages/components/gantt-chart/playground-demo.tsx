import * as React from "react";
import { Box, GanttChart, type GanttChartColumn, type GanttChartExportFormat, type GanttChartScale, type GanttChartTask, type GanttChartTaskIdMode } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, jsxAttributes, type PlaygroundControl } from "../../../components/PropsPlayground";

export type GanttChartPlaygroundValues = {
  scale: string;
  density: "default" | "compact";
  readOnly: boolean;
  editable: boolean;
  showIssues: boolean;
  showCriticalPath: boolean;
  showBaseline: boolean;
  showWeekdays: boolean;
  /** Not a prop of its own: the handle comes with defaultNameWidth. */
  resizable: boolean;
  /** Passes defaultColumns with the columns below that are on. */
  taskColumns: boolean;
  idColumn: boolean;
  /** auto leaves taskIdMode out, so the chart offers the choice. */
  taskIdMode: string;
  assigneeColumn: boolean;
  startColumn: boolean;
  endColumn: boolean;
  durationColumn: boolean;
  progressColumn: boolean;
  /** The next two are callbacks. Passing one turns its tools on. */
  onTaskListChange: boolean;
  /** Works only with onTaskListChange, so it passes that too. */
  reorderable: boolean;
  onDependenciesChange: boolean;
  exportable: boolean;
  exportFormats: string;
  /** How many tasks there are. More than a few come with virtualized. */
  amount: string;
};

export const ganttChartPlaygroundDefaults: GanttChartPlaygroundValues = {
  scale: "week",
  density: "default",
  readOnly: false,
  editable: true,
  showIssues: true,
  showCriticalPath: false,
  showBaseline: false,
  showWeekdays: false,
  resizable: false,
  taskColumns: false,
  idColumn: false,
  taskIdMode: "auto",
  assigneeColumn: true,
  startColumn: true,
  endColumn: true,
  durationColumn: true,
  progressColumn: true,
  onTaskListChange: false,
  reorderable: false,
  onDependenciesChange: false,
  exportable: false,
  exportFormats: "all",
  amount: "6",
};

const columnControls = [
  { name: "idColumn", label: "작업 ID 열", column: "id" },
  { name: "assigneeColumn", label: "담당자 열", column: "assignee" },
  { name: "startColumn", label: "시작일 열", column: "start" },
  { name: "endColumn", label: "종료일 열", column: "end" },
  { name: "durationColumn", label: "기간 열", column: "duration" },
  { name: "progressColumn", label: "진행률 열", column: "progress" },
] as const satisfies readonly { name: keyof GanttChartPlaygroundValues; label: string; column: GanttChartColumn }[];

const taskIdControl: PlaygroundControl<GanttChartPlaygroundValues> = {
  name: "taskIdMode",
  label: "작업 ID 형식",
  options: [
    { value: "auto", label: "지정 안 함" },
    { value: "wbs", label: "계층 번호" },
    { value: "sequence", label: "자동 순번" },
    { value: "id", label: "실제 ID" },
  ],
  belongsTo: { name: "idColumn", values: ["true"] },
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
  { name: "readOnly", label: "읽기 전용" },
  { name: "resizable", label: "이름 칸 손잡이" },
  { name: "taskColumns", label: "작업 정보 열" },
  ...columnControls.flatMap(({ name, label }): PlaygroundControl<GanttChartPlaygroundValues>[] => [
    { name, label, belongsTo: { name: "taskColumns", values: ["true"] } },
    ...(name === "idColumn" ? [taskIdControl] : []),
  ]),
  { name: "showIssues", label: "문제 표시" },
  { name: "showBaseline", label: "기준 일정" },
  { name: "showCriticalPath", label: "핵심 경로" },
  { name: "onTaskListChange", label: "작업 관리" },
  { name: "reorderable", label: "작업 순서와 단계 변경" },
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
  { id: "survey", parentId: "plan", name: "사용자 조사", assignee: "김서윤", start: "2027-04-05", end: "2027-04-09", progress: 100, status: "done", baselineStart: "2027-04-05", baselineEnd: "2027-04-08" },
  { id: "scope", parentId: "plan", name: "범위 확정", assignee: "김서윤", start: "2027-04-12", end: "2027-04-16", progress: 60, status: "delayed", dependsOn: ["survey"], baselineStart: "2027-04-09", baselineEnd: "2027-04-13" },
  { id: "design", name: "화면 설계", assignee: "이도현", start: "2027-04-15", end: "2027-04-23", progress: 10, dependsOn: ["scope"], baselineStart: "2027-04-14", baselineEnd: "2027-04-21" },
  { id: "build", name: "개발", assignee: "박지우", start: "2027-04-26", end: "2027-05-07", progress: 0, dependsOn: ["design"] },
  { id: "open", name: "공개", assignee: "김서윤", end: "2027-05-10", milestone: true, dependsOn: ["build"] },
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
      assignee: `점검 ${at + 1}팀`,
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
  "    assignee: `점검 ${at + 1}팀`,",
  "    start: day((at % 90) + step * 3),",
  "    end: day((at % 90) + step * 3 + 2),",
  "    progress: at < 4 ? 100 : 0,",
  "    dependsOn: step ? [`g${at}-${step - 1}`] : [],",
  "  })),",
  "]).flat();",
];
const labelOf = (many: boolean) => (many ? "시설 점검 일정" : "예약 화면 개편 일정");

const chosenColumns = (values: GanttChartPlaygroundValues): GanttChartColumn[] | undefined =>
  values.taskColumns ? columnControls.flatMap(({ name, column }) => (values[name] ? [column] : [])) : undefined;

const managesTasks = ({ onTaskListChange, reorderable }: GanttChartPlaygroundValues) => onTaskListChange || reorderable;

function chartProps({ scale, density, readOnly, editable, showIssues, showCriticalPath, showBaseline, showWeekdays, resizable, taskColumns, idColumn, taskIdMode, reorderable, exportable, exportFormats, amount }: GanttChartPlaygroundValues) {
  return {
    defaultScale: scale === "day" ? undefined : (scale as GanttChartScale),
    showWeekdays: (scale === "day" && showWeekdays) || undefined,
    density: density === "default" ? undefined : density,
    taskIdMode: taskColumns && idColumn && taskIdMode !== "auto" ? (taskIdMode as GanttChartTaskIdMode) : undefined,
    defaultNameWidth: resizable ? nameWidth : undefined,
    showIssues: showIssues || undefined,
    showBaseline: showBaseline || undefined,
    showCriticalPath: showCriticalPath || undefined,
    virtualized: amount !== "6" || undefined,
    maxHeight: amount !== "6" ? 420 : undefined,
    reorderable: reorderable || undefined,
    exportable: exportable || undefined,
    exportFormats: exportable && exportFormats !== "all" ? [exportFormats as GanttChartExportFormat] : undefined,
    readOnly: readOnly || undefined,
    editable: editable || undefined,
  };
}

function EditableChart({ values }: { values: GanttChartPlaygroundValues }) {
  const many = values.amount !== "6", columns = chosenColumns(values);
  const [current, setCurrent] = React.useState(() => (many ? manyTasks(Number(values.amount)) : tasks));
  return (
    <Box width="100%" minWidth={0}>
      <GanttChart
        // The first scale, width and columns are read once, so a new choice draws the same tasks in a new chart.
        key={`${values.scale} ${values.resizable} ${JSON.stringify(columns)}`}
        label={labelOf(many)}
        tasks={current}
        today="2027-04-15"
        onTasksChange={setCurrent}
        onTaskListChange={managesTasks(values) ? setCurrent : undefined}
        onDependenciesChange={values.onDependenciesChange ? setCurrent : undefined}
        defaultColumns={columns}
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
  const { editable, exportFormats, ...props } = chartProps(values), columns = chosenColumns(values);
  const callbacks = [
    ...(editable ? ["        editable", "        onTasksChange={setTasks}"] : []),
    ...(managesTasks(values) ? ["        onTaskListChange={setTasks}"] : []),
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
    ...(columns ? [`        defaultColumns={${JSON.stringify(columns)}}`] : []),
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
      description="처음 배율은 defaultScale입니다. 차트 위의 버튼으로 바꾼 배율은 코드에 반영하지 않습니다. 이름 칸 손잡이는 defaultNameWidth를 지정하면 나타납니다. 작업 정보 열을 켜면 defaultColumns에 넣을 열을 고를 수 있고, 미리보기가 좁으면 열 대신 이름 아래의 요약으로 표시합니다. 작업 ID 열도 켤 수 있으며, 작업 ID 형식에서 ‘지정 안 함’을 고르면 계층 번호로 시작해 차트의 ‘열 설정’에서 형식을 바꿀 수 있고, 나머지를 고르면 taskIdMode로 고정합니다. 차트의 ‘열 설정’에서 바꾼 열과 형식은 코드에 반영하지 않습니다. 일정 수정, 작업 관리와 작업 연결은 따로 켤 수 있고, 읽기 전용을 켜면 모두 막습니다. 작업 순서와 단계 변경에는 onTaskListChange가 필요하므로, 켜면 작업 관리 버튼도 함께 나옵니다. 작업 수를 1,000건이나 10,000건으로 바꾸면 virtualized로 보이는 행만 그립니다. 코드 직접 수정을 누르면 작업을 바꿔 볼 수 있습니다."
    >
      <PropsPlayground
        label="GanttChart"
        minPreviewWidth={256}
        widePreview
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
