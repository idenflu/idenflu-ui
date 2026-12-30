import * as React from "react";
import { Button, Chip, DataGrid, EmptyState, Heading, Select, type DataGridColumn } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { useFocusFallback } from "../shared/hooks";
import type { AssetsApi, Ledger } from "./api";
import { AssetDrawer } from "./AssetDrawer";
import type { Asset } from "./data";
import { overdueDays, statuses } from "./rules";

export type AssetFilter = "owned" | "available" | "lent" | "late" | "issue" | "disposed";
const filters: Record<AssetFilter, { label: string; match: (asset: Asset, today: string) => boolean }> = {
  owned: { label: "보유 중", match: (asset) => asset.status !== "disposed" },
  available: { label: "대여 가능", match: (asset) => asset.status === "available" && !asset.issue },
  lent: { label: "대여 중", match: (asset) => asset.status === "lent" },
  late: { label: "반납 지연", match: (asset, today) => overdueDays(asset, today) > 0 },
  issue: { label: "확인 필요", match: (asset) => asset.issue !== null },
  disposed: { label: "폐기", match: (asset) => asset.status === "disposed" },
};

export function AssetList({ api, assets, filter, onFilterChange, onSaved, onRegister }: {
  api: AssetsApi;
  assets: Asset[];
  filter: AssetFilter;
  onFilterChange: (filter: AssetFilter) => void;
  onSaved: (ledger: Ledger) => void;
  onRegister: () => void;
}) {
  const today = dateOf(new Date());
  const [opened, setOpened] = React.useState<string | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  // 폐기하거나 반납해 열었던 행이 목록에서 빠졌으면 목록 제목에서 이어 갑니다.
  const keepFocus = useFocusFallback(heading, opened !== null);
  const rows = assets.filter((asset) => filters[filter].match(asset, today));
  const columns: DataGridColumn<Asset>[] = [
    {
      id: "name", header: "자산", accessor: (row) => row.name, searchAccessor: (row) => `${row.id} ${row.name} ${row.serial}`, card: "title", minWidth: 200, flex: 2,
      cell: (row) => <span><button type="button" className="app-text-button" onClick={() => setOpened(row.id)}>{row.name}</button><span className="app-sub">{row.id}</span></span>,
    },
    {
      id: "status", header: "상태", accessor: (row) => statuses[row.status].label, card: "aside", width: 130,
      cell: (row) => {
        const late = overdueDays(row, today);
        if (row.issue) return <Chip size="sm" color="warning">확인 필요</Chip>;
        return late > 0 ? <Chip size="sm" color="danger">반납 {late}일 지남</Chip> : <Chip size="sm" color={statuses[row.status].color}>{statuses[row.status].label}</Chip>;
      },
    },
    { id: "category", header: "분류", accessor: (row) => row.category, minWidth: 110, flex: 1 },
    { id: "holder", header: "사용자", accessor: (row) => row.holder ?? "", minWidth: 100, flex: 1, cell: (row) => row.holder ?? "없음" },
    { id: "location", header: "보관 장소", accessor: (row) => row.location, minWidth: 140, flex: 1 },
    { id: "dueOn", header: "반납 예정일", accessor: (row) => row.dueOn ?? "", minWidth: 120, flex: 1, cell: (row) => row.dueOn ?? "없음" },
  ];
  if (!assets.length) return <EmptyState titleAs="h2" title="등록한 자산이 없습니다" description="자산을 등록하면 번호를 붙이고 대여와 반납을 기록합니다." actions={<Button onClick={onRegister}>첫 자산 등록</Button>} />;
  return (
    <section className="app-stack" aria-labelledby="ast-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="ast-title" ref={heading} tabIndex={-1}>{filters[filter].label} {rows.length}개</Heading>
        <div className="ast-filter">
          <Select label="자산 상태" hideLabel size="sm" value={filter} onValueChange={(value) => onFilterChange(value as AssetFilter)}
            options={(Object.keys(filters) as AssetFilter[]).map((value) => ({ value, label: `${filters[value].label} ${assets.filter((asset) => filters[value].match(asset, today)).length}개` }))} />
        </div>
      </div>
      <DataGrid key={filter} label="자산" rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${row.id} ${row.name}`}
        searchLabel="자산 번호, 이름이나 시리얼 번호 검색" defaultPageSize={20} pageSizeOptions={[10, 20, 50]} cardBreakpoint={640} showDensityToggle={false}
        exportable exportFileName="자산" emptyMessage="이 상태의 자산이 없습니다." />
      <AssetDrawer api={api} assets={assets} id={opened} onSaved={onSaved} onClose={() => {
        setOpened(null);
        keepFocus();
      }} />
    </section>
  );
}
