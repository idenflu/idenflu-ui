import { DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";
import type { Log } from "./data";

const columns: DataGridColumn<Log>[] = [
  { id: "detail", header: "변경 내용", accessor: (row) => row.detail, card: "title", minWidth: 240, flex: 3 },
  { id: "role", header: "역할", accessor: (row) => row.role, minWidth: 120, flex: 1 },
  { id: "actor", header: "처리한 사람", accessor: (row) => row.actor, minWidth: 120, flex: 1 },
  { id: "at", header: "처리 시각", accessor: (row) => row.at, minWidth: 160, flex: 1 },
];

export function Logs({ logs }: { logs: Log[] }) {
  return (
    <DataGrid label="권한 변경 이력" rows={logs} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.detail}
      searchLabel="내용, 역할이나 이름 검색" defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={640} showDensityToggle={false}
      exportable exportFileName="권한변경이력" emptyMessage="아직 바뀐 권한이 없습니다." />
  );
}
