import { Card, LineChart } from "@idenflu/idf-ui-react";

const readings = [19, 22, 23, 21, 25, 28, 24, 22].map((temperature, hour) => ({
  time: `${hour + 9}시`, temperature,
}));

export function TemperatureLimits() {
  return (
    <Card>
      <LineChart
        label="작업장 실내 온도"
        data={readings}
        categoryKey="time"
        series={[{ key: "temperature", label: "온도" }]}
        domain={[15, 30]}
        formatValue={(n) => `${n}°C`}
        referenceLines={[{ value: 18, label: "하한" }, { value: 26, label: "상한" }]}
        referenceBands={[
          { from: 18, to: 26, label: "정상", tone: "success" },
          { from: 26, to: 30, label: "주의", tone: "warning" },
        ]}
      />
    </Card>
  );
}
