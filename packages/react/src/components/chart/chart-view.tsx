import * as React from "react";
import { useValue } from "../../shared/use-value";
import type { ChartMessages } from "../locale/messages";
import { rangeIndexes } from "./chart-math";
import type { ChartRange, ChartViewProps } from "./chart-types";

const leave = (key: string) => (current: string | null) => (current === key ? null : current);

/**
 * The series that are drawn. Colors and markers are assigned from the whole list, so the ones that stay
 * look the same while another is hidden.
 */
export function useSeriesView<Series extends { key: string }>(
  series: readonly Series[],
  { hiddenSeries, defaultHiddenSeries = [], onHiddenSeriesChange }: Pick<ChartViewProps, "hiddenSeries" | "defaultHiddenSeries" | "onHiddenSeriesChange">,
  /** Leaves out what the legend points to. */
  plain: boolean,
) {
  // The lists are only read, and every change makes a new one.
  const [hidden, setHidden] = useValue(hiddenSeries as string[] | undefined, defaultHiddenSeries as string[], onHiddenSeriesChange);
  const isHidden = (key: string) => hidden.includes(key);
  /** Indexes of the shown series. */
  const columns = series.flatMap((item, column) => (isHidden(item.key) ? [] : [column]));
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);
  const hover = React.useCallback((key: string, on: boolean) => setHovered(on ? key : leave(key)), []);
  const focus = React.useCallback((key: string, on: boolean) => {
    // When Tab moves the ring, a stationary pointer must not keep a different series highlighted.
    if (on) setHovered(null);
    setFocused(on ? key : leave(key));
  }, []);
  const pointed = hovered ?? focused;
  /** The series to find in the plot. A hidden one and a single one have nothing to stand out from. */
  const found = !plain && columns.length > 1 && columns.some((column) => series[column].key === pointed) ? pointed : null;
  return {
    isHidden,
    columns,
    found,
    /** State attributes for the shapes and numbers of a series while one is looked for. */
    stateOf: (key: string) => ({
      "data-highlighted": found === key || undefined,
      "data-dimmed": (found !== null && found !== key) || undefined,
    }),
    hover,
    focus,
    toggle: (key: string) => setHidden(isHidden(key) ? hidden.filter((item) => item !== key) : [...hidden, key]),
    showAll: () => setHidden([]),
  };
}
type SeriesView = ReturnType<typeof useSeriesView>;

/** The shown part of the categories. Its ends are keys, so new values or another order never move it to other items. */
export function useChartRange(
  ids: readonly string[], enabled: boolean,
  { range, defaultRange = null, onRangeChange }: Pick<ChartViewProps, "range" | "defaultRange" | "onRangeChange">,
) {
  const [chosen, choose, resetChosen] = useValue<ChartRange | null>(range, defaultRange, onRangeChange);
  const [drag, setDrag] = React.useState<ChartRange | null>(null);
  const found = rangeIndexes(ids, chosen), last = ids.length - 1;
  // Like a chosen item, a range that left the data does not come back with it. Data that is still loading keeps it.
  if (ids.length > 0 && range === undefined && chosen && !found) resetChosen(null);
  const [from, to] = (enabled && found) || [0, last];
  const dragged = rangeIndexes(ids, drag);
  /** Shows the items between two indexes, whichever comes first. All of them are the full range. */
  const showAt = (a: number, b: number) => {
    const start = Math.min(a, b), end = Math.max(a, b);
    if (start === from && end === to) return;
    choose(start === 0 && end === last ? null : { start: ids[start], end: ids[end] });
  };
  return {
    from,
    to,
    zoomed: from > 0 || to < last,
    /** Keys of the shown items. */
    ids: ids.slice(from, to + 1),
    /** Ends of the range being dragged, counted from the first shown item. */
    draft: dragged && dragged[0] !== dragged[1] ? [dragged[0] - from, dragged[1] - from] as const : null,
    drag: (start: string, end: string) => setDrag({ start, end }),
    stopDrag: () => setDrag(null),
    show: (start: string, end: string) => {
      const next = rangeIndexes(ids, { start, end });
      if (next) showAt(...next);
    },
    showAt,
    showAll: () => showAt(0, last),
  };
}
export type ChartRangeState = ReturnType<typeof useChartRange>;

type PointerHandlers = Record<
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerLeave" | "onPointerCancel",
  (event: React.PointerEvent<HTMLElement>) => void
>;

/** A press that moves less than this still chooses one item, also where two items meet. */
const dragDistance = 6;

/**
 * A sideways drag marks a range and everything else stays with `reading`. A vertical touch scrolls the page:
 * the browser cancels the pointer then, which drops the range.
 */
export function useRangeDrag(range: ChartRangeState | undefined, reading: PointerHandlers, itemAt: (event: React.PointerEvent<HTMLElement>) => number | null) {
  const press = React.useRef<{ pointer: number; from: string; x: number; state: "pressed" | "dragged" | "cancelled" } | null>(null);
  const cancel = () => {
    if (press.current?.state !== "dragged") return false;
    press.current.state = "cancelled";
    range?.stopDrag();
    return true;
  };
  if (!range) return { handlers: reading, cancel };
  const own = (event: React.PointerEvent) => (press.current?.pointer === event.pointerId ? press.current : null);
  const drop = (event: React.PointerEvent<HTMLElement>) => {
    if (!own(event)) return;
    press.current = null;
    range.stopDrag();
    reading.onPointerLeave(event);
  };
  const handlers: PointerHandlers & Pick<React.DOMAttributes<HTMLElement>, "onLostPointerCapture"> = {
    onPointerDown: (event) => {
      // A second finger leaves the range of the first one alone.
      if (press.current && !own(event)) return;
      reading.onPointerDown(event);
      const item = itemAt(event);
      if (event.button || item === null) return;
      press.current = { pointer: event.pointerId, from: range.ids[item], x: event.clientX, state: "pressed" };
      // Moves outside the plot still reach it, so the range runs to its first or last item.
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event) => {
      const current = own(event);
      if (!current) { if (!press.current) reading.onPointerMove(event); return; }
      if (current.state === "cancelled") return;
      const item = itemAt(event);
      if (item === null) return;
      if (current.state === "pressed") {
        if (range.ids[item] === current.from || Math.abs(event.clientX - current.x) < dragDistance) { reading.onPointerMove(event); return; }
        current.state = "dragged";
        reading.onPointerLeave(event);
      }
      range.drag(current.from, range.ids[item]);
    },
    onPointerUp: (event) => {
      const current = own(event);
      if (!current) { if (!press.current) reading.onPointerUp(event); return; }
      press.current = null;
      const item = itemAt(event);
      if (current.state === "pressed") {
        // The capture also reports a release somewhere else on the page, which chooses nothing.
        const box = event.currentTarget.getBoundingClientRect();
        const inside = event.clientX >= box.left && event.clientX <= box.left + box.width && event.clientY >= box.top && event.clientY <= box.top + box.height;
        if (inside) reading.onPointerUp(event);
        else reading.onPointerLeave(event);
        return;
      }
      range.stopDrag();
      // Back on the item it started from, a drag marks nothing.
      if (current.state === "dragged" && item !== null && range.ids[item] !== current.from) range.show(current.from, range.ids[item]);
    },
    onPointerLeave: (event) => { if (!press.current) reading.onPointerLeave(event); },
    onPointerCancel: (event) => { if (press.current) drop(event); else reading.onPointerCancel(event); },
    onLostPointerCapture: drop,
  };
  return { handlers, cancel };
}

/** Edges and inner space of a legend button, which its name does not include. */
export const togglePadding = 18;

/** The name of a series beside its mark. With `view` it is a button that shows and hides the series. */
export function ChartKey({ name, view, emphasized, label, children, after }: {
  name: string;
  view?: SeriesView;
  emphasized?: boolean;
  label: string;
  /** The mark. */
  children: React.ReactNode;
  after?: React.ReactNode;
}) {
  const state = { "data-emphasized": emphasized || undefined };
  if (!view) return <span className="idsChart-key" {...state}>{children}{label}{after}</span>;
  return <ChartToggle {...{ name, view }} {...state}>{children}<span className="idsChart-toggleName">{label}</span>{after}</ChartToggle>;
}

/** While the mouse or the keyboard is on it, its series stands out in the plot of the same chart. */
function ChartToggle({ name, view, ...props }: { name: string; view: SeriesView; children: React.ReactNode; "data-emphasized"?: boolean }) {
  const { hover, focus } = view;
  // A button that is removed reports neither the mouse nor the focus leaving it.
  React.useEffect(() => () => { hover(name, false); focus(name, false); }, [name, hover, focus]);
  const point = (event: React.PointerEvent) => { if (event.pointerType !== "touch") hover(name, true); };
  // Also after a key, which shows the focus ring of a button that a press focused.
  const follow = (event: React.SyntheticEvent<HTMLElement>) => focus(name, event.currentTarget.matches(":focus-visible"));
  return (
    <button
      type="button"
      className="idsChart-key idsChart-toggle"
      aria-pressed={!view.isHidden(name)}
      onClick={() => view.toggle(name)}
      // A finger has no hover, and its tap already shows or hides the series.
      onPointerEnter={point}
      onPointerMove={point}
      onPointerLeave={() => hover(name, false)}
      onPointerCancel={() => hover(name, false)}
      onFocus={follow}
      onKeyUp={follow}
      onBlur={() => focus(name, false)}
      {...props}
    />
  );
}

/** Brings every series back. It keeps its place while there is nothing to bring back, so the plot stays where it is. */
export function ShowAllSeries({ hidden, onShow, children }: { hidden: boolean; onShow: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="idsChart-action"
      style={hidden ? undefined : { visibility: "hidden" }}
      onClick={(event) => {
        // This button disappears, so the focus goes to the first series that comes back.
        event.currentTarget.parentElement?.querySelector<HTMLElement>('[aria-pressed="false"]')?.focus();
        onShow();
      }}
    >
      {children}
    </button>
  );
}

/** Start, end and reset of the shown range, so a range needs neither a drag nor a mouse. */
export function ChartRangeControls({ id, controls, range, names, label, text, className }: {
  /** Id of the text that names the shown range. */
  id: string;
  /** Without them only that text is there, for screen readers. */
  controls: boolean;
  range: ChartRangeState;
  /** Names of all items, also the ones outside the range. */
  names: readonly string[];
  label: string;
  text: Required<ChartMessages>;
  className?: string;
}) {
  const { from, to, draft, zoomed } = range;
  const [start, end] = draft ? [from + draft[0], from + draft[1]] : [from, to];
  const status = <span id={id} className="idsChart-status" role="status">{text.rangeStatus(names[from], names[to], to - from + 1, names.length)}</span>;
  if (!controls) return zoomed ? status : null;
  const field = (name: string, value: number, change: (index: number) => void) => (
    <label className="idsChart-rangeField">
      {name}
      {/* Not a field of the form around the chart, so a reset or a submit leaves it alone. */}
      <select className="idsChart-rangeSelect" form="" value={value} onChange={(event) => change(Number(event.target.value))}>
        {names.map((item, index) => <option key={index} value={index}>{item}</option>)}
      </select>
    </label>
  );
  return (
    <div role="group" aria-label={text.rangeGroup(label)} className={className ? `idsChart-range ${className}` : "idsChart-range"}>
      {field(text.rangeStart, start, (index) => range.showAt(index, to))}
      {field(text.rangeEnd, end, (index) => range.showAt(from, index))}
      {/* Stays focusable, so the focus is not lost when it has done its work. */}
      <button type="button" className="idsChart-action" aria-disabled={!zoomed || undefined} onClick={range.showAll}>{text.showFullRange}</button>
      {status}
    </div>
  );
}
