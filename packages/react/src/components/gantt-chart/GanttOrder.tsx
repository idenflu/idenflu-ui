import * as React from "react";
import { DragHandleIcon, KeyboardArrowDownIcon, KeyboardArrowLeftIcon, KeyboardArrowRightIcon, KeyboardArrowUpIcon, UndoIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Button } from "../button/Button";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import type { TaskLink, TaskPlan } from "./gantt-model";
import { sameOutline, taskMover, withoutMove, type MoveCommand, type MoveRefusal, type MoveTarget, type MovedTasks, type TaskMover } from "./gantt-move";
import type { GanttChartProps, GanttChartTask } from "./gantt-types";
import { useAskedChange } from "./use-asked-change";
import type { AxisView } from "./use-gantt-drag";
import { useGanttMove, type RowMove } from "./use-gantt-move";

const commands: readonly MoveCommand[] = ["up", "down", "indent", "outdent"];
/** Levels that are indented in the names. */
const levels = 6;

/** What the handle of the last row with a menu shows. */
export interface OrderMenu {
  open: boolean;
  /** Commands that cannot run, with the reason if it does not show by itself. */
  refused: Partial<Record<MoveCommand, MoveRefusal | null>>;
  undo: boolean;
  /** Direction of the text, for the icons. */
  sign: number;
}
export interface OrderActions {
  grab: (key: string) => void;
  pressHandle: (event: React.PointerEvent<HTMLElement>, key: string) => void;
  openMenu: (key: string, open: boolean) => void;
  command: (key: string, command: MoveCommand | "undo") => void;
}

/** Changes the order and the parents of tasks, and takes the last change back. */
export function useGanttOrder({ enabled, tasks, plans, links, rows, rowOf, closed, text, view, gapRow, reveal, begin, focusHandle, say, onChange }: {
  enabled: boolean;
  tasks: readonly GanttChartTask[];
  plans: readonly TaskPlan[];
  links: readonly TaskLink[];
  rows: readonly number[];
  rowOf: readonly number[];
  closed: ReadonlySet<string>;
  text: Required<GanttChartMessages>;
  view: () => AxisView | null;
  gapRow: (clientY: number) => number;
  /** Scrolls to the line above a row. */
  reveal: (row: number) => void;
  /** Runs before a row moves or its menu opens. */
  begin: (key: string) => void;
  /** Opens the parents of a task and focuses its handle. */
  focusHandle: (at: number) => void;
  say: (message: string) => void;
  onChange: GanttChartProps["onTaskListChange"];
}) {
  const [menu, setMenu] = React.useState<{ key: string; open: boolean } | null>(null);
  const [last, setLast] = React.useState<MovedTasks | null>(null);
  const source = React.useMemo(() => ({ tasks, rows }), [enabled, tasks, plans, rows, closed]);
  const origin = React.useRef(source);
  const placeOf = (key: string) => plans.findIndex((plan) => plan.key === key);
  const latest = React.useRef({ plans, focusHandle });
  latest.current = { plans, focusHandle };
  const expect = useAskedChange(plans, say);

  const moverOf = (key: string) => {
    const at = placeOf(key);
    // A task inside a closed parent has no row to move.
    return !enabled || at < 0 || rows[rowOf[at]] !== at || plans[at].task.readOnly ? null : taskMover({ tasks, plans, links, rows, closed, at });
  };
  const parentName = ({ parent }: MoveTarget) => (parent < 0 ? null : plans[parent].task.name);
  const change = (next: MovedTasks, wanted: GanttChartTask[], message: string, undo = false) => {
    expect({
      message,
      kept: (list) => list.length === wanted.length && sameOutline(latestTasks.current, wanted),
      proceed: () => {
        const at = latest.current.plans.findIndex(({ key }) => key === next.key);
        if (at >= 0) latest.current.focusHandle(at);
      },
    });
    // Undoing puts the task back where the move had taken it from.
    const places = [next.order[next.moved], next.moved], ends = [next.from, next.to];
    const [before, after] = undo ? places.reverse() : places, [from, to] = undo ? ends.reverse() : ends;
    onChange?.(wanted, {
      type: "reorder", previous: tasks[before], task: wanted[after],
      fromParentId: from.parentId, toParentId: to.parentId, fromIndex: from.index, toIndex: to.index, undo,
    });
  };
  const latestTasks = React.useRef(tasks);
  latestTasks.current = tasks;
  const commit = (mover: TaskMover, target: MoveTarget) => {
    const next = mover.move(target);
    setLast(next);
    change(next, next.tasks, text.taskMoved(next.name, mover.number(target), parentName(target)));
  };

  /* The last move can be undone while the tasks are where it left them. */
  const seen = React.useRef<MovedTasks | null>(null);
  const undoable = React.useMemo(() => last !== null && sameOutline(tasks, last.tasks) && !tasks[last.moved].readOnly, [tasks, last]);
  React.useEffect(() => {
    if (!last) return;
    if (sameOutline(tasks, last.tasks)) seen.current = last;
    else if (seen.current === last) setLast(null);
  }, [tasks, last]);
  const undo = () => {
    if (!enabled || !last || !undoable) return;
    const before = withoutMove(tasks, last);
    if (before.refusal) say(text[before.refusal]);
    else change(last, before.tasks, text.moveUndone(tasks[last.moved].name), true);
  };

  /** Whether the places of the move still mean the same tasks and rows. */
  const unchanged = () => sameOutline(tasks, origin.current.tasks) && rows.length === origin.current.rows.length &&
    rows.every((at, row) => at === origin.current.rows[row]);

  const { move, grab, press, endsMove } = useGanttMove({
    view, source, find: moverOf, gapRow,
    unchanged,
    began(key, byKeys) {
      origin.current = source;
      setMenu(null);
      begin(key);
      if (byKeys) say(text.moveGrabbed(plans[placeOf(key)].task.name));
    },
    reached({ place, refusal }, mover) {
      reveal(place.line);
      say([text.moveTarget(mover.number(place), parentName(place)), refusal && text[refusal]].filter(Boolean).join(". "));
    },
    commit: ({ place }, mover) => commit(mover, place),
    cancelled(key, refocus, refusal) {
      const at = placeOf(key);
      if (at < 0) return;
      say([refusal && text[refusal], text.moveKept(plans[at].task.name)].filter(Boolean).join(" "));
      if (refocus) focusHandle(at);
    },
  });

  const line = React.useMemo(() => {
    // This render may come before the move ends, with tasks that it does not know.
    const mover = move && unchanged() ? moverOf(move.key) : null;
    return move && mover ? { mover, label: text.moveTarget(mover.number(move.place), parentName(move.place)) } : null;
  }, [move, source, text]);
  const opened = React.useMemo<OrderMenu | null>(() => {
    if (!menu) return null;
    const refused: OrderMenu["refused"] = {}, mover = menu.open ? moverOf(menu.key) : null;
    if (mover) {
      for (const name of commands) {
        const target = mover.command(name), refusal = target && mover.refusal(target);
        if (!target || refusal) refused[name] = refusal ?? null;
      }
    }
    return { open: menu.open && mover !== null, refused, undo: undoable, sign: view()?.sign ?? 1 };
  }, [menu, source, undoable]);

  // A menu that lost its task must not open again with it.
  const gone = opened !== null && menu!.open && !opened.open;
  React.useEffect(() => { if (gone) setMenu(null); }, [gone]);

  const actions: OrderActions = {
    grab,
    pressHandle: press,
    openMenu(key, open) {
      if (open) begin(key);
      setMenu({ key, open });
    },
    command(key, name) {
      if (name === "undo") {
        undo();
        return;
      }
      const mover = moverOf(key), target = mover?.command(name);
      if (mover && target && !mover.refusal(target)) commit(mover, target);
    },
  };
  return {
    move: line ? move : null,
    actions,
    endsMove,
    /** The row belongs to the task that moves. */
    moves: (row: number) => line !== null && line.mover.includes(row),
    menuOf: (key: string) => (menu?.key === key ? opened! : undefined),
    undoButton: enabled ? (
      <Button size="sm" variant="outline" color="secondary" disabled={!undoable} onClick={undo}>
        <UndoIcon />
        {text.undoMove}
      </Button>
    ) : null,
    line: (top: number) => line && move && <MoveLine move={move} label={line.label} reason={move.refusal && text[move.refusal]} top={top} last={move.place.line === rows.length} />,
  };
}

/** Where the task would go: a line between two rows that begins at the new level, with the new number and parent. */
function MoveLine({ move: { place }, label, reason, top, last }: { move: RowMove; label: string; reason?: string; top: number; last: boolean }) {
  // Not a div: the last row finds itself by its type and has no line below it.
  return (
    <span
      aria-hidden="true"
      className="idsGanttChart-moveLine"
      data-refused={reason !== undefined || undefined}
      data-last={last || undefined}
      style={{ top, "--_ids-gantt-chart-level": Math.min(place.level, levels) - 1 } as React.CSSProperties}
    >
      <span className="idsGanttChart-moveMark">
        <span className="idsGanttChart-moveLabel">
          <bdi>{label}</bdi>
          {reason && <span>{reason}</span>}
        </span>
      </span>
    </span>
  );
}

/**
 * Takes the row by pointer or, with Enter and Space, by keyboard. A press without a drag opens
 * the same moves as a menu, which is only made for a row that was asked for it.
 */
export function GanttOrderHandle({ taskKey, name, stop, menu, text, actions, endsMove, onRowKey }: {
  taskKey: string;
  name: string;
  /** The row is the one in the tab order. */
  stop: boolean;
  menu?: OrderMenu;
  text: Required<GanttChartMessages>;
  actions: OrderActions;
  endsMove: () => boolean;
  /** Keys that the row takes even though the menu would. */
  onRowKey: (event: React.KeyboardEvent<HTMLElement>) => void;
}) {
  const popup = React.useRef<HTMLDivElement>(null);
  const open = menu?.open ?? false;
  useClientLayoutEffect(() => {
    if (open) popup.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus({ preventScroll: true });
  }, [open]);
  const handle = (
    <button
      type="button"
      tabIndex={stop ? 0 : -1}
      className="idsGanttChart-orderHandle"
      aria-label={text.moveTask(name)}
      aria-haspopup="menu"
      aria-expanded={open}
      onPointerDown={(event) => {
        if (!open) actions.pressHandle(event, taskKey);
      }}
      onClick={(event) => {
        if (endsMove()) event.preventDefault();
        else if (!menu) actions.openMenu(taskKey, true);
      }}
      onKeyDown={(event) => {
        if (open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) actions.grab(taskKey);
        } else if (event.key.startsWith("Arrow")) onRowKey(event);
      }}
      onKeyUp={(event) => {
        // Firefox clicks a button on the release of Space.
        if (event.key === " ") event.preventDefault();
      }}
    >
      <DragHandleIcon />
    </button>
  );
  const arrows = menu && menu.sign < 0 ? [KeyboardArrowLeftIcon, KeyboardArrowRightIcon] : [KeyboardArrowRightIcon, KeyboardArrowLeftIcon];
  const [Inward, Outward] = arrows;
  const item = (command: MoveCommand, label: string, icon: React.ReactNode) => {
    const reason = menu!.refused[command];
    return (
      <DropdownMenuItem value={command} icon={icon} disabled={reason !== undefined}>
        <span>
          {label}
          {reason && <span className="idsGanttChart-menuNote">{text[reason]}</span>}
        </span>
      </DropdownMenuItem>
    );
  };
  return (
    <span
      className="idsGanttChart-order"
      // Nothing in here selects the row or moves to another one.
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (open && event.key !== "Escape") event.stopPropagation();
      }}
    >
      {menu ? (
        <DropdownMenu
          ref={popup}
          size="sm"
          label={text.moveTask(name)}
          open={open}
          onOpenChange={(next) => actions.openMenu(taskKey, next)}
          onSelect={(command) => actions.command(taskKey, command as MoveCommand | "undo")}
          trigger={handle}
        >
          {item("up", text.moveUp, <KeyboardArrowUpIcon />)}
          {item("down", text.moveDown, <KeyboardArrowDownIcon />)}
          {item("indent", text.indentTask, <Inward />)}
          {item("outdent", text.outdentTask, <Outward />)}
          <DropdownMenuDivider />
          <DropdownMenuItem value="undo" icon={<UndoIcon />} disabled={!menu.undo}>{text.undoMove}</DropdownMenuItem>
        </DropdownMenu>
      ) : handle}
    </span>
  );
}
