import * as React from "react";
import { Box, DataGrid, Switch, type DataGridColumn } from "@idenflu/idf-ui-react";

type Supplier = { id: string; name: string; manager: string; phone: string; code: string };

const rows: Supplier[] = [
  { id: "S-01", name: "한빛상사", manager: "김민수", phone: "02-0000-0101", code: "120-00-00001" },
  { id: "S-02", name: "대원물산", manager: "이서연", phone: "031-000-0202", code: "134-00-00002" },
  { id: "S-03", name: "새길유통", manager: "박지훈", phone: "051-000-0303", code: "607-00-00003" },
];

const columns: DataGridColumn<Supplier>[] = [
  { id: "name", header: "거래처", accessor: (row) => row.name, flex: 1, minWidth: 160 },
  { id: "manager", header: "담당자", accessor: (row) => row.manager, width: 140 },
  { id: "phone", header: "연락처", accessor: (row) => row.phone, width: 160 },
  { id: "code", header: "사업자번호", accessor: (row) => row.code, width: 160 },
];

export function SupplierGrid() {
  const [includeHidden, setIncludeHidden] = React.useState(true);

  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Switch
        label="숨긴 열도 파일에 저장"
        checked={includeHidden}
        onChange={(event) => setIncludeHidden(event.target.checked)}
      />
      <DataGrid
        label="거래처"
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        defaultHiddenColumnIds={["phone", "code"]}
        exportable
        exportColumns={includeHidden ? "all" : "visible"}
        exportFormats={["csv", "xlsx"]}
        exportFileName="suppliers.csv"
        searchable={false}
        pagination={false}
      />
    </Box>
  );
}
