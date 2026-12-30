import * as React from "react";
import { Alert, Button, Chip, DataGrid, Heading, type DataGridColumn } from "@idenflu/idf-ui-react";
import { LoadError } from "../shared/AppFrame";
import { won } from "../shared/format";
import { useFocusFallback, type Loaded } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { SearchResult } from "./api";
import { assignees, statuses, topics, type SavedQuery, type SortId, type Status, type Ticket } from "./data";
import { describe, joiners, sameQuery, type Query } from "./query";
import { pageSizes, type ResultView } from "./storage";

export const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label ?? value;
export const statusColors: Record<Status, "warning" | "info" | "neutral" | "success"> = { waiting: "warning", working: "info", hold: "neutral", done: "success" };

const createColumns = (onOpen: (id: string) => void): DataGridColumn<Ticket>[] => [
  {
    id: "title", header: "문의", accessor: (row) => row.title, card: "title", minWidth: 250, flex: 2,
    cell: (row) => <span><button type="button" className="app-text-button" data-ticket={row.id} onClick={() => onOpen(row.id)}>{row.title}</button><span className="app-sub">{row.id}</span></span>,
  },
  {
    id: "status", header: "상태", accessor: (row) => labelOf(statuses, row.status), card: "aside", width: 100,
    cell: (row) => <Chip size="sm" color={statusColors[row.status]}>{labelOf(statuses, row.status)}</Chip>,
  },
  { id: "topic", header: "분류", accessor: (row) => labelOf(topics, row.topic), width: 90 },
  { id: "customer", header: "고객", accessor: (row) => row.customer, minWidth: 100, flex: 1 },
  { id: "assignee", header: "담당자", accessor: (row) => labelOf(assignees, row.assignee), minWidth: 100, flex: 1 },
  { id: "receivedOn", header: "접수일", accessor: (row) => row.receivedOn, minWidth: 120, flex: 1 },
  { id: "amount", header: "주문 금액", accessor: (row) => row.amount, align: "end", minWidth: 120, flex: 1, cell: (row) => (row.amount ? won(row.amount) : "없음") },
  { id: "reopened", header: "재문의", accessor: (row) => row.reopened, align: "end", width: 90, cell: (row) => `${row.reopened}회` },
];

export function Results({ result, applied, current, heading, view, onViewChange, onOpen, onRemove, onReset, onSave, onUpdate }: {
  result: Loaded<SearchResult>;
  applied: Query;
  /** 불러온 뒤 이어서 쓰고 있는 저장한 조건입니다. */
  current: SavedQuery | undefined;
  heading: React.RefObject<HTMLHeadingElement | null>;
  view: ResultView;
  onViewChange: (change: Partial<ResultView>) => void;
  onOpen: (id: string) => void;
  onRemove: (groupKey: string, key: string) => void;
  onReset: () => void;
  onSave: () => void;
  onUpdate: (item: SavedQuery) => Promise<void>;
}) {
  const keepFocus = useFocusFallback(heading);
  const [pending, setPending] = React.useState(false);
  const [failure, setFailure] = React.useState("");
  React.useEffect(() => setFailure(""), [applied]);
  const columns = React.useMemo(() => createColumns(onOpen), [onOpen]);
  const { groups, match } = applied;
  const edited = current && !sameQuery(current.query, applied);
  const update = async () => {
    if (!current) return;
    setPending(true);
    setFailure("");
    try {
      await onUpdate(current);
      keepFocus();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="app-stack" aria-labelledby="adv-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="adv-title" ref={heading} tabIndex={-1}>검색 결과{result.data && ` ${result.data.rows.length}건`}</Heading>
        {groups.length > 0 && (
          <div className="app-row">
            {edited && <Button size="sm" variant="outline" color="secondary" loading={pending} aria-label={`‘${current.name}’에 변경 저장`} onClick={() => void update()}>변경 저장</Button>}
            <Button size="sm" variant="outline" color="secondary" disabled={pending} onClick={onSave}>{current ? "다른 이름으로 저장" : "조건 저장"}</Button>
          </div>
        )}
      </div>
      <div className="adv-applied" role="group" aria-label="적용한 조건">
        <span className="adv-applied-label">적용한 조건{current && ` · ${current.name}${edited ? " (바꿈)" : ""}`}</span>
        {groups.map((group, index) => (
          <React.Fragment key={group.key}>
            {index > 0 && <strong>{joiners[match]}</strong>}
            <span className={groups.length > 1 ? "adv-applied-group adv-applied-box" : "adv-applied-group"}>
              {group.conditions.map((condition, order) => (
                <React.Fragment key={condition.key}>
                  {order > 0 && <span>{joiners[group.match]}</span>}
                  <Chip closeLabel={`${describe(condition)} 조건 빼기`}
                    onClose={() => {
                      onRemove(group.key, condition.key);
                      keepFocus();
                    }}>
                    {describe(condition)}
                  </Chip>
                </React.Fragment>
              ))}
            </span>
          </React.Fragment>
        ))}
        {!groups.length && <span>없음</span>}
      </div>
      {failure && <Alert severity="danger" role="alert">{failure} 저장한 조건과 검색 결과는 그대로입니다.</Alert>}
      {result.failed
        ? <LoadError target="문의를" onRetry={() => { result.reload(); keepFocus(); }} />
        : (
          // 제목과 건수는 위에 있으므로 표의 도구 모음을 숨깁니다. 좁은 화면의 정렬과 페이지 이동은 그대로 남습니다.
          <DataGrid label="문의 목록" slots={{ toolbar: null }} rows={result.data?.rows ?? []} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${row.id} ${row.title}`}
            loading={result.loading} sort={view.sort} onSortChange={(sort) => onViewChange({ sort: sort && { ...sort, columnId: sort.columnId as SortId } })}
            page={view.page} onPageChange={(page) => onViewChange({ page })} pageSize={view.pageSize} onPageSizeChange={(pageSize) => onViewChange({ pageSize })}
            pageSizeOptions={pageSizes} cardBreakpoint={640}
            emptyMessage={result.data?.total === 0 ? "접수된 문의가 없습니다." : (
              <span className="adv-empty">
                조건에 맞는 문의가 없습니다. 조건을 줄이거나 AND를 OR로 바꿔 보세요.
                <Button size="sm" variant="outline" color="secondary" onClick={() => { onReset(); keepFocus(); }}>조건 모두 지우기</Button>
              </span>
            )} />
        )}
    </section>
  );
}
