import { BarChart, Box, Button, Card, type ChartRange } from "@idenflu/idf-ui-react";
import { useState } from "react";

const days = Array.from({ length: 365 }, (_, i) => ({
  day: `${i + 1}일`, received: 24 + (i * 7) % 21, closed: 22 + (i * 3) % 18, pending: 6 + (i * 11) % 15,
}));

export function DailyVolume() {
  const [range, setRange] = useState<ChartRange | null>({ start: "352일", end: "365일" });
  return (
    <Card>
      <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
        <Box display="flex" gap="var(--ids-space-02)">
          {[14, 90, 365].map((n) => (
            <Button key={n} variant="outline" onClick={() => setRange(n === 365 ? null : { start: days[365 - n].day, end: "365일" })}>
              {n}일
            </Button>
          ))}
        </Box>
        <BarChart
          label="일별 업무량"
          data={days}
          categoryKey="day"
          series={[{ key: "received", label: "접수" }, { key: "closed", label: "처리" }, { key: "pending", label: "검토" }]}
          legendToggle
          rangeSelection
          range={range}
          onRangeChange={setRange}
          exportable
        />
      </Box>
    </Card>
  );
}
