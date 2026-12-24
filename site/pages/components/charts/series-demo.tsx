import { BarChart, Box, Caption, Card, CodeBlock, Grid } from "@idenflu/idf-ui-react";
import { channels, count, monthReport } from "./chart-data";

const code = `import { BarChart } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const weeks = [
  { id: "11-1", name: "11월 1주", web: 18, phone: 12, mail: 8, visit: 4 },
  { id: "11-2", name: "11월 2주", web: 23, phone: 14, mail: 10, visit: 4 },
  { id: "11-3", name: "11월 3주", web: 22, phone: 12, mail: 9, visit: 4 },
  { id: "11-4", name: "11월 4주", web: 28, phone: 14, mail: 10, visit: 6 },
];

export function ChannelBars() {
  return (
    <BarChart
      label="채널별 접수"
      data={weeks}
      categoryKey="id"
      formatCategory={(row) => row.name}
      formatValue={(value) => \`\${value}건\`}
      height={220}
      stacked // 막대 끝에 합계를 적습니다. 빼면 채널을 나란히 비교합니다.
      series={[
        // tone과 color가 없으면 파랑, 초록, 주황, 보라 순서로 표시합니다.
        { key: "web", label: "홈페이지" },
        { key: "phone", label: "전화" },
        { key: "mail", label: "이메일" },
        { key: "visit", label: "방문" },
      ]}
    />
  );
}`;

const rows = monthReport("2026-11")!.rows;
const series = channels.map(({ key, label }) => ({ key, label }));

function Channels({ title, count: length, stacked }: { title: string; count: number; stacked?: boolean }) {
  return (
    <Card data-chart-series={stacked ? "stacked" : "grouped"}>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Caption>{title}</Caption>
        <BarChart
          label={title}
          data={rows}
          categoryKey="id"
          formatCategory={(week) => week.label}
          formatValue={count}
          height={220}
          stacked={stacked}
          series={series.slice(0, length)}
        />
      </Box>
    </Card>
  );
}

export function ChartSeriesDemo() {
  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
      <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
        <Channels title="세 채널을 나란히 비교" count={3} />
        <Channels title="네 채널을 쌓아 합계와 함께 비교" count={4} stacked />
      </Grid>
      <CodeBlock code={code} language="tsx" format="none" copy filename="ChannelBars.tsx" />
    </Box>
  );
}
