import * as React from "react";
import { Chip, DataGrid, type DataGridColumn, type DataGridSort } from "@idenflu/idf-ui-react";
import type { Work } from "./data";
import { useReturn } from "./route";

/** 업무를 보고 돌아와도 검색어와 정렬을 유지하도록 상위 화면이 보관합니다. */
export type WorkQuery = { query: string; sort: DataGridSort | null };

export function WorkList({ works, value, onChange, returnTo, onOpen }: {
  works: Work[]; value: WorkQuery; onChange: (value: WorkQuery) => void; returnTo: string | null; onOpen: (id: string) => void;
}) {
  const list = React.useRef<HTMLDivElement>(null);
  useReturn(list, returnTo);
  const columns: DataGridColumn<Work>[] = [
    {
      id: "title", header: "업무", accessor: (row) => row.title, searchAccessor: (row) => `${row.title} ${row.id}`, card: "title", minWidth: 220, flex: 2,
      cell: (row) => (
        <span>
          <button type="button" className="app-text-button" data-item={row.id} onClick={() => onOpen(row.id)}>{row.title}</button>
          <span className="app-sub">{row.id}</span>
        </span>
      ),
    },
    {
      id: "state", header: "상태", accessor: (row) => (row.done ? "완료" : "진행 중"), card: "aside", width: 110,
      cell: (row) => <Chip size="sm" color={row.done ? "success" : "info"}>{row.done ? "완료" : "진행 중"}</Chip>,
    },
    { id: "requester", header: "요청자", accessor: (row) => row.requester, minWidth: 100, flex: 1 },
    { id: "owner", header: "담당자", accessor: (row) => row.owner, minWidth: 100, flex: 1 },
    { id: "dueOn", header: "마감일", accessor: (row) => row.dueOn, minWidth: 120, flex: 1 },
  ];
  return (
    <div ref={list}>
      <DataGrid label="업무" rows={works} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.title} searchLabel="업무 이름이나 번호 검색"
        query={value.query} onQueryChange={(query) => onChange({ ...value, query })} sort={value.sort} onSortChange={(sort) => onChange({ ...value, sort })}
        cardBreakpoint={640} showDensityToggle={false} pagination={false} emptyMessage="맡은 업무가 없습니다." />
    </div>
  );
}
