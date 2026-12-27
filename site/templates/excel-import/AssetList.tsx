import { Button, DataGrid, Heading, type DataGridColumn } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { categories, type Asset } from "./data";

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

export function AssetList({ assets, departments, onImport }: { assets: Asset[]; departments: readonly string[]; onImport: () => void }) {
  const columns: DataGridColumn<Asset>[] = [
    {
      id: "name", header: "자산", accessor: (row) => row.name, searchAccessor: (row) => row.assetNo, card: "title", minWidth: 200, flex: 2,
      cell: (row) => <span>{row.name}<span className="app-sub">{row.assetNo}</span></span>,
    },
    { id: "category", header: "분류", accessor: (row) => row.category, card: "aside", width: 110, filter: "select", filterOptions: toOptions(categories) },
    { id: "department", header: "관리 부서", accessor: (row) => row.department, minWidth: 130, flex: 1, filter: "select", filterOptions: toOptions(departments) },
    { id: "acquiredOn", header: "취득일", accessor: (row) => row.acquiredOn, width: 130 },
    { id: "price", header: "취득가", accessor: (row) => Number(row.price), align: "end", minWidth: 130, flex: 1, cell: (row) => won(Number(row.price)) },
    { id: "memo", header: "비고", accessor: (row) => row.memo, minWidth: 140, flex: 1, truncate: true },
    { id: "registeredAt", header: "등록 시각", accessor: (row) => row.registeredAt, width: 160 },
  ];
  return (
    <section className="app-stack" aria-labelledby="imp-assets">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="imp-assets">등록한 자산 {assets.length}건</Heading>
        <Button onClick={onImport}>엑셀로 등록</Button>
      </div>
      <DataGrid label="자산" rows={assets} columns={columns} getRowId={(row) => row.assetNo} getRowLabel={(row) => row.name} searchLabel="자산명이나 자산번호 검색"
        defaultSort={{ columnId: "registeredAt", direction: "desc" }} cardBreakpoint={760} showDensityToggle={false}
        emptyMessage="등록한 자산이 없습니다. 엑셀로 등록을 눌러 시작하세요." />
    </section>
  );
}
