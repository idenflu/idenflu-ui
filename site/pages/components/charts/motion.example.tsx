import { useState, type ReactNode } from "react";
import {
  BarChart, Box, Button, Caption, Card, Grid, LineChart, PieChart, ProportionBar, Sparkline, Switch,
} from "@idenflu/idf-ui-react";

// 두 결과는 주와 채널이 같고 수치만 다릅니다. 같은 항목이 이전 값에서 새 값으로 움직입니다.
const results = [
  {
    weeks: [
      { id: "w1", name: "1주", web: 24, phone: 16, change: 6 },
      { id: "w2", name: "2주", web: 32, phone: 12, change: -4 },
      { id: "w3", name: "3주", web: 18, phone: 22, change: 8 },
      { id: "w4", name: "4주", web: 40, phone: 18, change: -2 },
    ],
    shares: [91, 52, 37, 18],
    daily: [36, 44, 40, 49, 42, 51, 47, 58],
  },
  {
    weeks: [
      { id: "w1", name: "1주", web: 38, phone: 10, change: -5 },
      { id: "w2", name: "2주", web: 20, phone: 24, change: 7 },
      { id: "w3", name: "3주", web: 34, phone: 14, change: -3 },
      { id: "w4", name: "4주", web: 26, phone: 30, change: 9 },
    ],
    shares: [48, 70, 22, 58],
    daily: [52, 38, 46, 33, 55, 41, 60, 45],
  },
];
const channels = [
  { id: "web", label: "홈페이지" },
  { id: "phone", label: "전화" },
  { id: "mail", label: "이메일" },
  { id: "visit", label: "방문" },
];
const weekSeries = [
  { key: "web", label: "홈페이지" },
  { key: "phone", label: "전화" },
] as const;
const count = (value: number) => `${value}건`;

function Example({ name, title, children }: { name: string; title: string; children: ReactNode }) {
  return (
    <Card data-chart-motion={name}>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Caption>{title}</Caption>
        {children}
      </Box>
    </Card>
  );
}

export function ChartMotion() {
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState(0);
  const [motion, setMotion] = useState(true);
  const { weeks, shares, daily } = results[index];
  const items = channels.map((channel, position) => ({ ...channel, value: shares[position] }));

  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%">
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
        <Button onClick={() => setIndex(index === 0 ? 1 : 0)}>수치 바꾸기</Button>
        {/* key가 바뀌면 차트를 새로 만들어 첫 표시를 다시 보여 줍니다. */}
        <Button variant="outline" onClick={() => setReplay(replay + 1)}>처음부터 다시 보기</Button>
        <Switch label="모션" checked={motion} onChange={(event) => setMotion(event.target.checked)} />
        <Caption role="status">{index === 0 ? "첫 번째" : "두 번째"} 수치</Caption>
      </Box>
      <Grid key={replay} container columns={{ xs: 1, md: 2 }} gap="space-04">
        <Example name="bar" title="BarChart · 양수와 음수">
          <BarChart
            label="전주 대비 증감"
            data={weeks}
            categoryKey="id"
            formatCategory={(row) => row.name}
            formatValue={count}
            series={[{ key: "change", label: "증감" }]}
            legend="none"
            motion={motion}
          />
        </Example>
        <Example name="stacked" title="BarChart · 누적">
          <BarChart
            label="채널별 누적 접수"
            data={weeks}
            categoryKey="id"
            formatCategory={(row) => row.name}
            formatValue={count}
            series={weekSeries}
            stacked
            motion={motion}
          />
        </Example>
        <Example name="line" title="LineChart">
          <LineChart
            label="채널별 접수 변화"
            data={weeks}
            categoryKey="id"
            formatCategory={(row) => row.name}
            formatValue={count}
            series={weekSeries}
            legend="top"
            motion={motion}
          />
        </Example>
        <Example name="pie" title="PieChart · 도넛">
          <PieChart label="채널별 접수 구성" items={items} formatValue={count} variant="donut" legend="bottom" motion={motion} />
        </Example>
        <Example name="proportion" title="ProportionBar">
          <ProportionBar label="채널별 접수 구성 막대" items={items} formatValue={count} legend="bottom" motion={motion} />
        </Example>
        <Example name="sparkline" title="Sparkline">
          <Sparkline label="일별 접수 흐름" data={daily} formatValue={count} height={40} motion={motion} />
        </Example>
      </Grid>
    </Box>
  );
}
