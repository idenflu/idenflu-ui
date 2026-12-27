import * as React from "react";
import { WarningFillIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useTooltipPosition } from "../tooltip/tooltip-position";
import { tooltipClasses, tooltipContent } from "../tooltip/tooltip-styles";
import type { AxisView } from "./use-gantt-drag";

/**
 * Tooltip beside the bar of one row, or beside its name when the bar is out of sight. It
 * describes the task, and shows the new dates while the bar is dragged.
 */
export function GanttDetails({ id, title, lines, problems, row, view, onPointerEnter, onPointerLeave }: {
  id: string;
  title: string;
  lines: readonly string[];
  problems: readonly string[];
  /** Element of the row. */
  row: () => HTMLElement | null;
  view: () => AxisView | null;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
}) {
  const anchor = React.useRef<HTMLElement | null>(null);
  const bubble = React.useRef<HTMLSpanElement>(null);
  const latest = React.useRef(() => {});
  latest.current = () => {
    const element = row(), axis = view();
    if (!element || !axis || !bubble.current) return;
    const name = element.firstElementChild as HTMLElement;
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
  useTooltipPosition(true, "top", anchor, bubble);
  return (
    <div className="idsGanttChart-details">
      <span className={tooltipClasses()} data-open="true">
        <span
          ref={bubble}
          id={id}
          role="tooltip"
          className={tooltipContent()}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
        >
          <span className="idsGanttChart-detailTitle">{title}</span>
          {lines.map((line) => <span key={line} className="idsGanttChart-detail">{line}</span>)}
          {problems.map((line) => (
            <span key={line} className="idsGanttChart-detail" data-invalid="true"><WarningFillIcon /><span>{line}</span></span>
          ))}
        </span>
      </span>
    </div>
  );
}
