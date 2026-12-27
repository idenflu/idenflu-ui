import * as React from "react";
import { cva } from "class-variance-authority";
import { useEscapeLayer } from "../../shared/escape-layer";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { WarningFillIcon } from "../../icons";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { Segmented } from "../segmented/Segmented";
import { GanttAxis, GanttBackdrop } from "./GanttAxis";
import { GanttDetails } from "./GanttDetails";
import { GanttEditor } from "./GanttEditor";
import { GanttLinks, type ShownLink } from "./GanttLinks";
import { GanttNameHandle } from "./GanttNameHandle";
import { GanttRow, type RowActions } from "./GanttRow";
import { workCalendar } from "./gantt-calendar";
import { sameValues, taskChange } from "./gantt-changes";
import { criticalRows } from "./gantt-critical-path";
import { dateFormats, localDay, parseDay } from "./gantt-dates";
import { dependencyCircles } from "./gantt-graph";
import { daysTooEarly, findIssues, issueTypes, type PlanIssue } from "./gantt-issues";
import { chartRange, dayWidths, isDone, isSummary, openRows, planTasks, taskBar, taskLinks, tickUnit, type TaskLink, type TaskPlan, type TaskValues } from "./gantt-model";
import { sameYear, taskText } from "./gantt-text";
import type { GanttChartProps, GanttChartScale, GanttChartTaskChangeType } from "./gantt-types";
import { useGanttDrag } from "./use-gantt-drag";
import { defaultVirtualHeight, useGanttRows } from "./use-gantt-rows";
import { nameColumnWidth, useGanttView } from "./use-gantt-view";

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
      showBaseline = true,
      showCriticalPath = false,
      showIssues = false,
      collapsed: collapsedProp,
      defaultCollapsed = noTasks,
      onCollapsedChange,
      nameWidth: nameWidthProp,
      defaultNameWidth,
      onNameWidthChange,
      editable = false,
      onTasksChange,
      validateTaskChange,
      onTaskEdit,
      selectionMode = "none",
      selectedTaskId,
      defaultSelectedTaskId = null,
      onSelectedTaskIdChange,
      virtualized = false,
      maxHeight,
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
    const { locale, messages: { ganttChart: text } } = useLocale();
    const baseId = React.useId();
    const [scale, setScale] = useValue<GanttChartScale>(controlledScale, defaultScale, onScaleChange);
    const [selectedId, setSelectedId] = useValue<string | null>(selectedTaskId, defaultSelectedTaskId, onSelectedTaskIdChange);
    const [collapsed, setCollapsed] = useValue<readonly string[]>(collapsedProp, defaultCollapsed, (ids) => onCollapsedChange?.([...ids]));
    const [nameWidth, setNameWidth] = useValue<number | undefined>(nameWidthProp, defaultNameWidth, (width) => onNameWidthChange?.(width!));
    const [activeKey, setActiveKey] = React.useState<string | null>(null);
    const [editing, setEditing] = React.useState<string | null>(null);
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
    const issueKey = showIssues === true ? issueTypes.join() : showIssues ? showIssues.join() : "";
    const issues = React.useMemo(
      () => (issueKey ? findIssues(plans, links, calendar, mark, issueKey.split(",") as typeof issueTypes[number][]) : []),
      [plans, links, calendar, mark, issueKey]);
    const critical = React.useMemo(() => {
      const rows = showCriticalPath ? criticalRows(plans, links, calendar).critical : new Set<number>();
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
    const computed = chartRange(plans, scale, mark ?? localToday, from, to, {
      room: editable && (scale === "day" || scale === "week") ? editRoom : 0, baseline: showBaseline,
    });
    // Memoized rows compare the range by identity.
    const range = React.useMemo(() => computed, [computed?.start, computed?.end]);
    const days = range ? range.end - range.start + 1 : 1;
    const shownToday = range !== null && mark !== null && mark >= range.start && mark <= range.end ? mark : null;
    const shortDates = React.useMemo(
      () => sameYear([from, to, ...plans.flatMap(({ start, end, baseline }) => [start, end, baseline?.start ?? null, baseline?.end ?? null])]),
      [from, to, plans]);
    const texts = React.useMemo(() => taskText(text, formats, calendar, shortDates), [text, formats, calendar, shortDates]);

    const { names, successors } = React.useMemo(() => {
      const before = new Map<number, string[]>(), after = new Map<number, string[]>();
      const add = (map: Map<number, string[]>, at: number, name: string) => {
        if (!map.has(at)) map.set(at, []);
        map.get(at)!.push(name);
      };
      for (const link of links) {
        add(before, link.to, plans[link.from].task.name);
        add(after, link.from, plans[link.to].task.name);
      }
      const joined = (map: Map<number, string[]>) => new Map([...map].map(([at, list]) => [at, list.join(", ")]));
      return { names: joined(before), successors: joined(after) };
    }, [plans, links]);
    const problems = React.useMemo(() => {
      const own = new Map<number, PlanIssue[]>(), inside = new Map<number, number>();
      for (const issue of issues) own.set(issue.row, [...(own.get(issue.row) ?? []), issue]);
      for (const at of own.keys()) {
        const row = rows[rowOf[at]];
        if (row !== at) inside.set(row, (inside.get(row) ?? 0) + 1);
      }
      const found = new Map<number, readonly string[]>([...own].map(([at, list]) => {
        // Work that starts before its predecessor ends overlaps it, so the row says it once.
        const early = list.find(({ type }) => type === "dateConflict")?.related ?? [];
        return [at, list.flatMap((issue) => {
          const related = issue.type === "assigneeOverlap" ? issue.related.filter((other) => !early.includes(other)) : issue.related;
          return related.length ? [texts.issue({ ...issue, related }, plans)] : [];
        })];
      }));
      for (const [at, count] of inside) found.set(at, [...(found.get(at) ?? []), text.childIssues(count)]);
      return { messages: found, rows: [...own.keys()].sort((a, b) => a - b) };
    }, [issues, plans, rows, rowOf, texts, text]);
    const selecting = selectionMode === "single";
    const found = keys.indexOf(activeKey ?? "");
    const selectedRow = selecting && selectedId !== null ? rows.findIndex((at) => plans[at].task.id === selectedId) : -1;
    const stop = found >= 0 ? found : Math.max(0, selectedRow);

    /* Sizes and scrolling. */
    const ready = localToday !== null && plans.length > 0;
    const { layout, view, scrollBy, showDay, onScroll } = useGanttView({
      ready, range, scale, today: shownToday, virtual: !!virtualized, refs: { scroller, axis, body },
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
      return { box, unit: width / days, sign, nameWidth: nameColumnWidth(axis.current), headHeight: body.current.offsetTop };
    };

    /* Focus. */
    const pending = React.useRef<string | null>(null);
    const focusRow = (index: number) => {
      const row = rowElement(index);
      if (!row) {
        // A virtual chart draws the row first. The effect below returns here.
        pending.current = keys[index] ?? null;
        setActiveKey(pending.current);
        return;
      }
      row.focus({ preventScroll: true });
      // The name never leaves sideways, so only the rows scroll here.
      (row.firstElementChild as HTMLElement).scrollIntoView?.({ block: "nearest", inline: "nearest" });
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
        const at = plans.findIndex((plan) => plan.key === key);
        if (at >= 0) focusRow(rowOf[at]);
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

    /* Changes. */
    const canEdit = (plan: TaskPlan | undefined) => editable && !!plan && !isSummary(plan) && !plan.task.readOnly;
    const editablePlan = (key: string) => {
      const plan = plans.find((item) => item.key === key);
      return canEdit(plan) ? plan : undefined;
    };
    const check = (plan: TaskPlan, values: TaskValues, type: GanttChartTaskChangeType) =>
      validateTaskChange?.(taskChange(plan, values, type)) || undefined;
    // The app may refuse a change, so its result is read from the tasks it kept.
    const [result, setResult] = React.useState<{ key: string; values: TaskValues } | null>(null);
    const commit = (plan: TaskPlan, values: TaskValues, type: GanttChartTaskChangeType) => {
      if (sameValues(plan, values)) return;
      const change = taskChange(plan, values, type);
      setResult({ key: plan.key, values });
      onTasksChange?.(tasks.map((task) => (task === plan.task ? change.task : task)), change);
    };
    useClientLayoutEffect(() => {
      const plan = result && plans.find(({ key }) => key === result.key);
      if (!plan) return;
      setMessage(sameValues(plan, result.values) ? text.changed(plan.task.name, texts.summary(plan)) : text.kept(plan.task.name));
    }, [result]);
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
    const live = React.useMemo(
      () => (drag ? plans.map((plan) => (plan.key === drag.key ? { ...plan, ...drag.values } : plan)) : plans), [plans, drag]);
    const tooEarly = (link: TaskLink) =>
      issueKey.includes("dateConflict") && !isDone(plans[link.to]) ? daysTooEarly(live[link.from], live[link.to]) : 0;
    const shownLinks = React.useMemo<ShownLink[]>(() => {
      const circle = issueKey ? dependencyCircles(plans, links) : [];
      return links.flatMap((link) => {
        const fromRow = rowOf[link.from], toRow = rowOf[link.to];
        if (fromRow === toRow) return [];
        const round = issueKey !== "" && circle[link.from] >= 0 && circle[link.from] === circle[link.to];
        return [{
          ...link, fromRow, toRow,
          conflict: round ? issueKey.includes("dependencyCycle") : tooEarly(link) > 0,
          critical: critical.has(link.from) && critical.has(link.to),
        }];
      });
    }, [links, plans, live, rowOf, issueKey, critical]);

    const edit = (index: number) => {
      const plan = plans[rows[index]];
      if (!canEdit(plan)) return;
      setHint(null);
      if (onTaskEdit) onTaskEdit(plan.task);
      else setEditing(plan.key);
    };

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
    useEscapeLayer(hint !== null && !drag, root, () => {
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
        if (endsDrag()) return;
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
      hover(key) {
        // Chromium can omit pointerout between a bar and a sticky cell. Track mouse
        // enter/leave as a pair and ignore the compatibility events following a tap.
        if (touched.current || drag) return;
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
    };
    const actions = React.useMemo<RowActions>(() => ({
      focus: (...args) => latest.current.focus(...args),
      click: (...args) => latest.current.click(...args),
      keyDown: (...args) => latest.current.keyDown(...args),
      toggle: (...args) => latest.current.toggle(...args),
      edit: (...args) => latest.current.edit(...args),
      hover: (...args) => latest.current.hover(...args),
      press: (...args) => latest.current.press(...args),
    }), []);

    const strongKey = drag?.key ?? hovered ?? focused;
    const strongRow = strongKey === null ? selectedRow : keys.indexOf(strongKey);
    const hintRow = drag ? keys.indexOf(drag.key) : tooltip && hint ? keys.indexOf(hint.key) : -1;
    const details = () => {
      const at = rows[hintRow], plan = plans[at];
      const props = {
        id: `${baseId}-details`, title: plan.task.name, row: () => rowElement(hintRow), view: axisView,
      };
      if (drag) {
        const value = drag.part === "progress" ? text.progress(drag.values.progress!) : [texts.period(drag.values), texts.workdays(drag.values)].filter(Boolean).join(", ");
        // Conflicts of the new dates, on this task and on those that wait for it.
        const early = drag.part === "progress" ? [] : links.filter((link) => (link.from === at || link.to === at) && tooEarly(link) > 0);
        const conflicts = early.slice(0, 3).map((link) => {
          const message = text.dateConflict(plans[link.from].task.name, tooEarly(link));
          return link.to === at ? message : `${plans[link.to].task.name}: ${message}`;
        });
        return <GanttDetails key="drag" {...props} lines={[value]} problems={[...(drag.reason ? [drag.reason] : noMessages), ...conflicts]} />;
      }
      const period = plan.issue ? text[plan.issue] : texts.period(plan);
      const lines = [
        [plan.milestone && text.milestone, isSummary(plan) && text.childTasks(plan.children.length), texts.status(plan), critical.has(at) && text.critical].filter(Boolean).join(", "),
        [period, !plan.milestone && texts.workdays(plan)].filter(Boolean).join(", "),
        texts.holidays(plan),
        plan.progress !== null && text.progress(plan.progress),
        plan.task.assignee && text.assignee(plan.task.assignee),
        showBaseline && plan.baseline && [text.baseline(texts.period(plan.baseline)!), texts.shift(plan)].filter(Boolean).join(", "),
        names.has(at) && text.predecessors(names.get(at)!),
        successors.has(at) && text.successors(successors.get(at)!),
      ].filter((line): line is string => !!line);
      return (
        <GanttDetails
          key={plan.key}
          {...props}
          lines={lines}
          problems={problems.messages.get(at) ?? noMessages}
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
    const width = `calc(var(${nameWidthVariable}) + ${days * dayWidths[scale]}px)`;
    const ownWidth = nameWidth !== undefined && Number.isFinite(nameWidth)
      ? { [nameWidthVariable]: `min(${Math.max(96, nameWidth)}px, 70cqi)` } as React.CSSProperties : undefined;
    const isEmpty = !plans.length;
    return (
      <div
        {...dataAttributes(rest)}
        ref={root}
        id={id}
        className={chartClasses({ className })}
        style={ownWidth}
        data-density={compact ? "compact" : undefined}
        data-tree={tree || undefined}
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
          <div className="idsGanttChart-empty" role="group" aria-label={label}>{emptyMessage ?? text.empty}</div>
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
                <div className="idsGanttChart-tools">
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
                  {shownToday !== null && scale !== "fit" && (
                    <Button size="sm" variant="outline" color="secondary" onClick={() => showDay(shownToday)}>{text.today}</Button>
                  )}
                </div>
              </div>
            )}
            <div
              ref={scroller}
              className="idsGanttChart-scroll"
              style={{ maxHeight: maxHeight ?? (virtualized ? defaultVirtualHeight : undefined) }}
              onScroll={onScroll}
            >
              <div className="idsGanttChart-canvas" style={{ minWidth: width }} data-resizable={resizable || undefined}>
                {resizable && (
                  <GanttNameHandle
                    label={text.resizeNames}
                    controls={`${baseId}-grid`}
                    width={layout.nameWidth}
                    viewWidth={layout.viewWidth}
                    height={layout.viewHeight}
                    onChange={setNameWidth}
                    initial={initialWidth}
                  />
                )}
                <div
                  id={`${baseId}-grid`}
                  role={tree ? "treegrid" : "grid"}
                  aria-label={label}
                  aria-rowcount={windowed.enabled ? rows.length + 1 : undefined}
                  className="idsGanttChart-grid"
                >
                  <div role="rowgroup" className="idsGanttChart-head">
                    <div role="row" aria-rowindex={windowed.enabled ? 1 : undefined} className="idsGanttChart-headRow">
                      <div role="columnheader" className="idsGanttChart-corner">{text.task}</div>
                      <GanttAxis ref={axis} range={range} unit={unit} dayWidth={dayWidth} today={shownToday} calendar={calendar} text={text} formats={formats} showWeekdays={showWeekdays} />
                    </div>
                  </div>
                  <div role="rowgroup" className="idsGanttChart-body" ref={body}>
                    <GanttBackdrop range={range} unit={unit} today={shownToday} calendar={calendar} shadeWeeks={calendarProp !== undefined} />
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
                            names={names.get(at) ?? ""}
                            issues={problems.messages.get(at) ?? noMessages}
                            critical={critical.has(at)}
                            showBaseline={showBaseline}
                            tree={tree}
                            open={isSummary(plan) ? !closed.has(plan.task.id) : undefined}
                            selecting={selecting}
                            chosen={index === selectedRow}
                            stop={index === stop}
                            current={index === found}
                            editable={canEdit(plan)}
                            dayWidth={editable ? Math.round(dayWidth * 10) / 10 : 0}
                            preview={drag?.key === plan.key ? drag.values : undefined}
                            blocked={drag?.key === plan.key && !!drag.reason}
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
                    {windowed.space > 0 && <div aria-hidden="true" style={{ height: windowed.space }} />}
                    {range && measured && (
                      <GanttLinks
                        links={shownLinks}
                        plans={live}
                        shown={rows}
                        range={range}
                        width={layout.width}
                        position={position}
                        visible={windowed.visible}
                        density={density}
                        active={strongRow}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
            {hintRow >= 0 && details()}
            {editable && (
              <>
                <div role="status" className="idsGanttChart-visuallyHidden">{message}</div>
                {!onTaskEdit && (
                  <GanttEditor
                    plan={(editing && editablePlan(editing)) || null}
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
          </>
        )}
      </div>
    );
  }
);
