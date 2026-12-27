import * as React from "react";
import { linkFinder, linkShape, type Density, type LinkShape, type Point } from "./gantt-links";
import type { DayRange, TaskLink, TaskPlan } from "./gantt-model";
import type { RowPosition } from "./use-gantt-rows";

export interface ShownLink extends TaskLink {
  /** Rows on screen that carry the two ends. A collapsed parent carries those of its children. */
  fromRow: number;
  toRow: number;
  /** The later task starts or ends too early, or both wait for each other. */
  conflict: boolean;
  critical: boolean;
}

interface LinkPath extends LinkShape {
  key: string;
  link: ShownLink;
  active: boolean;
  conflict: boolean;
  critical: boolean;
  /** Links that share the line, all between tasks of the same closed parents. */
  count: number;
}

const weight = ({ active, conflict, critical }: LinkPath) => (active ? 2 : conflict || critical ? 1 : 0);
/** Time to move from a line onto the knob at its end. */
const leaveDelay = 150;

/**
 * Arrows between the bars. Only those that pass the rows in view and the drawn part of the axis
 * are looked up, calculated and drawn.
 */
export function GanttLinks({
  links, plans, live, dragged, conflicts, shown, range, width, position, sizes, visible, span, density, active, hidden, canChange, onOpen, onPull,
}: {
  links: readonly ShownLink[];
  plans: readonly TaskPlan[];
  /** The plans with the values of a bar that is dragged, and the position of that bar or -1. */
  live: readonly TaskPlan[];
  dragged: number;
  /** Whether a link of the dragged bar is a conflict now. */
  conflicts: (link: ShownLink) => boolean;
  /** Positions of the plans on screen, by row. */
  shown: readonly number[];
  range: DayRange;
  width: number;
  position: (row: number) => RowPosition;
  /** Changes with every place that `position` returns. */
  sizes: unknown;
  /** First and last row in view. */
  visible: readonly [number, number];
  /** Drawn part of the axis in px, or null for all of it. */
  span: readonly [number, number] | null;
  density: Density;
  /** Row whose arrows stand out, or -1. */
  active: number;
  /** The link that is pulled to another bar. Its old arrow would only be in the way. */
  hidden: TaskLink | null;
  /** Undefined while links are not edited. */
  canChange?: (link: TaskLink) => boolean;
  onOpen: (link: TaskLink) => void;
  onPull: (event: React.PointerEvent<Element>, link: TaskLink, moves: "from" | "to") => void;
}) {
  const [pointed, setPointed] = React.useState<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const point = (event: React.PointerEvent, key: string | null) => {
    if (event.pointerType === "touch") return;
    clearTimeout(timer.current);
    if (key !== null) setPointed(key);
    else timer.current = setTimeout(() => setPointed(null), leaveDelay);
  };

  const [first, last] = visible, unit = width / (range.end - range.start + 1);
  const space = { plans, rows: shown, range, position, density, x: (day: number) => (day - range.start) * unit };
  const find = React.useMemo(() => linkFinder(links), [links]);
  const near = React.useMemo(() => find(first, last), [find, first, last]);
  const shapeOf = (link: ShownLink, from = plans) => linkShape({ ...space, plans: from }, link, (tail, between, tip) => {
    if (!span) return true;
    // Only the part between the two rows passes when both of them are out of view.
    const places = [between, ...(link.fromRow >= first && link.fromRow <= last ? [tail] : []), ...(link.toRow >= first && link.toRow <= last ? [tip] : [])];
    return Math.max(...places) >= span[0] && Math.min(...places) <= span[1];
  });
  const shapes = React.useMemo(() => near.map((link) => shapeOf(link)), [near, plans, shown, range, width, sizes, density, span]);

  const found = new Map<string, LinkPath>();
  near.forEach((link, index) => {
    const { from, to, fromRow, toRow } = link;
    if (hidden && hidden.from === from && hidden.to === to) return;
    // A drag moves only the arrows of its bar.
    const moved = dragged >= 0 && (from === dragged || to === dragged);
    const shape = moved ? shapeOf(link, live) : shapes[index];
    if (!shape) return;
    const conflict = moved ? conflicts(link) : link.conflict, same = found.get(shape.line);
    if (same) {
      same.count += 1;
      same.conflict ||= conflict;
      same.critical ||= link.critical;
      return;
    }
    const key = `${plans[from].key}>${plans[to].key}`;
    found.set(shape.line, {
      ...shape, key, link, conflict, critical: link.critical, count: 1,
      active: key === pointed || (active >= 0 && (fromRow === active || toRow === active)),
    });
  });
  // Those that stand out are drawn over the others.
  const paths = [...found.values()].sort((a, b) => weight(a) - weight(b));
  if (!paths.length) return null;
  const open = canChange ? paths.filter(({ link }) => canChange(link)) : [];
  // Several links on one line are pulled apart by opening their parent, so none of them has knobs.
  const knobs = open.find(({ key, count }) => key === pointed && count === 1);
  const knob = ({ x, y }: Point, moves: "from" | "to") => (
    <circle
      className="idsGanttChart-linkKnob"
      data-moves={moves}
      cx={x}
      cy={y}
      r={6}
      onPointerEnter={(event) => point(event, knobs!.key)}
      onPointerLeave={(event) => point(event, null)}
      onPointerDown={(event) => {
        clearTimeout(timer.current);
        setPointed(null);
        onPull(event, knobs!.link, moves);
      }}
    />
  );
  return (
    <>
      {open.length > 0 && (
        // Under the bars, which take the pointer where a line crosses them. Keys use the dialog of the toolbar.
        <svg aria-hidden="true" focusable="false" className="idsGanttChart-linkLayer idsGanttChart-linkHits">
          {open.map(({ key, line, link }) => (
            <path
              key={key}
              className="idsGanttChart-linkHit"
              d={line}
              onPointerEnter={(event) => point(event, key)}
              onPointerLeave={(event) => point(event, null)}
              onClick={() => onOpen(link)}
            />
          ))}
        </svg>
      )}
      <svg aria-hidden="true" focusable="false" className="idsGanttChart-links" data-dimmed={paths[paths.length - 1].active || undefined}>
        {paths.map(({ key, active: strong, conflict, critical, line, arrow }) => (
          <Arrow key={key} active={strong} conflict={conflict} critical={critical} line={line} arrow={arrow} />
        ))}
      </svg>
      {knobs && (
        <svg aria-hidden="true" focusable="false" className="idsGanttChart-linkLayer">
          {knob(knobs.tail, "from")}
          {knob(knobs.tip, "to")}
        </svg>
      )}
    </>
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

/** The line of a link that is pulled. `line` is moved with the pointer from outside. */
export function GanttPulledLink({ line, from, to, refused }: {
  line: React.RefObject<SVGPathElement | null>;
  from: Point | null;
  to: Point | null;
  refused: boolean;
}) {
  return (
    <svg aria-hidden="true" focusable="false" className="idsGanttChart-linkLayer idsGanttChart-pulledLink" data-invalid={refused || undefined}>
      <path ref={line} className="idsGanttChart-link" />
      {from && <circle cx={from.x} cy={from.y} r={5} />}
      {to && <circle cx={to.x} cy={to.y} r={7} />}
    </svg>
  );
}
