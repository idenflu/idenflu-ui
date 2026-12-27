import * as React from "react";

/** Narrowest name column in px, and the largest share of the chart it may take. */
const smallest = 96;
const share = 0.7;
const step = 8;

/**
 * The handle of Splitter on the edge of the name column. The names stay a sticky column of
 * one grid, so the handle lies over the grid instead of between two panels.
 */
export function GanttNameHandle({ label, controls, width, viewWidth, height, onChange, initial }: {
  label: string;
  controls: string;
  /** Current width of the column. */
  width: number;
  viewWidth: number;
  /** Visible height of the chart. */
  height: number;
  onChange: (width: number) => void;
  /** Width that Enter and a double click return to. */
  initial: () => number;
}) {
  const drag = React.useRef<{ id: number; x: number; width: number; sign: number } | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const most = Math.max(smallest, Math.floor(viewWidth * share));
  const shown = Math.round(Math.min(most, Math.max(smallest, width)));
  const change = (next: number) => {
    const bounded = Math.round(Math.min(most, Math.max(smallest, next)));
    if (bounded !== shown) onChange(bounded);
  };
  const signOf = (handle: HTMLElement) =>
    (handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl" ? -1 : 1);
  const finish = (event: React.PointerEvent) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  };
  return (
    <div className="idsGanttChart-nameEdge">
      <div
        role="separator"
        tabIndex={0}
        className="idsGanttChart-nameHandle"
        style={{ height }}
        data-dragging={dragging || undefined}
        aria-label={label}
        aria-orientation="vertical"
        aria-controls={controls}
        aria-valuemin={smallest}
        aria-valuemax={most}
        aria-valuenow={shown}
        aria-valuetext={`${shown}px`}
        onDoubleClick={() => change(initial())}
        onKeyDown={(event) => {
          const { key } = event, active = drag.current;
          if (key === "Escape" && active) {
            // Only the drag is cancelled, not a dialog around it.
            event.stopPropagation();
            drag.current = null;
            setDragging(false);
            event.currentTarget.releasePointerCapture?.(active.id);
            onChange(active.width);
          } else if (key === "ArrowLeft" || key === "ArrowRight") {
            change(shown + (key === "ArrowRight" ? step : -step) * signOf(event.currentTarget));
          } else if (key === "Home") change(smallest);
          else if (key === "End") change(most);
          else if (key === "Enter") change(initial());
          else return;
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || drag.current) return;
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture?.(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, width: shown, sign: signOf(event.currentTarget) };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (active?.id === event.pointerId) change(active.width + (event.clientX - active.x) * active.sign);
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      />
    </div>
  );
}
