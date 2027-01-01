import type { CSSProperties } from "react";
import { BarChart, Box, Caption, Card, Grid } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";

const weeks = [
  { id: "11-1", name: "1주", received: 42, completed: 38 },
  { id: "11-2", name: "2주", received: 51, completed: 44 },
  { id: "11-3", name: "3주", received: 47, completed: 46 },
  { id: "11-4", name: "4주", received: 58, completed: 52 },
];
const area = {
  "--ids-chart-bar-emphasis": "#0d8a80",
  "--ids-chart-bar-radius": "4px",
  "--ids-chart-grid": "transparent",
} as CSSProperties;

const code = `import type { CSSProperties } from 'react';
import { BarChart } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const weeks = [
  { id: "11-1", name: "1주", received: 42, completed: 38 },
  { id: "11-2", name: "2주", received: 51, completed: 44 },
  { id: "11-3", name: "3주", received: 47, completed: 46 },
  { id: "11-4", name: "4주", received: 58, completed: 52 },
];
// 이 영역 안의 모든 차트에 적용합니다. 앱 전체에는 :root에 지정합니다.
const area = {
  "--ids-chart-bar-emphasis": "#0d8a80",
  "--ids-chart-bar-radius": "4px",
  "--ids-chart-grid": "transparent",
} as CSSProperties;

export function ChartStyleExample() {
  return (
    <section style={area} aria-label="운영 현황">
      <BarChart
        label="주별 접수와 처리 완료"
        data={weeks}
        categoryKey="id"
        formatCategory={(row) => row.name}
        formatValue={(value) => \`\${value}건\`}
        series={[
          { key: "received", label: "접수", tone: "muted" },
          // 계열에 직접 지정한 color는 영역의 변수보다 먼저 적용됩니다.
          { key: "completed", label: "처리 완료" },
        ]}
      />
    </section>
  );
}`;

function Weekly({ title, color }: { title: string; color?: string }) {
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Caption>{title}</Caption>
      <BarChart
        label={`주별 접수와 처리 완료 · ${title}`}
        data={weeks}
        categoryKey="id"
        formatCategory={(row) => row.name}
        formatValue={(value) => `${value}건`}
        series={[
          { key: "received", label: "접수", tone: "muted" },
          { key: "completed", label: "처리 완료", color },
        ]}
      />
    </Box>
  );
}

export function ChartStyleDemo() {
  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
      <ExampleFrame language="tsx" filename="ChartStyleExample.tsx" code={code}>
        <Grid container columns={{ xs: 1, md: 3 }} gap="space-04">
          <Card data-chart-style="default"><Weekly title="패키지 기본값" /></Card>
          <Card data-chart-style="area" style={area}><Weekly title="영역 변수" /></Card>
          <Card data-chart-style="series" style={area}><Weekly title="영역 변수 안에서 계열 color 지정" color="#9065d0" /></Card>
        </Grid>
      </ExampleFrame>
    </Box>
  );
}
