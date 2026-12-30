import { Box, Button, Card, GaugeChart, type ChartReferenceBand } from "@idenflu/idf-ui-react";
import { useState } from "react";

const bands: ChartReferenceBand[] = [
  { from: 0, to: 70, label: "여유", tone: "success" },
  { from: 70, to: 90, label: "주의", tone: "warning" },
  { from: 90, to: 100, label: "과부하", tone: "danger" },
];

export function Capacity() {
  const [load, setLoad] = useState(82);
  return (
    <Card>
      <Box display="grid" gap="var(--ids-space-04)" style={{ justifyItems: "center" }}>
        <GaugeChart label="설비 부하율" value={load} target={65} bands={bands} formatValue={(n) => `${n}%`} />
        <Box display="flex" gap="var(--ids-space-02)">
          {[58, 82, 96].map((n) => (
            <Button key={n} variant={load === n ? "soft" : "outline"} aria-pressed={load === n} onClick={() => setLoad(n)}>
              {n}%
            </Button>
          ))}
        </Box>
      </Box>
    </Card>
  );
}
