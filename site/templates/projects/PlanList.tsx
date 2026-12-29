import * as React from "react";
import { Chip, DataGrid, Select, TextField, type DataGridColumn, type DataGridEditorProps, type DataGridSort } from "@idenflu/idf-ui-react";
import {
  planPeople, planPhases, planStatusColors, planStatuses,
  type PlanField, type PlanPatch, type PlanStatus, type PlanTask, type PlanUser,
} from "./data";
import { editableFields, isOverdue, ownerName, patchProblem, planOptions, settlePatch } from "./rules";
import type { PlanViewSettings } from "./view-settings";

const planStatusOrder = Object.keys(planStatuses);
/** 목록, CSV와 이미지가 같은 값과 순서를 쓰도록 한곳에 둡니다. */
export const planListValues: Record<string, { header: string; width: number; text: (task: PlanTask) => string; sort: (task: PlanTask) => string | number | null }> = {
  title: { header: "작업", width: 240, text: ({ title }) => title, sort: ({ title }) => title },
  phase: { header: "단계", width: 90, text: ({ phase }) => planPhases[phase], sort: ({ phase }) => Object.keys(planPhases).indexOf(phase) },
  status: { header: "상태", width: 120, text: (task) => `${planStatuses[task.status]}${isOverdue(task) ? " · 지연" : ""}`, sort: ({ status }) => planStatusOrder.indexOf(status) },
  progress: { header: "진행률", width: 90, text: ({ progress }) => `${progress}%`, sort: ({ progress }) => progress },
  owner: { header: "담당자", width: 110, text: ({ owner }) => ownerName(owner), sort: ({ owner }) => (owner ? ownerName(owner) : null) },
  start: { header: "시작일", width: 110, text: ({ start }) => start ?? "", sort: ({ start }) => start },
  end: { header: "종료일", width: 110, text: ({ end }) => end ?? "", sort: ({ end }) => end },
  note: { header: "메모", width: 240, text: ({ note }) => note, sort: ({ note }) => note || null },
};
const planCollator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });

/** DataGrid의 정렬과 같은 순서입니다. 빈 값은 방향과 관계없이 마지막에 둡니다. */
export const sortPlan = (tasks: readonly PlanTask[], model: readonly DataGridSort[]) => [...tasks].sort((a, b) => {
  for (const { columnId, direction } of model) {
    const column = planListValues[columnId];
    if (!column) continue;
    const left = column.sort(a), right = column.sort(b);
    if (left === right) continue;
    if (left === null || right === null) return left === null ? 1 : -1;
    const order = typeof left === "number" && typeof right === "number" ? left - right : planCollator.compare(String(left), String(right));
    if (order) return direction === "asc" ? order : -order;
  }
  return 0;
});

/** 칸의 값을 저장할 항목으로 바꿉니다. */
export const cellPatch = (columnId: string, value: string): PlanPatch =>
  columnId === "progress" ? { progress: Number(value) } : columnId === "status" ? { status: value as PlanStatus }
    : columnId === "title" ? { title: value.trim() } : { [columnId]: value || null };

/**
 * onCellSave는 저장할 때의 최신 행을 전달합니다. 편집기를 연 때의 작업을 기억해야 입력하는 사이 다른 편집자가 바꾼
 * 값을 찾을 수 있습니다.
 */
function PlanCellEditor({ kind, task, opened, editor }: { kind: string; task: PlanTask; opened: React.MutableRefObject<PlanTask | null>; editor: DataGridEditorProps }) {
  const [start] = React.useState(task);
  React.useEffect(() => { opened.current = start; }, [opened, start]);
  const { value, onValueChange, readOnly, inputProps, label } = editor, field = { ...inputProps, label, hideLabel: true, readOnly } as const;
  if (kind === "status" || kind === "owner") return (
    <Select {...field} value={value} onValueChange={onValueChange} emptyOptionLabel={kind === "owner" ? "담당자 없음" : undefined}
      options={planOptions(kind === "owner" ? planPeople : planStatuses)} />
  );
  // NumberField는 Enter로 확정할 때 값을 알려, 같은 Enter로 저장하는 칸에서는 이전 값이 저장됩니다.
  if (kind === "progress") return <TextField {...field} type="number" min={0} max={100} step={1} value={value} onChange={(event) => onValueChange(event.target.value)} />;
  return <TextField {...field} value={value} onChange={(event) => onValueChange(event.target.value)} />;
}

const titleStyle: React.CSSProperties = {
  padding: 0, border: 0, background: "transparent", color: "var(--ids-text-accent)", font: "inherit", textAlign: "start",
  textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer",
};

export function PlanList({ label, tasks, allTasks, user, selectedId, settings, onSettingsChange, onOpen, onSave }: {
  label: string; tasks: readonly PlanTask[]; allTasks: readonly PlanTask[]; user: PlanUser; selectedId: string | null;
  settings: PlanViewSettings; onSettingsChange: (change: Partial<PlanViewSettings>) => void;
  onOpen: (task: PlanTask) => void;
  onSave: (base: PlanTask, patch: PlanPatch) => Promise<{ error?: string }>;
}) {
  const opened = React.useRef<PlanTask | null>(null);
  const actions = React.useRef({ onOpen, allTasks });
  React.useEffect(() => { actions.current = { onOpen, allTasks }; });
  const columns = React.useMemo(() => Object.entries(planListValues).map(([id, { header, text, sort }]): DataGridColumn<PlanTask> => {
    // 시작일과 종료일은 함께 맞춰야 하므로 칸에서 하나씩 고치지 않고 상세와 간트 차트에서 바꿉니다.
    const editable = ["title", "status", "progress", "owner"].includes(id);
    return {
      id, header, accessor: (task) => (id === "status" ? task.status : id === "owner" ? task.owner : id === "progress" ? task.progress : text(task) || null), sortAccessor: sort,
      ...(id === "title" ? { minWidth: 200, flex: 2 } : id === "note" ? { minWidth: 160, flex: 1 } : { width: id === "phase" ? 100 : id === "status" ? 170 : 150 }),
      align: id === "progress" ? "end" : undefined,
      cell: id === "title" ? (task) => (
        <button type="button" style={titleStyle} aria-current={task.id === selectedId || undefined} onClick={() => actions.current.onOpen(task)}>{task.title}</button>
      ) : id === "status" ? (task) => <><Chip size="sm" color={planStatusColors[task.status]}>{planStatuses[task.status]}</Chip>{isOverdue(task) && <> <Chip size="sm" color="danger">지연</Chip></>}</>
        : (task) => text(task) || "–",
      editable: editable ? (task) => editableFields(task, user).includes(id as PlanField) : false,
      editor: editable ? (editor, task) => <PlanCellEditor kind={id} task={task} opened={opened} editor={editor} /> : undefined,
      validate: editable ? (value, task) => {
        if (id === "progress" && !/^(100|[1-9]?\d)$/.test(value)) return "0부터 100까지 정수로 입력하세요.";
        return patchProblem(task, settlePatch(task, cellPatch(id, value)), actions.current.allTasks, user) || undefined;
      } : undefined,
    };
  }), [user, selectedId]);
  return (
    <DataGrid
      label={label} rows={tasks} columns={columns} getRowId={(task) => task.id} getRowLabel={(task) => task.title}
      searchable={false} showDensityToggle={false} pagination={false} maxHeight={560}
      sortModel={settings.sort} onSortModelChange={(sort) => onSettingsChange({ sort })}
      defaultHiddenColumnIds={["note"]} hiddenColumnIds={settings.hidden} onHiddenColumnIdsChange={(hidden) => onSettingsChange({ hidden })}
      columnWidths={settings.widths} onColumnWidthsChange={(widths) => onSettingsChange({ widths })}
      onCellSave={({ row, columnId, value }) => onSave(opened.current?.id === row.id ? opened.current : row, cellPatch(columnId, value))}
    />
  );
}
