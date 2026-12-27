import { Chip, DataGrid, Segmented, type DataGridColumn } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { fields, labelOf, type FieldId, type Issue } from "./data";
import type { ImportRow } from "./rules";

export type RowView = "problems" | "all";
type State = "error" | "recheck" | "ready";
const states = {
  error: { label: "수정 필요", color: "danger" },
  recheck: { label: "다시 검증", color: "warning" },
  ready: { label: "등록 가능", color: "success" },
} as const;

export function stateOf(row: ImportRow, issues: ReadonlyMap<number, Issue[]>): State {
  if (issues.get(row.line)?.length) return "error";
  return row.checked ? "ready" : "recheck";
}
const sizes: Record<FieldId, Pick<DataGridColumn<ImportRow>, "width" | "minWidth" | "flex" | "align">> = {
  assetNo: { width: 130 }, name: { minWidth: 150, flex: 1 }, category: { width: 100 }, department: { width: 120 },
  acquiredOn: { width: 120 }, price: { width: 130, align: "end" }, memo: { width: 140 },
};

export function ReviewStep({ rows, issues, view, notice, busy, onViewChange, onEdit }: {
  rows: ImportRow[];
  issues: ReadonlyMap<number, Issue[]>;
  view: RowView;
  notice: string;
  busy: boolean;
  onViewChange: (view: RowView) => void;
  onEdit: (row: ImportRow) => void;
}) {
  const count = (state: State) => rows.filter((row) => stateOf(row, issues) === state).length;
  const waiting = rows.length - count("ready");
  const shown = view === "all" ? rows : rows.filter((row) => stateOf(row, issues) !== "ready");
  const reasonsOf = (row: ImportRow) => (issues.get(row.line) ?? []).map((issue) => `${labelOf(issue.field)}: ${issue.message}`);

  const columns: DataGridColumn<ImportRow>[] = [
    {
      id: "line", header: "파일의 행", accessor: (row) => row.line, card: "title", width: 110,
      cell: (row) => <button type="button" className="app-text-button" disabled={busy} onClick={() => onEdit(row)}>{row.line}행 수정</button>,
    },
    {
      id: "state", header: "상태", accessor: (row) => states[stateOf(row, issues)].label, card: "aside", width: 110,
      cell: (row) => <Chip size="sm" color={states[stateOf(row, issues)].color}>{states[stateOf(row, issues)].label}</Chip>,
    },
    {
      id: "reasons", header: "고칠 내용", accessor: (row) => reasonsOf(row).join(" "), sortable: false, minWidth: 250, flex: 2,
      cell: (row) => {
        const reasons = reasonsOf(row);
        return reasons.length ? <span className="imp-reasons">{reasons.map((reason) => <span key={reason}>{reason}</span>)}</span> : "없음";
      },
    },
    ...fields.map(({ id, label }): DataGridColumn<ImportRow> => ({
      id, header: label, accessor: (row) => row.values[id], ...sizes[id], truncate: true,
      cell: (row) => {
        const value = row.values[id];
        const wrong = issues.get(row.line)?.some((issue) => issue.field === id);
        return <span className={wrong ? "imp-wrong" : undefined}>{!value ? "비어 있음" : id === "price" && !wrong ? won(Number(value)) : value}</span>;
      },
    })),
  ];
  return (
    <>
      <div className="app-section-head">
        <p role="status" className="imp-status">
          {notice && `${notice} `}전체 {rows.length}행 · 등록 가능 {count("ready")} · 수정 필요 {count("error")} · 다시 검증 {count("recheck")}
        </p>
        <Segmented label="표시할 행" size="sm" value={view} onValueChange={(value) => onViewChange(value as RowView)}
          options={[{ value: "problems", label: `확인할 행 ${waiting}` }, { value: "all", label: `전체 ${rows.length}` }]} />
      </div>
      <DataGrid label="파일에서 읽은 자산" rows={shown} columns={columns} getRowId={(row) => String(row.line)} getRowLabel={(row) => `${row.line}행`}
        cardBreakpoint={760} showDensityToggle={false} searchLabel="행 검색" exportable exportFormats={["xlsx"]} exportFileName="자산-확인할-행"
        emptyMessage={rows.length ? "확인할 행이 없습니다. 바로 등록할 수 있습니다." : "모든 행을 제외했습니다. 열 연결로 돌아가 다시 불러오세요."} />
    </>
  );
}
