import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useLocale } from "../locale/LocaleProvider";
import { assignSlots, type ChartScale, type ChartValue } from "./chart-math";
import type { ChartBaseProps, ChartMarkerShape } from "./chart-types";

/** Layout width of an element, also after it is replaced. 0 until it is known. */
export function useWidth() {
  const [node, setNode] = React.useState<HTMLElement | null>(null);
  const [width, setWidth] = React.useState(0);
  useClientLayoutEffect(() => {
    if (!node) return;
    const update = () => setWidth(node.clientWidth);
    update();
    const view = node.ownerDocument.defaultView as (Window & { ResizeObserver?: typeof ResizeObserver }) | null;
    if (!view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, width] as const;
}

/** Reports wrong data once per distinct message. The chart still renders the values it can use. */
export function useDataProblem(component: string, label: string, problems: readonly (string | false)[]) {
  const text = problems.filter(Boolean).join(" ");
  React.useEffect(() => {
    if (text) console.error(`${component} "${label}": ${text}`);
  }, [component, label, text]);
}

export const markerShapes: readonly ChartMarkerShape[] = ["circle", "square", "diamond", "triangle"];

export function markerPath(slot: number, x: number, y: number, r: number) {
  const m = r * 1.2;
  if (slot === 0) return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  if (slot === 1) return `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}Z`;
  if (slot === 2) return `M${x - m} ${y}l${m} ${-m}l${m} ${m}l${-m} ${m}Z`;
  return `M${x} ${y - m}l${m} ${m * 1.9}h${-2 * m}Z`;
}

/** A series color given by the app. CSS falls back to the color of the slot. */
export const seriesColor = (color?: string) =>
  (color === undefined ? undefined : { "--_chart-color": color }) as React.CSSProperties | undefined;

/** Keeps the slot of every series for as long as the chart is mounted. */
export function useSlots(items: readonly { key: string; marker?: ChartMarkerShape }[], rest?: number) {
  const wanted = items.map(({ key, marker }) => ({ key, fixed: marker && markerShapes.indexOf(marker) }));
  const [known, setKnown] = React.useState(() => assignSlots({}, wanted, rest));
  const slots = assignSlots(known, wanted, rest);
  if (slots !== known) setKnown(slots);
  return (key: string) => slots[key];
}

/** The rows, names and values of a chart, read once for the plot, the legend and screen readers. */
export function useChartData<T>(
  component: string,
  { label, data, categoryKey, formatCategory, formatCategoryTick, formatCategoryDetail, formatValue, formatTick, value, defaultValue = null, onValueChange }: ChartBaseProps<T>,
  keys: readonly string[],
  problems: readonly (string | false)[] = [],
) {
  const { locale, messages: { chart: text } } = useLocale();
  const cell = (row: T, key: string) => (row as Readonly<Record<string, unknown>>)[key];
  const plain = (number: number) => number.toLocaleString(locale);
  const invalid = new Set<string>();
  const values = keys.map((key) => data.map((row): ChartValue => {
    const number = cell(row, key);
    if (typeof number === "number" && Number.isFinite(number)) return number;
    if (number !== null && number !== undefined) invalid.add(`${key}=${String(number)}`);
    return null;
  }));
  const ids = data.map((row) => String(cell(row, categoryKey)));
  const names = data.map((row, index) => formatCategory?.(row, index) ?? ids[index]);
  useDataProblem(component, label, [
    ...problems,
    invalid.size > 0 && `숫자가 아닌 값을 '없음'으로 표시합니다: ${[...invalid].join(", ")}.`,
    new Set(ids).size < ids.length && `${categoryKey} 값이 겹쳐 고른 항목을 구분할 수 없습니다.`,
  ]);

  const [chosen, choose, resetChosen] = useValue<string | null>(value, defaultValue, onValueChange);
  const [hovered, setHovered] = React.useState<string | null>(null);
  const indexOf = (id: string | null) => {
    const index = id === null ? -1 : ids.indexOf(id);
    return index < 0 ? null : index;
  };
  const chosenIndex = indexOf(chosen), hoveredIndex = indexOf(hovered);
  // An item that left the data is not chosen again when it comes back.
  if (ids.length > 0) {
    if (value === undefined && chosen !== null && chosenIndex === null) resetChosen(null);
    if (hovered !== null && hoveredIndex === null) setHovered(null);
  }

  const full = formatValue ?? plain;
  const details = formatCategoryDetail ? data.map((row, index) => formatCategoryDetail(row, index)) : null;
  return {
    text,
    ids,
    names,
    ticks: data.map((row, index) => formatCategoryTick?.(row, index) ?? names[index]),
    details,
    values,
    formatTick: formatTick ?? plain,
    formatFull: (number: ChartValue) => (number === null ? text.noValue : full(number)),
    /** Category name as it is read, with its detail. */
    title: (index: number) => (details?.[index] ? `${names[index]} · ${details[index]}` : names[index]),
    selection: {
      index: hoveredIndex ?? chosenIndex,
      chosenIndex,
      hover: (index: number | null) => setHovered(index === null ? null : ids[index]),
      choose: (index: number | null) => {
        const next = index === null ? null : ids[index];
        setHovered(null);
        if (next !== (chosenIndex === null ? null : chosen)) choose(next);
      },
    },
  };
}
export type ChartData = ReturnType<typeof useChartData>;

interface ChartPlotProps {
  label: string;
  describedBy?: string;
  className?: string;
  chart: ChartData;
  /** Items run down the chart instead of across it. */
  vertical?: boolean;
  /** Values read for an item, such as "접수 47건, 처리 완료 46건". */
  describe: (index: number) => string;
  /** The item at a position inside the plot, along the category axis. */
  itemAt: (position: number) => number;
  width: number;
  height: number;
  children: React.ReactNode;
}

/** One tab stop per chart. A slider role announces the item and its values as arrow keys move it. */
export const ChartPlot = React.forwardRef<HTMLDivElement, ChartPlotProps>(function ChartPlot(
  { label, describedBy, className, chart: { names, details, text, selection }, vertical = false, describe, itemAt, width, height, children }, ref,
) {
  const last = names.length - 1;
  const current = selection.index ?? (vertical ? 0 : last);
  const pressed = React.useRef<number | null>(null);
  const at = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.min(last, Math.max(0, itemAt(vertical ? event.clientY - box.top : event.clientX - box.left)));
  };
  const move = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      // Let a surrounding dialog close when there is nothing to release here.
      if (selection.index === null) return;
      event.preventDefault();
      event.stopPropagation();
      selection.choose(null);
      return;
    }
    // Down is the next row of a list, and a larger value of a chart that runs across.
    const down = vertical ? 1 : -1;
    const targets: Record<string, number | undefined> = {
      ArrowLeft: current - 1, ArrowRight: current + 1, ArrowDown: current + down, ArrowUp: current - down, Home: 0, End: last,
    };
    const next = targets[event.key];
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    selection.choose(Math.min(last, Math.max(0, next)));
  };
  const name = details?.[current] ? `${names[current]}, ${details[current]}` : names[current];
  const idle = selection.index === null;
  return (
    <div
      ref={ref}
      className={className ? `idsChart-plot ${className}` : "idsChart-plot"}
      role="slider"
      tabIndex={0}
      aria-label={text.plot(label)}
      aria-describedby={describedBy}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-valuemin={1}
      aria-valuemax={names.length}
      aria-valuenow={current + 1}
      aria-valuetext={`${idle ? (vertical ? text.firstItem(name) : text.lastItem(name)) : name}, ${describe(current)}`}
      onKeyDown={move}
      onPointerDown={(event) => { pressed.current = at(event); selection.hover(pressed.current); }}
      onPointerMove={(event) => selection.hover(at(event))}
      onPointerUp={(event) => {
        if (event.button) return;
        const item = at(event);
        // Pressing the kept item again releases it, which is the touch counterpart of Escape.
        // A drag that ends on that item keeps it.
        selection.choose(item === selection.chosenIndex && item === pressed.current ? null : item);
      }}
      onPointerLeave={() => selection.hover(null)}
      onPointerCancel={() => selection.hover(null)}
    >
      {/* The view box lets paper and other narrower media scale the whole chart instead of cutting it. */}
      <svg
        className="idsChart-svg"
        viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined}
        style={{ height: width > 0 ? "auto" : height }}
        aria-hidden="true"
      >
        {width > 0 && children}
      </svg>
    </div>
  );
});

/** Crisp one pixel lines with their values. The zero line is stronger than the guides. */
export function ChartGuides({ scale, grid, position, from, to, across = true, format, hidden }: {
  scale: ChartScale;
  grid: boolean;
  position: (value: number) => number;
  /** Start and end of each line. */
  from: number;
  to: number;
  /** Lines run across the chart, or down it when the values run across. */
  across?: boolean;
  format: (value: number) => string;
  /** Values left out where neighbours would touch. */
  hidden?: (index: number) => boolean;
}) {
  return (
    <>
      {scale.ticks.map((tick, index) => {
        const line = Math.round(position(tick)) + 0.5;
        const ends = across ? { x1: from, x2: to, y1: line, y2: line } : { x1: line, x2: line, y1: from, y2: to };
        return (
          <g key={tick}>
            {(grid || tick === 0) && <line className={tick ? "idsChart-guide" : "idsChart-baseline"} {...ends} />}
            {!hidden?.(index) && (across
              ? <text className="idsChart-axis" x={from} dx="-0.6em" y={line} dy="0.35em" textAnchor="end">{format(tick)}</text>
              : <text className="idsChart-axis" x={line} y={to} dy="1.6em" textAnchor="middle">{format(tick)}</text>)}
          </g>
        );
      })}
    </>
  );
}

/** Room for the widest text ever shown here, so choosing an item never moves the plot. */
export function LegendValue({ children, sizes }: { children?: string; sizes: readonly string[] }) {
  const longest = sizes.reduce((found, size) => (size.length > found.length ? size : found), "");
  return <b className="idsChart-legendValue" data-size={longest}>{children}</b>;
}
