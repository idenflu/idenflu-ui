import { Box, Caption, Card, Grid, LineChart, type ChartCurve } from "@idenflu/idf-ui-react";

const stock = [
  { id: "11-1", name: "11월 1일", tick: "1일", count: 24 },
  { id: "11-2", name: "11월 2일", tick: "2일", count: 24 },
  { id: "11-3", name: "11월 3일", tick: "3일", count: 9 },
  { id: "11-4", name: "11월 4일", tick: "4일", count: 30 },
  { id: "11-5", name: "11월 5일", tick: "5일", count: null }, // 수량을 확인하지 않은 날
  { id: "11-6", name: "11월 6일", tick: "6일", count: 0 },
  { id: "11-7", name: "11월 7일", tick: "7일", count: 18 },
  { id: "11-8", name: "11월 8일", tick: "8일", count: 18 },
];
const curves: readonly { curve: ChartCurve; use: string }[] = [
  { curve: "linear", use: "직선으로 잇는 기본값" },
  { curve: "smooth", use: "전반적인 추이를 볼 때" },
  { curve: "step", use: "다음 기록까지 값이 유지될 때" },
];

export function StockCurves() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap="space-04">
      {curves.map(({ curve, use }) => (
        <Card key={curve} data-chart-curve={curve}>
          <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
            <Caption>{curve} · {use}</Caption>
            <LineChart
              label={`일별 재고 · ${curve}`}
              data={stock}
              categoryKey="id"
              formatCategory={(row) => row.name}
              formatCategoryTick={(row) => row.tick}
              formatValue={(value) => `${value}개`}
              series={[{ key: "count", label: "재고" }]}
              curve={curve}
              area
              markers="all"
              legend="none"
            />
          </Box>
        </Card>
      ))}
    </Grid>
  );
}
