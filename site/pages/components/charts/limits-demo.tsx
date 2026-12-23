import type { ChartPalette } from "./dashboard-demo";
import * as React from "react";
import { Segmented } from "@idenflu/idf-ui-react";
import { countOrNone, monthReport, type ChartSeries } from "./chart-data";
import { ColumnChart, LineChart, useWeekSelection } from "./chart-parts";
import { ChartPanel, WeekTable } from "./chart-panel";

const november = monthReport("2026-11")!;
const tied: ChartSeries[] = [
  // Listed in reverse on purpose: color, marker and pattern follow the channel, not the order.
  { key: "visit", label: "방문", slot: 4, values: [3, 4, 4, 4, 6, 9, 11, 14] },
  { key: "mail", label: "이메일", slot: 3, values: [7, 8, 7, 9, 8, 10, 15, 14] },
  { key: "phone", label: "전화", slot: 2, values: [11, 13, 12, 13, 12, 14, 13, 14] },
  { key: "web", label: "홈페이지", slot: 1, values: [15, 19, 17, 23, 18, 16, 17, 14] },
];
const longNames: Record<string, string> = {
  web: "공식 홈페이지 문의 양식", phone: "고객센터 대표 전화", mail: "협력사 전용 이메일", visit: "지역 사무소 방문 접수",
};
const cases = {
  tied: { label: "최신값 동률", series: tied, summary: "네 채널 모두 11월 4주 14건" },
  long: {
    label: "긴 채널명",
    series: november.channels.map((channel): ChartSeries => ({ ...channel, label: longNames[channel.key] })),
    summary: "이름 길이만 바꾼 11월 데이터",
  },
};
type CaseKey = keyof typeof cases;

function LabelPanel() {
  const title = "선 끝 라벨 배치";
  const [key, setKey] = React.useState<CaseKey>("tied");
  const current = cases[key];
  const selection = useWeekSelection(november.recentWeeks);
  return (
    <ChartPanel
      title={title}
      meta="최근 8주 · 건 · 시험 데이터"
      icon="chart-line"
      action={
        <Segmented
          size="sm"
          label="라벨 시험 데이터"
          value={key}
          onValueChange={(value) => setKey(value as CaseKey)}
          options={[{ value: "tied", label: cases.tied.label }, { value: "long", label: cases.long.label }]}
        />
      }
      chart={<LineChart label={title} weeks={november.recentWeeks} series={current.series} summary={current.summary} selection={selection} />}
      table={
        <WeekTable
          label={title}
          weeks={november.recentWeeks}
          chosenIndex={selection.chosenIndex}
          columns={current.series.map((item) => ({ label: item.label, cells: item.values.map(countOrNone) }))}
        />
      }
    />
  );
}

function StackedPanel() {
  const title = "처리 완료와 미처리";
  const selection = useWeekSelection(november.weeks);
  const received = november.rows.map((row) => row.received ?? 0), completed = november.rows.map((row) => row.completed ?? 0);
  // Received already contains the completed requests, so the stack adds only what is left.
  const open = received.map((value, week) => value - completed[week]);
  return (
    <ChartPanel
      title={title}
      meta="2026년 11월 · 건 · 누적하면 접수 건수"
      icon="chart-bar"
      chart={
        <ColumnChart
          stacked
          label={title}
          weeks={november.weeks}
          series={[
            { key: "completed", label: "처리 완료", look: "solid", values: completed },
            { key: "open", label: "미처리", look: "outline", values: open },
          ]}
          selection={selection}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={november.weeks}
          chosenIndex={selection.chosenIndex}
          columns={[
            { label: "처리 완료", cells: completed.map(countOrNone) },
            { label: "미처리", cells: open.map(countOrNone) },
            { label: "접수", cells: received.map(countOrNone) },
          ]}
        />
      }
    />
  );
}

export function ChartLimitsDemo({ palette }: { palette: ChartPalette }) {
  return (
    <div className="chart-preview" data-chart-palette={palette}>
      <div className="chart-board">
        <div className="chart-panels">
          <LabelPanel />
          <StackedPanel />
        </div>
      </div>
    </div>
  );
}
