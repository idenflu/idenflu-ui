import * as React from "react";
import { barKind, halfHeights, linkPath, type Density } from "./gantt-links";
import { taskBar, type DayRange, type TaskLink, type TaskPlan } from "./gantt-model";
import type { RowPosition } from "./use-gantt-rows";

export interface ShownLink extends TaskLink {
  /** Rows on screen that carry the two ends. A collapsed parent carries those of its children. */
  fromRow: number;
  toRow: number;
  /** The later task starts too early, or both wait for each other. */
  conflict: boolean;
  critical: boolean;
}

const weight = ({ active, conflict, critical }: { active: boolean; conflict: boolean; critical: boolean }) =>
  active ? 2 : conflict || critical ? 1 : 0;

/** Arrows from the end of one bar to the start of the next. */
export function GanttLinks({ links, plans, shown, range, width, position, visible, density, active }: {
  links: readonly ShownLink[];
  plans: readonly TaskPlan[];
  /** Positions of the plans on screen, by row. */
  shown: readonly number[];
  range: DayRange;
  width: number;
  position: (row: number) => RowPosition;
  /** First and last row in view. Arrows that pass neither of them are left out. */
  visible: readonly [number, number];
  density: Density;
  /** Row whose arrows stand out, or -1. */
  active: number;
}) {
  const unit = width / (range.end - range.start + 1), half = halfHeights[density];
  const inside = (day: number) => day >= range.start && day <= range.end;
  const paths = links.flatMap((link) => {
    const { from, to, fromRow, toRow } = link, before = plans[from], after = plans[to];
    if (Math.max(fromRow, toRow) < visible[0] || Math.min(fromRow, toRow) > visible[1]) return [];
    // Both joined ends have to be known and on the axis.
    if (before.end === null || after.start === null || !inside(before.end) || !inside(after.start)) return [];
    const bar = taskBar(after, range);
    if (!bar || typeof bar === "string") return [];
    const a = position(fromRow), b = position(toRow);
    const middle = (day: number) => (day + 0.5 - range.start) * unit;
    const above = plans[shown[toRow]], kind = barKind(above);
    const milestone = above === after && after.milestone;
    return [{
      ...link,
      key: `${before.key}>${after.key}`,
      active: active >= 0 && (fromRow === active || toRow === active),
      ...linkPath(
        {
          x: before.milestone && plans[shown[fromRow]] === before ? middle(before.end) + half.milestone : (before.end + 1 - range.start) * unit,
          y: a.top + a.height / 2, top: a.top, bottom: a.top + a.height,
        },
        {
          x: milestone ? middle(after.start) : (after.start - range.start) * unit,
          y: b.top + b.height / 2,
          width: milestone ? 0 : bar.days * unit,
          half: half[kind],
        }
      ),
    }];
    // Those that stand out are drawn over the others.
  }).sort((a, b) => weight(a) - weight(b));
  if (!paths.length) return null;
  return (
    <svg aria-hidden="true" focusable="false" className="idsGanttChart-links" data-dimmed={paths[paths.length - 1].active || undefined}>
      {paths.map(({ key, active: strong, conflict, critical, line, arrow }) => (
        <Arrow key={key} active={strong} conflict={conflict} critical={critical} line={line} arrow={arrow} />
      ))}
    </svg>
  );
}

/** A drag redraws only the arrows of its bar. */
const Arrow = React.memo(function Arrow({ active, conflict, critical, line, arrow }: {
  active: boolean;
  conflict: boolean;
  critical: boolean;
  line: string;
  arrow: string;
}) {
  return (
    <g data-active={active || undefined} data-conflict={conflict || undefined} data-critical={critical || undefined}>
      <path className="idsGanttChart-link" d={line} />
      <path className="idsGanttChart-arrow" d={arrow} />
    </g>
  );
});
