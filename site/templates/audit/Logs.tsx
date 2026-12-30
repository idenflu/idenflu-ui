import * as React from "react";
import { Button, Chip, DataGrid, DatePicker, Heading, Select, type DataGridColumn } from "@idenflu/idf-ui-react";
import { LoadError, PageHead } from "../shared/AppFrame";
import { useFocusFallback, type Loaded } from "../shared/hooks";
import { actions, actors, targetTypes, type ActionId, type AuditLog } from "./data";
import { rangeError, summaryOf, type Conditions } from "./rules";

type Sort = { columnId: string; direction: "asc" | "desc" } | null;
/** 상세를 보고 돌아왔을 때 그대로 되살릴 값입니다. applied는 마지막으로 조회한 올바른 조건입니다. */
export type Screen = { conditions: Conditions; applied: Conditions; query: string; sort: Sort; page: number; pageSize: number };
const initialConditions: Conditions = { from: "2026-12-01", to: "2026-12-28", actor: "all", action: "all", type: "all" };
export const initialScreen: Screen = {
  conditions: initialConditions, applied: initialConditions, query: "", sort: { columnId: "at", direction: "desc" }, page: 1, pageSize: 10,
};
const actionColors: Record<ActionId, "success" | "info" | "danger"> = { create: "success", update: "info", delete: "danger" };
const toOptions = (all: string, entries: readonly (readonly [string, string])[]) => [{ value: "all", label: all }, ...entries.map(([value, label]) => ({ value, label }))];

const createColumns = (onOpen: (id: string) => void): DataGridColumn<AuditLog>[] => [
  {
    id: "target", header: "대상", accessor: (row) => row.target.name, searchAccessor: (row) => `${row.target.name} ${row.target.id} ${row.id} ${row.request}`, card: "title", minWidth: 180, flex: 2,
    cell: (row) => (
      <span>
        {/* 같은 대상이 여러 번 나오므로 기록 번호까지 이름에 넣습니다. */}
        <button type="button" className="app-text-button" data-log={row.id} aria-label={`${row.target.name} ${row.id}`} onClick={() => onOpen(row.id)}>{row.target.name}</button>
        <span className="app-sub">{targetTypes[row.target.type]} · {row.id}</span>
      </span>
    ),
  },
  { id: "action", header: "작업", accessor: (row) => actions[row.action], card: "aside", width: 90, cell: (row) => <Chip size="sm" color={actionColors[row.action]}>{actions[row.action]}</Chip> },
  { id: "summary", header: "변경 내용", accessor: summaryOf, minWidth: 260, flex: 3, sortable: false },
  { id: "actor", header: "처리자", accessor: (row) => row.actor, minWidth: 100, flex: 1 },
  { id: "at", header: "처리 시각", accessor: (row) => row.at, minWidth: 150, flex: 1 },
];

export function Logs({ result, screen, onScreenChange, covered, returned, onReturned, onOpen }: {
  result: Loaded<{ rows: AuditLog[]; total: number }>;
  screen: Screen;
  onScreenChange: (change: Partial<Screen>) => void;
  /** 상세가 열려 있어 목록을 숨긴 상태입니다. */
  covered: boolean;
  /** 방금 상세에서 돌아온 기록입니다. 그 행에서 이어서 탐색합니다. */
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
}) {
  const { conditions } = screen;
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const scroll = React.useRef(0);
  const keepFocus = useFocusFallback(heading);
  React.useEffect(() => {
    if (covered || !returned) return;
    window.scrollTo(0, scroll.current);
    (list.current?.querySelector<HTMLElement>(`[data-log="${returned}"]`) ?? heading.current)?.focus({ preventScroll: true });
    onReturned();
  }, [covered, returned, onReturned]);
  const columns = createColumns((id) => {
    scroll.current = window.scrollY;
    window.scrollTo(0, 0);
    onOpen(id);
  });
  const change = (next: Partial<Conditions>) => {
    const merged = { ...conditions, ...next };
    onScreenChange({ conditions: merged, ...(!rangeError(merged) && { applied: merged, page: 1 }) });
  };
  const changed = (Object.keys(initialConditions) as (keyof Conditions)[]).some((key) => conditions[key] !== initialConditions[key]);
  return (
    <div ref={list} className="aud-list" data-covered={covered || undefined}>
      <PageHead title="감사 기록" description="누가 언제 어떤 값을 바꿨는지 조회합니다. 기록은 고치거나 지울 수 없습니다." />
      <div className="aud-conditions" role="group" aria-label="조회 조건">
        <DatePicker label="시작일" value={conditions.from} onValueChange={(from) => change({ from: from ?? "" })} />
        <DatePicker label="종료일" value={conditions.to} error={rangeError(conditions)} onValueChange={(to) => change({ to: to ?? "" })} />
        <Select label="처리자" value={conditions.actor} options={toOptions("전체", actors.map((actor) => [actor, actor]))} onValueChange={(actor) => change({ actor: actor as Conditions["actor"] })} />
        <Select label="작업" value={conditions.action} options={toOptions("전체", Object.entries(actions))} onValueChange={(action) => change({ action: action as Conditions["action"] })} />
        <Select label="대상 종류" value={conditions.type} options={toOptions("전체", Object.entries(targetTypes))} onValueChange={(type) => change({ type: type as Conditions["type"] })} />
      </div>
      <section className="app-stack" aria-labelledby="aud-title">
        <div className="app-section-head">
          <Heading as="h2" size="sm" id="aud-title" ref={heading} tabIndex={-1}>조회 결과{result.data && ` ${result.data.rows.length}건`}</Heading>
          {changed && <Button size="sm" variant="ghost" color="secondary" onClick={() => { onScreenChange({ ...initialScreen, sort: screen.sort, pageSize: screen.pageSize }); keepFocus(); }}>조건 초기화</Button>}
        </div>
        {result.failed ? <LoadError target="감사 기록을" onRetry={() => { result.reload(); keepFocus(); }} /> : (
          <DataGrid label="감사 기록" rows={result.data?.rows ?? []} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${row.target.name} ${row.id}`} loading={result.loading}
            searchLabel="대상 이름이나 기록 번호 검색" query={screen.query} onQueryChange={(query) => onScreenChange({ query, page: 1 })}
            sort={screen.sort} onSortChange={(sort) => onScreenChange({ sort, page: 1 })}
            page={screen.page} onPageChange={(page) => onScreenChange({ page })} pageSize={screen.pageSize} onPageSizeChange={(pageSize) => onScreenChange({ pageSize, page: 1 })} pageSizeOptions={[10, 20, 50]}
            cardBreakpoint={720} showDensityToggle={false} exportable exportFileName="감사기록"
            emptyMessage={result.data?.total === 0 ? "아직 남은 기록이 없습니다." : "이 조건에 맞는 기록이 없습니다. 기간을 넓히거나 조건을 줄여보세요."} />
        )}
      </section>
    </div>
  );
}
