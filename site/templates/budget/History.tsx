import { Chip, DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import type { Change } from "./data";
import { pathOf, unitOf, type Budget } from "./rules";

export const kinds = { allocate: "예산 배분", spend: "집행" } as const;
/** 배분은 바꾸기 전과 후를, 집행은 쓴 금액을 적습니다. */
export const changeText = (change: Change) => (change.kind === "allocate" ? `${won(change.before)} → ${won(change.after)}` : won(change.amount));

export function History({ budget: { units, changes } }: { budget: Budget }) {
  const columns: DataGridColumn<Change>[] = [
    {
      id: "unit", header: "조직", accessor: (row) => unitOf(units, row.unit).name, searchAccessor: (row) => pathOf(units, row.unit).join(" "), card: "title", minWidth: 180, flex: 2,
      cell: (row) => <span>{unitOf(units, row.unit).name}<span className="app-sub">{pathOf(units, row.unit).slice(0, -1).join(" / ")}</span></span>,
    },
    {
      id: "kind", header: "구분", accessor: (row) => row.kind, exportAccessor: (row) => kinds[row.kind], card: "aside", width: 130, filter: "select",
      filterOptions: Object.entries(kinds).map(([value, label]) => ({ value, label })),
      cell: (row) => <Chip size="sm" color={row.kind === "allocate" ? "info" : "neutral"}>{kinds[row.kind]}</Chip>,
    },
    { id: "change", header: "금액", accessor: changeText, minWidth: 220, flex: 2, sortable: false },
    { id: "note", header: "내용", accessor: (row) => row.note, minWidth: 160, flex: 2 },
    { id: "by", header: "처리한 사람", accessor: (row) => row.by, minWidth: 110, flex: 1 },
    { id: "at", header: "처리 시각", accessor: (row) => row.at, minWidth: 160, flex: 1 },
  ];
  return (
    <DataGrid label="예산 변경 이력" rows={changes} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${unitOf(units, row.unit).name} ${row.note}`}
      searchLabel="조직이나 내용 검색" defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={720} showDensityToggle={false}
      exportable exportFileName="예산변경이력" emptyMessage="아직 변경한 기록이 없습니다." />
  );
}
