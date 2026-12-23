import * as React from "react";
import type { ChartSeries, ChartWeek } from "./chart-data";
import { countOrNone } from "./chart-data";
import { markedWeeks, runs, scaleTicks, spreadLabels, type ChartValue } from "./chart-math";

/*
 * Charts for this documentation page only. They are not exported from the package: the page
 * tests the rules in docs/reference/charts.md before any public component is written.
 */

const plotHeight = 150;
/** Below this width the line-end labels leave too little room for eight weeks. */
const minDirectPlot = 300;

function useWidth<Element extends HTMLElement>() {
  const ref = React.useRef<Element>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Circle, square, diamond and triangle, so a channel is recognized without its color. */
function markerPath(slot: number, x: number, y: number, r: number) {
  const m = r * 1.2;
  if (slot === 1) return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  if (slot === 2) return `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}Z`;
  if (slot === 3) return `M${x - m} ${y}l${m} ${-m}l${m} ${m}l${-m} ${m}Z`;
  return `M${x} ${y - m}l${m} ${m * 1.9}h${-2 * m}Z`;
}

export function SeriesMark({ slot }: { slot: number }) {
  return (
    <svg className="chart-svg chart-mark" width="12" height="12" aria-hidden="true" data-slot={slot}>
      <path className="chart-marker" d={markerPath(slot, 6, 6, 4.5)} />
    </svg>
  );
}

/**
 * The week being read. Hover shows a week for a moment; a click, tap or arrow key keeps it.
 * It is stored by id, so it stays through the table view and is dropped by a month without it.
 */
export function useWeekSelection(weeks: readonly ChartWeek[]) {
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [hovered, setHovered] = React.useState<string | null>(null);
  const indexOf = (id: string | null) => {
    const index = weeks.findIndex((week) => week.id === id);
    return index < 0 ? null : index;
  };
  const chosenIndex = indexOf(chosen);
  const hoveredIndex = indexOf(hovered);
  // Keep overlapping weeks, but don't revive an out-of-range week on a later visit.
  if (chosen !== null && chosenIndex === null) setChosen(null);
  if (hovered !== null && hoveredIndex === null) setHovered(null);
  return {
    index: hoveredIndex ?? chosenIndex,
    chosenIndex,
    hover: (index: number | null) => setHovered(index === null ? null : weeks[index].id),
    choose: (index: number | null) => { setChosen(index === null ? null : weeks[index].id); setHovered(null); },
  };
}
export type WeekSelection = ReturnType<typeof useWeekSelection>;

interface WeekPlotProps {
  label: string;
  describedBy?: string;
  weeks: readonly ChartWeek[];
  selection: WeekSelection;
  /** Text read for a week, such as "접수 47건, 처리 완료 46건". */
  describe: (index: number) => string;
  /** The week at a horizontal position inside the plot. */
  weekAt: (x: number) => number;
  height: number;
  children: React.ReactNode;
}

/** One tab stop per chart. A slider role announces the week and its values as arrow keys move it. */
const WeekPlot = React.forwardRef<HTMLDivElement, WeekPlotProps>(function WeekPlot(
  { label, describedBy, weeks, selection, describe, weekAt, height, children }, ref,
) {
  const last = weeks.length - 1;
  const current = selection.index ?? last;
  const pressed = React.useRef<number | null>(null);
  const at = (event: React.PointerEvent<HTMLDivElement>) =>
    Math.min(last, Math.max(0, weekAt(event.clientX - event.currentTarget.getBoundingClientRect().left)));
  const move = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      if (selection.index === null) return;
      event.preventDefault();
      selection.choose(null);
      return;
    }
    const targets: Record<string, number | undefined> = {
      ArrowLeft: current - 1, ArrowDown: current - 1, ArrowRight: current + 1, ArrowUp: current + 1, Home: 0, End: last,
    };
    const next = targets[event.key];
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    selection.choose(Math.min(last, Math.max(0, next)));
  };
  return (
    <div
      ref={ref}
      className="chart-plot"
      role="slider"
      tabIndex={0}
      aria-label={`${label}, 확인할 주`}
      aria-describedby={describedBy}
      aria-orientation="horizontal"
      aria-valuemin={1}
      aria-valuemax={weeks.length}
      aria-valuenow={current + 1}
      aria-valuetext={`${selection.index === null ? "최신 " : ""}${weeks[current].label}, ${describe(current)}`}
      onKeyDown={move}
      onPointerDown={(event) => { pressed.current = at(event); selection.hover(pressed.current); }}
      onPointerMove={(event) => selection.hover(at(event))}
      onPointerUp={(event) => {
        if (event.button) return;
        const week = at(event);
        // Pressing the kept week again releases it, which is the touch counterpart of Escape.
        // A drag that ends on that week keeps it.
        selection.choose(week === selection.chosenIndex && week === pressed.current ? null : week);
      }}
      onPointerLeave={() => selection.hover(null)}
      onPointerCancel={() => selection.hover(null)}
    >
      <svg className="chart-svg" width="100%" height={height} aria-hidden="true">{children}</svg>
    </div>
  );
});

/** Crisp one pixel lines. The zero line is stronger than the guides. */
function Guides({ ticks, y, left, right }: { ticks: readonly number[]; y: (value: number) => number; left: number; right: number }) {
  return (
    <>
      {ticks.map((tick) => {
        const line = Math.round(y(tick)) + 0.5;
        return (
          <g key={tick}>
            <line className={tick ? "chart-guide" : "chart-baseline"} x1={left} x2={right} y1={line} y2={line} />
            <text className="chart-axis" x={left} dx="-0.6em" y={line} dy="0.35em" textAnchor="end">{tick.toLocaleString("ko-KR")}</text>
          </g>
        );
      })}
    </>
  );
}

const axisWidth = (highest: number, em: number) => (highest.toLocaleString("ko-KR").length * 0.62 + 0.9) * em;

export interface ColumnSeries {
  key: string;
  label: string;
  /** outline marks the base quantity or what is left, solid marks what was completed. */
  look: "solid" | "outline";
  values: readonly ChartValue[];
}

/** Grouped columns, or two parts of one total with stacked. Stacked parts must add up. */
export function ColumnChart({ label, weeks, series, stacked = false, selection, describedBy }: {
  label: string;
  weeks: readonly ChartWeek[];
  series: readonly [ColumnSeries, ColumnSeries];
  stacked?: boolean;
  selection: WeekSelection;
  describedBy?: string;
}) {
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const [rulerRef, em] = useWidth<HTMLSpanElement>();
  const at = (item: ColumnSeries, week: number) => item.values[week] ?? 0;
  const highest = Math.max(0, ...weeks.map((_, week) =>
    stacked ? at(series[0], week) + at(series[1], week) : Math.max(at(series[0], week), at(series[1], week))));
  const scale = scaleTicks(highest);
  const top = 1.7 * em, base = top + plotHeight, height = base + 2 * em;
  const left = axisWidth(scale.max, em), step = Math.max(0, width - left - 4) / weeks.length;
  const y = (value: number) => base - (value / scale.max) * plotHeight;
  const center = (week: number) => left + (week + 0.5) * step;
  // Four pixels inside a group and at least twelve between groups.
  const bar = Math.max(4, Math.floor(stacked ? Math.min(40, step * 0.45) : Math.min(28, (step - 16) / 2)));
  // Numbers that would touch are left to the reading above the chart.
  const fits = String(highest).length * 0.66 * em <= bar + 4;
  const active = selection.index;
  const describe = (week: number) => series.map((item) => `${item.label} ${countOrNone(item.values[week])}`).join(", ");

  const column = (item: ColumnSeries, x: number, from: number, to: number) => {
    const inset = item.look === "outline" ? 0.5 : 0;
    const size = y(from) - y(to);
    return size > 0 && (
      <rect className="chart-column" data-look={item.look} x={x + inset} y={y(to) + inset} width={bar - 2 * inset} height={Math.max(0.5, size - 2 * inset)} />
    );
  };
  return (
    <div className="chart-figure">
      <div className="chart-reading">
        {series.map((item) => (
          <span className="chart-key" key={item.key}>
            <i className="chart-swatch" data-look={item.look} aria-hidden="true" />
            {item.label}
            <b>{active === null ? "" : countOrNone(item.values[active])}</b>
          </span>
        ))}
        <span className="chart-week">{active === null ? "" : weeks[active].label}</span>
      </div>
      <div className="chart-measure" aria-hidden="true"><span ref={rulerRef} className="chart-ruler" /></div>
      <WeekPlot ref={plotRef} {...{ label, describedBy, weeks, selection, describe, height }} weekAt={(x) => Math.floor((x - left) / (step || 1))}>
        {width > 0 && em > 0 && (
          <>
            {active !== null && <rect className="chart-band" x={center(active) - step / 2 + 1} width={Math.max(0, step - 2)} y={1} height={base - 1} />}
            <Guides ticks={scale.ticks} y={y} left={left} right={width - 4} />
            {weeks.map((week, index) => {
              const [first, second] = series;
              const a = at(first, index), b = at(second, index), x = center(index);
              return (
                <g key={week.id}>
                  {stacked ? (
                    <>
                      {column(first, x - bar / 2, 0, a)}
                      {column(second, x - bar / 2, a, a + b)}
                      {fits && y(0) - y(a) > 1.6 * em && <text className="chart-value-inside" x={x} y={(y(0) + y(a)) / 2} dy="0.35em" textAnchor="middle">{a}</text>}
                      {fits && <text className="chart-value" x={x} y={y(a + b)} dy="-0.5em" textAnchor="middle">{b}</text>}
                    </>
                  ) : (
                    [first, second].map((item, side) => {
                      const start = side ? x + 2 : x - 2 - bar, value = item.values[index];
                      return (
                        <React.Fragment key={item.key}>
                          {column(item, start, 0, value ?? 0)}
                          {fits && value !== null && <text className="chart-value" data-look={item.look} x={start + bar / 2} y={y(value)} dy="-0.5em" textAnchor="middle">{value}</text>}
                        </React.Fragment>
                      );
                    })
                  )}
                  <text className="chart-axis" data-active={index === active || undefined} x={x} y={base} dy="1.6em" textAnchor="middle">{week.tick}</text>
                </g>
              );
            })}
          </>
        )}
      </WeekPlot>
    </div>
  );
}

const linePath = (values: readonly ChartValue[], x: (index: number) => number, y: (value: number) => number) =>
  runs(values).map((run) => run.map((index, i) => `${i ? "L" : "M"}${x(index)} ${y(values[index] ?? 0)}`).join("")).join("");

/**
 * Names and latest values sit at the line ends while the plot keeps enough room for them.
 * Otherwise the same names move above the chart with the values of the week being read.
 */
export function LineChart({ label, weeks, series, emphasized, summary, selection, describedBy }: {
  label: string;
  weeks: readonly ChartWeek[];
  series: readonly ChartSeries[];
  /** Series key drawn heavier. Colors stay the same. */
  emphasized?: string;
  /** Shown above a directly labeled chart until a week is chosen. */
  summary?: string;
  selection: WeekSelection;
  describedBy?: string;
}) {
  const [plotRef, width] = useWidth<HTMLDivElement>();
  const [rulerRef, em] = useWidth<HTMLSpanElement>();
  const [labelsRef, labelWidth] = useWidth<HTMLDivElement>();
  const last = weeks.length - 1;
  const scale = scaleTicks(Math.max(0, ...series.flatMap((item) => item.values.map((value) => value ?? 0))));
  const labelGap = 1.7 * em;
  const direct = width - labelWidth - 2 * em >= minDirectPlot
    && (series.length - 1) * labelGap <= plotHeight - 4
    && series.every((item) => item.values[last] !== null);
  const top = 1.2 * em, base = top + plotHeight, height = base + 2 * em;
  const left = Math.max(axisWidth(scale.max, em), 2 * em);
  const end = width - (direct ? labelWidth + 2 * em : 1.2 * em);
  const step = Math.max(0, end - left) / Math.max(1, last);
  const x = (week: number) => left + week * step;
  const y = (value: number) => base - (value / scale.max) * plotHeight;
  const ends = series.map((item) => y(item.values[last] ?? 0));
  const places = spreadLabels(ends, labelGap, base - 4);
  const marked = markedWeeks(series.map((item) => item.values));
  const active = selection.index;
  const describe = (week: number) => series.map((item) => `${item.label} ${countOrNone(item.values[week])}`).join(", ");
  const showTick = (week: number) => step >= 3.4 * em || week % 4 === 0 || week === last || week === 2;
  // Drawn last, so a crossing never hides the emphasized line.
  const order = [...series.keys()].sort((a, b) => Number(series[a].key === emphasized) - Number(series[b].key === emphasized));

  return (
    <div className="chart-figure" data-labels={direct ? "direct" : "legend"}>
      <div className="chart-reading chart-reading-lines">
        {/* Keeps the height of the reading while the summary is shown, so the plot does not move. */}
        <div className="chart-keys" aria-hidden={direct && active === null ? true : undefined}>
          <span className="chart-week">{weeks[active ?? last].label}</span>
          {series.map((item) => (
            <span className="chart-key" key={item.key} data-emphasized={item.key === emphasized || undefined}>
              <SeriesMark slot={item.slot} />{item.label}<b>{countOrNone(item.values[active ?? last])}</b>
            </span>
          ))}
        </div>
        {direct && active === null && <p className="chart-summary">{summary}</p>}
      </div>
      <div className="chart-measure" aria-hidden="true">
        <span ref={rulerRef} className="chart-ruler" />
        <div ref={labelsRef} className="chart-label-size">
          {series.map((item) => <React.Fragment key={item.key}><span>{item.label}</span><b>{countOrNone(item.values[last])}</b></React.Fragment>)}
        </div>
      </div>
      <WeekPlot ref={plotRef} {...{ label, describedBy, weeks, selection, describe, height }} weekAt={(px) => Math.round((px - left) / (step || 1))}>
        {width > 0 && em > 0 && (
          <>
            <Guides ticks={scale.ticks} y={y} left={left} right={end} />
            {active !== null && <line className="chart-cursor" x1={x(active)} x2={x(active)} y1={0} y2={base} />}
            {weeks.map((week, index) => showTick(index) && (
              <text key={week.id} className="chart-axis" data-active={index === active || undefined} x={x(index)} y={base} dy="1.6em" textAnchor="middle">
                {index % 4 === 0 ? week.label : week.tick}
              </text>
            ))}
            {order.map((index) => {
              const item = series[index], strong = item.key === emphasized;
              return (
                <g key={item.key} data-slot={item.slot} data-series={item.key} data-emphasis={emphasized ? (strong ? "strong" : "quiet") : undefined}>
                  <path className="chart-line" d={linePath(item.values, x, y)} />
                  {item.values.map((value, week) => value !== null && (
                    <path
                      key={week}
                      className="chart-marker"
                      // Quiet markers appear only in forced colors, where the lines share one color.
                      data-quiet={!strong && week !== active && !marked[index].has(week) || undefined}
                      d={markerPath(item.slot, x(week), y(value), week === active ? 5 : 4)}
                    />
                  ))}
                  {direct && (
                    <>
                      <line className="chart-leader" x1={end + 7} x2={end + 1.6 * em} y1={ends[index]} y2={places[index]} />
                      <text className="chart-end-label" x={end + 2 * em} y={places[index]} dy="0.35em">{item.label}</text>
                      <text className="chart-end-label chart-end-value" x={width} y={places[index]} dy="0.35em" textAnchor="end">{countOrNone(item.values[last])}</text>
                    </>
                  )}
                </g>
              );
            })}
          </>
        )}
      </WeekPlot>
    </div>
  );
}

/** A trend without axis, legend or tab stop. Each one has its own scale. */
export function Sparkline({ label, values, area = false }: { label: string; values: readonly ChartValue[]; area?: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const known = values.filter((value): value is number => value !== null);
  if (!known.length) return <span className="chart-note">추이 없음</span>;
  const height = area ? 40 : 24, pad = 4;
  const low = Math.min(...known), range = Math.max(...known) - low;
  const x = (index: number) => pad + ((width - 2 * pad) * index) / Math.max(1, values.length - 1);
  const y = (value: number) => (range ? height - pad - ((value - low) / range) * (height - 2 * pad) : height / 2);
  const last = values.reduce<number>((found, value, index) => (value === null ? found : index), 0);
  return (
    <div ref={ref} className="chart-sparkline" role="img" aria-label={`${label}: ${values.map((value) => value ?? "없음").join(", ")}`} data-area={area || undefined}>
      <svg className="chart-svg" width="100%" height={height} aria-hidden="true">
        {width > 2 * pad && (
          <>
            {area && runs(values).map((run) => (
              <path key={run[0]} className="chart-area" d={`M${x(run[0])} ${height}${run.map((index) => `L${x(index)} ${y(values[index] ?? 0)}`).join("")}L${x(run[run.length - 1])} ${height}Z`} />
            ))}
            <path className="chart-trend" d={linePath(values, x, y)} />
            <circle className="chart-trend-end" cx={x(last)} cy={y(values[last] ?? 0)} r={3} />
          </>
        )}
      </svg>
    </div>
  );
}

/** Segments keep their real share. Names, counts and percentages belong to the table below. */
export function ProportionBar({ label, items }: {
  label: string;
  items: readonly { key: string; label: string; slot: number; total: number; share: ChartValue }[];
}) {
  if (items.some((item) => item.share === null)) return <p className="chart-note">접수가 0건이라 비중을 계산하지 않습니다.</p>;
  return (
    <div className="chart-proportion" role="img" aria-label={`${label}: ${items.map((item) => `${item.label} ${countOrNone(item.total)} ${Math.round((item.share ?? 0) * 100)}%`).join(", ")}`}>
      {items.map((item) => (
        <span key={item.key} className="chart-share" data-slot={item.slot} style={{ width: `${(item.share ?? 0) * 100}%` }}>
          <i />
          {/* The marker ties the segment to its row. A sliver keeps its width and leaves the marker out. */}
          {(item.share ?? 0) >= 0.06 && <SeriesMark slot={item.slot} />}
        </span>
      ))}
    </div>
  );
}
