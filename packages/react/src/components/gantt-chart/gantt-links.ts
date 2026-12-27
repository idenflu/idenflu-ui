import type { TaskPlan } from "./gantt-model";

const turn = 10;

/**
 * From the end of one bar to the start of another. It drops onto the later bar when that
 * starts afterwards, and goes back between the rows when the two overlap. `half` is half of
 * the height of the bar it reaches.
 */
export function linkPath(
  from: { x: number; y: number; bottom: number; top: number },
  to: { x: number; y: number; width: number; half: number }
) {
  const down = to.y > from.y, { half } = to;
  if (to.x >= from.x - 1) {
    const x = to.x + Math.min(turn, to.width / 2), y = to.y + (down ? -half : half), tip = down ? -5 : 5;
    return { line: `M${from.x} ${from.y}H${x}V${y + tip}`, arrow: `M${x - 4} ${y + tip}H${x + 4}L${x} ${y}Z` };
  }
  const gap = down ? from.bottom : from.top;
  return {
    line: `M${from.x} ${from.y}H${from.x + turn}V${gap}H${to.x - turn}V${to.y}H${to.x - 5}`,
    arrow: `M${to.x - 5} ${to.y - 4}V${to.y + 4}L${to.x} ${to.y}Z`,
  };
}

/** Half of the sizes in gantt-chart.css. */
export const halfHeights = { default: { bar: 10, summary: 5, milestone: 10 }, compact: { bar: 8, summary: 5, milestone: 8 } };
export type Density = keyof typeof halfHeights;

export const barKind = (plan: TaskPlan) =>
  plan.children.length ? "summary" : plan.milestone ? "milestone" : "bar";
