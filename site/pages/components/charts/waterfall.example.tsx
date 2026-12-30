import { Card, WaterfallChart } from "@idenflu/idf-ui-react";

export function InventoryChanges() {
  return (
    <Card>
      <WaterfallChart
        label="11월 재고 변동"
        items={[
          { id: "open", label: "기초", type: "start", value: 120 },
          { id: "in", label: "입고", value: 64 },
          { id: "out", label: "출고", value: -83 },
          { id: "stock", label: "장부", type: "total" },
          { id: "returns", label: "반품", value: 18 },
          { id: "loss", label: "폐기", value: -7 },
          { id: "end", label: "기말", type: "total" },
        ]}
        formatValue={(n) => `${n}개`}
        exportable
      />
    </Card>
  );
}
