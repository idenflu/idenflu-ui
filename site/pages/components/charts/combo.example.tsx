import { useState } from "react";
import { Box, Caption, Card, ComboChart, Grid, Switch } from "@idenflu/idf-ui-react";

// 8월에는 처리율을 집계하지 않았습니다(null). 접수와 처리 건수는 그대로 표시합니다.
const months = [
  { id: "2026-06", name: "6월", received: 160, completed: 125, goal: 130, rate: 78 },
  { id: "2026-07", name: "7월", received: 172, completed: 141, goal: 135, rate: 82 },
  { id: "2026-08", name: "8월", received: 151, completed: 138, goal: 140, rate: null },
  { id: "2026-09", name: "9월", received: 168, completed: 148, goal: 145, rate: 88 },
  { id: "2026-10", name: "10월", received: 169, completed: 154, goal: 160, rate: 91 },
  { id: "2026-11", name: "11월", received: 200, completed: 170, goal: 170, rate: 85 },
];
const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;
const monthName = (row: (typeof months)[number]) => row.name;

/** 단위가 같으면 한 축에 놓습니다. 막대 끝과 점의 높이를 바로 비교할 수 있습니다. */
export function GoalCombo() {
  return (
    <Card>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Caption>같은 단위 · 한 축</Caption>
        <ComboChart
          label="월별 처리 건수와 목표"
          data={months}
          categoryKey="id"
          formatCategory={monthName}
          formatValue={count}
          leftAxis={{ label: "건" }}
          series={[
            { type: "bar", key: "completed", label: "처리 건수" },
            { type: "line", key: "goal", label: "목표 건수" },
          ]}
        />
      </Box>
    </Card>
  );
}

/** 단위가 다를 때만 오른쪽 축을 더합니다. 비율의 범위를 고정해 건수가 바뀌어도 85%는 같은 높이입니다. */
export function RateCombo() {
  const [double, setDouble] = useState(false);
  const data = double ? months.map((month) => ({ ...month, received: month.received * 2 })) : months;
  return (
    <Card>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Caption>다른 단위 · 두 축</Caption>
        <ComboChart
          label="월별 접수 건수와 처리율"
          data={data}
          categoryKey="id"
          formatCategory={monthName}
          leftAxis={{ label: "건", formatValue: count }}
          rightAxis={{ label: "%", domain: [0, 100], formatValue: (value) => `${value}%` }}
          series={[
            { type: "bar", key: "received", label: "접수" },
            { type: "line", key: "rate", label: "처리율", axis: "right" },
          ]}
        />
        <Switch label="접수 건수를 두 배로 보기" checked={double} onChange={(event) => setDouble(event.target.checked)} />
      </Box>
    </Card>
  );
}

export function ComboCharts() {
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
      <GoalCombo />
      <RateCombo />
    </Grid>
  );
}
