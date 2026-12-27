import * as React from "react";
import { WarningFillIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useTooltipPosition } from "../tooltip/tooltip-position";
import { tooltipClasses, tooltipContent } from "../tooltip/tooltip-styles";
import type { DateChange } from "./gantt-text";
import type { AxisView } from "./use-gantt-drag";

/**
 * Tooltip beside the bar of one row, or beside its name when the bar is out of sight. It
 * describes the task, and shows the new dates while the bar is dragged.
 */
export function GanttDetails({ id, title, change, lines, problems, row, view, below = false, side, inset, onMouseEnter, onMouseLeave }: {
  id: string;
  title?: string;
  /** Dates before and after a drag. */
  change?: DateChange | null;
  lines: readonly string[];
  problems: readonly string[];
  /** Element of the row. */
  row: () => HTMLElement | null;
  view: () => AxisView | null;
  /** Under the bar, so that the guides above it stay free. */
  below?: boolean;
  /** The end of the bar that is pulled, and the room in px to leave for its guide. */
  side?: "start" | "end";
  inset?: number;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const anchor = React.useRef<HTMLElement | null>(null);
  const bubble = React.useRef<HTMLSpanElement>(null);
  const latest = React.useRef(() => {});
  latest.current = () => {
    const element = row(), axis = view();
    if (!element || !axis || !bubble.current) return;
    const name = element.querySelector<HTMLElement>(".idsGanttChart-name")!;
    const bar = element.querySelector<HTMLElement>(".idsGanttChart-bar");
    const area = axis.box.getBoundingClientRect(), place = (bar ?? name).getBoundingClientRect();
    const low = area.left + (axis.sign > 0 ? axis.nameWidth : 0), high = area.right - (axis.sign < 0 ? axis.nameWidth : 0);
    anchor.current = bar && place.right > low && place.left < high ? bar : name;
    // A row that scrolled away takes its tooltip along.
    const { top, bottom } = element.getBoundingClientRect(), head = area.top + axis.headHeight;
    bubble.current.style.visibility = bottom > head && top < area.bottom ? "" : "hidden";
  };
  // Before the position is calculated, in every commit and while something scrolls.
  useClientLayoutEffect(() => latest.current());
  useClientLayoutEffect(() => {
    const window = bubble.current?.ownerDocument.defaultView;
    const update = () => latest.current();
    window?.addEventListener("scroll", update, true);
    return () => window?.removeEventListener("scroll", update, true);
  }, []);
  // The direction is only known once the chart is on screen, which it is before a drag.
  const edge = side && ((side === "end") === ((view()?.sign ?? 1) > 0) ? "right" : "left");
  useTooltipPosition(true, below ? "bottom" : "top", anchor, bubble, edge, inset);
  return (
    <div className="idsGanttChart-details">
      <span className={tooltipClasses()} data-open="true">
        <span
          ref={bubble}
          id={id}
          role="tooltip"
          className={tooltipContent()}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        >
          {title && <span className="idsGanttChart-detailTitle">{title}</span>}
          {change && (
            <span className="idsGanttChart-detail">
              <bdi>
                {change.label && `${change.label} `}
                {change.before && <><span className="idsGanttChart-detailDates">{change.before}</span>{" → "}</>}
                <span className="idsGanttChart-detailDates" data-current="true">{change.after}</span>
                {change.shift && ` (${change.shift.replace(/ /g, "\u00a0")})`}
              </bdi>
            </span>
          )}
          {lines.map((line) => <span key={line} className="idsGanttChart-detail">{line}</span>)}
          {problems.map((line) => (
            <span key={line} className="idsGanttChart-detail" data-invalid="true"><WarningFillIcon /><span>{line}</span></span>
          ))}
        </span>
      </span>
    </div>
  );
}
