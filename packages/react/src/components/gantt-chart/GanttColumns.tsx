import * as React from "react";
import { ColumnsIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Button } from "../button/Button";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { Popover } from "../popover/Popover";
import { Checkbox } from "../selection/Checkbox";
import { Radio } from "../selection/Radio";
import { CheckboxGroup, RadioGroup } from "../selection/SelectionGroup";
import { columnSizes, fullOrder, idUnits, knownColumns, toggleColumn } from "./gantt-columns";
import { isSummary, taskNumbers, type TaskPlan, type TaskValues } from "./gantt-model";
import type { TaskText } from "./gantt-text";
import type { GanttChartColumn, GanttChartTaskIdMode } from "./gantt-types";

type Text = Required<GanttChartMessages>;
type SideColumn = Exclude<GanttChartColumn, "id">;
const noColumns: readonly GanttChartColumn[] = [];
const idModes: readonly GanttChartTaskIdMode[] = ["wbs", "sequence", "id"];
/** A scrollbar that comes or goes with the columns must not fold and unfold them in turn. */
const foldSlack = 24;

const columnLabel = (text: Text, column: GanttChartColumn) =>
  ({ id: text.taskId, assignee: text.assigneeField, start: text.startDate, end: text.endDate, duration: text.durationHeader, progress: text.progressField })[column];

/** The columns that were chosen, and those that fit beside the names and the bars. */
export function useGanttColumns({ columns, defaultColumns, onColumnsChange, taskIdMode, plans, shortDates, scroller }: {
  columns?: readonly GanttChartColumn[];
  defaultColumns?: readonly GanttChartColumn[];
  onColumnsChange?: (columns: GanttChartColumn[]) => void;
  taskIdMode?: GanttChartTaskIdMode;
  plans: readonly TaskPlan[];
  shortDates: boolean;
  scroller: React.RefObject<HTMLDivElement | null>;
}) {
  const [given, setGiven] = useValue<readonly GanttChartColumn[]>(columns, defaultColumns ?? noColumns, (next) => onColumnsChange?.([...next]));
  // Columns are often written inline. Memoized rows compare them by identity.
  const key = knownColumns(given).join();
  const chosen = React.useMemo(() => (key ? key.split(",") as GanttChartColumn[] : noColumns), [key]);
  const [order] = React.useState(() => fullOrder(chosen));
  const side = React.useMemo(() => chosen.filter((column): column is SideColumn => column !== "id"), [chosen]);
  const [ownMode, setMode] = React.useState<GanttChartTaskIdMode>("wbs");
  const mode = taskIdMode !== undefined && idModes.includes(taskIdMode) ? taskIdMode : ownMode;
  const withIds = chosen.includes("id");
  // They count every task, so closing a parent or scrolling never changes them.
  const ids = React.useMemo(() => (!withIds ? null : mode === "wbs" ? taskNumbers(plans)
    : plans.map(({ task }, at) => (mode === "id" ? task.id : `${at + 1}`))), [withIds, mode, plans]);
  const idWidth = React.useMemo(() => (ids ? idUnits(ids) : 0), [ids]);
  const sizes = React.useMemo(() => columnSizes(side, shortDates, idWidth), [side, shortDates, idWidth]);
  const probe = React.useRef<HTMLSpanElement>(null), idProbe = React.useRef<HTMLSpanElement>(null);
  const [narrow, setNarrow] = React.useState(false);
  const [narrowId, setNarrowId] = React.useState(false);
  // The chart renders again whenever its scroll area changes its size.
  useClientLayoutEffect(() => {
    const width = scroller.current?.offsetWidth ?? 0;
    const fold = (bar: HTMLElement | null) => (was: boolean) => width < (bar?.offsetWidth ?? 0) + (was ? foldSlack : 0);
    // Without a layout, as in a hidden tab, nothing is known.
    if (!width) return;
    setNarrow(fold(probe.current));
    setNarrowId(fold(idProbe.current));
  });
  const folded = narrow && side.length > 0, idColumn = withIds && !narrowId && !folded;
  const shown = folded || !side.length ? undefined : side;
  const style: React.CSSProperties | undefined =
    shown || idColumn ? { ...(shown && sizes.style), ...(idColumn && sizes.idStyle) } : undefined;
  return {
    chosen,
    folded,
    /** Undefined keeps the period and the progress below the names. */
    shown,
    /** Texts of the ID by position in the plans, or null without the column. */
    ids,
    /** The ID has a column of its own. Otherwise it stands before the name in its cell. */
    idColumn,
    mode,
    setMode: taskIdMode === undefined ? setMode : undefined,
    /** Columns of the app stay fixed unless it hears about changes. */
    adjustable: onColumnsChange !== undefined || (columns === undefined && defaultColumns !== undefined),
    toggle: (column: GanttChartColumn) => setGiven(toggleColumn(chosen, column, order)),
    order,
    style,
    /** As wide as the chart has to be for the columns, so the style sheet decides what a unit is. */
    probe: chosen.length > 0 && (
      <span aria-hidden="true" className="idsGanttChart-columnProbe">
        <span ref={probe} style={{ width: sizes.least }} />
        <span ref={idProbe} style={{ width: sizes.leastWithId }} />
      </span>
    ),
  };
}
export type GanttColumnState = ReturnType<typeof useGanttColumns>;

/** Button of the toolbar that opens the list of columns. */
export function GanttColumnSettings({ state, text }: { state: GanttColumnState; text: Text }) {
  const { chosen, order, folded, toggle, ids, idColumn, mode, setMode } = state;
  return (
    <Popover
      placement="bottom-end"
      label={text.columnSettings}
      classNames={{ popup: "idsGanttChart-columnsPopup" }}
      trigger={<Button size="sm" variant="outline" color="secondary"><ColumnsIcon />{text.columnSettings}</Button>}
    >
      <CheckboxGroup
        label={text.columnSettings}
        size="md"
        helperText={folded ? text.columnsFolded : ids && !idColumn ? text.taskIdBesideName : undefined}
        value={chosen}
        onValueChange={(next) => {
          const changed = order.find((column) => next.includes(column) !== chosen.includes(column));
          if (changed) toggle(changed);
        }}
      >
        {order.map((column) => <Checkbox key={column} value={column} label={columnLabel(text, column)} />)}
      </CheckboxGroup>
      {ids && setMode && (
        <RadioGroup
          label={text.taskIdFormat}
          size="md"
          className="idsGanttChart-idFormat"
          value={mode}
          onValueChange={(next) => setMode(next as GanttChartTaskIdMode)}
        >
          <Radio value="wbs" label={text.taskIdWbs} />
          <Radio value="sequence" label={text.taskIdSequence} />
          <Radio value="id" label={text.taskIdData} />
        </RadioGroup>
      )}
    </Popover>
  );
}

export function GanttColumnHeads({ columns, text }: { columns: readonly GanttChartColumn[]; text: Text }) {
  return (
    <div className="idsGanttChart-columnHeads">
      {columns.map((column) => (
        <div key={column} role="columnheader" className="idsGanttChart-columnHead" data-column={column}>{columnLabel(text, column)}</div>
      ))}
    </div>
  );
}

/** Cells of one row. `values` follow a drag before the app has them. */
export function GanttColumnCells({ columns, plan, values: { start, end, progress }, texts }: {
  columns: readonly GanttChartColumn[];
  plan: TaskPlan;
  values: TaskValues;
  texts: TaskText;
}) {
  const { text, date } = texts;
  const value = (column: GanttChartColumn) => {
    if (column === "assignee") return plan.task.assignee?.trim() || null;
    if (column === "progress") return progress === null ? null : `${progress}%`;
    // A milestone is a moment, so it has a date and no length.
    if (column === "duration") return start === null || end === null || plan.milestone ? null : text.durationDays(end - start + 1);
    const day = column === "start" ? start : end;
    return day === null ? null : date(day);
  };
  return (
    <div className="idsGanttChart-columns" data-summary={isSummary(plan) || undefined}>
      {columns.map((column) => {
        const shown = value(column);
        return (
          <div key={column} role="gridcell" className="idsGanttChart-column" data-column={column} data-empty={shown === null || undefined}>
            {column === "progress" && progress !== null && (
              <span
                aria-hidden="true"
                className="idsGanttChart-columnProgress"
                data-status={plan.task.status || undefined}
                data-summary={isSummary(plan) || undefined}
                style={{ width: `${progress}%` }}
              />
            )}
            <span className="idsGanttChart-columnValue">{shown ?? "–"}</span>
          </div>
        );
      })}
    </div>
  );
}

/** What the columns leave to the lines below the name. */
export function remainingFacts(columns: readonly GanttChartColumn[] | undefined, { start, end, progress }: TaskValues, texts: TaskText) {
  const { text } = texts, has = (column: GanttChartColumn) => !!columns?.includes(column);
  const one = (label: string, day: number | null) => (day === null ? null : `${label} ${texts.date(day)}`);
  const period = has("start") ? (has("end") ? null : one(text.endDate, end))
    : has("end") ? one(text.startDate, start) : texts.period({ start, end });
  return { period, progress: progress === null || has("progress") ? null : text.progress(progress) };
}
