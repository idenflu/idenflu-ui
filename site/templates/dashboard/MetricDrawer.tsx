import * as React from "react";
import {
  Button, DataGrid, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading, IconButton, Segmented, Skeleton, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError } from "../shared/AppFrame";
import { number, won } from "../shared/format";
import { useFocusFallback, useLast, useLoad } from "../shared/hooks";
import type { DashboardApi, Records } from "./api";
import type { Day } from "./data";
import { branchName, dateLabel } from "./labels";
import { compare, gapOf, metrics, ratio, show, sum, type MetricId } from "./rules";

type Side = "current" | "previous";
const sides: { value: Side; label: string }[] = [{ value: "current", label: "이번 기간" }, { value: "previous", label: "이전 기간" }];

const amount: DataGridColumn<Day> = { id: "amount", header: "매출", accessor: (row) => row.amount, align: "end", minWidth: 110, flex: 1, cell: (row) => won(row.amount) };
const orders: DataGridColumn<Day> = { id: "orders", header: "주문", accessor: (row) => row.orders, align: "end", minWidth: 90, flex: 1, cell: (row) => `${number(row.orders)}건` };
/** 지표를 계산할 때 쓰는 값만 표시합니다. */
const valueColumns: Record<MetricId, DataGridColumn<Day>[]> = {
  amount: [amount],
  orders: [orders],
  average: [amount, orders, {
    id: "average", header: "주문당 금액", accessor: (row) => (row.orders ? Math.round(row.amount / row.orders) : null), align: "end", minWidth: 110, flex: 1,
    cell: (row) => (row.orders ? won(Math.round(row.amount / row.orders)) : "–"),
  }],
  canceled: [orders, { id: "canceled", header: "취소", accessor: (row) => row.canceled, align: "end", minWidth: 80, flex: 1, cell: (row) => `${number(row.canceled)}건` }, {
    id: "rate", header: "취소율", accessor: (row) => (row.orders ? Math.round(ratio(row.canceled, row.orders) * 10) / 10 : null), align: "end", minWidth: 90, flex: 1,
    cell: (row) => (row.orders ? `${ratio(row.canceled, row.orders).toFixed(1)}%` : "–"),
  }],
};

function Comparison({ metric: id, records }: { metric: MetricId; records: Records }) {
  const metric = metrics[id];
  const totals = { current: sum(records.current.rows), previous: sum(records.previous.rows) };
  const gap = gapOf(metric, totals.current, totals.previous);
  return (
    <>
      <dl className="dash-compare">
        {sides.map(({ value, label }) => (
          <div key={value}>
            <dt>{label}<span className="app-sub">{dateLabel(records[value].from)} ~ {dateLabel(records[value].to)} · 내역 {number(totals[value].records)}건</span></dt>
            <dd className="app-number">{totals[value].records ? show(metric, totals[value]) : "내역 없음"}</dd>
          </div>
        ))}
        <div>
          <dt>차이<span className="app-sub">{compare(metric, totals.current, totals.previous)}</span></dt>
          <dd className="app-number">{gap ?? "비교 불가"}</dd>
        </div>
      </dl>
      <p className="app-note">{metric.basis}</p>
    </>
  );
}

function Detail({ api, metric, days, branch, side, onSideChange }: {
  api: DashboardApi; metric: MetricId; days: number; branch: string; side: Side; onSideChange: (side: Side) => void;
}) {
  const load = React.useCallback((signal: AbortSignal) => api.records(days, branch, signal), [api, days, branch]);
  const records = useLoad(load);
  // 다시 조회하면 누른 버튼이 사라지므로 상세 제목에서 이어서 탐색합니다.
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading);
  const label = sides.find((item) => item.value === side)!.label;
  const rows = records.data?.[side].rows ?? [];
  const columns: DataGridColumn<Day>[] = [
    { id: "date", header: "날짜", accessor: (row) => row.date, card: "title", minWidth: 120, flex: 1, cell: (row) => dateLabel(row.date, true) },
    { id: "branch", header: "매장", accessor: (row) => branchName(row.branch), minWidth: 110, flex: 1 },
    ...valueColumns[metric],
  ];
  return (
    <div className="app-stack">
      <Heading as="h3" size="sm" ref={heading} tabIndex={-1}>{branch === "all" ? "전체 매장" : branchName(branch)} · 최근 {days === 7 ? "7일" : `${days / 7}주`}</Heading>
      <p className="app-hidden" role="status">{records.loading ? "내역을 불러오는 중입니다." : records.data ? "내역을 표시합니다." : ""}</p>
      {records.loading && <><Skeleton height={180} /><Skeleton height={320} /></>}
      {records.failed && <LoadError target="지표 내역을" onRetry={() => { records.reload(); keepFocus(); }} />}
      {records.data && (
        <>
          <Comparison metric={metric} records={records.data} />
          <div className="app-section-head">
            <Heading as="h3" size="sm">일별 내역</Heading>
            <Segmented label="내역 기간" size="sm" options={sides} value={side} onValueChange={(value) => onSideChange(value as Side)} />
          </div>
          <DataGrid key={side} label={`${label} ${metrics[metric].label} 내역`} rows={rows} columns={columns} getRowId={(row) => `${row.date}-${row.branch}`}
            getRowLabel={(row) => `${dateLabel(row.date)} ${branchName(row.branch)}`} defaultSort={{ columnId: "date", direction: "desc" }}
            defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={460} searchable={false} showDensityToggle={false} showColumnVisibility={false}
            emptyMessage={side === "previous" ? "이전 기간에 집계한 내역이 없습니다. 그때는 영업을 시작하지 않은 매장입니다." : "이 기간에 집계한 내역이 없습니다."} />
        </>
      )}
    </div>
  );
}

/** 지표를 만든 일별 내역입니다. 현황에서 고른 기간과 매장을 그대로 사용합니다. */
export function MetricDrawer({ api, id, days, branch, onClose }: {
  api: DashboardApi; id: MetricId | null; days: number; branch: string; onClose: () => void;
}) {
  const shown = useLast(id);
  const [side, setSide] = React.useState<Side>("current");
  React.useEffect(() => { if (id) setSide("current"); }, [id]);
  return (
    <Drawer open={id !== null} size="lg" onOpenChange={(open) => { if (!open) onClose(); }}>
      <header>
        <DrawerTitle>{shown ? `${metrics[shown].label} 상세` : ""}</DrawerTitle>
        <IconButton label="지표 상세 닫기" variant="ghost" color="secondary" onClick={onClose}><XIcon /></IconButton>
      </header>
      <DrawerContent>
        {id && <Detail key={id} api={api} metric={id} days={days} branch={branch} side={side} onSideChange={setSide} />}
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" onClick={onClose}>닫기</Button>
      </DrawerActions>
    </Drawer>
  );
}
