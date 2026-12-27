import { useState } from "react";
import { Box, Button, Caption, Card, ComboChart, type ChartRange } from "@idenflu/idf-ui-react";

// 8월에는 처리율을 집계하지 않았습니다(null).
const months = [
  { id: "2026-01", name: "1월", received: 128, completed: 104, rate: 81 },
  { id: "2026-02", name: "2월", received: 119, completed: 101, rate: 85 },
  { id: "2026-03", name: "3월", received: 146, completed: 118, rate: 81 },
  { id: "2026-04", name: "4월", received: 152, completed: 129, rate: 85 },
  { id: "2026-05", name: "5월", received: 149, completed: 131, rate: 88 },
  { id: "2026-06", name: "6월", received: 160, completed: 125, rate: 78 },
  { id: "2026-07", name: "7월", received: 172, completed: 141, rate: 82 },
  { id: "2026-08", name: "8월", received: 151, completed: 138, rate: null },
  { id: "2026-09", name: "9월", received: 168, completed: 148, rate: 88 },
  { id: "2026-10", name: "10월", received: 169, completed: 154, rate: 91 },
  { id: "2026-11", name: "11월", received: 200, completed: 170, rate: 85 },
  { id: "2026-12", name: "12월", received: 187, completed: 165, rate: 88 },
];
const series = [
  { type: "bar", key: "received", label: "접수", tone: "muted" },
  { type: "bar", key: "completed", label: "처리" },
  { type: "line", key: "rate", label: "처리율", axis: "right" },
] as const;
const monthName = (id: string) => months.find((month) => month.id === id)?.name;

export function ComboCompare() {
  const [hidden, setHidden] = useState<string[]>([]);
  const [range, setRange] = useState<ChartRange | null>(null);
  const shown = series.filter((item) => !hidden.includes(item.key)).map((item) => item.label);
  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button variant="outline" onClick={() => { setHidden([]); setRange(null); }}>처음 상태로</Button>
        <Caption>
          {shown.join(", ") || "표시한 계열 없음"} · {range ? `${monthName(range.start)}~${monthName(range.end)}` : "전체 기간"}
        </Caption>
      </Box>
      <Card>
        <ComboChart
          label="월별 접수·처리 건수와 처리율"
          data={months}
          categoryKey="id"
          series={series}
          formatCategory={(month) => month.name}
          leftAxis={{ label: "건", formatValue: (value) => `${value}건` }}
          rightAxis={{ label: "%", domain: [0, 100], formatValue: (value) => `${value}%` }}
          legendToggle
          hiddenSeries={hidden}
          onHiddenSeriesChange={setHidden}
          rangeSelection
          range={range}
          onRangeChange={setRange}
        />
      </Card>
    </Box>
  );
}
