import * as React from "react";
import { cva } from "class-variance-authority";
import { CheckCircleIcon, ClockIcon, EditIcon, KeyboardArrowRightIcon, PauseCircleIcon, WarningFillIcon } from "../../icons";
import { placeDay, placeDays } from "./GanttAxis";
import { GanttColumnCells, remainingFacts } from "./GanttColumns";
import { GanttOrderHandle, type OrderActions, type OrderMenu } from "./GanttOrder";
import { GanttTaskId } from "./GanttTaskId";
import type { BarPart } from "./gantt-changes";
import type { BarSide } from "./gantt-links";
import { isSummary, taskBar, type DayRange, type TaskPlan, type TaskValues } from "./gantt-model";
import type { TaskText } from "./gantt-text";
import type { GanttChartColumn } from "./gantt-types";
import type { BarDrag } from "./use-gantt-drag";

const rowClasses = cva("idsGanttChart-row");
const nameClasses = cva("idsGanttChart-name");
const barClasses = cva("idsGanttChart-bar");

const statusIcons = { normal: null, delayed: ClockIcon, done: CheckCircleIcon, onHold: PauseCircleIcon };

/** Bars narrower than this in px keep their middle free for moving. */
const progressRoom = 48;
/** Below this width in px the grips of both ends would meet inside the bar. */
const gripRoom = 24;

export interface RowActions extends OrderActions {
  endsMove: () => boolean;
  focus: (event: React.FocusEvent<HTMLElement>, key: string) => void;
  click: (event: React.MouseEvent<HTMLElement>, index: number) => void;
  keyDown: (event: React.KeyboardEvent<HTMLElement>, index: number) => void;
  toggle: (index: number) => void;
  edit: (index: number) => void;
  copyId: (index: number) => void;
  hover: (key: string | null) => void;
  press: (event: React.PointerEvent<HTMLElement>, index: number, part: BarPart) => void;
  /** Pulls a link out of one side of the bar, or opens the links of the task without pulling. */
  link: (event: React.PointerEvent<HTMLElement>, index: number, side: BarSide) => void;
  openLinks: (index: number) => void;
}

export interface GanttRowProps {
  plan: TaskPlan;
  /** Position among the rows on screen. */
  index: number;
  range: DayRange | null;
  texts: TaskText;
  /** Columns beside the name. Without them the lines below it have the period and the progress. */
  columns?: readonly GanttChartColumn[];
  /** Undefined without the ID of the task. */
  taskId?: string;
  /** The ID has a cell before the name instead of a place in it. */
  idColumn?: boolean;
  /** Names of the tasks before this one. */
  names: string;
  issues: readonly string[];
  critical: boolean;
  showBaseline: boolean;
  /** Rows form a tree, so every name leaves room for the button. */
  tree: boolean;
  /** Undefined without children. */
  open?: boolean;
  selecting: boolean;
  chosen: boolean;
  /** The one row in the tab order. */
  stop: boolean;
  /** The row had the focus last, so touch may pull its bar. */
  current: boolean;
  editable: boolean;
  /** Links can be pulled out of both sides of the bar. */
  linkable?: boolean;
  /** Keys that the row takes, for assistive technology. */
  shortcuts?: string;
  /** The task that the commands above the chart work on. */
  target?: boolean;
  /** The handle before the name. A task that cannot move keeps its room. Undefined without a handle in any row. */
  movable?: boolean;
  menu?: OrderMenu;
  /** The row goes along with the task that moves, or would become its parent. */
  moving?: "along" | "parent";
  dayWidth: number;
  preview?: BarDrag;
  ariaRowIndex?: number;
  rowClass?: string;
  nameClass?: string;
  barClass?: string;
  actions: RowActions;
  measure?: (element: HTMLElement | null) => void;
}

export const GanttRow = React.memo(function GanttRow({
  plan, index, range, texts, columns, taskId, idColumn, names, issues, critical, showBaseline, tree, open, selecting, chosen, stop, current,
  editable, linkable, shortcuts, target, movable, menu, moving, dayWidth, preview, ariaRowIndex, rowClass, nameClass, barClass, actions, measure,
}: GanttRowProps) {
  const { task, issue } = plan, { text } = texts;
  const shown = preview?.values ?? plan, { progress } = shown;
  const bar = range && taskBar(shown, range), drawn = bar && typeof bar === "object" ? bar : null;
  const { period, progress: done } = remainingFacts(columns, shown, texts), status = texts.status(plan);
  const StatusIcon = task.status ? statusIcons[task.status] : null;
  const note = issue ? text[issue] : bar === "before" ? text.beforeRange : bar === "after" ? text.afterRange : null;
  const baseline = showBaseline && range && plan.baseline;
  const baselineBar = baseline ? taskBar(baseline, range) : null;
  const shift = baseline ? texts.shift(plan) : null;
  const summary = isSummary(plan);
  const barStyle = drawn && (plan.milestone ? placeDay(range!, drawn.start) : placeDays(range!, drawn.start, drawn.days));
  const facts = [status, critical && text.critical, period, done];
  // Apps without the column often write the assignee into the description.
  const description = columns?.includes("assignee") && task.description?.trim() === task.assignee?.trim() ? null : task.description;
  const id = taskId !== undefined && <GanttTaskId id={taskId} label={text.copyTaskId(taskId)} onCopy={() => actions.copyId(index)} />;
  return (
    <div
      ref={measure}
      role="row"
      data-index={index}
      aria-rowindex={ariaRowIndex}
      aria-level={tree ? plan.level : undefined}
      aria-expanded={open}
      aria-selected={selecting ? chosen : undefined}
      aria-keyshortcuts={[shortcuts ?? (editable && "F2"), id && "Control+C Meta+C"].filter(Boolean).join(" ") || undefined}
      data-selected={chosen || undefined}
      data-interactive={selecting || undefined}
      data-current={((editable || linkable) && current) || undefined}
      data-target={target || undefined}
      data-moving={moving}
      tabIndex={stop ? 0 : -1}
      className={rowClasses({ className: rowClass })}
      onFocus={(event) => actions.focus(event, plan.key)}
      onClick={(event) => actions.click(event, index)}
      onKeyDown={(event) => actions.keyDown(event, index)}
    >
      {id && idColumn && <div role="gridcell" className="idsGanttChart-idCell">{id}</div>}
      <div role="rowheader" className={nameClasses({ className: nameClass })}>
        {movable === false && <span className="idsGanttChart-order" />}
        {movable && (
          <GanttOrderHandle
            taskKey={plan.key}
            name={task.name}
            stop={stop}
            menu={menu}
            text={text}
            actions={actions}
            endsMove={actions.endsMove}
            onRowKey={(event) => actions.keyDown(event, index)}
          />
        )}
        {tree && (
          <span className="idsGanttChart-node" style={{ "--_ids-gantt-chart-level": Math.min(plan.level, 6) - 1 } as React.CSSProperties}>
            {open !== undefined && (
              // The row reports its state and takes the arrow keys. The button is for pointers and touch.
              <button
                type="button"
                tabIndex={-1}
                className="idsGanttChart-toggle"
                aria-label={(open ? text.collapse : text.expand)(task.name)}
                onClick={(event) => {
                  event.stopPropagation();
                  actions.toggle(index);
                }}
              >
                <KeyboardArrowRightIcon className="idsGanttChart-indicator" data-open={open || undefined} />
              </button>
            )}
          </span>
        )}
        <div className="idsGanttChart-content">
          {!idColumn && id}
          <div className="idsGanttChart-heading" data-status={task.status || undefined}>
            {StatusIcon && <StatusIcon className="idsGanttChart-statusIcon" />}
            <div className="idsGanttChart-title">{task.name}</div>
            {issues.length > 0 && <WarningFillIcon className="idsGanttChart-issueIcon" />}
          </div>
          <div className="idsGanttChart-facts">
            {description && <div className="idsGanttChart-meta">{description}</div>}
            {facts.some(Boolean) && (
              <div className="idsGanttChart-meta">
                {facts.filter(Boolean).map((fact, at) => (
                  <React.Fragment key={at}>
                    {at > 0 && ", "}
                    <span className={fact === period ? undefined : "idsGanttChart-percent"}>{fact}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
            {issues.map((message) => <div key={message} className="idsGanttChart-issue">{message}</div>)}
          </div>
        </div>
        {editable && (
          <button
            type="button"
            tabIndex={-1}
            className="idsGanttChart-edit"
            aria-label={text.edit(task.name)}
            onClick={(event) => {
              event.stopPropagation();
              actions.edit(index);
            }}
          >
            <EditIcon />
          </button>
        )}
      </div>
      {columns && <GanttColumnCells columns={columns} plan={plan} values={shown} texts={texts} />}
      <div role="gridcell" className="idsGanttChart-cell">
        {note && (
          <span className="idsGanttChart-note" data-invalid={(issue && issue !== "unscheduled") || undefined}>{note}</span>
        )}
        {(names || shift || plan.milestone) && (
          <span className="idsGanttChart-visuallyHidden">
            {[plan.milestone && text.milestone, names && text.predecessors(names), shift].filter(Boolean).join(", ")}
          </span>
        )}
        {baselineBar && typeof baselineBar === "object" && (
          <div
            aria-hidden="true"
            className="idsGanttChart-baseline"
            style={plan.milestone ? { ...placeDay(range!, baselineBar.start), width: 8, marginInlineStart: -4 } : placeDays(range!, baselineBar.start, baselineBar.days)}
          />
        )}
        {drawn && (
          <div
            aria-hidden="true"
            className={barClasses({ className: barClass })}
            data-status={task.status || undefined}
            data-summary={summary || undefined}
            data-milestone={plan.milestone || undefined}
            data-critical={critical || undefined}
            data-cut-start={drawn.cutStart || undefined}
            data-cut-end={drawn.cutEnd || undefined}
            data-open={(!plan.milestone && (shown.start === null || shown.end === null)) || undefined}
            data-dragging={!!preview || undefined}
            data-blocked={!!preview?.reason || undefined}
            style={barStyle!}
            onMouseEnter={() => actions.hover(plan.key)}
            onMouseLeave={() => actions.hover(null)}
          >
            {!plan.milestone && progress !== null && <BarProgress values={shown} bar={drawn} progress={progress} />}
          </div>
        )}
        {drawn && editable && (
          <BarHandles
            plan={plan}
            style={barStyle!}
            dragging={preview?.part}
            short={drawn.days * dayWidth < gripRoom}
            progress={plan.milestone || drawn.cutStart || drawn.cutEnd || plan.start === null || plan.end === null || drawn.days * dayWidth < progressRoom ? null : progress}
            cutStart={drawn.cutStart}
            cutEnd={drawn.cutEnd}
            press={(event, part) => actions.press(event, index, part)}
            hover={actions.hover}
          />
        )}
        {drawn && linkable && (
          <LinkDots
            style={barStyle!}
            milestone={plan.milestone}
            wide={editable}
            cutStart={drawn.cutStart}
            cutEnd={drawn.cutEnd}
            pull={(event, side) => actions.link(event, index, side)}
            open={() => actions.openLinks(index)}
          />
        )}
      </div>
    </div>
  );
});

/** The done share of the whole task, also when the period shows only a part of it. */
function BarProgress({ values: { start, end }, bar, progress }: { values: TaskValues; bar: { start: number; days: number }; progress: number }) {
  const from = start ?? end!, total = (end ?? start!) - from + 1;
  const done = from + (total * progress) / 100 - bar.start;
  return <span className="idsGanttChart-done" style={{ width: `${Math.min(100, Math.max(0, (done / bar.days) * 100))}%` }} />;
}

/** Areas over a bar that take the pointer. Keys and assistive technology use the editor of the row instead. */
function BarHandles({ plan, style, dragging, short, progress, cutStart, cutEnd, press, hover }: {
  plan: TaskPlan;
  style: React.CSSProperties;
  dragging?: BarPart;
  short: boolean;
  progress: number | null;
  cutStart: boolean;
  cutEnd: boolean;
  press: (event: React.PointerEvent<HTMLElement>, part: BarPart) => void;
  hover: RowActions["hover"];
}) {
  const handle = (part: BarPart, className: string, place?: React.CSSProperties) => (
    <span className={className} data-part={part} data-dragging={dragging === part || undefined} style={place} onPointerDown={(event) => press(event, part)} />
  );
  return (
    <div
      aria-hidden="true"
      className="idsGanttChart-handles"
      data-milestone={plan.milestone || undefined}
      data-short={short || undefined}
      style={style}
      onMouseEnter={() => hover(plan.key)}
      onMouseLeave={() => hover(null)}
    >
      {handle("move", "idsGanttChart-moveHandle")}
      {!plan.milestone && !cutStart && handle("start", "idsGanttChart-edgeHandle")}
      {!plan.milestone && !cutEnd && handle("end", "idsGanttChart-edgeHandle")}
      {progress !== null && handle("progress", "idsGanttChart-progressHandle", { insetInlineStart: `${progress}%` })}
    </div>
  );
}

/** Dots beside a bar where a link begins. Keys and assistive technology use the dialog of the toolbar instead. */
function LinkDots({ style, milestone, wide, cutStart, cutEnd, pull, open }: {
  style: React.CSSProperties;
  milestone: boolean;
  /** Leaves room for the handles that pull the ends of the bar. */
  wide: boolean;
  cutStart: boolean;
  cutEnd: boolean;
  pull: (event: React.PointerEvent<HTMLElement>, side: BarSide) => void;
  open: () => void;
}) {
  const dot = (side: BarSide) => (
    <span
      className="idsGanttChart-linkDot"
      data-side={side}
      onPointerDown={(event) => pull(event, side)}
      onClick={(event) => {
        // The row is not selected with it. A press on the dot has opened the links on its release,
        // so only a click without one arrives here.
        event.stopPropagation();
        open();
      }}
    />
  );
  return (
    <div aria-hidden="true" className="idsGanttChart-linkDots" data-milestone={milestone || undefined} data-wide={(wide && !milestone) || undefined} style={style}>
      {!cutStart && dot("S")}
      {!cutEnd && dot("F")}
    </div>
  );
}
