import * as React from "react";
import { Chip, DataGrid, Skeleton, type DataGridColumn } from "@idenflu/idf-ui-react";
import { LoadError, PageHead } from "../shared/AppFrame";
import { won } from "../shared/format";
import { useLoad } from "../shared/hooks";
import type { SettlementApi } from "./api";
import { matchesOf, totalsOf, type Book } from "./rules";

type Row = ReturnType<typeof totalsOf> & Pick<Book, "period" | "closing">;

export function Closings({ api, onOpen }: { api: SettlementApi; onOpen: (period: string) => void }) {
  const books = useLoad(api.books);
  const rows = React.useMemo(() => (books.data ?? []).map((book): Row => ({ ...totalsOf(matchesOf(book)), period: book.period, closing: book.closing })), [books.data]);
  const columns: DataGridColumn<Row>[] = [
    {
      id: "period", header: "기간", accessor: (row) => row.period.id, card: "title", minWidth: 130, flex: 1,
      cell: (row) => <button type="button" className="app-text-button" onClick={() => onOpen(row.period.id)}>{row.period.label}</button>,
    },
    {
      id: "state", header: "상태", accessor: (row) => (row.closing ? "마감" : "진행 중"), card: "aside", width: 110,
      cell: (row) => <Chip size="sm" color={row.closing ? "success" : "neutral"}>{row.closing ? "마감" : "진행 중"}</Chip>,
    },
    { id: "ledger", header: "원장 합계", accessor: (row) => row.ledger, align: "end", minWidth: 130, flex: 1, cell: (row) => won(row.ledger) },
    { id: "deposit", header: "입금 합계", accessor: (row) => row.deposit, align: "end", minWidth: 130, flex: 1, cell: (row) => won(row.deposit) },
    { id: "adjusted", header: "조정 합계", accessor: (row) => row.adjusted, align: "end", minWidth: 120, flex: 1, cell: (row) => won(row.adjusted) },
    { id: "open", header: "미해결", accessor: (row) => row.open, align: "end", width: 90, cell: (row) => `${row.open}건` },
    {
      id: "closing", header: "마감 기록", accessor: (row) => row.closing?.at ?? "", minWidth: 170, flex: 1,
      cell: (row) => (row.closing ? <span>{row.closing.at}<span className="app-sub">{row.closing.by}</span></span> : "–"),
    },
  ];
  return (
    <>
      <PageHead title="월별 마감" description="마감한 달과 아직 확인할 거래가 남은 달을 비교합니다." />
      {books.loading && <Skeleton shape="rounded" height={260} />}
      {books.failed && <LoadError target="마감 현황을" onRetry={books.reload} />}
      {books.data && (
        <DataGrid className="app-surface" label="월별 마감" rows={rows} columns={columns} getRowId={(row) => row.period.id} getRowLabel={(row) => row.period.label} searchable={false}
          showDensityToggle={false} showColumnVisibility={false} cardBreakpoint={720} emptyMessage="정산할 거래가 없습니다." />
      )}
    </>
  );
}
