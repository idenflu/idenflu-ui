import * as React from "react";
import { cva } from "class-variance-authority";
import { useEscapeLayer } from "../../shared/escape-layer";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { LinkIcon, WarningFillIcon } from "../../icons";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/gantt-chart-messages";
import { Segmented } from "../segmented/Segmented";
import { GanttAxis, GanttBackdrop } from "./GanttAxis";
import { GanttColumnHeads, GanttColumnSettings, useGanttColumns } from "./GanttColumns";
import { GanttDetails } from "./GanttDetails";
import { GanttEditor } from "./GanttEditor";
import { GanttExport } from "./GanttExport";
import { GanttAxisGuides, GanttGuides, guideDays } from "./GanttGuides";
import { GanttLinkEditor, type LinkRequest } from "./GanttLinkEditor";
import { GanttLinks, GanttPulledLink, type ShownLink } from "./GanttLinks";
import { GanttNameHandle } from "./GanttNameHandle";
import { useGanttOrder } from "./GanttOrder";
import { GanttCopyNotice, useTaskIdCopy } from "./GanttTaskId";
import { GanttRow, type RowActions } from "./GanttRow";
import { useGanttTasks } from "./GanttTaskTools";
import { workCalendar } from "./gantt-calendar";
import { sameValues, taskChange } from "./gantt-changes";
import { criticalRows } from "./gantt-critical-path";
import { dateFormats, localDay, parseDay } from "./gantt-dates";
import { linkChanges, linkGuard, movedLink, sameLink, withLinks } from "./gantt-dependencies";
import { dependencyCircles } from "./gantt-graph";
import { barEdge, halfHeights, type BarSide, type LinkSpace } from "./gantt-links";
import { daysTooEarly, findIssues, issueTypes, type PlanIssue } from "./gantt-issues";
import { chartRange, dayWidths, isDone, isSummary, openRows, planTasks, taskBar, taskLinks, tickUnit, type TaskLink, type TaskPlan, type TaskValues } from "./gantt-model";
import { sameYear, taskText } from "./gantt-text";
import type { GanttChartProps, GanttChartScale, GanttChartTaskChangeType } from "./gantt-types";
import { useAskedChange } from "./use-asked-change";
import { useGanttDrag } from "./use-gantt-drag";
import { useGanttLinkPull, type HitEnd, type LinkPull } from "./use-gantt-link-pull";
import { defaultVirtualHeight, useGanttRows } from "./use-gantt-rows";
import { nameColumnWidth, paneWidth, useGanttView } from "./use-gantt-view";

export * from "./gantt-types";
export { addGanttChartWorkdays, countGanttChartWorkdays } from "./gantt-calendar";
export { findGanttChartCriticalPath } from "./gantt-critical-path";
export { findGanttChartIssues } from "./gantt-issues";

const chartClasses = cva("idsGanttChart-root");
const nameWidthVariable = "--_ids-gantt-chart-name-width";
const scales: readonly GanttChartScale[] = ["day", "week", "month", "quarter", "fit"];
const noTasks: readonly string[] = [];
const noMessages: readonly string[] = [];
/** A pointer crossing the bars does not open one tooltip after another. */
const hoverDelay = 300;
/** Time to move from a bar onto its tooltip. */
const leaveDelay = 120;
/** Days around the tasks of an editable chart, so a bar can be dragged beyond them. */
const editRoom = 7;

/** Up to this width of the chart in px, a drag shows only what changes. The row beside it has the name and the period. */
const briefWidth = 480;
/** Px beside a bar where a pulled link still finds it. */
const linkReach = 20;

/** Texts of thousands of rows are written for the few that are drawn, and kept because memoized rows compare them. */
function lazily<Value>(write: (at: number) => Value) {
  const found = new Map<number, Value>();
  return (at: number) => {
    if (!found.has(at)) found.set(at, write(at));
    return found.get(at)!;
  };
}
function linksBy(links: readonly TaskLink[], side: "from" | "to") {
  const found = new Map<number, TaskLink[]>();
  for (const link of links) {
    const list = found.get(link[side]);
    if (list) list.push(link);
    else found.set(link[side], [link]);
  }
  return found;
}

/** The name of a row, which may follow its ID. */
const nameOf = (row: HTMLElement) => row.querySelector<HTMLElement>(".idsGanttChart-name")!;

const focusVisible = (element: Element) => {
  try {
    return element.matches(":focus-visible");
  } catch {
    return false;
  }
};

/**
 * 작업의 기간, 진행률과 선후 관계를 시간 축에 표시합니다. 작업에는 Tab으로 한 번 들어가고 위아래
 * 방향키로 이동합니다.
 */
export const GanttChart = React.forwardRef<HTMLDivElement, GanttChartProps>(
  function GanttChart(
    {
      label,
      tasks,
      scale: controlledScale,
      defaultScale = "day",
      onScaleChange,
      showToolbar = true,
      rangeStart,
      rangeEnd,
      today,
      calendar: calendarProp,
      showWeekdays = false,
      density = "default",
      tooltip = true,
      showBaseline = false,
      showCriticalPath = false,
      showIssues = false,
      collapsed: collapsedProp,
      defaultCollapsed = noTasks,
      onCollapsedChange,
      nameWidth: nameWidthProp,
      defaultNameWidth,
      onNameWidthChange,
      columns: columnsProp,
      defaultColumns,
      onColumnsChange,
      taskIdMode,
      readOnly = false,
      editable: editableProp = false,
      onTasksChange,
      validateTaskChange,
      onTaskEdit,
      onTaskListChange,
      reorderable = false,
      onDependenciesChange,
      selectionMode = "none",
      selectedTaskId,
      defaultSelectedTaskId = null,
      onSelectedTaskIdChange,
      virtualized = false,
      maxHeight,
      exportable = false,
      exportFormats,
      exportFileName,
      emptyMessage,
      id,
      className,
      classNames = {},
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    const editable = editableProp && !readOnly;
    const { locale } = useLocale();
    const text = useGroupMessages("ganttChart", koMessages, enMessages);
    const baseId = React.useId();
    const [scale, setScale] = useValue<GanttChartScale>(controlledScale, defaultScale, onScaleChange);
    const [selectedId, setSelectedId] = useValue<string | null>(selectedTaskId, defaultSelectedTaskId, onSelectedTaskIdChange);
    const [collapsed, setCollapsed] = useValue<readonly string[]>(collapsedProp, defaultCollapsed, (ids) => onCollapsedChange?.([...ids]));
    const [nameWidth, setNameWidth] = useValue<number | undefined>(nameWidthProp, defaultNameWidth, (width) => onNameWidthChange?.(width!));
    const [activeKey, setActiveKey] = React.useState<string | null>(null);
    const [editing, setEditing] = React.useState<{ id: number; key: string } | null>(null);
    const edits = React.useRef(0);
    const [message, setMessage] = React.useState("");
    // The server does not know the day of the reader, so it is read after hydration.
    const [localToday, setLocalToday] = React.useState<number | null>(null);
    useClientLayoutEffect(() => setLocalToday(localDay(new Date())), []);
    const root = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => root.current!, []);
    const scroller = React.useRef<HTMLDivElement>(null);
    const axis = React.useRef<HTMLDivElement>(null);
    const body = React.useRef<HTMLDivElement>(null);

    /* What the tasks say. */
    const formats = React.useMemo(() => dateFormats(locale), [locale]);
    // Holidays are often written inline, so the calendar follows their content.
    const calendarKey = JSON.stringify(calendarProp ?? null);
    const calendar = React.useMemo(() => workCalendar(calendarProp), [calendarKey]);
    const plans = React.useMemo(() => planTasks(tasks), [tasks]);
    const links = React.useMemo(() => taskLinks(plans), [plans]);
    const tree = React.useMemo(() => plans.some(isSummary), [plans]);
    const mark = today === undefined ? localToday : parseDay(today);
    const placeOf = React.useMemo(() => new Map(plans.map(({ key }, at) => [key, at])), [plans]);
    const issueKey = showIssues === true ? issueTypes.join() : showIssues ? showIssues.join() : "";
    const circle = React.useMemo(
      () => (issueKey || showCriticalPath ? dependencyCircles(plans, links) : null), [plans, links, issueKey !== "" || showCriticalPath]);
    const issues = React.useMemo(
      () => (issueKey ? findIssues(plans, links, calendar, mark, issueKey.split(",") as typeof issueTypes[number][], circle!) : []),
      [plans, links, calendar, mark, issueKey]);
    const critical = React.useMemo(() => {
      const rows = showCriticalPath ? criticalRows(plans, links, calendar, circle!).critical : new Set<number>();
      // A parent stands for the children it may hide.
      for (const row of [...rows]) for (let at = plans[row].parent; at >= 0; at = plans[at].parent) rows.add(at);
      return rows;
    }, [showCriticalPath, plans, links, calendar]);

    /* What is on screen. */
    const closed = React.useMemo(() => new Set(collapsed), [collapsed]);
    const rows = React.useMemo(() => openRows(plans, closed), [plans, closed]);
    const rowOf = React.useMemo(() => {
      const found = new Array<number>(plans.length);
      let row = 0;
      // Parents come first, so a hidden task finds the row that stands for it.
      plans.forEach(({ parent }, at) => { found[at] = rows[row] === at ? row++ : found[parent]; });
      return found;
    }, [plans, rows]);
    const keys = React.useMemo(() => rows.map((at) => plans[at].key), [plans, rows]);
    const from = parseDay(rangeStart), to = parseDay(rangeEnd);
    // Locking the chart for a moment must not move the axis.
    const room = editableProp && (scale === "day" || scale === "week") ? editRoom : 0, anchor = mark ?? localToday;
    const computed = React.useMemo(
      () => chartRange(plans, scale, anchor, from, to, { room, baseline: showBaseline }), [plans, scale, anchor, from, to, room, showBaseline]);
    // Memoized rows compare the range by identity.
    const range = React.useMemo(() => computed, [computed?.start, computed?.end]);
    const days = range ? range.end - range.start + 1 : 1;
    const shownToday = range !== null && mark !== null && mark >= range.start && mark <= range.end ? mark : null;
    const shortDates = React.useMemo(() => sameYear(plans, [from, to], showBaseline), [from, to, plans, showBaseline]);
    const texts = React.useMemo(() => taskText(text, formats, calendar, shortDates), [text, formats, calendar, shortDates]);

    const columns = useGanttColumns({ columns: columnsProp, defaultColumns, onColumnsChange, taskIdMode, plans, shortDates, scroller });
    const { ids } = columns;
    /** The ID tells tasks of the same name apart wherever another row is named. */
    const labelOf = (at: number) => (ids ? `${ids[at]} ${plans[at].task.name}` : plans[at].task.name);

    const { names, successors } = React.useMemo(() => {
      const joined = (side: "from" | "to", other: "from" | "to") => {
        const found = linksBy(links, side);
        return lazily((at) => (found.get(at) ?? []).map((link) => texts.linked(labelOf(link[other]), link.type)).join(", "));
      };
      return { names: joined("to", "from"), successors: joined("from", "to") };
    }, [plans, links, texts, ids]);
    const problems = React.useMemo(() => {
      const own = new Map<number, PlanIssue[]>(), inside = new Map<number, number>();
      for (const issue of issues) {
        const list = own.get(issue.row);
        if (list) list.push(issue);
        else own.set(issue.row, [issue]);
      }
      for (const at of own.keys()) {
        const row = rows[rowOf[at]];
        if (row !== at) inside.set(row, (inside.get(row) ?? 0) + 1);
      }
      const messages = lazily((at) => {
        const list = own.get(at) ?? [], count = inside.get(at);
        if (!list.length && !count) return noMessages;
        // Work that starts before its predecessor ends overlaps it, so the row says it once.
        const early = new Set(list.find(({ type }) => type === "dateConflict")?.links?.flatMap(({ from, type }) => (type === "FS" ? [from] : [])));
        return [
          ...list.flatMap((issue) => texts.issue(
            issue.type === "assigneeOverlap" ? { ...issue, related: issue.related.filter((other) => !early.has(other)) } : issue, plans)),
          ...(count ? [text.childIssues(count)] : []),
        ];
      });
      return {
        messages,
        /** For a file, which has every row. */
        all: () => new Map([...new Set([...own.keys(), ...inside.keys()])].map((at) => [at, messages(at)])),
        rows: [...own.keys()].sort((a, b) => a - b),
      };
    }, [issues, plans, rows, rowOf, texts, text]);
    const selecting = selectionMode === "single";
    /** Row of a task that is on screen itself, or -1. */
    const rowOfKey = (key: string | null) => {
      const at = key === null ? undefined : placeOf.get(key);
      return at !== undefined && rows[rowOf[at]] === at ? rowOf[at] : -1;
    };
    const found = rowOfKey(activeKey);
    const selectedRow = React.useMemo(
      () => (selecting && selectedId !== null ? rows.findIndex((at) => plans[at].task.id === selectedId) : -1), [selecting, selectedId, rows, plans]);
    const stop = found >= 0 ? found : Math.max(0, selectedRow);

    /* Sizes and scrolling. */
    const ready = localToday !== null && plans.length > 0;
    const { layout, view, span, scrollBy, showDay, onScroll } = useGanttView({
      ready, range, scale, today: shownToday, beside: (columns.shown?.length ?? 0) + (columns.idColumn ? 0.5 : 0), virtual: !!virtualized, refs: { scroller, axis, body },
    });
    const dayWidth = layout.width / days;
    const compact = density === "compact";
    const windowed = useGanttRows({
      keys, options: virtualized, compact, scroller, headHeight: layout.headHeight || 76, maxHeight, active: found,
    });
    const position = windowed.position ?? ((row: number) => layout.rows[row]);
    const measured = layout.width > 0 && (windowed.enabled || layout.rows.length === rows.length);
    const unit = tickUnit(scale, dayWidth || 720 / days);

    const rowElement = (index: number) =>
      body.current?.querySelector<HTMLElement>(`:scope > [role=row][data-index="${index}"]`) ?? null;
    const axisView = () => {
      if (!scroller.current || !axis.current || !body.current) return null;
      const { box, width, sign } = view();
      return { box, unit: width / days, sign, nameWidth: paneWidth(axis.current), headHeight: body.current.offsetTop };
    };

    /* Focus. */
    const pending = React.useRef<string | null>(null);
    /** The rows around one far away are measured after it was drawn, which moves it for a few frames. */
    const keepInView = (row: HTMLElement, frames = 4) => {
      requestAnimationFrame(() => {
        if (!row.contains(row.ownerDocument.activeElement)) return;
        nameOf(row).scrollIntoView?.({ block: "nearest", inline: "nearest" });
        if (frames > 1) keepInView(row, frames - 1);
      });
    };
    /** Task whose handle gets the focus instead of its row. */
    const wantsHandle = React.useRef<string | null>(null);
    const focusRow = (index: number) => {
      const row = rowElement(index);
      if (!row) {
        // A virtual chart draws the row first. The effect below returns here.
        pending.current = keys[index] ?? null;
        setActiveKey(pending.current);
        return;
      }
      const handle = wantsHandle.current === keys[index] ? row.querySelector<HTMLElement>(".idsGanttChart-orderHandle") : null;
      wantsHandle.current = null;
      (handle ?? row).focus({ preventScroll: true });
      // The name never leaves sideways, so only the rows scroll here.
      nameOf(row).scrollIntoView?.({ block: "nearest", inline: "nearest" });
      // The hand is on the names, so the period stays.
      if (handle) return;
      const bar = range && taskBar(plans[rows[index]], range);
      if (!range || !bar || typeof bar === "string") return;
      const { box, width, visible, sign } = view(), size = width / days, room = Math.min(24, visible / 4);
      const start = (bar.start - range.start) * size - room, end = start + bar.days * size + 2 * room, at = sign * box.scrollLeft;
      if (start < at || end - start > visible) {
        if (start < at || start > at + visible - 2 * room) box.scrollLeft = sign * Math.max(0, start);
      } else if (end > at + visible) box.scrollLeft = sign * (end - visible);
    };
    // React reports no blur for a focused row it removes. The row that took its place gets the focus.
    const inside = React.useRef(false);
    const lastStop = React.useRef(0);
    useClientLayoutEffect(() => {
      if (pending.current !== null) {
        const key = pending.current;
        pending.current = null;
        const at = placeOf.get(key);
        if (at === undefined) return;
        focusRow(rowOf[at]);
        const row = rowElement(rowOf[at]);
        if (windowed.enabled && row) keepInView(row);
        return;
      }
      const lost = inside.current && root.current && !root.current.contains(root.current.ownerDocument.activeElement);
      if (lost && activeKey !== null && found < 0) {
        // Inside a parent that was closed, or gone.
        const at = plans.findIndex((plan) => plan.key === activeKey);
        if (rows.length) focusRow(at >= 0 ? rowOf[at] : Math.min(lastStop.current, rows.length - 1));
        else root.current!.focus();
      }
      if (found >= 0) lastStop.current = found;
    });
    /** Opens the parents of a task and moves to it. */
    const goTo = (at: number) => {
      const parents = new Set<string>();
      for (let above = plans[at].parent; above >= 0; above = plans[above].parent) parents.add(plans[above].task.id);
      if (rows[rowOf[at]] === at) focusRow(rowOf[at]);
      else {
        pending.current = plans[at].key;
        setActiveKey(plans[at].key);
        setCollapsed(collapsed.filter((taskId) => !parents.has(taskId)));
      }
    };

    const say = (next: string) => {
      // The same words twice in a row are read out twice.
      setMessage((last) => (last === next ? `${next}\u00a0` : next));
    };

    /* Changes. */
    const canEdit = (plan: TaskPlan | undefined) => editable && !!plan && !isSummary(plan) && !plan.task.readOnly;
    const editablePlan = (key: string) => {
      const plan = plans[placeOf.get(key) ?? -1];
      return canEdit(plan) ? plan : undefined;
    };
    const check = (plan: TaskPlan, values: TaskValues, type: GanttChartTaskChangeType) =>
      validateTaskChange?.(taskChange(plan, values, type)) || undefined;
    const expectValues = useAskedChange(plans, say);
    const commit = (plan: TaskPlan, values: TaskValues, type: GanttChartTaskChangeType) => {
      if (!canEdit(plan) || sameValues(plan, values)) return;
      const change = taskChange(plan, values, type), { key, task: { name } } = plan;
      const changed = (["start", "end", "progress"] as const).filter((field) => values[field] !== plan[field]);
      expectValues({
        message: text.changed(name, texts.summary(values)),
        pending: text.changeRequested(name),
        // The app may have stored something else about the task meanwhile.
        kept(list) {
          const now = list.find((item) => item.key === key);
          return !!now && changed.every((field) => now[field] === values[field]);
        },
      });
      onTasksChange?.(tasks.map((task) => (task === plan.task ? change.task : task)), change);
    };
    const { drag, begin, endsDrag } = useGanttDrag({
      view: axisView,
      find: editablePlan,
      check,
      commit,
      cancelled(key, reason) {
        const plan = plans.find((item) => item.key === key);
        if (plan) setMessage([reason, text.kept(plan.task.name)].filter(Boolean).join(" "));
      },
    });
    /* The dragged bar takes its arrows along, and they show a conflict before the release. */
    const dragged = drag ? placeOf.get(drag.key) ?? -1 : -1;
    const live = React.useMemo(() => {
      if (!drag || dragged < 0) return plans;
      const next = plans.slice();
      next[dragged] = { ...plans[dragged], ...drag.values };
      return next;
    }, [plans, drag, dragged]);
    const early = (from: readonly TaskPlan[], link: TaskLink) =>
      issueKey.includes("dateConflict") && !isDone(plans[link.to]) ? daysTooEarly(from[link.from], from[link.to], link.type) : 0;
    const tooEarly = (link: TaskLink) => early(live, link);
    const inCircle = (link: TaskLink) => issueKey !== "" && circle![link.from] >= 0 && circle![link.from] === circle![link.to];
    const isConflict = (from: readonly TaskPlan[], link: TaskLink) =>
      inCircle(link) ? issueKey.includes("dependencyCycle") : early(from, link) > 0;
    const shownLinks = React.useMemo<ShownLink[]>(() => {
      return links.flatMap((link) => {
        const fromRow = rowOf[link.from], toRow = rowOf[link.to];
        if (fromRow === toRow) return [];
        return [{
          ...link, fromRow, toRow,
          conflict: isConflict(plans, link),
          critical: critical.has(link.from) && critical.has(link.to),
        }];
      });
    }, [links, plans, rowOf, issueKey, circle, critical]);

    /* Links that are pulled from bar to bar or changed in the dialog. */
    const connecting = onDependenciesChange !== undefined && !readOnly;
    const linkSpace: LinkSpace | null = range && measured
      ? { plans, rows, range, position, density, x: (day) => (day - range.start) * dayWidth } : null;
    const [linkRequest, setLinkRequest] = React.useState<LinkRequest | null>(null);
    const linkRequests = React.useRef(0);
    const openLinks = (key: string, predecessor = "") => {
      clearTimeout(timer.current);
      setHint(null);
      linkRequests.current += 1;
      setLinkRequest({ id: linkRequests.current, key, from: predecessor });
    };
    const openLinksOf = ({ key, task }: TaskPlan) => openLinks(task.readOnly ? "" : key);
    const written = (from: readonly TaskPlan[], own: readonly TaskLink[]) => own.map((link) => `${link.type} ${from[link.from].key}`).join("\n");
    const expectLinks = useAskedChange(plans, say);
    const changeLinks = (next: ReadonlyMap<number, readonly TaskLink[]>) => {
      if (!connecting) return;
      const list = withLinks(tasks, plans, next);
      if (!list) {
        setMessage(text.linkLocked);
        return;
      }
      const wanted = new Map([...next].map(([at, own]) => [plans[at].key, written(plans, own)]));
      expectLinks({
        message: [...next].map(([at, own]) => own.length
          ? text.linksChanged(plans[at].task.name, own.map(({ from, type }) => texts.linked(labelOf(from), type)).join(", "))
          : text.linksRemoved(plans[at].task.name)).join(" "),
        pending: text.linksRequested,
        kept(now) {
          const own = new Map([...wanted.keys()].map((key) => [key, [] as TaskLink[]]));
          for (const link of taskLinks(now)) own.get(now[link.to].key)?.push(link);
          return [...wanted].every(([key, links]) => now.some((plan) => plan.key === key) && written(now, own.get(key)!) === links);
        },
      });
      onDependenciesChange?.(list, { type: "dependencies", changes: linkChanges(plans, links, next, (task) => list[tasks.indexOf(task)]) });
    };
    const jointOf = ({ at, side }: HitEnd) => {
      const x = linkSpace && at >= 0 ? barEdge(linkSpace, plans[at], rowOf[at], side) : null;
      if (x === null) return null;
      const { top, height } = position(rowOf[at]);
      return { x, y: top + height / 2 };
    };
    const pointAt = (clientX: number, clientY: number) => {
      if (!axis.current || !body.current) return null;
      const area = axis.current.getBoundingClientRect(), y = clientY - body.current.getBoundingClientRect().top;
      return { x: view().sign > 0 ? clientX - area.left : area.right - clientX, y };
    };
    /** The row at a height of the body, or the nearest one. */
    const rowAt = (y: number) => {
      let low = 0, high = rows.length - 1;
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (position(middle).top <= y) low = middle;
        else high = middle - 1;
      }
      return low;
    };
    const guard = React.useRef<{ on: readonly unknown[]; check: ReturnType<typeof linkGuard> } | null>(null);
    const { pull, line: pulledLine, begin: beginPull, endsPull } = useGanttLinkPull({
      view: axisView,
      find: (key) => (connecting ? placeOf.get(key) ?? -1 : -1),
      keyOf: (at) => plans[at].key,
      joint: jointOf,
      point: pointAt,
      hit(clientX, clientY, except) {
        const box = axisView(), at = pointAt(clientX, clientY);
        if (!box || !at || !linkSpace) return null;
        const area = box.box.getBoundingClientRect(), { sign, nameWidth: names, headHeight } = box;
        if (clientY < area.top + headHeight || clientY > area.bottom || clientX < area.left + (sign > 0 ? names : 0) || clientX > area.right - (sign < 0 ? names : 0)) return null;
        const low = rowAt(at.y);
        const { top, height } = position(low), plan = plans[rows[low]], bar = taskBar(plan, linkSpace.range);
        if (rows[low] === except || at.y > top + height || !bar || typeof bar === "string") return null;
        const half = plan.milestone ? halfHeights[density].milestone - dayWidth / 2 : 0;
        const start = linkSpace.x(bar.start) - half, end = linkSpace.x(bar.start + bar.days) + half;
        if (at.x < start - linkReach || at.x > end + linkReach) return null;
        return { at: rows[low], side: at.x < (start + end) / 2 ? "S" : "F" };
      },
      existing(old) {
        const from = placeOf.get(old.from), to = placeOf.get(old.to);
        return links.find((link) => link.to === to && link.from === from && link.type === old.type) ?? null;
      },
      check(link, moves, old) {
        const on = [plans, links, moves, old];
        if (!guard.current || on.some((value, index) => value !== guard.current!.on[index]))
          guard.current = { on, check: linkGuard(plans, old ? links.filter((other) => other !== old) : links, moves === "to" ? "from" : "to") };
        return guard.current.check(link);
      },
      commit(old, link) {
        if (!old || !sameLink(old, link)) changeLinks(movedLink(links, old, link));
      },
      cancelled(refusal) {
        setMessage([refusal && text[refusal], text.linksKept].filter(Boolean).join(" "));
      },
      tapped: (key) => openLinksOf(plans[placeOf.get(key)!]),
    });
    const beginLink = (event: React.PointerEvent<Element>, start: Pick<LinkPull, "fixed" | "moves" | "old">) => {
      clearTimeout(timer.current);
      setHovered(null);
      setHint(null);
      beginPull(event, start);
    };
    /** Names both tasks while a link is pulled, and why they cannot be linked. */
    const pullDetails = ({ fixed, moves, target, link, refusal }: LinkPull) => {
      const near = [target?.key, fixed.key].map((key) => (key === undefined ? undefined : placeOf.get(key)))
        .find((at) => at !== undefined && rowElement(rowOf[at]) !== null);
      if (near === undefined) return null;
      const end = placeOf.get(fixed.key), name = end === undefined ? "" : labelOf(end);
      return (
        <GanttDetails
          key="link"
          id={`${baseId}-details`}
          title={link ? text.linkPair(labelOf(link.from), labelOf(link.to)) : moves === "to" ? text.linkPair(name, "…") : text.linkPair("…", name)}
          lines={[link ? text.linkType(link.type) : text.linkDrop]}
          problems={refusal ? [text[refusal]] : noMessages}
          row={() => rowElement(rowOf[near])}
          view={axisView}
        />
      );
    };

    const edit = (index: number) => {
      const plan = plans[rows[index]];
      if (!canEdit(plan)) return;
      setHint(null);
      if (onTaskEdit) onTaskEdit(plan.task);
      else setEditing({ id: ++edits.current, key: plan.key });
    };

    const edited = editing ? editablePlan(editing.key) : undefined;
    const closesEditor = editing !== null && !edited, closesLinks = linkRequest !== null && !connecting;
    useClientLayoutEffect(() => {
      // What a lock or a removed task has closed must not come back later.
      if (closesEditor) setEditing(null);
      if (closesLinks) setLinkRequest(null);
    }, [closesEditor, closesLinks]);

    /* Tooltip and the arrows that stand out. */
    const [hovered, setHovered] = React.useState<string | null>(null);
    const [focused, setFocused] = React.useState<string | null>(null);
    const [hint, setHint] = React.useState<{ key: string; focus: boolean } | null>(null);
    const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const later = (action: () => void, delay: number) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(action, delay);
    };
    React.useEffect(() => () => clearTimeout(timer.current), []);
    const pulling = pull !== null;
    useClientLayoutEffect(() => {
      if (!pulling) return;
      // A bar entered between the press and the first move would show its hint after the release.
      clearTimeout(timer.current);
      setHovered(null);
      setHint(null);
    }, [pulling]);
    useEscapeLayer(hint !== null && !drag && !pull, root, () => {
      clearTimeout(timer.current);
      // Removing the tooltip under the pointer need not fire mouseleave.
      setHovered(null);
      setHint(null);
    });
    const leaveHint = () => later(() => setHint(focused ? { key: focused, focus: true } : null), leaveDelay);
    const touched = React.useRef(false);
    const trackPointer = (event: React.PointerEvent) => {
      touched.current = event.pointerType === "touch";
    };

    const order = useGanttOrder({
      enabled: !readOnly && reorderable && onTaskListChange !== undefined,
      tasks, plans, links, rows, rowOf, closed, text, view: axisView, say, onChange: onTaskListChange,
      gapRow(clientY) {
        const y = clientY - body.current!.getBoundingClientRect().top, row = rowAt(y), { top, height } = position(row);
        return y > top + height / 2 ? row + 1 : row;
      },
      reveal(row) {
        const { current: box } = scroller, y = lineTop(row), head = body.current!.offsetTop, room = 40;
        if (!box) return;
        if (y - room < box.scrollTop) box.scrollTop = y - room;
        else if (y + room > box.scrollTop + box.clientHeight - head) box.scrollTop = y + room + head - box.clientHeight;
        // Without a height of its own, the page scrolls the chart.
        rowElement(Math.min(row, rows.length - 1))?.querySelector(".idsGanttChart-name")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      },
      begin(key) {
        setActiveKey(key);
        clearTimeout(timer.current);
        setHovered(null);
        setHint(null);
      },
      focusHandle(at) {
        wantsHandle.current = plans[at].key;
        goTo(at);
      },
    });
    const { move } = order;
    /** Where the line above a row stands, or the end of the rows. */
    const lineTop = (row: number) => {
      if (row < rows.length) return position(row).top;
      const { top, height } = position(rows.length - 1);
      return top + height;
    };

    const manageAt = found >= 0 ? rows[found] : selectedRow >= 0 ? rows[selectedRow] : -1;
    const { manager, dialogs } = useGanttTasks({
      enabled: !readOnly && showToolbar && onTaskListChange !== undefined,
      tasks, plans, rowOf, target: manageAt, today: mark ?? localToday, text, validate: validateTaskChange, onChange: onTaskListChange,
      onOpen() {
        clearTimeout(timer.current);
        setHint(null);
      },
      goTo,
      focusRow: (row) => focusRow(Math.min(row, rows.length - 1)),
      onRemoved(ids) {
        if (selectedId !== null && ids.has(selectedId)) setSelectedId(null);
      },
      say,
    });

    const copied = useTaskIdCopy({
      root, text, say,
    });
    const copyId = (index: number) => {
      const at = rows[index];
      if (ids && at !== undefined) void copied.copy(plans[at].key, ids[at]);
    };
    const noticeRow = copied.notice && ids ? rowOfKey(copied.notice.key) : -1;

    const toggleRow = (index: number) => {
      const { id: taskId } = plans[rows[index]].task;
      setCollapsed(closed.has(taskId) ? collapsed.filter((other) => other !== taskId) : [...collapsed, taskId]);
    };
    const select = (index: number) => setSelectedId(index === selectedRow ? null : plans[rows[index]].task.id);
    const latest = React.useRef<RowActions>(null!);
    latest.current = {
      focus(event, key) {
        setActiveKey(key);
        if (event.target !== event.currentTarget || !focusVisible(event.currentTarget)) return;
        clearTimeout(timer.current);
        setFocused(key);
        setHint({ key, focus: true });
      },
      click(event, index) {
        if (endsDrag() || endsPull() || order.endsMove()) return;
        const { key } = plans[rows[index]];
        if (touched.current) {
          const onBar = (event.target as Element).closest(".idsGanttChart-bar, .idsGanttChart-handles");
          setHint((current) => (onBar && current?.key !== key ? { key, focus: false } : null));
          // Some touch browsers move no focus to a row that was tapped.
          if (!event.currentTarget.contains(event.currentTarget.ownerDocument.activeElement))
            event.currentTarget.focus({ preventScroll: true });
        }
        if (selecting) select(index);
      },
      keyDown(event, index) {
        const { key } = event;
        // With another keyboard layout the key has the letter of its language.
        if (ids && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && !event.defaultPrevented &&
          (key.toLowerCase() === "c" || (key > "\u007f" && event.code === "KeyC"))) {
          const { target, currentTarget } = event, selection = currentTarget.ownerDocument.defaultView?.getSelection();
          // Text that was marked is copied as usual.
          if ((target !== currentTarget && !(target as Element).closest(".idsGanttChart-taskId")) || (selection && !selection.isCollapsed)) return;
          event.preventDefault();
          if (!event.repeat) copyId(index);
          return;
        }
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
        // Enter and Space press the buttons inside a row.
        const own = event.target === event.currentTarget, open = isSummary(plans[rows[index]]) ? !closed.has(plans[rows[index]].task.id) : undefined;
        if (key === "ArrowDown") focusRow(Math.min(index + 1, rows.length - 1));
        else if (key === "ArrowUp") focusRow(Math.max(index - 1, 0));
        else if (key === "Home") focusRow(0);
        else if (key === "End") focusRow(rows.length - 1);
        else if (key === "ArrowLeft" || key === "ArrowRight") {
          const { visible, sign } = view(), forward = key === (sign > 0 ? "ArrowRight" : "ArrowLeft");
          if (open === !forward) toggleRow(index);
          else scrollBy((forward ? 1 : -1) * (visible / 2));
        } else if (key === "F2" && canEdit(plans[rows[index]])) edit(index);
        else if (manager?.keyDown(key, rows[index])) setHint(null);
        else if (own && selecting && (key === "Enter" || key === " ")) {
          if (!event.repeat) select(index);
        } else return;
        event.preventDefault();
      },
      toggle(index) {
        toggleRow(index);
        focusRow(index);
      },
      edit,
      copyId,
      hover(key) {
        // Chromium can omit pointerout between a bar and a sticky cell. Track mouse
        // enter/leave as a pair and ignore the compatibility events following a tap.
        if (touched.current || drag || pull || move) return;
        setHovered(key);
        if (key) later(() => setHint({ key, focus: false }), hoverDelay);
        else leaveHint();
      },
      press(event, index, part) {
        // A finger on a bar scrolls the chart until its row was tapped once.
        if (event.pointerType === "touch" && keys[index] !== activeKey) return;
        clearTimeout(timer.current);
        setHovered(null);
        setHint(null);
        begin(event, keys[index], part);
      },
      link(event, index, side) {
        if (event.pointerType === "touch" && keys[index] !== activeKey) return;
        beginLink(event, { fixed: { key: keys[index], side }, moves: "to", old: null });
      },
      openLinks(index) {
        if (endsPull()) return;
        openLinksOf(plans[rows[index]]);
      },
      ...order.actions,
      endsMove: order.endsMove,
    };
    const actions = React.useMemo<RowActions>(() => ({
      focus: (...args) => latest.current.focus(...args),
      click: (...args) => latest.current.click(...args),
      keyDown: (...args) => latest.current.keyDown(...args),
      toggle: (...args) => latest.current.toggle(...args),
      edit: (...args) => latest.current.edit(...args),
      copyId: (...args) => latest.current.copyId(...args),
      hover: (...args) => latest.current.hover(...args),
      press: (...args) => latest.current.press(...args),
      link: (...args) => latest.current.link(...args),
      openLinks: (...args) => latest.current.openLinks(...args),
      grab: (...args) => latest.current.grab(...args),
      pressHandle: (...args) => latest.current.pressHandle(...args),
      openMenu: (...args) => latest.current.openMenu(...args),
      command: (...args) => latest.current.command(...args),
      endsMove: () => latest.current.endsMove(),
    }), []);

    const strongKey = drag?.key ?? hovered ?? focused;
    const strongRow = strongKey === null ? selectedRow : rowOfKey(strongKey);
    // A pulled link has a tooltip of its own. The focus or a late hover may still set a hint meanwhile.
    const hintRow = drag ? rowOfKey(drag.key) : tooltip && hint && !pull && !move ? rowOfKey(hint.key) : -1;
    const details = () => {
      const at = rows[hintRow], plan = plans[at];
      const props = {
        id: `${baseId}-details`, title: labelOf(at), row: () => rowElement(hintRow), view: axisView,
      };
      if (drag) {
        const { part, values } = drag, brief = layout.viewWidth > 0 && layout.viewWidth <= briefWidth;
        const change = texts.change(plan, values, part, brief);
        // A moved period already stands in the change.
        const facts = [change?.label && texts.period(values), !plan.milestone && texts.workdays(values)].filter(Boolean).join(", ");
        const lines = !change ? [text.progress(values.progress!)] : brief || !facts ? noMessages : [facts];
        // Conflicts of the new dates, on this task and on those that wait for it.
        const early = part === "progress" ? [] : links.filter((link) => (link.from === at || link.to === at) && tooEarly(link) > 0);
        const conflicts = early.slice(0, 3).map((link) => {
          const say = link.type === "FS" ? text.dateConflict : text.linkConflict;
          const message = say(texts.linked(plans[link.from].task.name, link.type), tooEarly(link));
          return link.to === at ? message : `${plans[link.to].task.name}: ${message}`;
        });
        return (
          <GanttDetails
            key="drag"
            {...props}
            title={brief ? undefined : labelOf(at)}
            change={change}
            lines={lines}
            problems={[...(drag.reason ? [drag.reason] : noMessages), ...conflicts]}
            // A finger would cover it there.
            below={part === "move" && !touched.current}
            side={part === "start" || part === "end" ? part : undefined}
            inset={(unit === "day" && !brief ? dayWidth : 0) + 4}
          />
        );
      }
      const period = plan.issue ? text[plan.issue] : texts.period(plan);
      const lines = [
        [plan.milestone && text.milestone, isSummary(plan) && text.childTasks(plan.children.length), texts.status(plan), critical.has(at) && text.critical].filter(Boolean).join(", "),
        [period, !plan.milestone && texts.workdays(plan)].filter(Boolean).join(", "),
        texts.holidays(plan),
        plan.progress !== null && text.progress(plan.progress),
        plan.task.assignee && text.assignee(plan.task.assignee),
        showBaseline && plan.baseline && [text.baseline(texts.period(plan.baseline)!), texts.shift(plan)].filter(Boolean).join(", "),
        names(at) && text.predecessors(names(at)),
        successors(at) && text.successors(successors(at)),
      ].filter((line): line is string => !!line);
      return (
        <GanttDetails
          key={plan.key}
          {...props}
          lines={lines}
          problems={problems.messages(at)}
          onMouseEnter={() => {
            clearTimeout(timer.current);
            setHovered(plan.key);
          }}
          onMouseLeave={() => {
            setHovered(null);
            leaveHint();
          }}
        />
      );
    };

    const guides = drag && range && measured && hintRow >= 0
      ? { days: guideDays(drag, plans[rows[hintRow]].milestone, range), range, unit } : null;

    const parents = React.useMemo(() => plans.filter(isSummary).map(({ task }) => task.id), [plans]);
    const allClosed = parents.length > 0 && parents.every((taskId) => closed.has(taskId));
    const nextIssue = () => {
      const current = found >= 0 ? rows[found] : -1;
      goTo(problems.rows.find((at) => at > current) ?? problems.rows[0]);
    };
    const resizable = onNameWidthChange !== undefined || defaultNameWidth !== undefined;
    /** Without a width of the app the style sheet decides, so its column is measured for a moment. */
    const initialWidth = () => {
      if (defaultNameWidth !== undefined) return defaultNameWidth;
      const { style } = root.current!, own = style.getPropertyValue(nameWidthVariable);
      style.removeProperty(nameWidthVariable);
      const width = nameColumnWidth(axis.current!);
      style.setProperty(nameWidthVariable, own);
      return width;
    };

    const visit = focusWithin({ onFocus, onBlur });
    const width = `calc(var(--_ids-gantt-chart-pane-width) + ${days * dayWidths[scale]}px)`;
    const ownWidth = nameWidth !== undefined && Number.isFinite(nameWidth)
      ? { [nameWidthVariable]: `min(${Math.max(96, nameWidth)}px, 70cqi)` } as React.CSSProperties : undefined;
    const isEmpty = !plans.length;
    return (
      <div
        {...dataAttributes(rest)}
        ref={root}
        id={id}
        className={chartClasses({ className })}
        style={columns.style ? { ...ownWidth, ...columns.style } : ownWidth}
        data-id-column={columns.idColumn || undefined}
        data-columns={!!columns.shown || undefined}
        data-density={compact ? "compact" : undefined}
        data-tree={tree || undefined}
        data-reorderable={order.undoButton !== null || undefined}
        // Receives the focus when the last focused task is gone.
        tabIndex={-1}
        onPointerOverCapture={trackPointer}
        onPointerDownCapture={trackPointer}
        onFocus={(event) => {
          inside.current = true;
          pending.current = null;
          visit.onFocus?.(event);
        }}
        onBlur={(event) => {
          inside.current = event.currentTarget.contains(event.relatedTarget);
          setFocused(null);
          // The next row shows its own.
          setHint((current) => (current?.focus || !inside.current ? null : current));
          visit.onBlur?.(event);
        }}
      >
        {isEmpty ? (
          <div className="idsGanttChart-empty" role="group" aria-label={label}>
            {emptyMessage ?? text.empty}
            {manager?.first}
          </div>
        ) : (
          <>
            {showToolbar && (
              <div className="idsGanttChart-toolbar">
                <Segmented
                  size="sm"
                  label={text.scale}
                  options={scales.map((value) => ({ value, label: text[value] }))}
                  value={scale}
                  onValueChange={(value) => setScale(value as GanttChartScale)}
                />
                {manager?.tools}
                <div className="idsGanttChart-tools">
                  {order.undoButton}
                  {problems.rows.length > 0 && (
                    <Button size="sm" variant="outline" color="secondary" onClick={nextIssue}>
                      <WarningFillIcon className="idsGanttChart-issueIcon" />
                      {text.issues(problems.rows.length)}
                    </Button>
                  )}
                  {tree && (
                    <Button size="sm" variant="outline" color="secondary" onClick={() => setCollapsed(allClosed ? [] : parents)}>
                      {allClosed ? text.expandAll : text.collapseAll}
                    </Button>
                  )}
                  {connecting && (
                    <Button
                      size="sm"
                      variant="outline"
                      color="secondary"
                      disabled={plans.length < 2}
                      onClick={() => openLinks(manageAt >= 0 && !plans[manageAt].task.readOnly ? plans[manageAt].key : "")}
                    >
                      <LinkIcon />
                      {text.linkTasks}
                    </Button>
                  )}
                  {shownToday !== null && scale !== "fit" && (
                    <Button size="sm" variant="outline" color="secondary" onClick={() => showDay(shownToday)}>{text.today}</Button>
                  )}
                  {columns.adjustable && <GanttColumnSettings state={columns} text={text} />}
                  {exportable && (
                    <GanttExport
                      label={label}
                      formats={exportFormats}
                      fileName={exportFileName}
                      source={() => ({
                        label, locale, plans, links, rows, shownLinks, range, scale, today: shownToday, calendar, shadeWeeks: calendarProp !== undefined,
                        showWeekdays, showBaseline, compact, nameWidth: layout.nameWidth, critical, issues: problems.all(), text, texts, formats,
                      })}
                    />
                  )}
                </div>
              </div>
            )}
            {columns.probe}
            <div
              ref={scroller}
              className="idsGanttChart-scroll"
              data-dragging={drag !== null || undefined}
              data-moving={move !== null || undefined}
              style={{ maxHeight: maxHeight ?? (virtualized ? defaultVirtualHeight : undefined) }}
              onScroll={() => {
                onScroll();
                copied.hide();
              }}
            >
              <div className="idsGanttChart-canvas" style={{ minWidth: width }} data-resizable={resizable || undefined}>
                {resizable && (
                  <GanttNameHandle
                    label={text.resizeNames}
                    controls={`${baseId}-grid`}
                    width={layout.nameWidth}
                    taken={layout.paneWidth - layout.nameWidth}
                    viewWidth={layout.viewWidth}
                    height={layout.viewHeight}
                    onChange={setNameWidth}
                    initial={initialWidth}
                  />
                )}
                <div
                  id={`${baseId}-grid`}
                  role={tree ? "treegrid" : "grid"}
                  aria-readonly={readOnly || undefined}
                  aria-label={label}
                  aria-rowcount={windowed.enabled ? rows.length + 1 : undefined}
                  className="idsGanttChart-grid"
                >
                  <div role="rowgroup" className="idsGanttChart-head">
                    <div role="row" aria-rowindex={windowed.enabled ? 1 : undefined} className="idsGanttChart-headRow">
                      {columns.idColumn && <div role="columnheader" className="idsGanttChart-idHead">{text.taskId}</div>}
                      <div role="columnheader" className="idsGanttChart-corner">{text.task}</div>
                      {columns.shown && <GanttColumnHeads columns={columns.shown} text={text} />}
                      <GanttAxis ref={axis} range={range} unit={unit} dayWidth={dayWidth} today={shownToday} calendar={calendar} text={text} formats={formats} showWeekdays={showWeekdays} />
                    </div>
                    {guides && <GanttAxisGuides {...guides} dayWidth={dayWidth} texts={texts} formats={formats} showWeekdays={showWeekdays} />}
                  </div>
                  <div role="rowgroup" className="idsGanttChart-body" ref={body}>
                    <GanttBackdrop range={range} unit={unit} today={shownToday} calendar={calendar} shadeWeeks={calendarProp !== undefined} />
                    {guides && <GanttGuides {...guides} position={position(hintRow)} milestone={plans[rows[hintRow]].milestone} />}
                    {windowed.rows.map(({ index, space }) => {
                      const at = rows[index], plan = plans[at];
                      if (!plan) return null;
                      return (
                        <React.Fragment key={plan.key}>
                          {space > 0 && <div aria-hidden="true" style={{ height: space }} />}
                          <GanttRow
                            plan={plan}
                            index={index}
                            range={range}
                            texts={texts}
                            columns={columns.shown}
                            taskId={ids?.[at]}
                            idColumn={columns.idColumn}
                            names={names(at)}
                            issues={problems.messages(at)}
                            critical={critical.has(at)}
                            showBaseline={showBaseline}
                            tree={tree}
                            open={isSummary(plan) ? !closed.has(plan.task.id) : undefined}
                            selecting={selecting}
                            chosen={index === selectedRow}
                            stop={index === stop}
                            current={index === found}
                            editable={canEdit(plan)}
                            shortcuts={manager?.shortcuts(plan)}
                            target={manager !== null && at === manageAt}
                            movable={order.undoButton ? !plan.task.readOnly : undefined}
                            menu={order.menuOf(plan.key)}
                            moving={!move ? undefined : order.moves(index) ? "along" : at === move.place.parent ? "parent" : undefined}
                            dayWidth={editable ? Math.round(dayWidth * 10) / 10 : 0}
                            preview={drag?.key === plan.key ? drag : undefined}
                            linkable={connecting}
                            ariaRowIndex={windowed.enabled ? index + 2 : undefined}
                            rowClass={classNames.row}
                            nameClass={classNames.name}
                            barClass={classNames.bar}
                            actions={actions}
                            measure={windowed.measure}
                          />
                        </React.Fragment>
                      );
                    })}
                    {move && order.line(lineTop(move.place.line))}
                    {windowed.space > 0 && <div aria-hidden="true" style={{ height: windowed.space }} />}
                    {range && measured && (
                      <GanttLinks
                        links={shownLinks}
                        plans={plans}
                        live={live}
                        dragged={dragged}
                        conflicts={(link) => isConflict(live, link)}
                        shown={rows}
                        range={range}
                        width={layout.width}
                        position={position}
                        sizes={windowed.sizes ?? layout.rows}
                        visible={windowed.visible}
                        span={span}
                        density={density}
                        active={strongRow}
                        hidden={pull?.old ? { from: placeOf.get(pull.old.from)!, to: placeOf.get(pull.old.to)!, type: pull.old.type } : null}
                        canChange={connecting ? (link) => !plans[link.to].task.readOnly : undefined}
                        onOpen={(link) => {
                          if (!endsPull()) openLinks(plans[link.to].key, plans[link.from].key);
                        }}
                        onPull={(event, link, moves) => {
                          const { from, to, type } = link, stays = moves === "to" ? from : to;
                          beginLink(event, {
                            fixed: { key: plans[stays].key, side: type[moves === "to" ? 0 : 1] as BarSide },
                            moves, old: { from: plans[from].key, to: plans[to].key, type },
                          });
                        }}
                      />
                    )}
                    {pull && linkSpace && (
                      <GanttPulledLink
                        line={pulledLine}
                        from={jointOf({ at: placeOf.get(pull.fixed.key)!, side: pull.fixed.side })}
                        to={pull.target && jointOf({ at: placeOf.get(pull.target.key)!, side: pull.target.side })}
                        refused={pull.refusal !== null}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
            {hintRow >= 0 && details()}
            {pull && !drag && pullDetails(pull)}
            {copied.notice && noticeRow >= 0 && <GanttCopyNotice notice={copied.notice} row={() => rowElement(noticeRow)} />}
            {onDependenciesChange && (
              <GanttLinkEditor
                request={connecting ? linkRequest : null}
                plans={plans}
                links={links}
                ids={ids}
                text={text}
                texts={texts}
                onSave={(next) => {
                  setLinkRequest(null);
                  changeLinks(next);
                }}
                onClose={() => setLinkRequest(null)}
              />
            )}
            {editableProp && !onTaskEdit && (
              <GanttEditor
                request={editing && edited ? { id: editing.id, plan: edited } : null}
                text={text}
                check={(plan, values) => (sameValues(plan, values) ? undefined : check(plan, values, "edit"))}
                onSave={(plan, values) => {
                  setEditing(null);
                  commit(plan, values, "edit");
                }}
                onClose={() => setEditing(null)}
              />
            )}
          </>
        )}
        {/* Stays while the last task goes and the first one comes. */}
        {(editableProp || onTaskListChange || onDependenciesChange || ids) && <div role="status" className="idsGanttChart-visuallyHidden">{message}</div>}
        {dialogs}
      </div>
    );
  }
);
