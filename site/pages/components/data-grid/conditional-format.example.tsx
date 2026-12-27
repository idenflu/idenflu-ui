import * as React from "react";
import { DataGrid, Slider, type DataGridColumn } from "@idenflu/idf-ui-react";

type Product = { name: string; stock: number | null };
const products: Product[] = [
  { name: "접이식 북스탠드", stock: 0 },
  { name: "무선 충전 독서등", stock: 2 },
  { name: "벽걸이 선반", stock: 9 },
  { name: "원목 독서대", stock: 18 },
  { name: "자석 책갈피", stock: null },
];

export function StockGrid() {
  const [minimum, setMinimum] = React.useState(8);
  const columns: DataGridColumn<Product>[] = [
    { id: "name", header: "상품명", accessor: (row) => row.name, flex: 1, card: "title" },
    {
      id: "stock", header: "현재 재고", accessor: (row) => row.stock, width: 200, align: "end",
      cell: ({ stock }) => stock === null ? "미집계" : stock + "개",
      conditionalFormat: ({ stock }) => {
        if (stock === null) return null;
        if (stock === 0) return { tone: "danger", label: "품절" };
        if (stock < minimum) return { tone: "warning", label: "부족" };
        return { tone: "success", label: "충분" };
      },
    },
  ];

  return (
    <>
      <Slider label={<>안전 재고 <strong aria-hidden="true">{minimum}개</strong></>} min={1} max={20} value={minimum}
        aria-valuetext={minimum + "개"} onValueChange={setMinimum} />
      <p>0개는 품절, 안전 재고보다 적으면 부족으로 표시합니다.</p>
      <DataGrid label="상품별 재고" rows={products} columns={columns} getRowId={(row) => row.name}
        cardBreakpoint={480} pagination={false} searchable={false} showColumnVisibility={false} showDensityToggle={false}
        exportable exportFormats={["csv", "xlsx"]} />
    </>
  );
}
