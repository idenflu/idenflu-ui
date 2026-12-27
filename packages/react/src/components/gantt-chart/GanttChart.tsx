import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { Segmented } from "../segmented/Segmented";
import {
  chartRange,
  dayDate,
  dayParts,
  dayWidths,
  linkPath,
  localDay,
  monthParts,
  parseDay,
  planTasks,
  taskBar,
  taskLinks,
  weekday,
  weekParts,
  type TaskPlan,
} from "./gantt-model";

/** 시간 축의 배율입니다. */
export type GanttChartScale = "day" | "week";

/** GanttChart에 한 행으로 표시하는 작업입니다. */
export interface GanttChartTask {
  /** 작업의 고유 ID입니다. 데이터를 갱신해도 같아야 합니다. */
  id: string;
  /** 작업 이름입니다. 길면 줄을 바꿔 모두 표시합니다. */
  name: string;
  /**
   * 시작일입니다. YYYY-MM-DD로 적습니다. 정하지 않았으면 생략합니다.
   * @defaultValue undefined
   */
  start?: string | null;
  /**
   * 종료일입니다. YYYY-MM-DD로 적으며 이 날까지 기간에 포함합니다. 정하지 않았으면 생략합니다.
   * @defaultValue undefined
   */
  end?: string | null;
  /**
   * 진행률(%)입니다. 0보다 작거나 100보다 크면 가장 가까운 값으로 맞춥니다.
   * @defaultValue undefined
   */
  progress?: number | null;
  /**
   * 먼저 끝나야 하는 작업의 ID 목록입니다. 목록에 없는 ID와 자기 자신은 무시합니다.
   * @defaultValue undefined
   */
  dependsOn?: readonly string[];
  /**
   * 담당자나 상태처럼 이름 아래에 표시할 짧은 설명입니다.
   * @defaultValue undefined
   */
  description?: string;
}

/** GanttChart 내부 요소에 추가할 클래스입니다. */
export interface GanttChartClassNames {
  /** 작업 한 건의 행입니다. */
  row?: string;
  /** 이름과 기간을 표시하고 가로로 스크롤해도 남는 셀입니다. */
  name?: string;
  /** 기간을 나타내는 막대입니다. */
  bar?: string;
}

export interface GanttChartProps extends FocusWithinProps {
  /** 차트의 접근 가능한 이름입니다. */
  label: string;
  /** 표시할 순서대로 정렬한 작업입니다. */
  tasks: readonly GanttChartTask[];
  /**
   * 앱이 관리하는 시간 축의 배율입니다.
   * @defaultValue undefined
   */
  scale?: GanttChartScale;
  /**
   * scale을 생략했을 때 처음 적용할 배율입니다.
   * @defaultValue 'day'
   */
  defaultScale?: GanttChartScale;
  /**
   * 사용자가 배율을 바꾸면 새 배율을 전달합니다.
   * @defaultValue undefined
   */
  onScaleChange?: (scale: GanttChartScale) => void;
  /**
   * 배율 전환과 오늘로 이동하는 버튼을 차트 위에 표시합니다.
   * @defaultValue true
   */
  showToolbar?: boolean;
  /**
   * 표시할 기간의 첫날입니다. YYYY-MM-DD로 적습니다. 생략하거나 형식이 잘못되면 가장 이른 작업이 있는
   * 주부터 표시합니다.
   * @defaultValue undefined
   */
  rangeStart?: string;
  /**
   * 표시할 기간의 마지막 날입니다. YYYY-MM-DD로 적습니다. 생략하거나 형식이 잘못되면 가장 늦은 작업이
   * 있는 주까지 표시합니다. rangeStart보다 빠르면 두 값을 모두 무시합니다.
   * @defaultValue undefined
   */
  rangeEnd?: string;
  /**
   * 오늘로 표시할 날짜입니다. YYYY-MM-DD로 적습니다. null이면 표시하지 않습니다.
   * @defaultValue 브라우저의 오늘 날짜
   */
  today?: string | null;
  /**
   * 작업 선택 방식입니다. single은 한 작업을 선택하고, 다시 누르면 해제합니다.
   * @defaultValue 'none'
   */
  selectionMode?: "none" | "single";
  /**
   * 앱이 관리하는 선택한 작업의 ID입니다. null이면 선택하지 않은 상태입니다.
   * @defaultValue undefined
   */
  selectedTaskId?: string | null;
  /**
   * selectedTaskId를 생략했을 때 처음 선택할 작업의 ID입니다.
   * @defaultValue null
   */
  defaultSelectedTaskId?: string | null;
  /**
   * 작업을 선택하면 ID를, 해제하면 null을 전달합니다.
   * @defaultValue undefined
   */
  onSelectedTaskIdChange?: (taskId: string | null) => void;
  /**
   * 시간 축을 포함한 차트 영역의 최대 높이입니다. 숫자는 px이며 넘치면 시간 축을 남기고 작업만
   * 스크롤합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * 작업이 없을 때 표시할 내용입니다.
   * @defaultValue LocaleProvider의 ganttChart.empty · '등록된 작업이 없습니다.'
   */
  emptyMessage?: React.ReactNode;
  /**
   * 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. row, name, bar 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: GanttChartClassNames;
}

const chartClasses = cva("idsGanttChart-root");
const rowClasses = cva("idsGanttChart-row");
const nameClasses = cva("idsGanttChart-name");
const barClasses = cva("idsGanttChart-bar");

/** Formatters of one locale. Days are UTC dates, so the server and the browser agree. */
function dateFormats(locale: string) {
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    return (day: number) => formatter.format(dayDate(day));
  };
  return {
    full: format({ year: "numeric", month: "short", day: "numeric" }),
    short: format({ month: "short", day: "numeric" }),
    month: format({ year: "numeric", month: "long" }),
  };
}

/** Edges of the rows and the width of the time axis in px, which only the connectors need. */
interface Layout {
  width: number;
  rows: readonly { top: number; height: number }[];
}
const sameLayout = (a: Layout, b: Layout) =>
  a.width === b.width && a.rows.length === b.rows.length &&
  a.rows.every(({ top, height }, index) => top === b.rows[index].top && height === b.rows[index].height);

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
      selectionMode = "none",
      selectedTaskId,
      defaultSelectedTaskId = null,
      onSelectedTaskIdChange,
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
    const [scale, setScale] = useValue<GanttChartScale>(controlledScale, defaultScale, onScaleChange);
    const [selectedId, setSelectedId] = useValue<string | null>(selectedTaskId, defaultSelectedTaskId, onSelectedTaskIdChange);
    const [activeKey, setActiveKey] = React.useState<string | null>(null);
    // The server does not know the day of the reader, so it is read after hydration.
    const [localToday, setLocalToday] = React.useState<number | null>(null);
    useClientLayoutEffect(() => setLocalToday(localDay(new Date())), []);
    const scroller = React.useRef<HTMLDivElement>(null);
    const axis = React.useRef<HTMLDivElement>(null);
    const body = React.useRef<HTMLDivElement>(null);
    const [layout, setLayout] = React.useState<Layout>({ width: 0, rows: [] });

    const formats = React.useMemo(() => dateFormats(locale), [locale]);
    const plans = React.useMemo(() => planTasks(tasks), [tasks]);
    const links = React.useMemo(() => taskLinks(plans), [plans]);
    const mark = today === undefined ? localToday : parseDay(today);
    const range = chartRange(plans, scale, mark ?? localToday, parseDay(rangeStart), parseDay(rangeEnd));
    const first = range?.start ?? 0, days = range ? range.end - range.start + 1 : 1;
    const todayShown = range !== null && mark !== null && mark >= range.start && mark <= range.end;
    const axisParts = React.useMemo(() => {
      if (!range) return { months: [], weeks: [], ticks: [] };
      const weeks = weekParts(range);
      return { months: monthParts(range), weeks, ticks: scale === "day" ? dayParts(range) : weeks };
    }, [range?.start, range?.end, scale]);
    const place = (start: number, count: number): React.CSSProperties => ({
      insetInlineStart: `${((start - first) / days) * 100}%`,
      width: `${(count / days) * 100}%`,
    });
    const singleYear = range !== null && dayDate(range.start).getUTCFullYear() === dayDate(range.end).getUTCFullYear() &&
      plans.every(({ start, end }) => [start, end].every((day) => day === null || dayDate(day).getUTCFullYear() === dayDate(range.start).getUTCFullYear()));
    // A date stays on one line in the narrow name column.
    const dateText = (day: number) => (singleYear ? formats.short : formats.full)(day).replace(/ /g, "\u00a0");
    const periodText = ({ start, end }: TaskPlan) =>
      start !== null && end !== null ? (start === end ? dateText(start) : text.period(dateText(start), dateText(end)))
        : start !== null ? text.startOnly(dateText(start))
          : end !== null ? text.endOnly(dateText(end)) : null;

    const selecting = selectionMode === "single";
    const found = plans.findIndex((plan) => plan.key === activeKey);
    const selectedRow = selecting ? plans.findIndex(({ task }) => task.id === selectedId) : -1;
    const stop = found >= 0 ? found : Math.max(0, selectedRow);

    // The day in the middle of the visible part. It stays there while the scale, the period
    // or the width changes.
    const center = React.useRef<number | null>(null);
    const written = React.useRef<number | null>(null);
    const view = () => {
      const box = scroller.current!, width = axis.current!.offsetWidth;
      return { box, width, visible: Math.max(0, box.clientWidth - (box.scrollWidth - width)), sign: getComputedStyle(box).direction === "rtl" ? -1 : 1 };
    };
    const scrollToCenter = () => {
      if (!scroller.current || !axis.current || !range) return;
      const { box, width, visible, sign } = view();
      if (!width || !visible) return;
      if (center.current === null) {
        // The first view starts a little before today, or at the first day without it.
        if (!todayShown) center.current = first + visible / 2 / (width / days);
        else center.current = mark! + 0.5 + visible / 4 / (width / days);
      }
      box.scrollLeft = sign * Math.max(0, ((center.current - first) / days) * width - visible / 2);
      written.current = box.scrollLeft;
    };
    const measure = () => {
      if (!axis.current || !body.current) return;
      const rows = [...body.current.querySelectorAll<HTMLElement>(":scope > [role=row]")]
        .map(({ offsetTop: top, offsetHeight: height }) => ({ top, height }));
      const next = { width: axis.current.offsetWidth, rows };
      setLayout((current) => (sameLayout(current, next) ? current : next));
    };
    const latest = React.useRef({ measure, scrollToCenter });
    useClientLayoutEffect(() => {
      latest.current = { measure, scrollToCenter };
      measure();
    });
    // Waits for the day of the reader, so the first view does not start at the beginning.
    const ready = localToday !== null && plans.length > 0;
    useClientLayoutEffect(() => {
      if (ready) scrollToCenter();
    }, [ready, scale, first, days]);
    useClientLayoutEffect(() => {
      const box = scroller.current, Observer = box?.ownerDocument.defaultView?.ResizeObserver;
      if (!ready || !box || !Observer) return;
      let width = box.clientWidth;
      const observer = new Observer(() => {
        latest.current.measure();
        if (box.clientWidth !== width) latest.current.scrollToCenter();
        width = box.clientWidth;
      });
      observer.observe(box);
      // Late fonts and wrapping names move the rows.
      if (body.current) observer.observe(body.current);
      return () => observer.disconnect();
    }, [ready]);

    const scrollBy = (pixels: number) => {
      const { box, sign } = view();
      box.scrollLeft += sign * pixels;
    };
    const showToday = () => {
      center.current = mark! + 0.5;
      scrollToCenter();
    };

    const focusRow = (index: number) => {
      const row = body.current?.querySelectorAll<HTMLElement>(":scope > [role=row]")[index];
      if (!row || !range) return;
      row.focus({ preventScroll: true });
      // The name never leaves sideways, so only the rows scroll here.
      (row.firstElementChild as HTMLElement).scrollIntoView?.({ block: "nearest", inline: "nearest" });
      const bar = taskBar(plans[index], range);
      if (!bar || typeof bar === "string") return;
      const { box, width, visible, sign } = view(), unit = width / days, room = Math.min(24, visible / 4);
      const from = (bar.start - first) * unit - room, to = from + bar.days * unit + 2 * room, at = sign * box.scrollLeft;
      if (from < at || to - from > visible) {
        if (from < at || from > at + visible - 2 * room) box.scrollLeft = sign * Math.max(0, from);
      } else if (to > at + visible) box.scrollLeft = sign * (to - visible);
    };

    // React reports no blur for a focused row it removes. The row that took its place gets the focus.
    const inside = React.useRef(false);
    const lastStop = React.useRef(0);
    const root = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => root.current!, []);
    useClientLayoutEffect(() => {
      const lost = inside.current && root.current && !root.current.contains(root.current.ownerDocument.activeElement);
      if (lost && activeKey !== null && found < 0) {
        if (plans.length) focusRow(Math.min(lastStop.current, plans.length - 1));
        else root.current!.focus();
      }
      if (found >= 0) lastStop.current = found;
    });

    const toggle = (index: number) => {
      const { task } = plans[index];
      setSelectedId(index === selectedRow ? null : task.id);
    };
    const onKeyDown = (event: React.KeyboardEvent<HTMLElement>, index: number) => {
      const { key } = event;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
      if (key === "ArrowDown") focusRow(Math.min(index + 1, plans.length - 1));
      else if (key === "ArrowUp") focusRow(Math.max(index - 1, 0));
      else if (key === "Home") focusRow(0);
      else if (key === "End") focusRow(plans.length - 1);
      else if (key === "ArrowLeft" || key === "ArrowRight") {
        const { visible, sign } = view();
        scrollBy((key === "ArrowRight" ? sign : -sign) * (visible / 2));
      } else if (selecting && (key === "Enter" || key === " ")) {
        if (!event.repeat) toggle(index);
      } else return;
      event.preventDefault();
    };

    const unit = layout.width / days;
    const connectors = range && layout.width > 0 && layout.rows.length === plans.length
      ? links.flatMap(({ from, to }) => {
          const before = plans[from], after = plans[to];
          // Both joined ends have to be known and on the axis.
          if (before.end === null || after.start === null) return [];
          if (before.end < range.start || before.end > range.end || after.start < range.start || after.start > range.end) return [];
          const a = layout.rows[from], b = layout.rows[to], bar = taskBar(after, range);
          if (!bar || typeof bar === "string") return [];
          const active = selectedRow >= 0 && (from === selectedRow || to === selectedRow);
          return [{
            key: `${before.key}>${after.key}`,
            active,
            ...linkPath(
              { x: (before.end + 1 - first) * unit, y: a.top + a.height / 2, top: a.top, bottom: a.top + a.height },
              { x: (after.start - first) * unit, y: b.top + b.height / 2, width: bar.days * unit }
            ),
          }];
          // Drawn last, so the connectors of the selected task stay on top.
        }).sort((a, b) => Number(a.active) - Number(b.active))
      : [];

    const visit = focusWithin({ onFocus, onBlur });
    const gridStyle = { minWidth: `calc(var(--_ids-gantt-chart-name-width) + ${days * dayWidths[scale]}px)` };
    const todayStyle = todayShown ? { insetInlineStart: `${((mark! + 0.5 - first) / days) * 100}%` } : undefined;
    return (
      <div
        {...dataAttributes(rest)}
        ref={root}
        id={id}
        className={chartClasses({ className })}
        // Receives the focus when the last focused task is gone.
        tabIndex={-1}
        onFocus={(event) => {
          inside.current = true;
          visit.onFocus?.(event);
        }}
        onBlur={(event) => {
          inside.current = event.currentTarget.contains(event.relatedTarget);
          visit.onBlur?.(event);
        }}
      >
        {!plans.length ? (
          <div className="idsGanttChart-empty" role="group" aria-label={label}>{emptyMessage ?? text.empty}</div>
        ) : (
          <>
            {showToolbar && (
              <div className="idsGanttChart-toolbar">
                <Segmented
                  size="sm"
                  label={text.scale}
                  options={[{ value: "day", label: text.day }, { value: "week", label: text.week }]}
                  value={scale}
                  onValueChange={(value) => setScale(value as GanttChartScale)}
                />
                {todayShown && <Button size="sm" variant="outline" color="secondary" onClick={showToday}>{text.today}</Button>}
              </div>
            )}
            <div
              ref={scroller}
              className="idsGanttChart-scroll"
              style={{ maxHeight }}
              onScroll={() => {
                const { box, width, visible, sign } = view();
                // Its own scrolling may stop at an edge and must not move the kept day.
                if (box.scrollLeft === written.current || !width) return;
                written.current = null;
                center.current = first + ((sign * box.scrollLeft + visible / 2) / width) * days;
              }}
            >
              <div role="grid" aria-label={label} className="idsGanttChart-grid" style={gridStyle}>
                <div role="rowgroup" className="idsGanttChart-head">
                  <div role="row" className="idsGanttChart-headRow">
                    <div role="columnheader" className="idsGanttChart-corner">{text.task}</div>
                    <div role="columnheader" className="idsGanttChart-axis" ref={axis}>
                      <span className="idsGanttChart-visuallyHidden">
                        {[
                          text.schedule,
                          range && text.period(formats.full(range.start), formats.full(range.end)),
                          todayShown && `${text.today} ${formats.full(mark!)}`,
                        ].filter(Boolean).join(", ")}
                      </span>
                      <div aria-hidden="true" className="idsGanttChart-months">
                        {axisParts.months.map((part) => (
                          <div key={part.start} className="idsGanttChart-month" style={place(part.start, part.days)}>
                            <span>{formats.month(part.start)}</span>
                          </div>
                        ))}
                      </div>
                      <div aria-hidden="true" className="idsGanttChart-ticks">
                        {axisParts.ticks.map((part) => (
                          <div
                            key={part.start}
                            className="idsGanttChart-tick"
                            data-weekend={(scale === "day" && weekday(part.start) > 4) || undefined}
                            style={place(part.start, part.days)}
                          >
                            {/* A week cut by the period has no room for its label. */}
                            {scale === "day" ? dayDate(part.start).getUTCDate() : part.days > 4 && formats.short(part.start)}
                          </div>
                        ))}
                      </div>
                      <div aria-hidden="true" className="idsGanttChart-todayRow">
                        {todayShown && <span className="idsGanttChart-todayLabel" style={todayStyle}>{text.today}</span>}
                      </div>
                    </div>
                  </div>
                </div>
                <div role="rowgroup" className="idsGanttChart-body" ref={body}>
                  <div aria-hidden="true" className="idsGanttChart-backdrop">
                    {axisParts.weeks.map((part) => {
                      const saturday = Math.max(part.start, part.start - weekday(part.start) + 5), end = part.start + part.days;
                      return (
                        <React.Fragment key={part.start}>
                          <div className="idsGanttChart-weekLine" style={place(part.start, part.days)} />
                          {scale === "day" && saturday < end && <div className="idsGanttChart-weekend" style={place(saturday, end - saturday)} />}
                        </React.Fragment>
                      );
                    })}
                    {todayShown && <div className="idsGanttChart-todayLine" style={todayStyle} />}
                  </div>
                  {plans.map((plan, index) => {
                    const { task, issue, progress } = plan, bar = range && taskBar(plan, range), chosen = index === selectedRow;
                    const period = periodText(plan);
                    const note = issue ? text[issue] : bar === "before" ? text.beforeRange : bar === "after" ? text.afterRange : null;
                    const names = links.filter((link) => link.to === index).map((link) => plans[link.from].task.name).join(", ");
                    return (
                      <div
                        key={plan.key}
                        role="row"
                        aria-selected={selecting ? chosen : undefined}
                        data-selected={chosen || undefined}
                        data-interactive={selecting || undefined}
                        tabIndex={index === stop ? 0 : -1}
                        className={rowClasses({ className: classNames.row })}
                        onFocus={() => setActiveKey(plan.key)}
                        onClick={selecting ? () => toggle(index) : undefined}
                        onKeyDown={(event) => onKeyDown(event, index)}
                      >
                        <div role="rowheader" className={nameClasses({ className: classNames.name })}>
                          <div className="idsGanttChart-title">{task.name}</div>
                          {task.description && <div className="idsGanttChart-meta">{task.description}</div>}
                          {(period || progress !== null) && (
                            <div className="idsGanttChart-meta">
                              {period && <span>{period}</span>}
                              {period && progress !== null && ", "}
                              {progress !== null && <span className="idsGanttChart-percent">{text.progress(progress)}</span>}
                            </div>
                          )}
                        </div>
                        <div role="gridcell" className="idsGanttChart-cell">
                          {note && (
                            <span className="idsGanttChart-note" data-invalid={(issue && issue !== "unscheduled") || undefined}>{note}</span>
                          )}
                          {names && <span className="idsGanttChart-visuallyHidden">{text.predecessors(names)}</span>}
                          {bar && typeof bar === "object" && (
                            <div
                              aria-hidden="true"
                              className={barClasses({ className: classNames.bar })}
                              data-cut-start={bar.cutStart || undefined}
                              data-cut-end={bar.cutEnd || undefined}
                              data-open={plan.start === null || plan.end === null || undefined}
                              style={place(bar.start, bar.days)}
                            >
                              {progress !== null && <BarProgress plan={plan} bar={bar} progress={progress} />}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {connectors.length > 0 && (
                    <svg aria-hidden="true" focusable="false" className="idsGanttChart-links">
                      {connectors.map(({ key, active, line, arrow }) => (
                        <g key={key} data-active={active || undefined}>
                          <path className="idsGanttChart-link" d={line} />
                          <path className="idsGanttChart-arrow" d={arrow} />
                        </g>
                      ))}
                    </svg>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }
);

/** The done share of the whole task, also when the period shows only a part of it. */
function BarProgress({ plan: { start, end }, bar, progress }: { plan: TaskPlan; bar: { start: number; days: number }; progress: number }) {
  const from = start ?? end!, total = (end ?? start!) - from + 1;
  const done = from + (total * progress) / 100 - bar.start;
  return <span className="idsGanttChart-done" style={{ width: `${Math.min(100, Math.max(0, (done / bar.days) * 100))}%` }} />;
}
