import type { CSSProperties } from "react";
import {
  BarChart, Box, Caption, ChartMarker, ComboChart, LineChart, PieChart, ProportionBar, Sparkline, Text,
  type BarChartSeries, type ChartCurve, type ComboChartSeries, type LineChartSeries, type ProportionBarItem, type SparklineProps,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { PropsPlayground, type PlaygroundControl } from "../../../components/PropsPlayground";
import { attributeLines, literal } from "./playground-code";

const count = (value: number) => `${value}건`;
const styles = "import '@idenflu/idf-ui-react/styles.css';";
/** A public variable on one chart. An area sets the same variable on its own element. */
const styleOf = (name: string, value: string | undefined) => (value === undefined ? undefined : { [name]: value });
const styleLines = (style: Record<string, string> | undefined, indent: string) =>
  style ? [`${indent}style={${literal(style)} as CSSProperties}`] : [];
const reactImport = (style: object | undefined) => (style ? ["import type { CSSProperties } from 'react';"] : []);
const changed = <Value,>(value: Value, initial: Value) => (value === initial ? undefined : value);
const teal = "#0d8a80";
/** Teal is close to the green of the second series, so charts with four series show this one. */
const slate = "#607890";
/** Two colors leave the third and fourth series to the defaults. */
const colorList = ["#1e9479", "#f2579c"];
const colorOptions = {
  default: undefined,
  list: colorList,
  theme: { light: ["#03998c", "#862d58", "#cf741e", "#9d75ed"], dark: ["#3cc4c9", "#d73f6b", "#e7ab48", "#7d8bf0"] },
} as const;
type ColorOption = keyof typeof colorOptions;
const colorsControl = { name: "colors" as const, options: [{ value: "default", label: "기본" }, { value: "list", label: "색 2개" }, { value: "theme", label: "테마별 색" }] };

type LegendAlign = "start" | "center" | "end";
type LegendPlace = "auto" | "top" | "bottom" | "right" | "none";
const legendControls = (places: readonly LegendPlace[]) => [
  { name: "legend" as const, options: places.map((value) => ({ value })) },
  {
    name: "legendAlign" as const,
    options: [{ value: "start" }, { value: "center" }, { value: "end" }],
    belongsTo: { name: "legend" as const, values: places.filter((place) => place !== "none") },
  },
];

const visibleLegends = ["auto", "top", "bottom", "right"] as const;
const seriesLegendControls = [
  ...legendControls([...visibleLegends, "none"]),
  { name: "legendToggle", belongsTo: { name: "legend", values: visibleLegends } },
] as const;
const exportControl = { name: "exportable" as const };
const curveControl = { name: "curve" as const, options: [{ value: "linear" }, { value: "smooth" }, { value: "step" }] };

/* BarChart */

const weeks = [
  { id: "11-1", name: "11월 1주", dates: "11/1–11/7", received: 42, completed: 38 },
  { id: "11-2", name: "11월 2주", dates: "11/8–11/14", received: 51, completed: 44 },
  { id: "11-3", name: "11월 3주", dates: "11/15–11/21", received: 47, completed: 46 },
  { id: "11-4", name: "11월 4주", dates: "11/22–11/28", received: 58, completed: 52 },
];

type BarChartValues = {
  orientation: "vertical" | "horizontal";
  stacked: boolean;
  bordered: boolean;
  colors: ColorOption;
  color: "default" | "custom";
  maxBarSize: string;
  radius: string;
  valueLabels: "auto" | "none";
  legend: LegendPlace;
  legendAlign: LegendAlign;
  legendToggle: boolean;
  tooltip: "axis" | "none";
  grid: boolean;
  height: string;
  dates: boolean;
  referenceLine: boolean;
  incomplete: boolean;
  exportable: boolean;
  motion: boolean;
};

export const barChartPlaygroundDefaults: BarChartValues = {
  orientation: "vertical",
  stacked: false,
  bordered: false,
  colors: "default",
  color: "default",
  maxBarSize: "auto",
  radius: "0",
  valueLabels: "auto",
  legend: "auto",
  legendAlign: "start",
  legendToggle: false,
  tooltip: "axis",
  grid: true,
  height: "auto",
  dates: false,
  referenceLine: false,
  incomplete: false,
  exportable: false,
  motion: true,
};

export const barChartPlaygroundControls: readonly PlaygroundControl<BarChartValues>[] = [
  { name: "orientation", options: [{ value: "vertical" }, { value: "horizontal" }] },
  { name: "stacked" },
  { name: "bordered" },
  colorsControl,
  { name: "color", label: "처리 완료의 color", options: [{ value: "default", label: "기본" }, { value: "custom", label: teal }] },
  { name: "maxBarSize", label: "maxBarSize (px)", options: [{ value: "auto" }, { value: "12" }, { value: "24" }, { value: "56" }] },
  { name: "radius", label: "--ids-chart-bar-radius", options: [{ value: "0" }, { value: "2px" }, { value: "4px" }] },
  { name: "valueLabels", options: [{ value: "auto" }, { value: "none" }] },
  ...seriesLegendControls,
  { name: "tooltip", options: [{ value: "axis" }, { value: "none" }] },
  { name: "grid" },
  { name: "height", label: "height (px)", options: [{ value: "auto" }, { value: "100" }, { value: "240" }] },
  { name: "dates", label: "주 아래에 날짜 표시" },
  { name: "referenceLine" },
  { name: "incomplete", label: "4주를 집계 중으로 표시" },
  exportControl,
  { name: "motion" },
];

function barChartProps(values: BarChartValues) {
  const number = (name: "maxBarSize" | "height") => (values[name] === "auto" ? undefined : Number(values[name]));
  // Received already contains the completed requests, so a stack shows what is left instead.
  const series: BarChartSeries<"received" | "completed" | "open">[] = [
    { key: "completed", label: "처리 완료", color: values.color === "custom" ? teal : undefined },
  ];
  if (values.stacked) series.push({ key: "open", label: "미처리", tone: "muted" });
  else series.unshift({ key: "received", label: "접수", tone: "muted" });
  return {
    orientation: changed(values.orientation, "vertical"),
    stacked: values.stacked || undefined,
    bordered: values.bordered || undefined,
    colors: colorOptions[values.colors],
    series,
    maxBarSize: number("maxBarSize"),
    valueLabels: changed(values.valueLabels, "auto"),
    legend: changed(values.legend, "auto"),
    legendAlign: changed(values.legendAlign, "start"),
    legendToggle: values.legendToggle || undefined,
    tooltip: changed(values.tooltip, "axis"),
    grid: values.grid ? undefined : false,
    height: number("height"),
    referenceLine: values.referenceLine ? { value: 50, label: "목표 50건" } : undefined,
    incompleteKeys: values.incomplete ? ["11-4"] : undefined,
    exportable: values.exportable || undefined,
    motion: values.motion ? undefined : false,
  };
}
const barStyle = (values: BarChartValues) => styleOf("--ids-chart-bar-radius", changed(values.radius, "0"));
/** The rows a combination needs: the unfinished count only for a stack, dates only when shown. */
const barRows = (values: BarChartValues) => weeks.map(({ id, name, dates, received, completed }) => ({
  id, name, dates: values.dates ? dates : "", received, completed, open: received - completed,
}));

export function BarChartPlaygroundExample({ values }: { values: BarChartValues }) {
  return (
    <Box width="100%">
      <BarChart
        key={String(values.legendToggle)}
        label="주별 접수와 처리 완료"
        data={barRows(values)}
        categoryKey="id"
        formatCategory={(row) => row.name}
        formatCategoryDetail={values.dates ? (row) => row.dates : undefined}
        formatValue={count}
        {...barChartProps(values)}
        style={barStyle(values) as CSSProperties}
      />
    </Box>
  );
}

export function barChartPlaygroundCode(values: BarChartValues) {
  const style = barStyle(values);
  const rows = barRows(values).map(({ dates, open, ...row }) => ({
    ...row, ...(values.dates && { dates }), ...(values.stacked && { open }),
  }));
  return [
    ...reactImport(style),
    "import { BarChart, Box } from '@idenflu/idf-ui-react';",
    styles,
    "",
    `const weeks = ${literal(rows)};`,
    "",
    "export function BarChartExample() {",
    "  return (",
    '    <Box width="100%">',
    "      <BarChart",
    '        label="주별 접수와 처리 완료"',
    "        data={weeks}",
    '        categoryKey="id"',
    "        formatCategory={(row) => row.name}",
    ...(values.dates ? ["        formatCategoryDetail={(row) => row.dates}"] : []),
    "        formatValue={(value) => `${value}건`}",
    ...attributeLines(barChartProps(values), "        "),
    ...styleLines(style, "        "),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

/* LineChart */

const channelWeeks = [
  { id: "10-1", name: "10월 1주", tick: "10월 1주", web: 15, phone: 11, mail: 7, visit: 3 },
  { id: "10-2", name: "10월 2주", tick: "2주", web: 19, phone: 13, mail: 8, visit: 4 },
  { id: "10-3", name: "10월 3주", tick: "3주", web: 17, phone: 12, mail: 7, visit: 4 },
  { id: "10-4", name: "10월 4주", tick: "4주", web: 23, phone: 13, mail: 9, visit: 4 },
  { id: "11-1", name: "11월 1주", tick: "11월 1주", web: 18, phone: 12, mail: 8, visit: 4 },
  { id: "11-2", name: "11월 2주", tick: "2주", web: 23, phone: 14, mail: 10, visit: 4 },
  { id: "11-3", name: "11월 3주", tick: "3주", web: 22, phone: 12, mail: 9, visit: 4 },
  { id: "11-4", name: "11월 4주", tick: "4주", web: 28, phone: 14, mail: 10, visit: 6 },
];
type Channel = "web" | "phone" | "mail" | "visit";
const lines: readonly LineChartSeries<Channel>[] = [
  { key: "web", label: "홈페이지" },
  { key: "phone", label: "전화" },
  { key: "mail", label: "이메일" },
  { key: "visit", label: "방문" },
];

type LineChartValues = {
  count: "4" | "2" | "1";
  domain: "zero" | "auto" | "pair";
  curve: ChartCurve;
  area: boolean;
  emphasizedKey: "none" | Channel;
  markers: "auto" | "all" | "none";
  legend: LegendPlace;
  legendAlign: LegendAlign;
  legendToggle: boolean;
  tooltip: "axis" | "none";
  colors: ColorOption;
  color: "default" | "custom";
  marker: "auto" | "circle" | "square" | "diamond" | "triangle";
  dash: "auto" | "solid" | "dashed" | "dotted" | "dash-dot";
  lineWidth: string;
  grid: boolean;
  height: string;
  referenceLine: boolean;
  exportable: boolean;
  motion: boolean;
};

export const lineChartPlaygroundDefaults: LineChartValues = {
  count: "4",
  domain: "zero",
  curve: "linear",
  area: false,
  emphasizedKey: "none",
  markers: "auto",
  legend: "auto",
  legendAlign: "start",
  legendToggle: false,
  tooltip: "axis",
  colors: "default",
  color: "default",
  marker: "auto",
  dash: "auto",
  lineWidth: "2px",
  grid: true,
  height: "150",
  referenceLine: false,
  exportable: false,
  motion: true,
};

export const lineChartPlaygroundControls: readonly PlaygroundControl<LineChartValues>[] = [
  { name: "count", label: "계열 수", options: [{ value: "4" }, { value: "2" }, { value: "1" }] },
  { name: "domain", options: [{ value: "zero" }, { value: "auto" }, { value: "pair", label: "[0, 50]" }] },
  curveControl,
  { name: "area", belongsTo: { name: "count", values: ["1"] } },
  {
    name: "emphasizedKey",
    options: [{ value: "none", label: "없음" }, ...lines.map(({ key, label }) => ({ value: key, label }))],
    belongsTo: { name: "count", values: ["4"] },
  },
  { name: "markers", options: [{ value: "auto" }, { value: "all" }, { value: "none" }] },
  ...seriesLegendControls,
  { name: "tooltip", options: [{ value: "axis" }, { value: "none" }] },
  colorsControl,
  { name: "color", label: "홈페이지의 color", options: [{ value: "default", label: "기본" }, { value: "custom", label: slate }] },
  { name: "marker", label: "홈페이지의 marker", options: [{ value: "auto" }, { value: "circle" }, { value: "square" }, { value: "diamond" }, { value: "triangle" }] },
  { name: "dash", label: "홈페이지의 dash", options: [{ value: "auto" }, { value: "solid" }, { value: "dashed" }, { value: "dotted" }, { value: "dash-dot" }] },
  { name: "lineWidth", label: "--ids-chart-line-width", options: [{ value: "1px" }, { value: "2px" }, { value: "3px" }] },
  { name: "grid" },
  { name: "height", label: "height (px)", options: [{ value: "100" }, { value: "150" }, { value: "240" }] },
  { name: "referenceLine" },
  exportControl,
  { name: "motion" },
];

function lineChartProps(values: LineChartValues) {
  const domains = { zero: undefined, auto: "auto", pair: [0, 50] } as const;
  const series = lines.slice(0, Number(values.count)).map((item): LineChartSeries<Channel> => (item.key !== "web" ? item : {
    ...item,
    color: values.color === "custom" ? slate : undefined,
    marker: values.marker === "auto" ? undefined : values.marker,
    dash: values.dash === "auto" ? undefined : values.dash,
  }));
  return {
    colors: colorOptions[values.colors],
    series,
    domain: domains[values.domain],
    curve: changed(values.curve, "linear"),
    area: values.area || undefined,
    emphasizedKey: values.emphasizedKey === "none" ? undefined : values.emphasizedKey,
    markers: changed(values.markers, "auto"),
    legend: changed(values.legend, "auto"),
    legendAlign: changed(values.legendAlign, "start"),
    legendToggle: values.legendToggle || undefined,
    tooltip: changed(values.tooltip, "axis"),
    grid: values.grid ? undefined : false,
    height: values.height === "150" ? undefined : Number(values.height),
    referenceLine: values.referenceLine ? { value: 25, label: "목표 25건" } : undefined,
    exportable: values.exportable || undefined,
    motion: values.motion ? undefined : false,
  };
}
const lineStyle = (values: LineChartValues) => styleOf("--ids-chart-line-width", changed(values.lineWidth, "2px"));

export function LineChartPlaygroundExample({ values }: { values: LineChartValues }) {
  return (
    <Box width="100%">
      <LineChart
        key={String(values.legendToggle)}
        label="채널별 접수 추이"
        data={channelWeeks}
        categoryKey="id"
        formatCategory={(row) => row.name}
        formatCategoryTick={(row) => row.tick}
        formatValue={count}
        {...lineChartProps(values)}
        style={lineStyle(values) as CSSProperties}
      />
    </Box>
  );
}

export function lineChartPlaygroundCode(values: LineChartValues) {
  const style = lineStyle(values);
  const shown = lines.slice(0, Number(values.count)).map((item) => item.key);
  const rows = channelWeeks.map(({ id, name, tick, ...row }) => ({
    id, name, tick, ...Object.fromEntries(shown.map((key) => [key, row[key]])),
  }));
  return [
    ...reactImport(style),
    "import { Box, LineChart } from '@idenflu/idf-ui-react';",
    styles,
    "",
    `const weeks = ${literal(rows)};`,
    "",
    "export function LineChartExample() {",
    "  return (",
    '    <Box width="100%">',
    "      <LineChart",
    '        label="채널별 접수 추이"',
    "        data={weeks}",
    '        categoryKey="id"',
    "        formatCategory={(row) => row.name}",
    "        formatCategoryTick={(row) => row.tick}",
    "        formatValue={(value) => `${value}건`}",
    ...attributeLines(lineChartProps(values), "        "),
    ...styleLines(style, "        "),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

/* ComboChart */

/** No rate was counted in August. A null breaks the line and keeps the bars. */
const comboMonths = [
  { id: "2026-06", name: "6월", received: 160, completed: 125, goal: 130, rate: 78 },
  { id: "2026-07", name: "7월", received: 172, completed: 141, goal: 135, rate: 82 },
  { id: "2026-08", name: "8월", received: 151, completed: 138, goal: 140, rate: null },
  { id: "2026-09", name: "9월", received: 168, completed: 148, goal: 145, rate: 88 },
  { id: "2026-10", name: "10월", received: 169, completed: 154, goal: 160, rate: 91 },
  { id: "2026-11", name: "11월", received: 200, completed: 170, goal: 170, rate: 85 },
];
type ComboKey = "received" | "completed" | "goal" | "rate";

type ComboChartValues = {
  axis: "left" | "right";
  domain: "zero" | "auto" | "pair";
  bars: "1" | "2";
  tone: "default" | "muted";
  curve: ChartCurve;
  maxBarSize: string;
  legend: LegendPlace;
  legendAlign: LegendAlign;
  legendToggle: boolean;
  rangeSelection: boolean;
  tooltip: "axis" | "none";
  colors: ColorOption;
  color: "default" | "custom";
  grid: boolean;
  height: string;
  exportable: boolean;
  motion: boolean;
};

export const comboChartPlaygroundDefaults: ComboChartValues = {
  axis: "left",
  domain: "zero",
  bars: "1",
  tone: "default",
  curve: "linear",
  maxBarSize: "28",
  legend: "auto",
  legendAlign: "start",
  legendToggle: false,
  rangeSelection: false,
  tooltip: "axis",
  colors: "default",
  color: "default",
  grid: true,
  height: "150",
  exportable: false,
  motion: true,
};

export const comboChartPlaygroundControls: readonly PlaygroundControl<ComboChartValues>[] = [
  { name: "axis", label: "선의 axis", options: [{ value: "left", label: "left (목표 건수)" }, { value: "right", label: "right (처리율)" }] },
  {
    name: "domain",
    label: "rightAxis의 domain",
    options: [{ value: "zero" }, { value: "auto" }, { value: "pair", label: "[0, 100]" }],
    belongsTo: { name: "axis", values: ["right"] },
  },
  { name: "bars", label: "막대 계열 수", options: [{ value: "1" }, { value: "2" }] },
  { name: "tone", label: "접수의 tone", options: [{ value: "default", label: "기본" }, { value: "muted" }], belongsTo: { name: "bars", values: ["2"] } },
  curveControl,
  { name: "maxBarSize", label: "maxBarSize (px)", options: [{ value: "12" }, { value: "28" }, { value: "56" }] },
  ...seriesLegendControls,
  { name: "rangeSelection" },
  { name: "tooltip", options: [{ value: "axis" }, { value: "none" }] },
  colorsControl,
  { name: "color", label: "선의 color", options: [{ value: "default", label: "기본" }, { value: "custom", label: slate }] },
  { name: "grid" },
  { name: "height", label: "height (px)", options: [{ value: "100" }, { value: "150" }, { value: "240" }] },
  exportControl,
  { name: "motion" },
];

/** The line is a target in the unit of the bars, or a rate with an axis of its own. */
const comboHasRate = (values: ComboChartValues) => values.axis === "right";
const comboDomain = (values: ComboChartValues) => ({ zero: undefined, auto: "auto", pair: [0, 100] } as const)[values.domain];
function comboChartProps(values: ComboChartValues) {
  const color = values.color === "custom" ? slate : undefined;
  const series: ComboChartSeries<ComboKey>[] = [{ type: "bar", key: "completed", label: "처리" }];
  if (values.bars === "2") series.unshift({ type: "bar", key: "received", label: "접수", tone: values.tone === "muted" ? "muted" : undefined });
  series.push(comboHasRate(values)
    ? { type: "line", key: "rate", label: "처리율", axis: "right", color }
    : { type: "line", key: "goal", label: "목표", color });
  return {
    colors: colorOptions[values.colors],
    series,
    curve: changed(values.curve, "linear"),
    maxBarSize: values.maxBarSize === "28" ? undefined : Number(values.maxBarSize),
    legend: changed(values.legend, "auto"),
    legendAlign: changed(values.legendAlign, "start"),
    legendToggle: values.legendToggle || undefined,
    rangeSelection: values.rangeSelection || undefined,
    tooltip: changed(values.tooltip, "axis"),
    grid: values.grid ? undefined : false,
    height: values.height === "150" ? undefined : Number(values.height),
    exportable: values.exportable || undefined,
    motion: values.motion ? undefined : false,
  };
}

export function ComboChartPlaygroundExample({ values }: { values: ComboChartValues }) {
  return (
    <Box width="100%">
      <ComboChart
        // Hidden series and a chosen range end with the option that made them.
        key={`${values.legendToggle}-${values.rangeSelection}`}
        label={comboHasRate(values) ? "월별 처리 건수와 처리율" : "월별 처리 건수와 목표"}
        data={comboMonths}
        categoryKey="id"
        formatCategory={(row) => row.name}
        leftAxis={{ label: "건", formatValue: count }}
        rightAxis={comboHasRate(values) ? { label: "%", domain: comboDomain(values), formatValue: (value) => `${value}%` } : undefined}
        {...comboChartProps(values)}
      />
    </Box>
  );
}

export function comboChartPlaygroundCode(values: ComboChartValues) {
  const hasRate = comboHasRate(values), domain = comboDomain(values);
  const rows = comboMonths.map(({ id, name, received, completed, goal, rate }) => ({
    id, name, ...(values.bars === "2" && { received }), completed, ...(hasRate ? { rate } : { goal }),
  }));
  return [
    "import { Box, ComboChart } from '@idenflu/idf-ui-react';",
    styles,
    "",
    ...(hasRate ? ["// 8월에는 처리율을 집계하지 않았습니다(null). 선만 끊기고 막대는 표시합니다."] : []),
    `const months = ${literal(rows)};`,
    "",
    "export function ComboChartExample() {",
    "  return (",
    '    <Box width="100%">',
    "      <ComboChart",
    `        label="${hasRate ? "월별 처리 건수와 처리율" : "월별 처리 건수와 목표"}"`,
    "        data={months}",
    '        categoryKey="id"',
    "        formatCategory={(row) => row.name}",
    "        leftAxis={{ label: \"건\", formatValue: (value) => `${value}건` }}",
    ...(hasRate ? [`        rightAxis={{ label: "%", ${domain ? `domain: ${literal(domain)}, ` : ""}formatValue: (value) => \`\${value}%\` }}`] : []),
    ...attributeLines(comboChartProps(values), "        "),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

/* Sparkline */

type SparklineValues = { curve: ChartCurve; area: boolean; color: NonNullable<SparklineProps["color"]>; height: string; endMarker: boolean; lineWidth: string; motion: boolean };
const received = [36, 44, 40, 49, 42, 51, 47, 58];

export const sparklinePlaygroundDefaults: SparklineValues = { curve: "linear", area: false, color: "primary", height: "24", endMarker: true, lineWidth: "2px", motion: true };
export const sparklinePlaygroundControls: readonly PlaygroundControl<SparklineValues>[] = [
  curveControl,
  { name: "area" },
  { name: "color", options: [{ value: "primary" }, { value: "neutral" }, { value: "series-1" }, { value: "series-2" }, { value: "series-3" }, { value: "series-4" }] },
  { name: "height", label: "height (px)", options: [{ value: "24" }, { value: "40" }, { value: "64" }] },
  { name: "endMarker" },
  { name: "lineWidth", label: "--ids-chart-line-width", options: [{ value: "1px" }, { value: "2px" }, { value: "3px" }] },
  { name: "motion" },
];

const sparklineProps = (values: SparklineValues) => ({
  curve: changed(values.curve, "linear"),
  area: values.area || undefined,
  color: changed(values.color, "primary"),
  height: values.height === "24" ? undefined : Number(values.height),
  endMarker: values.endMarker ? undefined : false,
  motion: values.motion ? undefined : false,
});
const sparklineStyle = (values: SparklineValues) => styleOf("--ids-chart-line-width", changed(values.lineWidth, "2px"));

export function SparklinePlaygroundExample({ values }: { values: SparklineValues }) {
  return (
    <Box width="100%" maxWidth={240}>
      <Sparkline
        label="최근 8주 접수"
        data={received}
        formatValue={count}
        {...sparklineProps(values)}
        style={sparklineStyle(values) as CSSProperties}
      />
    </Box>
  );
}

export function sparklinePlaygroundCode(values: SparklineValues) {
  const style = sparklineStyle(values);
  return [
    ...reactImport(style),
    "import { Box, Sparkline } from '@idenflu/idf-ui-react';",
    styles,
    "",
    `const received = ${literal(received)};`,
    "",
    "export function SparklineExample() {",
    "  return (",
    '    <Box width="100%" maxWidth={240}>',
    "      <Sparkline",
    '        label="최근 8주 접수"',
    "        data={received}",
    "        formatValue={(value) => `${value}건`}",
    ...attributeLines(sparklineProps(values), "        "),
    ...styleLines(style, "        "),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

/* ProportionBar */

type ProportionBarValues = { size: string; markers: "auto" | "none"; legend: Exclude<LegendPlace, "auto">; legendAlign: LegendAlign; tooltip: "item" | "none"; colors: "default" | "list"; color: "default" | "custom"; radius: string; motion: boolean };
const shares: readonly ProportionBarItem[] = [
  { id: "web", label: "홈페이지", value: 91, marker: "circle" },
  { id: "phone", label: "전화", value: 52, marker: "square" },
  { id: "mail", label: "이메일", value: 37, marker: "diamond" },
  { id: "visit", label: "방문", value: 18, marker: "triangle" },
];

export const proportionBarPlaygroundDefaults: ProportionBarValues = { size: "10", markers: "auto", legend: "none", legendAlign: "start", tooltip: "item", colors: "default", color: "default", radius: "0", motion: true };
export const proportionBarPlaygroundControls: readonly PlaygroundControl<ProportionBarValues>[] = [
  { name: "size", label: "size (px)", options: [{ value: "6" }, { value: "10" }, { value: "20" }] },
  { name: "markers", options: [{ value: "auto" }, { value: "none" }] },
  ...legendControls(["none", "top", "bottom", "right"]),
  { name: "tooltip", options: [{ value: "item" }, { value: "none" }] },
  { name: "colors", options: [{ value: "default", label: "기본" }, { value: "list", label: "색 2개" }] },
  { name: "color", label: "홈페이지의 color", options: [{ value: "default", label: "기본" }, { value: "custom", label: slate }] },
  { name: "radius", label: "--ids-chart-bar-radius", options: [{ value: "0" }, { value: "2px" }, { value: "4px" }] },
  { name: "motion" },
];

const proportionItems = (values: ProportionBarValues) =>
  shares.map((item) => (item.id === "web" && values.color === "custom" ? { ...item, color: slate } : item));
const proportionBarProps = (values: ProportionBarValues) => ({
  size: values.size === "10" ? undefined : Number(values.size),
  markers: changed(values.markers, "auto"),
  legend: changed(values.legend, "none"),
  legendAlign: changed(values.legendAlign, "start"),
  tooltip: changed(values.tooltip, "item"),
  motion: values.motion ? undefined : false,
});
const proportionStyle = (values: ProportionBarValues) => styleOf("--ids-chart-bar-radius", changed(values.radius, "0"));

export function ProportionBarPlaygroundExample({ values }: { values: ProportionBarValues }) {
  const items = proportionItems(values), colors = colorOptions[values.colors];
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%">
      <ProportionBar
        label="11월 채널별 접수 비중"
        items={items}
        formatValue={count}
        colors={colors}
        {...proportionBarProps(values)}
        style={proportionStyle(values) as CSSProperties}
      />
      {values.legend === "none" ? (
        <Box as="ul" display="flex" flexWrap="wrap" gap="var(--ids-space-02) var(--ids-space-04)" margin={0} padding={0} style={{ listStyle: "none" }}>
          {items.map((item, index) => (
            <li key={item.id}>
              <ChartMarker marker={item.marker ?? "circle"} color={item.color ?? colors?.[index]} /> {item.label} {item.value}건
            </li>
          ))}
        </Box>
      ) : <Caption>{items.map((item) => `${item.label} ${item.value}건`).join(" · ")}</Caption>}
    </Box>
  );
}

export function proportionBarPlaygroundCode(values: ProportionBarValues) {
  const style = proportionStyle(values), colors = colorOptions[values.colors], listed = values.legend === "none";
  return [
    ...reactImport(style),
    `import { Box, ${listed ? "ChartMarker" : "Caption"}, ProportionBar, type ProportionBarItem } from '@idenflu/idf-ui-react';`,
    styles,
    "",
    `const channels: readonly ProportionBarItem[] = ${literal(proportionItems(values))};`,
    ...(colors ? [...(listed ? ["// 차트 밖의 기호에도 같은 색을 넘깁니다."] : []), `const colors = ${literal(colors)};`] : []),
    "",
    "export function ProportionBarExample() {",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-03)" width="100%">',
    "      <ProportionBar",
    '        label="11월 채널별 접수 비중"',
    "        items={channels}",
    "        formatValue={(value) => `${value}건`}",
    ...(colors ? ["        colors={colors}"] : []),
    ...attributeLines(proportionBarProps(values), "        "),
    ...styleLines(style, "        "),
    "      />",
    ...(listed ? [
      "      <Box as=\"ul\" display=\"flex\" flexWrap=\"wrap\" gap=\"var(--ids-space-02) var(--ids-space-04)\" margin={0} padding={0} style={{ listStyle: \"none\" }}>",
      `        {channels.map((item${colors ? ", index" : ""}) => (`,
      "          <li key={item.id}>",
      `            <ChartMarker marker={item.marker ?? "circle"} color={item.color${colors ? " ?? colors[index]" : ""}} /> {item.label} {item.value}건`,
      "          </li>",
      "        ))}",
      "      </Box>",
    ] : [
      "      {/* 범례에는 이름만 있으므로 수치를 글로 적습니다. */}",
      "      <Caption>{channels.map((item) => `${item.label} ${item.value}건`).join(' · ')}</Caption>",
    ]),
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

/* PieChart */

type PieChartValues = {
  variant: "pie" | "donut"; bordered: boolean; center: boolean; thickness: string; size: string; sliceGap: string;
  valueLabels: "auto" | "share" | "value" | "none"; formatSliceLabel: boolean; valueLabelPlacement: "inside" | "outside"; legendValues: "share" | "value" | "both" | "none"; formatShare: boolean; markers: "auto" | "none";
  legend: Exclude<LegendPlace, "auto">; legendAlign: LegendAlign; tooltip: "item" | "none"; colors: ColorOption; color: "default" | "custom";
  exportable: boolean;
  motion: boolean;
};
const donutOnly = { name: "variant" as const, values: ["donut"] };
const labeled = { name: "valueLabels" as const, values: ["auto", "share", "value"] };

export const pieChartPlaygroundDefaults: PieChartValues = {
  variant: "pie", bordered: false, center: true, thickness: "auto", size: "240", sliceGap: "auto",
  valueLabels: "auto", formatSliceLabel: false, valueLabelPlacement: "inside", legendValues: "both", formatShare: false, markers: "none",
  legend: "right", legendAlign: "center", tooltip: "item", colors: "default", color: "default", exportable: false, motion: true,
};
export const pieChartPlaygroundControls: readonly PlaygroundControl<PieChartValues>[] = [
  { name: "variant", options: [{ value: "pie" }, { value: "donut" }] },
  { name: "bordered" },
  { name: "center", label: "center (전체 건수)", belongsTo: donutOnly },
  { name: "thickness", label: "thickness (px)", options: [{ value: "auto", label: "기본 (30%)" }, { value: "16" }, { value: "64" }], belongsTo: donutOnly },
  { name: "size", label: "size (px)", options: [{ value: "160" }, { value: "240" }, { value: "320" }] },
  { name: "sliceGap", label: "sliceGap (px)", options: [{ value: "auto", label: "테마별 기본" }, { value: "0" }, { value: "2" }, { value: "6" }] },
  { name: "valueLabels", options: [{ value: "auto" }, { value: "share" }, { value: "value" }, { value: "none" }] },
  { name: "formatSliceLabel", label: "formatSliceLabel (이름과 비중)", belongsTo: labeled },
  { name: "valueLabelPlacement", options: [{ value: "inside" }, { value: "outside" }], belongsTo: labeled },
  { name: "legendValues", options: [{ value: "share" }, { value: "value" }, { value: "both" }, { value: "none" }] },
  { name: "formatShare", label: "formatShare (정수)" },
  { name: "markers", options: [{ value: "none" }, { value: "auto" }] },
  ...legendControls(["right", "top", "bottom", "none"]),
  { name: "tooltip", options: [{ value: "item" }, { value: "none" }] },
  colorsControl,
  { name: "color", label: "홈페이지의 color", options: [{ value: "default", label: "기본" }, { value: "custom", label: slate }] },
  exportControl,
  { name: "motion" },
];

const pieItems = (values: PieChartValues) =>
  shares.map(({ id, label, value }) => ({ id, label, value, color: id === "web" && values.color === "custom" ? slate : undefined }));
const pieHasCenter = (values: PieChartValues) => values.variant === "donut" && values.center;
const pieChartProps = (values: PieChartValues) => ({
  variant: changed(values.variant, "pie"),
  bordered: values.bordered || undefined,
  thickness: values.variant === "donut" && values.thickness !== "auto" ? Number(values.thickness) : undefined,
  size: values.size === "240" ? undefined : Number(values.size),
  sliceGap: values.sliceGap === "auto" ? undefined : Number(values.sliceGap),
  valueLabels: changed(values.valueLabels, "auto"),
  valueLabelPlacement: changed(values.valueLabelPlacement, "inside"),
  legendValues: changed(values.legendValues, "both"),
  markers: changed(values.markers, "none"),
  legend: changed(values.legend, "right"),
  legendAlign: changed(values.legendAlign, "center"),
  tooltip: changed(values.tooltip, "item"),
  colors: colorOptions[values.colors],
  exportable: values.exportable || undefined,
  motion: values.motion ? undefined : false,
});

export function PieChartPlaygroundExample({ values }: { values: PieChartValues }) {
  return (
    <Box width="100%">
      <PieChart
        label="11월 채널별 접수 비중"
        items={pieItems(values)}
        formatValue={count}
        formatShare={values.formatShare ? (share) => `${Math.round(share * 100)}%` : undefined}
        formatSliceLabel={values.formatSliceLabel ? (item, share) => `${item.label} ${Math.round(share * 100)}%` : undefined}
        {...pieChartProps(values)}
        center={pieHasCenter(values) ? (
          <>
            <Caption>전체</Caption>
            <Text weight="semibold" style={{ fontSize: "var(--ids-font-size-page-title)", lineHeight: "var(--ids-line-height-page-title)" }}>198건</Text>
          </>
        ) : undefined}
      />
    </Box>
  );
}

export function pieChartPlaygroundCode(values: PieChartValues) {
  const center = pieHasCenter(values);
  return [
    `import { Box, ${center ? "Caption, " : ""}PieChart, ${center ? "Text, " : ""}type PieChartItem } from '@idenflu/idf-ui-react';`,
    styles,
    "",
    `const channels: readonly PieChartItem[] = ${literal(pieItems(values))};`,
    "",
    "export function PieChartExample() {",
    "  return (",
    '    <Box width="100%">',
    "      <PieChart",
    '        label="11월 채널별 접수 비중"',
    "        items={channels}",
    "        formatValue={(value) => `${value}건`}",
    ...(values.formatShare ? ["        formatShare={(share) => `${Math.round(share * 100)}%`}"] : []),
    ...(values.formatSliceLabel ? ["        formatSliceLabel={(item, share) => `${item.label} ${Math.round(share * 100)}%`}"] : []),
    ...attributeLines(pieChartProps(values), "        "),
    ...(center ? [
      "        center={",
      "          <>",
      "            <Caption>전체</Caption>",
      '            <Text weight="semibold" style={{ fontSize: "var(--ids-font-size-page-title)", lineHeight: "var(--ids-line-height-page-title)" }}>198건</Text>',
      "          </>",
      "        }",
    ] : []),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function BarChartPlaygroundDemos() {
  return (
    <Section
      id="bar-chart-playground"
      numbered={false}
      title="BarChart 조합 편집기"
      description="방향, 누적, 범례 위치와 막대 폭을 바꿔 봅니다. stacked를 켜면 접수 대신 미처리를 쌓고, 막대 끝에 합계인 접수 건수를 적습니다."
    >
      <PropsPlayground label="BarChart" minPreviewWidth={280} controls={barChartPlaygroundControls} defaults={barChartPlaygroundDefaults} code={barChartPlaygroundCode}>
        {(values) => <BarChartPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function LineChartPlaygroundDemos() {
  return (
    <Section
      id="line-chart-playground"
      numbered={false}
      title="LineChart 조합 편집기"
      description="축 범위, 선을 잇는 방식(curve), 이름의 위치, 마커와 선 패턴을 바꿔 봅니다. 면 채움은 계열이 하나이고 축이 0을 포함할 때만 표시합니다."
    >
      <PropsPlayground label="LineChart" minPreviewWidth={280} controls={lineChartPlaygroundControls} defaults={lineChartPlaygroundDefaults} code={lineChartPlaygroundCode}>
        {(values) => <LineChartPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function ComboChartPlaygroundDemos() {
  return (
    <Section
      id="combo-chart-playground"
      numbered={false}
      title="ComboChart 조합 편집기"
      description="선의 axis를 바꿔 단위가 같은 목표 건수와 단위가 다른 처리율을 비교합니다. right로 바꾸면 오른쪽에 % 축이 생기고 축 범위(domain)를 정할 수 있습니다."
    >
      <PropsPlayground label="ComboChart" minPreviewWidth={280} controls={comboChartPlaygroundControls} defaults={comboChartPlaygroundDefaults} code={comboChartPlaygroundCode}>
        {(values) => <ComboChartPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function SparklinePlaygroundDemos() {
  return (
    <Section
      id="sparkline-playground"
      numbered={false}
      title="Sparkline 조합 편집기"
      description="area를 켜면 0부터 채워 높이가 실제 비율을 따르고, 끄면 값의 범위에 맞춘 선만 그립니다. 선만 있을 때는 증감의 방향만 읽습니다. curve로 직선, 곡선과 계단형을 비교합니다."
    >
      <PropsPlayground label="Sparkline" controls={sparklinePlaygroundControls} defaults={sparklinePlaygroundDefaults} code={sparklinePlaygroundCode}>
        {(values) => <SparklinePlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function ProportionBarPlaygroundDemos() {
  return (
    <Section
      id="proportion-bar-playground"
      numbered={false}
      title="ProportionBar 조합 편집기"
      description="막대 높이, 구간색과 범례를 바꿔 봅니다. 구간을 가리키면 이름, 건수와 비중이 보입니다. 키보드로는 구간을 고를 수 없으므로 같은 값을 막대 밖의 목록이나 표에도 적고, ChartMarker로 같은 기호를 표시합니다."
    >
      <PropsPlayground label="ProportionBar" controls={proportionBarPlaygroundControls} defaults={proportionBarPlaygroundDefaults} code={proportionBarPlaygroundCode}>
        {(values) => <ProportionBarPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function PieChartPlaygroundDemos() {
  return (
    <Section
      id="pie-chart-playground"
      numbered={false}
      title="PieChart 조합 편집기"
      description="파이와 도넛, 조각 윤곽선(bordered)과 사이의 간격, 조각과 범례에 적을 숫자를 바꿔 봅니다. valueLabels가 auto면 범례에 비중이 없을 때만 조각에 적으므로, 기본 범례(both)에서는 조각에 숫자가 없습니다. formatSliceLabel을 켜거나 valueLabelPlacement를 outside로 바꾸면 범례와 관계없이 적습니다."
    >
      <PropsPlayground label="PieChart" minPreviewWidth={280} controls={pieChartPlaygroundControls} defaults={pieChartPlaygroundDefaults} code={pieChartPlaygroundCode}>
        {(values) => <PieChartPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function ChartPlaygroundDemos() {
  return (
    <>
      <BarChartPlaygroundDemos />
      <LineChartPlaygroundDemos />
      <ComboChartPlaygroundDemos />
      <SparklinePlaygroundDemos />
      <ProportionBarPlaygroundDemos />
      <PieChartPlaygroundDemos />
    </>
  );
}
