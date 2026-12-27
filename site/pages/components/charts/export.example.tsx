import { BarChart, Box, Caption, Card, ComboChart, Grid, LineChart, PieChart } from "@idenflu/idf-ui-react";

const weeks = [
  { id: "10-1", name: "10월 1주", tick: "10월 1주", web: 15, phone: 11, mail: 7, visit: 3 },
  { id: "10-2", name: "10월 2주", tick: "2주", web: 19, phone: 13, mail: 8, visit: 4 },
  { id: "10-3", name: "10월 3주", tick: "3주", web: 17, phone: 12, mail: 7, visit: 4 },
  { id: "10-4", name: "10월 4주", tick: "4주", web: 23, phone: 13, mail: 9, visit: 4 },
  { id: "11-1", name: "11월 1주", tick: "11월 1주", web: 18, phone: 12, mail: 8, visit: 4 },
  { id: "11-2", name: "11월 2주", tick: "2주", web: 23, phone: 14, mail: 10, visit: 4 },
  { id: "11-3", name: "11월 3주", tick: "3주", web: 22, phone: 12, mail: 9, visit: 4 },
  { id: "11-4", name: "11월 4주", tick: "4주", web: 28, phone: 14, mail: 10, visit: 6 },
];
const november = [
  { id: "11-1", name: "1주", completed: 38, open: 4 },
  { id: "11-2", name: "2주", completed: 44, open: 7 },
  { id: "11-3", name: "3주", completed: 46, open: 1 },
  { id: "11-4", name: "4주", completed: 52, open: 6 },
];
// 8월에는 처리율을 집계하지 않았습니다(null).
const months = [
  { id: "2026-06", name: "6월", received: 160, rate: 78 },
  { id: "2026-07", name: "7월", received: 172, rate: 82 },
  { id: "2026-08", name: "8월", received: 151, rate: null },
  { id: "2026-09", name: "9월", received: 168, rate: 88 },
  { id: "2026-10", name: "10월", received: 169, rate: 91 },
  { id: "2026-11", name: "11월", received: 198, rate: 91 },
];
const channels = [
  { id: "web", label: "홈페이지", value: 91 },
  { id: "phone", label: "전화", value: 52 },
  { id: "mail", label: "이메일", value: 37 },
  { id: "visit", label: "방문", value: 18 },
];
const count = (value: number) => `${value}건`;

export function ChartExport() {
  return (
    <Box display="grid" gap="var(--ids-space-04)" width="100%" minWidth={0}>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>채널별 접수 · 표시 중인 채널과 기간만 저장</Caption>
          <LineChart
            label="최근 8주 채널별 접수"
            data={weeks}
            categoryKey="id"
            formatCategory={(week) => week.name}
            formatCategoryTick={(week) => week.tick}
            formatValue={count}
            series={[
              { key: "web", label: "홈페이지" },
              { key: "phone", label: "전화" },
              { key: "mail", label: "이메일" },
              { key: "visit", label: "방문" },
            ]}
            legendToggle
            rangeSelection
            exportable
            exportFileName="채널별 접수"
          />
        </Box>
      </Card>
      <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
        <Card>
          <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
            <Caption>월별 접수와 처리율 · 두 축</Caption>
            <ComboChart
              label="월별 접수 건수와 처리율"
              data={months}
              categoryKey="id"
              formatCategory={(month) => month.name}
              leftAxis={{ label: "건", formatValue: count }}
              rightAxis={{ label: "%", domain: [0, 100], formatValue: (value) => `${value}%` }}
              series={[
                { type: "bar", key: "received", label: "접수" },
                { type: "line", key: "rate", label: "처리율", axis: "right" },
              ]}
              exportable
              exportFileName="월별 처리율"
            />
          </Box>
        </Card>
        <Card>
          <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
            <Caption>11월 처리 현황 · 누적 막대</Caption>
            <BarChart
              stacked
              label="11월 주별 처리 완료와 미처리"
              data={november}
              categoryKey="id"
              formatCategory={(week) => week.name}
              formatValue={count}
              series={[
                { key: "completed", label: "처리 완료" },
                { key: "open", label: "미처리", tone: "muted" },
              ]}
              exportable
              exportFileName="11월 처리 현황"
            />
          </Box>
        </Card>
      </Grid>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>11월 채널 비중 · 형식을 PNG와 CSV로 제한</Caption>
          <PieChart
            variant="donut"
            label="11월 채널별 접수 비중"
            items={channels}
            formatValue={count}
            exportable
            exportFormats={["png", "csv"]}
            exportFileName="11월 채널 비중"
          />
        </Box>
      </Card>
    </Box>
  );
}
