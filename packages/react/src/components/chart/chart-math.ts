import type { ChartCurve, ChartRange } from "./chart-types";

/** Geometry shared by the charts. Nothing here reads the DOM, so unit tests can import it. */
export type ChartValue = number | null;

export interface ChartScale {
  min: number;
  max: number;
  ticks: number[];
}

/** Removes floating point noise such as 0.30000000000000004, and turns -0 into 0. */
function clean(value: number, step: number) {
  const rounded = Number(value.toPrecision(12));
  // Never discard the digits that distinguish neighbouring ticks on a zoomed axis.
  return (Math.abs(rounded - value) < step * 1e-6 ? rounded : value) + 0;
}

/** Digits after the decimal point, also of a value written like 1e-7. */
function decimals(value: number) {
  const [, digits = "", power = "0"] = /(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value))!;
  return Math.max(0, digits.length - Number(power));
}

/** The sum of the values there are, as precise as they are: 0.1 and 0.2 make 0.3. null when there are none. */
export function sumOf(values: readonly ChartValue[]): ChartValue {
  const known = values.filter((value) => value !== null);
  if (!known.length) return null;
  const sum = known.reduce((total, value) => total + value, 0), places = Math.max(...known.map(decimals));
  // Parts such as 100 / 3 have more digits than a sum can keep.
  return places ? Number(Number(sum.toFixed(Math.min(100, places))).toPrecision(15)) + 0 : sum;
}

/** The smallest step of 1, 2 or 5 × 10ⁿ that needs at most four intervals. Counts never use a step below 1. */
function tickStep(low: number, high: number, integer: boolean) {
  const power = 10 ** Math.floor(Math.log10((high - low) / 4));
  const step = [1, 2, 5, 10, 20].map((unit) => unit * power)
    .find((unit) => stepsTo(high, unit) - stepsFrom(low, unit) <= 4) ?? 20 * power;
  return integer ? Math.max(1, step) : step;
}

/** Whole steps at or below low, and at or above high, ignoring floating point noise. */
const stepsFrom = (low: number, step: number) => Math.floor(low / step + 1e-9);
const stepsTo = (high: number, step: number) => Math.ceil(high / step - 1e-9);

/** Round ticks that cover low and high. A range of nothing keeps only the baseline. */
export function niceScale(low: number, high: number, integer: boolean): ChartScale {
  if (!(high > low)) return { min: 0, max: 1, ticks: [0] };
  const step = tickStep(low, high, integer);
  const first = stepsFrom(low, step), last = stepsTo(high, step);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || last <= first) {
    return { min: low, max: high, ticks: [low, high] };
  }
  const ticks = Array.from({ length: last - first + 1 }, (_, index) => clean((first + index) * step, step));
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/** Keeps the ends the app asked for and adds the round ticks between them. */
export function exactScale(low: number, high: number, integer: boolean): ChartScale {
  const step = tickStep(low, high, integer);
  const ticks = [low];
  for (let index = Math.ceil(low / step); Number.isSafeInteger(index) && index * step < high; index++) {
    const tick = clean(index * step, step);
    if (tick - low >= step / 2 && high - tick >= step / 2) ticks.push(tick);
  }
  return { min: low, max: high, ticks: [...ticks, high] };
}

/** The range of the data for an axis that may start above zero. Equal values get room on both sides. */
export function dataScale(values: readonly number[]): ChartScale {
  const low = Math.min(...values), high = Math.max(...values), integer = values.every(Number.isInteger);
  if (high > low) return niceScale(low, high, integer);
  const room = integer ? 1 : Math.abs(low) * 0.1 || 1;
  return niceScale(low >= 0 ? Math.max(0, low - room) : low - room, high + room, integer);
}

/** The axis of the drawn values. A pair sets both ends, and a value outside it widens them. */
export function valueScale(drawn: readonly number[], domain: "zero" | "auto" | readonly [min: number, max: number]): ChartScale {
  if (!drawn.length) return niceScale(0, 0, true);
  const low = Math.min(...drawn), high = Math.max(...drawn), whole = drawn.every(Number.isInteger);
  if (typeof domain !== "string" && domain.every(Number.isFinite) && domain[0] < domain[1]) {
    return exactScale(Math.min(domain[0], low), Math.max(domain[1], high), whole);
  }
  return domain === "auto" ? dataScale(drawn) : niceScale(Math.min(0, low), Math.max(0, high), whole);
}

/** Moves line-end labels apart without changing their order. The lines keep their real positions. */
export function spreadLabels(targets: readonly number[], gap: number, bottom: number): number[] {
  const order = targets.map((_, index) => index).sort((a, b) => targets[a] - targets[b] || a - b);
  const places = [...targets];
  for (let i = 1; i < order.length; i++) places[order[i]] = Math.max(places[order[i]], places[order[i - 1]] + gap);
  let limit = bottom;
  for (let i = order.length - 1; i >= 0; i--) {
    places[order[i]] = Math.min(places[order[i]], limit);
    limit = places[order[i]] - gap;
  }
  return places;
}

/** Consecutive indexes with data. null ends a run, 0 stays an observed value. */
export function runs(values: readonly ChartValue[]): number[][] {
  const result: number[][] = [];
  values.forEach((value, index) => {
    if (value === null) return;
    const last = result[result.length - 1];
    if (last && last[last.length - 1] === index - 1) last.push(index);
    else result.push([index]);
  });
  return result;
}

export interface Point {
  x: number;
  y: number;
}

/** Preserve the entry, both extremes and exit of each pixel column, in observation order.
 * Work inside a single run so gaps never disappear. Picking and exports still use all rows. */
function pixelSamples(run: number[], values: readonly ChartValue[], x: (index: number) => number) {
  if (run.length < 5 || x(run[4]) - x(run[0]) >= 1) return run;
  const kept: number[] = [];
  let start = 0;
  while (start < run.length) {
    const pixel = Math.floor(x(run[start]));
    let low = start, high = start, end = start;
    while (end + 1 < run.length && Math.floor(x(run[end + 1])) === pixel) {
      end++;
      if (values[run[end]]! < values[run[low]]!) low = end;
      if (values[run[end]]! > values[run[high]]!) high = end;
    }
    for (const at of [start, Math.min(low, high), Math.max(low, high), end]) {
      if (kept[kept.length - 1] !== run[at]) kept.push(run[at]);
    }
    start = end + 1;
  }
  return kept;
}

/** The drawn points of each run, so a line, its fill and its labels all start from the same places. */
export const runPoints = (values: readonly ChartValue[], x: (index: number) => number, y: (value: number) => number): Point[][] =>
  runs(values).map((run) => pixelSamples(run, values, x).map((index) => ({ x: x(index), y: y(values[index] ?? 0) })));

/**
 * Heights of the two control points between each point and the next one, a third of the way in from both.
 * The rise at a point is at most twice the smaller rise beside it, and zero at a peak or on a level part.
 * That keeps every part between its two values. The points of a run are evenly spaced.
 */
function smoothControls(points: readonly Point[]): [number, number][] {
  const rises = points.slice(1).map((point, index) => point.y - points[index].y);
  const inner = (before: number, after: number) => (before * after > 0
    ? Math.sign(before) * Math.min(2 * Math.abs(before), 2 * Math.abs(after), Math.abs(before + after) / 2) : 0);
  const slopes = points.map((_, index) => (index && index < rises.length ? inner(rises[index - 1], rises[index]) : 0));
  if (rises.length === 1) slopes.fill(rises[0]);
  else if (rises.length) {
    slopes[0] = (3 * rises[0] - slopes[1]) / 2;
    slopes[rises.length] = (3 * rises[rises.length - 1] - slopes[rises.length - 1]) / 2;
  }
  return rises.map((_, index) => [points[index].y + slopes[index] / 3, points[index + 1].y - slopes[index + 1] / 3]);
}

/** Path data through the points of one run, without the command that leads to its first point. */
function trace(points: readonly Point[], curve: ChartCurve): string {
  const controls = curve === "smooth" ? smoothControls(points) : [];
  return points.map(({ x, y }, index) => {
    if (!index) return `${x} ${y}`;
    const from = points[index - 1];
    if (curve === "step") return `L${x} ${from.y}L${x} ${y}`;
    if (curve !== "smooth") return `L${x} ${y}`;
    const third = (x - from.x) / 3, [start, end] = controls[index - 1];
    return `C${from.x + third} ${start} ${x - third} ${end} ${x} ${y}`;
  }).join("");
}

/** One path for a whole line. Every run starts anew, so a missing value leaves a gap. */
export const linePath = (parts: readonly (readonly Point[])[], curve: ChartCurve) =>
  parts.map((points) => `M${trace(points, curve)}`).join("");

/** The area between one run and the zero line. Its edge is the line itself. */
export const areaPath = (points: readonly Point[], zero: number, curve: ChartCurve) =>
  `M${points[0].x} ${zero}L${trace(points, curve)}L${points[points.length - 1].x} ${zero}Z`;

/** Boxes that follow one run closely enough to keep a label off its line. */
export function lineRects(points: readonly Point[], curve: ChartCurve): Rect[] {
  const controls = curve === "smooth" ? smoothControls(points) : [];
  return points.flatMap((from, index): Rect[] => {
    const to = points[index + 1];
    if (!to) return [{ x: from.x - 5, y: from.y - 5, width: 10, height: 10 }];
    const width = to.x - from.x, high = Math.min(from.y, to.y), rise = Math.abs(to.y - from.y);
    if (curve === "step") return [{ x: from.x, y: from.y - 4, width, height: 8 }, { x: to.x - 4, y: high - 4, width: 8, height: rise + 8 }];
    const slices = Math.max(1, Math.ceil(width / 12));
    const at = (slice: number) => {
      const part = slice / slices, rest = 1 - part;
      if (curve !== "smooth") return from.y + (to.y - from.y) * part;
      const [start, end] = controls[index];
      return rest ** 3 * from.y + 3 * rest ** 2 * part * start + 3 * rest * part ** 2 * end + part ** 3 * to.y;
    };
    // The line only rises or only falls between two points, so the ends of a slice hold all of it.
    return Array.from({ length: slices }, (_, slice) => ({
      x: from.x + (width * slice) / slices, y: Math.min(at(slice), at(slice + 1)) - 4,
      width: width / slices, height: Math.abs(at(slice + 1) - at(slice)) + 8,
    }));
  });
}

/** Points that keep a marker on every line: both ends of each run and the points around a crossing. */
export function markedPoints(series: readonly (readonly ChartValue[])[]): Set<number>[] {
  const marked = series.map((values) => new Set(runs(values).flatMap((run) => [run[0], run[run.length - 1]])));
  for (let a = 0; a < series.length; a++) {
    for (let b = a + 1; b < series.length; b++) {
      // The last point where the two lines were apart, and which one was higher.
      let before: { index: number; sign: number } | null = null;
      series[a].forEach((value, index) => {
        const other = series[b][index];
        if (value === null || other === null) { before = null; return; }
        const sign = Math.sign(value - other);
        if (!sign) return;
        if (before && before.sign !== sign) {
          for (let point = before.index; point <= index; point++) { marked[a].add(point); marked[b].add(point); }
        }
        before = { index, sign };
      });
    }
  }
  return marked;
}

/** Share of the total per value. A total of zero has no share, which differs from 0%. */
export function shares(values: readonly number[]): ChartValue[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => (total > 0 ? value / total : null));
}

/**
 * A slightly generous width of a label. Labels are dropped or wrapped by this estimate,
 * so it must not be smaller than the drawn text.
 */
export function textWidth(text: string, em: number) {
  let width = 0;
  for (const char of text) width += char >= "\u1100" ? 0.98 : /[A-Z%&@]/.test(char) ? 0.8 : 0.62;
  return width * em;
}

/** Indexes of the first and last item of a range, whichever end comes first. null while one of them is not there. */
export function rangeIndexes(ids: readonly string[], range: ChartRange | null | undefined): [number, number] | null {
  if (!range) return null;
  const start = ids.indexOf(range.start), end = ids.indexOf(range.end);
  return start < 0 || end < 0 ? null : [Math.min(start, end), Math.max(start, end)];
}

/** Below this width a plot leaves its lines and bars too little room, so names beside it move above or below. */
export const minPlot = 300;

/**
 * Where a legend is drawn in a chart of a known width. A list on the right goes below the plot when
 * it would leave less than `room`. The estimate depends on nothing the place changes, so it settles.
 */
export function legendPlace(legend: string, width: number, names: readonly string[], em: number, room = minPlot): "top" | "bottom" | "right" {
  if (legend !== "right") return legend === "bottom" ? "bottom" : "top";
  return width > 0 && width - legendList(names, em) < room ? "bottom" : "right";
}

/** Width of a list on the right: the names, the mark with its space, and the gap between the plot and the list. */
export function legendList(names: readonly string[], em: number) {
  return Math.max(...names.map((name) => textWidth(name, em))) + 16 + 16;
}

const ellipsis = "…";

/** Up to two lines inside max. Breaks between words first and shortens what is still too long. */
export function wrapLabel(text: string, max: number, em: number): string[] {
  if (textWidth(text, em) <= max) return [text];
  const cut = (value: string) => {
    if (textWidth(value, em) <= max) return value;
    let kept = "";
    for (const char of value) {
      if (textWidth(kept + char + ellipsis, em) > max) break;
      kept += char;
    }
    return kept.trimEnd() + ellipsis;
  };
  const words = text.split(" ");
  let first = "";
  while (words.length && textWidth(first ? `${first} ${words[0]}` : words[0], em) <= max) {
    first = first ? `${first} ${words.shift()}` : words.shift()!;
  }
  return first ? [first, cut(words.join(" "))] : [cut(text)];
}

export interface AxisLabel {
  index: number;
  text: string;
  x: number;
}

/**
 * Names under a horizontal category axis. Short names are used while all of them fit;
 * otherwise every nth full name is kept, so a lone "3주" never loses its month.
 */
export function axisLabels({ short, full, center, width, em }: {
  short: readonly string[];
  full: readonly string[];
  center: (index: number) => number;
  width: number;
  em: number;
}): AxisLabel[] {
  const place = (text: string, index: number): AxisLabel => {
    // The first and last names stay inside the chart even when they are wider than their slot.
    const half = Math.min(width, textWidth(text, em)) / 2;
    return { index, text, x: Math.min(width - half, Math.max(half, center(index))) };
  };
  const fit = (labels: readonly AxisLabel[]) => labels.every((label, index) => !index ||
    label.x - labels[index - 1].x >= (textWidth(label.text, em) + textWidth(labels[index - 1].text, em)) / 2 + em * 0.4);
  const all = short.map(place);
  if (fit(all)) return all;
  for (let every = 2; every < full.length; every++) {
    const some: AxisLabel[] = [];
    for (let index = 0; index < full.length; index += every) some.push(place(full[index], index));
    if (!fit(some)) continue;
    const last = place(full[full.length - 1], full.length - 1);
    return some[some.length - 1].index !== last.index && fit([...some, last]) ? [...some, last] : some;
  }
  return [place(full[0], 0)];
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Whether two boxes overlap, or lie side by side with less than `gap` between them. */
export const near = (a: Rect, b: Rect, gap: number) =>
  a.x - gap < b.x + b.width && b.x - gap < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The first place that touches nothing already drawn, or null when every place is taken. */
export function freePlace(places: readonly Rect[], taken: readonly Rect[]): Rect | null {
  return places.find((place) => taken.every((other) =>
    place.x + place.width <= other.x || other.x + other.width <= place.x ||
    place.y + place.height <= other.y || other.y + other.height <= place.y)) ?? null;
}

export type ChartTooltipSide = "beside" | "below" | "above" | "around";

/** Space between a tooltip and the item it leaves free, and between it and a cursor. */
const itemGap = 8, cursorGap = 16;
/** A finger covers more than its contact point. */
const fingerGap = 24;

/**
 * Where a tooltip goes without covering the item it describes: beside a column, below a row and
 * above a part of a bar. It follows the cursor and changes sides when there is no room left.
 * A slice is too large to leave free, so there it stays above the cursor, or above the middle of the slice.
 * Touch and a chart too narrow for either side get it above. Everything is in viewport pixels.
 */
export function tooltipPlace({ side, item, chart, size, view, pointer, touch = false }: {
  side: ChartTooltipSide;
  item: Rect;
  chart: Rect;
  size: { width: number; height: number };
  /** The visible area without its margins. */
  view: { left: number; top: number; right: number; bottom: number };
  pointer?: { x: number; y: number };
  touch?: boolean;
}): { x: number; y: number } {
  const end = item.x + item.width, middle = item.x + (item.width - size.width) / 2;
  const stack = (first: "above" | "below", box: Rect, gap: number) => {
    const above = box.y - gap - size.height, below = box.y + box.height + itemGap;
    const fitsAbove = above >= view.top, fitsBelow = below + size.height <= view.bottom;
    return (first === "above" ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove) ? above : below;
  };
  const after = pointer ? pointer.x + cursorGap : end + itemGap;
  const before = (pointer ? pointer.x - cursorGap : item.x - itemGap) - size.width;
  let x = middle, y: number;
  if (side === "beside") {
    const free = (left: number) => left >= end + itemGap || left + size.width <= item.x - itemGap;
    const right = free(after) ? after : end + itemGap, left = free(before) ? before : item.x - itemGap - size.width;
    const fits = touch ? null : right + size.width <= view.right ? right : left >= view.left ? left : null;
    x = fits ?? middle;
    y = fits === null ? stack("above", chart, itemGap) : (pointer ? pointer.y : chart.y + chart.height / 2) - size.height / 2;
  } else if (side === "around") {
    // The box around a cursor holds the arrow, which hangs below its point.
    y = stack("above", pointer ? { x: pointer.x, y: pointer.y, width: 0, height: cursorGap } : item, touch ? fingerGap : itemGap);
    if (pointer) x = pointer.x - size.width / 2;
  } else {
    y = touch ? stack("above", item, fingerGap) : stack(side, item, itemGap);
    if (side === "below" && !touch) x = pointer ? (after + size.width <= view.right ? after : before) : item.x + cursorGap;
    else if (pointer && !touch) x = pointer.x - size.width / 2;
  }
  const inside = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));
  return { x: inside(x, view.left, view.right - size.width), y: inside(y, view.top, view.bottom - size.height) };
}

/** The part of a bar at a position. A part narrower than `reach` is also found that far around its middle. */
export function partAt(position: number, parts: readonly { start: number; end: number }[], reach: number): number | null {
  let found: number | null = null, nearest = reach / 2;
  parts.forEach(({ start, end }, index) => {
    if (end <= start || end - start >= reach) return;
    const distance = Math.abs(position - (start + end) / 2);
    if (distance < nearest) { found = index; nearest = distance; }
  });
  if (found !== null) return found;
  const inside = parts.findIndex(({ start, end }) => start <= position && position < end);
  return inside < 0 ? null : inside;
}

/** A part of a circle. Angles are in radians, clockwise from the top. */
export interface Slice {
  inner: number;
  outer: number;
  start: number;
  end: number;
}

const turn = 2 * Math.PI;

/** A position at a distance from the center of a circle. */
export const onCircle = (center: Point, distance: number, angle: number): Point =>
  ({ x: center.x + distance * Math.sin(angle), y: center.y - distance * Math.cos(angle) });

/** Distance from the center and angle of a position. */
export function fromCenter(center: Point, { x, y }: Point) {
  const angle = Math.atan2(x - center.x, center.y - y);
  return { distance: Math.hypot(x - center.x, y - center.y), angle: angle < 0 ? angle + turn : angle };
}

/** Whether a gap comes out of a slice. One too thin for it is drawn whole. */
export const sliceCut = ({ outer, start, end }: Slice, gap: number, inset = 0) =>
  gap > 0 && gap / 2 + inset < outer - inset && outer * (end - start) > 2 * gap;

/**
 * The outline of a slice. The gap to its neighbours comes out of both sides and has the same width all the
 * way, so the middle of the gap stays at the exact share. `grow` moves the outer edge alone. `inset` moves the
 * edges inward to hold half a line, except a side that touches its neighbour, where both draw the same line.
 * A slice without an angle has an empty outline.
 */
export function slicePath(center: Point, slice: Slice, gap: number, { grow = 0, inset = 0 } = {}): string {
  const { start, end } = slice;
  if (!(end > start)) return "";
  const outer = slice.outer + grow - inset, inner = slice.inner > 0 ? slice.inner + inset : 0;
  const at = (distance: number, angle: number) => { const { x, y } = onCircle(center, distance, angle); return `${x} ${y}`; };
  const arc = (radius: number, from: number, to: number) =>
    `A${radius} ${radius} 0 ${Math.abs(to - from) > Math.PI ? 1 : 0} ${to > from ? 1 : 0} ${at(radius, to)}`;
  const sweep = end - start, half = sweep / 2, middle = start + half;
  if (sweep > turn - 1e-9) {
    const ring = (radius: number, way: number) =>
      `M${at(radius, 0)}${arc(radius, 0, way * Math.PI)}A${radius} ${radius} 0 0 ${way > 0 ? 1 : 0} ${at(radius, 0)}Z`;
    return ring(outer, 1) + (inner > 0 ? ring(inner, -1) : "");
  }
  const side = sliceCut(slice, gap, inset) ? gap / 2 + inset : 0;
  const cut = Math.asin(side / outer), innerCut = inner > side ? Math.asin(side / inner) : half;
  const edge = `M${at(outer, start + cut)}${arc(outer, start + cut, end - cut)}L`;
  if (innerCut < half) return `${edge}${at(inner, end - innerCut)}${arc(inner, end - innerCut, start + innerCut)}Z`;
  // Both sides meet before they reach the hole, or at the center of a pie.
  const tip = half < Math.PI / 2 ? Math.min(outer, side / Math.sin(half)) : side;
  return `${edge}${at(Math.max(inner, tip), middle)}Z`;
}

/** Whether a box lies inside a slice, clear of both straight edges. */
export function sliceHolds(center: Point, { inner, outer, start, end }: Slice, box: Rect, side = 0): boolean {
  const right = box.x + box.width, bottom = box.y + box.height;
  const nearest = { x: Math.max(box.x, Math.min(center.x, right)), y: Math.max(box.y, Math.min(center.y, bottom)) };
  if (fromCenter(center, nearest).distance < inner) return false;
  return [[box.x, box.y], [right, box.y], [box.x, bottom], [right, bottom]].every(([x, y]) => {
    const { distance, angle } = fromCenter(center, { x, y });
    if (distance > outer || angle < start || angle > end) return false;
    return !side || distance * Math.sin(Math.min(angle - start, end - angle, Math.PI / 2)) >= side;
  });
}

/** Whether two straight lines cross between their ends. */
function crosses(a: Point, b: Point, c: Point, d: Point) {
  const side = (from: Point, to: Point, { x, y }: Point) => (to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** Distance from a position to a straight line between two others. */
function awayFrom({ x, y }: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y, length = dx * dx + dy * dy;
  const part = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length)) : 0;
  return Math.hypot(x - a.x - part * dx, y - a.y - part * dy);
}

/** From the middle of a marker to the start of its line, which leaves a little space, and to any other line. */
const markerSpace = 8, markerClear = 6.5;

/** The line from a slice to its label: it leaves the circle, bends once and ends at the text. */
export interface SliceLabel {
  index: number;
  /** The edge of the slice, or just past its marker. */
  from: Point;
  bend: Point;
  end: Point;
}

/**
 * Labels in one column on each side of a circle. Those of a column move apart only up and down and keep the
 * order of their slices. The line of a label runs straight out to the ring at `bend`, which holds the markers,
 * and stays outside it from there. So it crosses no other line, marker or label.
 * The smallest shares go first while a column is too short, or while a line would run back into the ring or
 * start on the one beside it.
 * A label that had to move further than its straight part reaches gets its bend at its own height instead, so
 * the line still runs level to the text. It keeps the slanted line where the level one would meet another.
 */
export function sliceLabels(center: Point, slices: readonly Slice[], { shown, markers = [], bend, column, line, height }: {
  /** Indexes of the slices with a label. */
  shown: readonly number[];
  /** The middle of the marker beside each slice that has one, by the index of the slice. */
  markers?: readonly (Point | undefined)[];
  /** Distance from the center to the bends, and to the ends of the lines on either side. */
  bend: number;
  column: number;
  /** Height of one label, and the height for all of them. */
  line: number;
  height: number;
}): SliceLabel[] {
  const sweep = (index: number) => slices[index].end - slices[index].start;
  // A whole circle has no middle, so its line runs straight to the right.
  const middle = (index: number) => (sweep(index) > turn - 1e-9 ? turn / 4 : slices[index].start + sweep(index) / 2);
  /** Moves labels down until none touch, and back up from the lower end. */
  const spread = (heights: readonly number[]) => spreadLabels(heights, line, height - line / 2);
  /** Moves the bends of slanted lines to the height of their labels, wherever nothing is in the way. */
  const level = (labels: SliceLabel[], side: number) => {
    /** A line starts past its own marker, and a bend beside the marker leaves nothing to draw before it. */
    const start = (label: SliceLabel): SliceLabel => {
      const marker = markers[label.index];
      if (!marker) return label;
      const dx = label.bend.x - marker.x, dy = label.bend.y - marker.y, length = Math.hypot(dx, dy);
      const part = markerSpace / length;
      return { ...label, from: length > markerSpace + 0.01 ? { x: marker.x + dx * part, y: marker.y + dy * part } : label.bend };
    };
    const drawn = labels.map(start);
    // One that moves may clear the way for another, so all are tried again until none moves.
    for (let changed = true; changed;) changed = labels.map((label, at) => {
      const { index, from, bend: slanted, end } = label;
      if (Math.abs(drawn[at].bend.y - end.y) < 1e-6) return false;
      const y = end.y - center.y, away = Math.abs(slanted.x - center.x);
      // On the ring where the label moved toward the middle of the chart, or as far to the side as the straight part went.
      const inward = Math.abs(slanted.y - center.y) > Math.abs(y);
      const x = inward ? Math.sqrt(Math.max(0, bend * bend - y * y)) : away;
      const moved = start({ ...label, bend: { x: center.x + side * x, y: end.y } });
      // The first part must leave the circle at once, or it would run over the slices beside it.
      const outward = (from.x - center.x) * (moved.bend.x - from.x) + (from.y - center.y) * (moved.bend.y - from.y) >= 0;
      const free = x < column && Math.hypot(x, y) >= bend - 1 && outward
        && markers.every((marker, other) => !marker || other === index
          || Math.min(awayFrom(marker, moved.from, moved.bend), awayFrom(marker, moved.bend, end)) >= markerClear)
        && drawn.every((other, place) => place === at || (
          !crosses(moved.from, moved.bend, other.from, other.bend) && !crosses(moved.from, moved.bend, other.bend, other.end)
          && !crosses(moved.bend, end, other.from, other.bend) && !crosses(moved.bend, end, other.bend, other.end)));
      if (free) drawn[at] = moved;
      return free;
    }).some(Boolean);
    return drawn;
  };
  return [1, -1].flatMap((side) => {
    // From the top down, also where rounding puts two bends at the same height.
    let kept = shown.filter((index) => (middle(index) < Math.PI) === (side > 0)).sort((a, b) => side * (middle(a) - middle(b)));
    for (;;) {
      const heights = kept.map((index) => onCircle(center, bend, middle(index)).y);
      // Labels that would touch move away from the middle of the chart, where their lines have room.
      const down = spread(heights), up = spread(heights.map((y) => height - y).reverse()).reverse();
      const labels = kept.map((index, at): SliceLabel => {
        const angle = middle(index), y = heights[at] < center.y ? height - up[at] : down[at];
        // Then the straight part gets longer, so the rest still runs level to the text.
        const level = (center.y - y) / Math.cos(angle), longest = bend / Math.abs(Math.sin(angle));
        return {
          index, from: onCircle(center, slices[index].outer, angle), end: { x: center.x + side * column, y },
          bend: onCircle(center, Math.min(Math.max(level, bend - 1), longest), angle),
        };
      });
      // A line may run a pixel or two inside the ring, where it still misses the markers but may meet the line above.
      const clear = ({ from, bend: at, end }: SliceLabel, position: number) => {
        const x = at.x - center.x, y = at.y - center.y, dx = end.x - at.x, dy = end.y - at.y;
        const above = labels[position - 1];
        return (x * dx + y * dy >= 0 || Math.abs(x * dy - y * dx) / Math.hypot(dx, dy) >= bend - 2)
          && !(above && (Math.hypot(from.x - above.from.x, from.y - above.from.y) < 2 || crosses(above.bend, above.end, from, at) || crosses(above.bend, above.end, at, end)));
      };
      if (kept.length * line <= height && labels.every(clear)) return level(labels, side);
      const smallest = kept.reduce((least, index) => (sweep(index) < sweep(least) ? index : least));
      kept = kept.filter((index) => index !== smallest);
    }
  });
}

export const slotCount = 4;

/**
 * The color, marker and line pattern slot of each series by key. A known key keeps its slot
 * when other series are removed or reordered. `fixed` slots come from an explicit marker.
 * Series past the last slot share `rest`, or start over from the first slot without it.
 */
export function assignSlots(
  known: Readonly<Record<string, number>>,
  items: readonly { key: string; fixed?: number }[],
  rest?: number,
): Readonly<Record<string, number>> {
  const next: Record<string, number> = { ...known };
  const fixed = new Set(items.flatMap((item) => item.fixed ?? []));
  let changed = false;
  const slots = Array.from({ length: slotCount }, (_, index) => index);
  items.forEach((item, position) => {
    if (item.fixed !== undefined) {
      if (next[item.key] !== item.fixed) { next[item.key] = item.fixed; changed = true; }
      return;
    }
    const current = next[item.key];
    if (current !== undefined && !fixed.has(current)) return;
    const listed = items.map((other) => (other.key === item.key ? undefined : next[other.key]));
    const remembered = Object.entries(next).map(([key, slot]) => (key === item.key ? undefined : slot));
    const slot = slots.find((index) => !fixed.has(index) && !remembered.includes(index))
      ?? slots.find((index) => !fixed.has(index) && !listed.includes(index))
      ?? rest ?? position % slotCount;
    if (slot !== current) { next[item.key] = slot; changed = true; }
  });
  return changed ? next : known;
}
