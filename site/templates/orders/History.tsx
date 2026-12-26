import { Chip, DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";
import { number } from "../shared/format";
import type { Shop } from "./api";
import { movementKinds, type Movement, type MovementKind } from "./data";
import { productOf } from "./labels";

const colors: Record<MovementKind, "info" | "success" | "warning" | "neutral"> = { ship: "info", receive: "success", return: "neutral", adjust: "warning" };

export function History({ shop }: { shop: Shop }) {
  const nameOf = (row: Movement) => productOf(shop.products, row.product).name;
  const columns: DataGridColumn<Movement>[] = [
    { id: "product", header: "상품", accessor: nameOf, card: "title", minWidth: 160, flex: 2 },
    {
      id: "kind", header: "구분", accessor: (row) => row.kind, exportAccessor: (row) => movementKinds[row.kind], card: "aside", width: 130, filter: "select",
      filterOptions: (Object.entries(movementKinds)).map(([value, label]) => ({ value, label })),
      cell: (row) => <Chip size="sm" color={colors[row.kind]}>{movementKinds[row.kind]}</Chip>,
    },
    { id: "change", header: "변동", accessor: (row) => row.change, align: "end", minWidth: 100, flex: 1, cell: (row) => `${row.change > 0 ? "+" : ""}${number(row.change)}개` },
    { id: "stock", header: "변동 후 재고", accessor: (row) => row.stock, align: "end", minWidth: 120, flex: 1, cell: (row) => `${number(row.stock)}개` },
    { id: "note", header: "내용", accessor: (row) => row.note, minWidth: 160, flex: 2 },
    { id: "at", header: "처리 시각", accessor: (row) => row.at, minWidth: 160, flex: 1 },
  ];
  // api가 최신순으로 반환하므로 같은 분에 처리한 순서도 그대로 보입니다.
  return (
    <DataGrid label="입출고 이력" rows={shop.movements} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${nameOf(row)} ${row.note}`}
      searchLabel="상품이나 내용 검색" defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={640} showDensityToggle={false}
      exportable exportFileName="입출고이력" emptyMessage="아직 입출고 내역이 없습니다." />
  );
}
