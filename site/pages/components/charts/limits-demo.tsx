import * as React from "react";
import { BarChart, LineChart, Segmented } from "@idenflu/idf-ui-react";
import { ChartBarIcon, ChartLineIcon } from "@idenflu/idf-ui-react/icons";
import { channels, count, countOrNone, monthReport, type WeekRow } from "./chart-data";
import { ChartPanel, WeekTable, useChosenWeek } from "./chart-panel";

const november = monthReport("2026-11")!;
type ChannelKey = (typeof channels)[number]["key"];
const tied: Record<ChannelKey, readonly number[]> = {
  web: [15, 19, 17, 23, 18, 16, 17, 14],
  phone: [11, 13, 12, 13, 12, 14, 13, 14],
  mail: [7, 8, 7, 9, 8, 10, 15, 14],
  visit: [3, 4, 4, 4, 6, 9, 11, 14],
};
const longNames: Record<ChannelKey, string> = {
  web: "공식 홈페이지 문의 양식", phone: "고객센터 대표 전화", mail: "협력사 전용 이메일", visit: "지역 사무소 방문 접수",
};
const cases = {
  tied: {
    label: "최신값 동률",
    data: november.recent.map((week, index): WeekRow => ({
      ...week, web: tied.web[index], phone: tied.phone[index], mail: tied.mail[index], visit: tied.visit[index],
    })),
    // Listed in reverse on purpose: color, marker and pattern follow the channel, not the order.
    series: [...channels].reverse(),
    summary: "네 채널 모두 11월 4주 14건",
  },
  long: {
    label: "긴 채널명",
    data: november.recent,
    series: channels.map((channel) => ({ ...channel, label: longNames[channel.key] })),
    summary: "이름 길이만 바꾼 11월 데이터",
  },
};
type CaseKey = keyof typeof cases;

function LabelPanel() {
  const title = "선 끝 라벨 배치";
  const [key, setKey] = React.useState<CaseKey>("tied");
  const current = cases[key];
  const [chosen, setChosen] = useChosenWeek(current.data);
  return (
    <ChartPanel
      title={title}
      meta="최근 8주 · 건 · 시험 데이터"
      icon={<ChartLineIcon size={16} />}
      action={
        <Segmented
          size="sm"
          label="라벨 시험 데이터"
          value={key}
          onValueChange={(value) => setKey(value as CaseKey)}
          options={[{ value: "tied", label: cases.tied.label }, { value: "long", label: cases.long.label }]}
        />
      }
      chart={
        <LineChart
          label={title}
          data={current.data}
          categoryKey="id"
          formatCategory={(week) => week.label}
          formatCategoryTick={(week) => week.tick}
          formatValue={count}
          series={current.series}
          summary={current.summary}
          value={chosen}
          onValueChange={setChosen}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={current.data}
          chosen={chosen}
          columns={current.series.map(({ key, label }) => ({ label, cell: (week: WeekRow) => countOrNone(week[key]) }))}
        />
      }
    />
  );
}

function StackedPanel() {
  const title = "처리 완료와 미처리";
  const [chosen, setChosen] = useChosenWeek(november.rows);
  return (
    <ChartPanel
      title={title}
      meta="2026년 11월 · 건 · 막대 끝은 접수 건수"
      icon={<ChartBarIcon size={16} />}
      chart={
        <BarChart
          stacked
          label={title}
          data={november.rows}
          categoryKey="id"
          formatCategory={(week) => week.label}
          formatValue={count}
          series={[
            { key: "completed", label: "처리 완료" },
            { key: "open", label: "미처리", tone: "muted" },
          ]}
          value={chosen}
          onValueChange={setChosen}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={november.rows}
          chosen={chosen}
          columns={[
            { label: "처리 완료", cell: (week) => countOrNone(week.completed) },
            { label: "미처리", cell: (week) => countOrNone(week.open) },
            { label: "접수", cell: (week) => countOrNone(week.received) },
          ]}
        />
      }
    />
  );
}

export function ChartLimitsDemo() {
  return (
    <div className="chart-preview">
      <div className="chart-board">
        <div className="chart-panels">
          <LabelPanel />
          <StackedPanel />
        </div>
      </div>
    </div>
  );
}
