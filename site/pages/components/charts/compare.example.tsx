import { useState } from "react";
import { BarChart, Box, Button, Caption, Card, Grid, LineChart, type ChartRange } from "@idenflu/idf-ui-react";

// 전화는 11월 3주에 집계하지 않았고(null) 10월 3주에는 한 건도 없었습니다(0).
const weeks = [
  { id: "10-1", name: "10월 1주", web: 15, phone: 11, mail: 7, visit: 3 },
  { id: "10-2", name: "10월 2주", web: 19, phone: 13, mail: 8, visit: 4 },
  { id: "10-3", name: "10월 3주", web: 17, phone: 0, mail: 7, visit: 4 },
  { id: "10-4", name: "10월 4주", web: 23, phone: 13, mail: 9, visit: 4 },
  { id: "11-1", name: "11월 1주", web: 18, phone: 12, mail: 8, visit: 4 },
  { id: "11-2", name: "11월 2주", web: 23, phone: 14, mail: 10, visit: 4 },
  { id: "11-3", name: "11월 3주", web: 22, phone: null, mail: 9, visit: 4 },
  { id: "11-4", name: "11월 4주", web: 28, phone: 14, mail: 10, visit: 6 },
];
const channels = [
  { key: "web", label: "홈페이지" },
  { key: "phone", label: "전화" },
  { key: "mail", label: "이메일" },
  { key: "visit", label: "방문" },
] as const;
const weekName = (id: string) => weeks.find((week) => week.id === id)?.name;

export function ChartCompare() {
  // 세 차트가 같은 상태를 쓰므로 한 곳에서 바꾸면 함께 바뀝니다.
  const [hidden, setHidden] = useState<string[]>([]);
  const [range, setRange] = useState<ChartRange | null>(null);
  const view = {
    data: weeks,
    categoryKey: "id",
    series: channels,
    formatCategory: (row: (typeof weeks)[number]) => row.name,
    formatValue: (value: number) => `${value}건`,
    legendToggle: true,
    hiddenSeries: hidden,
    onHiddenSeriesChange: setHidden,
    range,
  } as const;
  const shown = channels.filter((channel) => !hidden.includes(channel.key)).map((channel) => channel.label);

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%">
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button variant="outline" onClick={() => { setHidden([]); setRange(null); }}>처음 상태로</Button>
        <Caption>
          {shown.join(", ") || "표시한 채널 없음"} · {range ? `${weekName(range.start)}~${weekName(range.end)}` : "전체 기간"}
        </Caption>
      </Box>
      <Card>
        <LineChart {...view} label="채널별 접수 추이 비교" rangeSelection onRangeChange={setRange} />
      </Card>
      <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
        <Card>
          <BarChart {...view} label="채널별 접수 비교" rangeSelection onRangeChange={setRange} />
        </Card>
        <Card>
          {/* 구간 조작을 넣지 않아도 range로 같은 기간을 표시합니다. */}
          <BarChart {...view} label="주별 접수 합계" stacked />
        </Card>
      </Grid>
    </Box>
  );
}
