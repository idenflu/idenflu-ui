import type { ReactNode } from "react";
import { BarChart, Box, Caption, Card, Grid } from "@idenflu/idf-ui-react";

const weeks = [
  { id: "10-1", web: 15, phone: 11, mail: 7, visit: 3, completed: 30 },
  { id: "10-2", web: 19, phone: 13, mail: 8, visit: 4, completed: 37 },
  { id: "10-3", web: 17, phone: 12, mail: 7, visit: 4, completed: 36 },
  { id: "10-4", web: 23, phone: 13, mail: 9, visit: 4, completed: 41 },
  { id: "11-1", web: 18, phone: 12, mail: 8, visit: 4, completed: 38 },
  { id: "11-2", web: 23, phone: 14, mail: 10, visit: 4, completed: 44 },
  { id: "11-3", web: 22, phone: 12, mail: 9, visit: 4, completed: 46 },
  { id: "11-4", web: 28, phone: 14, mail: 10, visit: 6, completed: 52 },
];
const channels = [
  { key: "web", label: "홈페이지" },
  { key: "phone", label: "전화" },
  { key: "mail", label: "이메일" },
  { key: "visit", label: "방문" },
] as const;
const october = weeks.slice(0, 4);
const november = weeks.slice(4);
const months = channels.map(({ key, label }) => ({
  id: label,
  previous: october.reduce((sum, week) => sum + week[key], 0),
  current: november.reduce((sum, week) => sum + week[key], 0),
}));
const count = (value: number) => `${value}건`;
const weekName = ({ id }: (typeof weeks)[number]) => id.replace("-", "월 ") + "주";
const weekly = {
  data: november,
  categoryKey: "id" as const,
  formatCategory: weekName,
  formatCategoryTick: (_: unknown, index: number) => `${index + 1}주`,
  formatValue: count,
  height: 180,
  series: channels,
};

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Caption>{title}</Caption>
        {children}
      </Box>
    </Card>
  );
}

export function ChannelBars() {
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
      <Example title="묶은 세로 막대 · 11월 주별 접수">
        <BarChart {...weekly} label="묶은 세로 막대" maxBarSize={17} />
      </Example>
      <Example title="누적 막대 · 11월 주별 구성">
        <BarChart {...weekly} label="누적 막대" stacked maxBarSize={43} />
      </Example>
      <Example title="가로 막대 · 10월과 11월 접수">
        <BarChart
          label="가로 막대"
          data={months}
          categoryKey="id"
          formatValue={count}
          orientation="horizontal"
          maxBarSize={12}
          series={[
            { key: "previous", label: "10월", tone: "muted" },
            { key: "current", label: "11월" },
          ]}
        />
      </Example>
      <Example title="목표 대비 막대 · 최근 8주 처리 완료">
        <BarChart
          label="목표 대비 막대"
          data={weeks}
          categoryKey="id"
          formatCategory={weekName}
          formatCategoryTick={(week, index) => index % 4 === 0 ? weekName(week) : `${index % 4 + 1}주`}
          formatValue={count}
          height={180}
          maxBarSize={26}
          series={[{ key: "completed", label: "처리 완료" }]}
          referenceLine={{ value: 45, label: "목표 45건" }}
        />
      </Example>
    </Grid>
  );
}
