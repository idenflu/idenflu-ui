import { taskBar, type DayRange, type TaskLink, type TaskPlan } from "./gantt-model";
import type { RowPosition } from "./use-gantt-rows";

const turn = 10;

/** Half of the sizes in gantt-chart.css. */
export const halfHeights = { default: { bar: 10, summary: 5, milestone: 10 }, compact: { bar: 8, summary: 5, milestone: 8 } };
export type Density = keyof typeof halfHeights;

export const barKind = (plan: TaskPlan) =>
  plan.children.length ? "summary" : plan.milestone ? "milestone" : "bar";

/** Start (S) or end (F) of a bar. */
export type BarSide = "S" | "F";
export interface Point { x: number; y: number }

/** Where the rows and days are. `x` is the left edge of a day in px. */
export interface LinkSpace {
  plans: readonly TaskPlan[];
  /** Positions of the plans on screen, by row. */
  rows: readonly number[];
  range: DayRange;
  x: (day: number) => number;
  position: (row: number) => RowPosition;
  density: Density;
}

/** Side of a bar on the axis, or null without that date in the period. The bar may stand in the row of its closed parent. */
export function barEdge({ plans, rows, range, x, density }: LinkSpace, plan: TaskPlan, row: number, side: BarSide) {
  const day = side === "S" ? plan.start : plan.end;
  if (day === null || day < range.start || day > range.end) return null;
  const own = plans[rows[row]] === plan && plan.milestone;
  if (own) return (x(day) + x(day + 1)) / 2 + (side === "S" ? -1 : 1) * halfHeights[density].milestone;
  return x(side === "S" ? day : day + 1);
}

export interface LinkShape {
  /** SVG paths. */
  line: string;
  arrow: string;
  /** The two ends. */
  tail: Point;
  tip: Point;
}

/**
 * The arrow from one bar to the next, or null without both joined ends on the axis. FS drops
 * onto the later bar when that starts afterwards and goes back between the rows when the two
 * overlap. SF is the same from right to left. SS and FF go around the side they join.
 *
 * Every arrow leaves its first row, goes down or up at one place and enters its last row.
 * `isSeen` receives these three places before any path is written, because most arrows of a
 * large chart pass outside the view.
 */
export function linkShape(
  space: LinkSpace, { from, to, type, fromRow, toRow }: TaskLink & { fromRow: number; toRow: number },
  isSeen: (tail: number, between: number, tip: number) => boolean = () => true
): LinkShape | null {
  const { plans, rows, range, x, position, density } = space;
  const before = plans[from], after = plans[to], bar = taskBar(after, range);
  const start = barEdge(space, before, fromRow, type[0] as BarSide), end = barEdge(space, after, toRow, type[1] as BarSide);
  if (start === null || end === null || !bar || typeof bar === "string") return null;
  const a = position(fromRow), b = position(toRow), y = a.top + a.height / 2, toY = b.top + b.height / 2;
  const down = toY > y, tail = { x: start, y };
  if (type === "SS" || type === "FF") {
    const sign = type === "SS" ? -1 : 1;
    // The line stays on the axis beside a bar at its edge.
    const side = Math.min(Math.max(sign * Math.max(sign * start, sign * end) + sign * turn, x(range.start) + 1), x(range.end + 1) - 1);
    if (!isSeen(start, side, end)) return null;
    const neck = end + sign * 5;
    return {
      line: `M${start} ${y}H${side}V${toY}H${neck}`,
      arrow: `M${neck} ${toY - 4}V${toY + 4}L${end} ${toY}Z`,
      tail, tip: { x: end, y: toY },
    };
  }
  const sign = type === "FS" ? 1 : -1;
  const own = plans[rows[toRow]], milestone = own === after && after.milestone;
  const goal = milestone ? (x(after.end!) + x(after.end! + 1)) / 2 : end;
  if (sign * (goal - start) >= -1) {
    const width = milestone ? 0 : x(bar.start + bar.days) - x(bar.start), half = halfHeights[density][barKind(own)];
    const at = goal + sign * Math.min(turn, width / 2);
    if (!isSeen(start, at, at)) return null;
    const top = toY + (down ? -half : half), neck = top + (down ? -5 : 5);
    return {
      line: `M${start} ${y}H${at}V${neck}`,
      arrow: `M${at - 4} ${neck}H${at + 4}L${at} ${top}Z`,
      tail, tip: { x: at, y: top },
    };
  }
  const back = goal - sign * turn;
  if (!isSeen(start, back, goal)) return null;
  const gap = down ? a.top + a.height : a.top, out = start + sign * turn, neck = goal - sign * 5;
  return {
    line: `M${start} ${y}H${out}V${gap}H${back}V${toY}H${neck}`,
    arrow: `M${neck} ${toY - 4}V${toY + 4}L${goal} ${toY}Z`,
    tail, tip: { x: goal, y: toY },
  };
}

export interface RowLink { fromRow: number; toRow: number }

/**
 * Finds the links that touch the rows in view without looking at all others: they are sorted by
 * their upper row, and a tree over them knows the lowest row each part reaches.
 */
export function linkFinder<Link extends RowLink>(links: readonly Link[]) {
  const upper = ({ fromRow, toRow }: RowLink) => Math.min(fromRow, toRow), lower = ({ fromRow, toRow }: RowLink) => Math.max(fromRow, toRow);
  const sorted = [...links].sort((a, b) => upper(a) - upper(b));
  let leaves = 1;
  while (leaves < sorted.length) leaves *= 2;
  const reach = new Int32Array(leaves * 2).fill(-1);
  sorted.forEach((link, at) => { reach[leaves + at] = lower(link); });
  for (let at = leaves - 1; at > 0; at -= 1) reach[at] = Math.max(reach[at * 2], reach[at * 2 + 1]);
  return (first: number, last: number): Link[] => {
    const found: Link[] = [], open = [1];
    // The branches come back in order, and the first link that begins below the view ends the search.
    while (open.length) {
      const at = open.pop()!;
      if (reach[at] < first) continue;
      if (at < leaves) {
        open.push(at * 2 + 1, at * 2);
        continue;
      }
      const link = sorted[at - leaves];
      if (upper(link) > last) break;
      found.push(link);
    }
    return found;
  };
}
