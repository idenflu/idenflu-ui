import * as React from "react";
import { useEscapeLayer } from "../../shared/escape-layer";
import { popupViewport, useAnchoredPopup } from "../../shared/popup-position";
import { tooltipPlace, type Rect, type ChartTooltipSide } from "./chart-math";

export interface ChartPointer {
  /** Position in the viewport while a pointer is over the chart. */
  at?: { x: number; y: number };
  /** The last pointer was a finger, which hides what is under it. */
  touch: boolean;
}

export interface ChartTooltipRow {
  key: string;
  mark: React.ReactNode;
  label: string;
  value: string;
}

interface ChartTooltipProps {
  /** The plot. Marks are measured from its corner. */
  anchor: HTMLElement;
  /** Width the marks were computed for. */
  width: number;
  /** Area of the item inside the plot, which stays free. */
  marks: Rect;
  side: ChartTooltipSide;
  pointer: ChartPointer;
  onDismiss: () => void;
  className?: string;
  title?: string;
  note?: string;
  rows: readonly ChartTooltipRow[];
}

/** Whether a scrolling ancestor or the window still shows an area. The top layer itself is never cut off. */
function inView(anchor: HTMLElement, area: Rect, view: Window) {
  const { clientWidth, clientHeight } = anchor.ownerDocument.documentElement;
  let left = 0, top = 0, right = clientWidth || view.innerWidth, bottom = clientHeight || view.innerHeight;
  for (let node = anchor.parentElement; node && node !== anchor.ownerDocument.body; node = node.parentElement) {
    const { overflow } = view.getComputedStyle(node);
    if (!overflow || overflow === "visible") continue;
    const box = node.getBoundingClientRect();
    left = Math.max(left, box.left); top = Math.max(top, box.top);
    right = Math.min(right, box.right); bottom = Math.min(bottom, box.bottom);
  }
  return area.x + area.width >= left && area.x <= right && area.y + area.height >= top && area.y <= bottom;
}

/**
 * Values of the item being read. It sits in the top layer, so a card, a table or a dialog never cuts it off.
 * Screen readers get the same values from the plot, so it is hidden from them.
 */
export function ChartTooltip({ anchor, width, marks, side, pointer, onDismiss, className, title, note, rows }: ChartTooltipProps) {
  const popup = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef(anchor);
  trigger.current = anchor;
  const latest = React.useRef({ width, marks, side, pointer });
  latest.current = { width, marks, side, pointer };
  const position = React.useCallback((plot: HTMLElement, element: HTMLElement, view: Window, topLayer: boolean) => {
    const { width, marks, side, pointer } = latest.current;
    if (!topLayer) {
      // Measure the absolute positioning origin in viewport coordinates.
      element.style.left = "0px";
      element.style.top = "0px";
    }
    const box = element.getBoundingClientRect(), frame = plot.getBoundingClientRect();
    const scale = frame.width / width || 1;
    const chart = { x: frame.left, y: frame.top, width: frame.width, height: frame.height };
    const item = { x: chart.x + marks.x * scale, y: chart.y + marks.y * scale, width: marks.width * scale, height: marks.height * scale };
    const place = tooltipPlace({ side, item, chart, size: box, view: popupViewport(element, view), pointer: pointer.at, touch: pointer.touch });
    element.style.left = `${topLayer ? place.x : place.x - box.left}px`;
    element.style.top = `${topLayer ? place.y : place.y - box.top}px`;
    // A kept tooltip leaves with its item when the page or a table around the chart scrolls.
    element.style.visibility = inView(plot, item, view) ? "" : "hidden";
  }, []);
  useAnchoredPopup(true, trigger, popup, position);
  // The newest Escape layer, so it closes before a dialog around the chart.
  useEscapeLayer(true, trigger, onDismiss);
  return (
    <div ref={popup} className={className ? `idsChart-tooltip ${className}` : "idsChart-tooltip"} aria-hidden="true">
      {title && <p className="idsChart-tooltipTitle">{title}</p>}
      {note && <p className="idsChart-tooltipNote">{note}</p>}
      {rows.map(({ key, mark, label, value }) => (
        <div className="idsChart-tooltipRow" key={key}>
          {mark}<span>{label}</span><b>{value}</b>
        </div>
      ))}
    </div>
  );
}
