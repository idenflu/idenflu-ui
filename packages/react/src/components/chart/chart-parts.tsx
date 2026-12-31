import { chartNumber } from "./chart-numbers";
import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useLocale } from "../locale/LocaleProvider";
import { assignSlots, slotCount, type ChartScale, type ChartTooltipSide, type ChartValue, type Point, type Rect } from "./chart-math";
import { ChartTooltip, type ChartPointer, type ChartTooltipRow } from "./ChartTooltip";
import { useChartRange, useRangeDrag, type ChartRangeState } from "./chart-view";
import type { ChartBaseProps, ChartColors, ChartLegendAlign, ChartMarkerShape, ChartViewProps } from "./chart-types";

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
  return [setNode, width, node] as const;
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
  if (slot === 3) return `M${x} ${y - m}l${m} ${m * 1.9}h${-2 * m}Z`;
  // What is left after the four series.
  return `M${x - r} ${y - r / 2}h${2 * r}v${r}h${-2 * r}Z`;
}

/** The marker beside an item name, including the dash for the remaining items. */
export const slotMark = (slot: number, color?: string) => (
  <svg className="idsChart-svg idsChart-mark" width="12" height="12" aria-hidden="true" data-slot={slot + 1} style={seriesColor(color)}>
    <path className="idsChart-marker" d={markerPath(slot, 6, 6, 4.5)} />
  </svg>
);

/** A series color given by the app. CSS falls back to the color of the slot. */
export const seriesColor = (color?: string) =>
  (color === undefined ? undefined : { "--_ids-chart-color": color }) as React.CSSProperties | undefined;

/**
 * Style of a chart root with `colors` as variables. The style sheet picks the list of the theme around
 * the chart, so server markup starts in the right colors and a theme change needs no render.
 */
export function rootStyle(colors?: ChartColors, style?: React.CSSProperties) {
  if (!colors) return style;
  const { light, dark } = "light" in colors ? colors : { light: colors, dark: colors };
  const variables: Record<string, string> = {};
  for (let slot = 0; slot < slotCount; slot++) {
    if (light[slot]) variables[`--_ids-chart-light-${slot + 1}`] = light[slot];
    if (dark[slot]) variables[`--_ids-chart-dark-${slot + 1}`] = dark[slot];
  }
  return { ...variables, ...style } as React.CSSProperties;
}

/** Keeps the slot of every series for as long as the chart is mounted. */
export function useSlots(items: readonly { key: string; marker?: ChartMarkerShape }[], rest?: number) {
  const wanted = items.map(({ key, marker }) => ({ key, fixed: marker && markerShapes.indexOf(marker) }));
  const [known, setKnown] = React.useState(() => assignSlots({}, wanted, rest));
  const slots = assignSlots(known, wanted, rest);
  if (slots !== known) setKnown(slots);
  return (key: string) => slots[key];
}

/** What a person chose in a chart. */
interface Pin {
  id: string | null;
  /** The person gave the chart this value. Otherwise only its tooltip is open. */
  own: boolean;
  /** quiet leaves the value to the chart that takes the item over. */
  release: (quiet?: boolean) => void;
}
/** A document has one, so choosing in a chart releases the choice in the one before. */
const pins = new WeakMap<Document, { pin: Pin; change: object | null }>();
/** Stands for the last render that changed a choice. Charts that share a value change in the same one. */
const changes = new WeakMap<Document, object>();

/** The click of a tap comes a moment after it. Safari sends none for plain text, which is known after this time. */
const clickWait = 350;

/**
 * Releases what a person chose here with a press outside the chart or a choice in another one. The press does
 * its own work first, so a button beside the chart still finds the item. A scroll or a drag out of the chart is
 * no press. Returns whether the value is the one a person gave to another chart that shares it.
 */
function usePin(node: HTMLElement | null, chosen: string | null, pin: Pin) {
  const entry = React.useRef<{ pin: Pin; change: object | null }>({ pin, change: null }).current;
  entry.pin = pin;
  /** Stays while there is no plot, such as with every series hidden. */
  const root = React.useRef<Element | null>(null);
  useClientLayoutEffect(() => {
    if (node) root.current = node.closest(".idsChart-root, .idsProportionBar-root");
  }, [node]);
  const seen = React.useRef(chosen);
  useClientLayoutEffect(() => {
    const document = root.current?.ownerDocument;
    if (document && seen.current !== chosen) {
      entry.change = changes.get(document) ?? {};
      changes.set(document, entry.change);
    }
    seen.current = chosen;
    // React cleans up every chart of a render before it runs their effects, so each render starts a new change.
    return () => { if (root.current) changes.delete(root.current.ownerDocument); };
  }, [chosen, entry]);
  // The same item alone proves nothing: two charts without a link often have the same categories.
  const shares = () => {
    const other = root.current && pins.get(root.current.ownerDocument);
    return !!other && other !== entry && other.pin.own && other.pin.id === chosen && other.change !== null && other.change === entry.change;
  };
  const sharing = React.useRef(shares);
  sharing.current = shares;
  const pinned = pin.id !== null;
  useClientLayoutEffect(() => {
    const chart = root.current, document = chart?.ownerDocument, view = document?.defaultView;
    if (!pinned || !chart || !document || !view) return;
    const before = pins.get(document), quiet = sharing.current();
    pins.set(document, entry);
    before?.pin.release(quiet);

    let press: number | null = null, timer: number | null = null;
    const outside = (event: Event) => !event.composedPath().includes(chart);
    const release = () => {
      if (timer === null) return;
      view.clearTimeout(timer);
      timer = null;
      if (entry.pin.id !== null) entry.pin.release();
    };
    const releaseAfter = (time: number) => {
      if (timer !== null) view.clearTimeout(timer);
      timer = view.setTimeout(release, time);
    };
    const down = (event: PointerEvent) => {
      release();
      press = event.button === 0 && outside(event) ? event.pointerId : null;
    };
    const up = (event: PointerEvent) => {
      if (press !== event.pointerId) return;
      press = null;
      if (outside(event)) releaseAfter(event.pointerType === "mouse" ? 0 : clickWait);
    };
    const cancel = () => { press = null; };
    const click = () => { if (timer !== null) releaseAfter(0); };
    // Captured, because the page may stop these events on their way up.
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("click", click, true);
      if (pins.get(document) === entry) pins.delete(document);
      // The press took the chart away, such as for a table. It was outside all the same.
      release();
    };
  }, [pinned, entry]);
  return shares;
}

/**
 * The item under the pointer and the chosen one. A tooltip stays open for an item that was pressed or
 * reached with a key here. One the app chose opens none, so nothing covers a chart before it is used.
 * Only what a person chose here is released from outside. `node` is the plot.
 * `all` are the items of the data when `ids` are only the shown ones. One outside them stays chosen.
 */
export function useSelection(node: HTMLElement | null, ids: readonly string[], tooltip: boolean, value?: string | null, defaultValue: string | null = null, onValueChange?: (value: string | null) => void, all = ids) {
  const [chosen, choose, resetChosen] = useValue<string | null>(value, defaultValue, onValueChange);
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [kept, setKept] = React.useState<string | null>(null);
  /** The value a person gave the chart here. The one the app chose is not released from outside. */
  const [taken, setTaken] = React.useState<string | null>(null);
  /** Closed while the pointer is still on it. It opens again after the pointer was somewhere else. */
  const [closed, setClosed] = React.useState<string | null>(null);
  const [previous, setPrevious] = React.useState(chosen);
  if (chosen !== previous) {
    setPrevious(chosen);
    if (kept !== chosen) setKept(null);
    if (taken !== chosen) setTaken(null);
  }
  const indexOf = (id: string | null) => {
    const index = id === null ? -1 : ids.indexOf(id);
    return index < 0 ? null : index;
  };
  const chosenIndex = indexOf(chosen), hoveredIndex = indexOf(hovered);
  // An item that left the data is not chosen again when it comes back.
  if (ids.length > 0) {
    if (value === undefined && chosen !== null && !all.includes(chosen)) resetChosen(null);
    if (hovered !== null && hoveredIndex === null) setHovered(null);
    // Its tooltip does not open by itself when the range shows it again.
    if (kept !== null && all !== ids && indexOf(kept) === null) setKept(null);
  }
  const keeps = kept !== null && kept === chosen;
  const openIndex = !tooltip ? null : hoveredIndex === null ? (keeps ? chosenIndex : null) : hovered === closed ? null : hoveredIndex;
  const shares = usePin(node, chosen, {
    id: keeps || taken === chosen ? chosen : null,
    own: taken !== null && taken === chosen,
    release: (quiet = false) => {
      setClosed(hovered);
      setKept(null);
      setTaken(null);
      if (!quiet && taken !== null && taken === chosen) choose(null);
    },
  });
  /** toggles releases the item again when it is the kept one. */
  const select = (index: number | null, toggles = false) => {
    const next = index === null || (toggles && index === chosenIndex && (keeps || !tooltip)) ? null : ids[index];
    setClosed(next === null ? hovered : null);
    setHovered(null);
    setKept(next);
    const changes = next !== (chosenIndex === null ? null : chosen);
    if (changes || (next !== null && shares())) setTaken(next);
    if (changes) choose(next);
  };
  return {
    index: hoveredIndex ?? chosenIndex,
    hoveredIndex,
    chosenIndex,
    /** The item whose tooltip is open. */
    openIndex,
    hover: (index: number | null) => {
      const id = index === null ? null : ids[index];
      setHovered(id);
      if (id !== closed) setClosed(null);
    },
    choose: select,
    /** Escape. A tooltip that only follows the pointer closes without releasing what the app chose. */
    dismiss: () => (openIndex !== null && !keeps ? setClosed(hovered) : select(null)),
  };
}
type Selection = ReturnType<typeof useSelection>;

/** Pointer events that read items: hovering shows one for a moment, a press or a sideways drag keeps it. */
export function usePointerReading(selection: Selection, itemAt: (event: React.PointerEvent<HTMLElement>) => number | null) {
  const [pointer, setPointer] = React.useState<ChartPointer>({ touch: false });
  const pressed = React.useRef<number | null>(null);
  const read = (event: React.PointerEvent<HTMLElement>) => {
    const item = itemAt(event);
    setPointer({ at: { x: event.clientX, y: event.clientY }, touch: event.pointerType === "touch" });
    selection.hover(item);
    return item;
  };
  const leave = () => {
    setPointer(({ touch }) => ({ touch }));
    selection.hover(null);
  };
  return {
    pointer,
    /** Moves the tooltip from the pointer to its item. */
    leavePointer: () => setPointer({ touch: false }),
    handlers: {
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => { pressed.current = read(event); },
      onPointerMove: (event: React.PointerEvent<HTMLElement>) => { read(event); },
      onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
        if (event.button) return;
        const item = itemAt(event);
        // Pressing the kept item again releases it, which is the touch counterpart of Escape.
        // A drag that ends on that item keeps it.
        selection.choose(item, item === pressed.current);
      },
      onPointerLeave: leave,
      onPointerCancel: leave,
    },
  };
}

/** Names of the series. The style sheet places it around the plot by data-legend on the root. */
export function ChartLegend({ align = "start", className, label, children }: {
  align?: ChartLegendAlign;
  className?: string;
  /** Accessible name when the names are buttons. */
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <div role={label === undefined ? undefined : "group"} aria-label={label} className={className ? `idsChart-legend ${className}` : "idsChart-legend"} data-align={align === "start" ? undefined : align}>
      {children}
    </div>
  );
}

/** The rows, names and values of a chart, read once for the plot, the tooltip and screen readers. */
export function useChartData<T>(
  component: string,
  node: HTMLElement | null,
  { label, data, categoryKey, formatCategory, formatCategoryTick, formatCategoryDetail, formatValue, formatTick, tooltip, value, defaultValue, onValueChange, range: shown, defaultRange, onRangeChange }: ChartBaseProps<T> & Pick<ChartViewProps, "range" | "defaultRange" | "onRangeChange">,
  keys: readonly string[],
  problems: readonly (string | false)[] = [],
  /** Whether the chart can show a part of its categories. */
  ranged = false,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const cell = (row: T, key: string) => (row as Readonly<Record<string, unknown>>)[key];
  const plain = chartNumber(locale);
  const invalid = new Set<string>();
  const values = keys.map((key) => data.map((row): ChartValue => {
    const number = cell(row, key);
    if (typeof number === "number" && Number.isFinite(number)) return number;
    if (number !== null && number !== undefined) invalid.add(`${key}=${String(number)}`);
    return null;
  }));
  const allIds = data.map((row) => String(cell(row, categoryKey)));
  const allNames = data.map((row, index) => formatCategory?.(row, index) ?? allIds[index]);
  useDataProblem(component, label, [
    ...problems,
    invalid.size > 0 && `숫자가 아닌 값을 '없음'으로 표시합니다: ${[...invalid].join(", ")}.`,
    new Set(allIds).size < allIds.length && `${categoryKey} 값이 겹쳐 고른 항목을 구분할 수 없습니다.`,
  ]);

  const range = useChartRange(allIds, ranged, { range: shown, defaultRange, onRangeChange });
  // Formatters get the row index of the whole data, so a name stays the same in every range.
  const cut = <Item,>(items: Item[]) => (range.zoomed ? items.slice(range.from, range.to + 1) : items);
  const ids = cut(allIds), names = cut(allNames);
  const selection = useSelection(node, ids, tooltip !== "none", value, defaultValue, onValueChange, allIds);
  const full = formatValue ?? plain;
  const details = formatCategoryDetail ? cut(data.map((row, index) => formatCategoryDetail(row, index))) : null;
  return {
    text,
    /** The shown categories. Everything below follows it, except `allNames`. */
    range,
    allNames,
    ids,
    names,
    ticks: cut(data.map((row, index) => formatCategoryTick?.(row, index) ?? allNames[index])),
    details,
    values: values.map(cut),
    formatTick: formatTick ?? plain,
    formatFull: (number: ChartValue) => (number === null ? text.noValue : full(number)),
    /** Category name as it is read, with its detail. */
    title: (index: number) => (details?.[index] ? `${names[index]} · ${details[index]}` : names[index]),
    selection,
  };
}
export type ChartData = ReturnType<typeof useChartData>;

interface ChartPlotProps {
  label: string;
  describedBy?: string;
  className?: string;
  chart: Pick<ChartData, "names" | "details" | "text" | "selection">;
  /** Marks a range with a drag. Without it a drag reads items. */
  range?: ChartRangeState;
  /** How the items follow each other: columns across the chart, rows down it or slices around it. */
  layout?: "across" | "down" | "around";
  /** Values read for an item, such as "접수 47건, 처리 완료 46건". */
  describe: (index: number) => string;
  /** The item at a position inside the plot. Past either end it is the first or last one. */
  itemAt: (position: Point, touch: boolean) => number | null;
  /** Area of the bars or points of an item, which its tooltip leaves free. */
  marks: (index: number) => Rect;
  /** Values of an item for the tooltip. */
  rows: (index: number) => readonly ChartTooltipRow[];
  /** State of an item, such as "집계 중". */
  note?: (index: number) => string | undefined;
  tooltipClassName?: string;
  /** The element behind `ref`, known once it is mounted. */
  node: HTMLElement | null;
  width: number;
  height: number;
  children: React.ReactNode;
}

const tooltipSides = { across: "beside", down: "below", around: "around" } satisfies Record<string, ChartTooltipSide>;

/** One tab stop per chart. A slider role announces the item and its values as arrow keys move it. */
export const ChartPlot = React.forwardRef<HTMLDivElement, ChartPlotProps>(function ChartPlot(
  {
    label, describedBy, className, chart: { names, details, text, selection }, range, layout = "across", describe, itemAt,
    marks, rows, note, tooltipClassName, node, width, height, children,
  }, ref,
) {
  const last = names.length - 1;
  // Columns usually run through time, where the last one is the latest.
  const first = layout !== "across";
  const current = selection.index ?? (first ? 0 : last);
  const itemOf = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const item = itemAt({ x: event.clientX - box.left, y: event.clientY - box.top }, event.pointerType === "touch");
    return item === null ? null : Math.min(last, Math.max(0, item));
  };
  const { pointer, leavePointer, handlers: reading } = usePointerReading(selection, itemOf);
  const { handlers, cancel } = useRangeDrag(range, reading, itemOf);
  const move = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && cancel()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape") {
      // Let a surrounding dialog close when there is nothing to close or release here.
      if (selection.openIndex === null && selection.chosenIndex === null) return;
      event.preventDefault();
      event.stopPropagation();
      selection.dismiss();
      return;
    }
    // Down is the next row of a list, and a larger value of a chart that runs across.
    const down = first ? 1 : -1;
    const targets: Record<string, number | undefined> = {
      ArrowLeft: current - 1, ArrowRight: current + 1, ArrowDown: current + down, ArrowUp: current - down, Home: 0, End: last,
    };
    const next = targets[event.key];
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    leavePointer();
    selection.choose(Math.min(last, Math.max(0, next)));
  };
  const name = details?.[current] ? `${names[current]}, ${details[current]}` : names[current];
  const idle = selection.index === null, open = range?.draft ? null : selection.openIndex;
  return (
    <>
      <div
        ref={ref}
        className={className ? `idsChart-plot ${className}` : "idsChart-plot"}
        role="slider"
        tabIndex={0}
        aria-label={text.plot(label)}
        aria-describedby={describedBy}
        aria-orientation={layout === "down" ? "vertical" : "horizontal"}
        aria-valuemin={1}
        aria-valuemax={names.length}
        aria-valuenow={current + 1}
        aria-valuetext={`${idle ? (first ? text.firstItem(name) : text.lastItem(name)) : name}, ${describe(current)}`}
        onKeyDown={move}
        {...handlers}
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
      {open !== null && node && width > 0 && (
        <ChartTooltip
          anchor={node}
          marks={marks(open)}
          side={tooltipSides[layout]}
          onDismiss={selection.dismiss}
          className={tooltipClassName}
          // The one row of a slice already has its name.
          title={layout === "around" ? undefined : names[open]}
          note={[details?.[open], note?.(open)].filter(Boolean).join(" · ")}
          rows={rows(open)}
          {...{ pointer, width }}
        />
      )}
    </>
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
