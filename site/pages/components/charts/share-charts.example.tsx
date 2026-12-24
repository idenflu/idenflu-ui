import { Box, Caption, Card, Grid, PieChart, Text, type PieChartItem } from "@idenflu/idf-ui-react";

const channels: readonly PieChartItem[] = [
  { id: "web", label: "홈페이지", value: 91 },
  { id: "phone", label: "전화", value: 52 },
  { id: "mail", label: "이메일", value: 37 },
  { id: "visit", label: "방문", value: 18 },
  { id: "etc", label: "기타", value: 9 }, // 다섯째 항목은 회색으로 표시합니다.
];
const total = channels.reduce((sum, item) => sum + item.value, 0);
const count = (value: number) => `${value}건`;

export function ShareCharts() {
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>파이 · 범례에 건수와 비중</Caption>
          <PieChart label="11월 채널별 접수 비중, 파이" items={channels} size={192} formatValue={count} legendValues="both" />
        </Box>
      </Card>
      <Card>
        <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
          <Caption>도넛 · 조각에 건수, 범례에 비중</Caption>
          <PieChart
            label="11월 채널별 접수 비중, 도넛"
            items={channels}
            size={192}
            formatValue={count}
            variant="donut"
            valueLabels="value"
            center={
              <>
                <Caption>전체</Caption>
                <Text weight="semibold" style={{ fontSize: "var(--ids-font-size-page-title)", lineHeight: "var(--ids-line-height-page-title)" }}>{count(total)}</Text>
              </>
            }
          />
        </Box>
      </Card>
    </Grid>
  );
}
