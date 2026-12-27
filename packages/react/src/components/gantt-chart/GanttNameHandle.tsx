import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { paneShare } from "./gantt-columns";

/** Narrowest name column in px. */
const smallest = 96;
const step = 8;

/**
 * The handle of Splitter on the edge of the name column. The names stay a sticky column of
 * one grid, so the handle lies over the grid instead of between two panels.
 */
export function GanttNameHandle({ label, controls, width, taken, viewWidth, height, onChange, initial }: {
  label: string;
  controls: string;
  /** Current width of the column. */
  width: number;
  /** Width of the columns beside the names, which share the room with them. */
  taken: number;
  viewWidth: number;
  /** Visible height of the chart. */
  height: number;
  onChange: (width: number) => void;
  /** Width that Enter and a double click return to. */
  initial: () => number;
}) {
  const [drag, setDrag] = React.useState<{
    handle: HTMLDivElement; id: number; x: number; width: number; sign: number;
  } | null>(null);
  const most = Math.max(smallest, Math.floor(viewWidth * paneShare) - taken);
  const shown = Math.round(Math.min(most, Math.max(smallest, width)));
  const change = (next: number) => {
    const bounded = Math.round(Math.min(most, Math.max(smallest, next)));
    if (bounded !== shown) onChange(bounded);
  };
  const signOf = (handle: HTMLElement) =>
    (handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl" ? -1 : 1);
  const latest = React.useRef(change);
  latest.current = change;
  // Capture may not be granted. Follow only the original pointer across cells.
  useClientLayoutEffect(() => {
    if (!drag) return;
    const doc = drag.handle.ownerDocument;
    const events = new (doc.defaultView?.AbortController ?? AbortController)();
    const options = { capture: true, signal: events.signal };
    const finish = (event: PointerEvent) => {
      if (event.pointerId === drag.id) setDrag(null);
    };
    doc.addEventListener("pointermove", (event) => {
      if (event.pointerId !== drag.id) return;
      if (event.pointerType === "mouse" && !event.buttons) return finish(event);
      latest.current(drag.width + (event.clientX - drag.x) * drag.sign);
    }, options);
    doc.addEventListener("pointerup", finish, options);
    doc.addEventListener("pointercancel", finish, options);
    drag.handle.addEventListener("lostpointercapture", finish, options);
    doc.defaultView?.addEventListener("blur", () => setDrag(null), options);
    return () => events.abort();
  }, [drag]);
  return (
    <div className="idsGanttChart-nameEdge">
      <div
        role="separator"
        tabIndex={0}
        className="idsGanttChart-nameHandle"
        style={{ height }}
        data-dragging={!!drag || undefined}
        aria-label={label}
        aria-orientation="vertical"
        aria-controls={controls}
        aria-valuemin={smallest}
        aria-valuemax={most}
        aria-valuenow={shown}
        aria-valuetext={`${shown}px`}
        onDoubleClick={() => change(initial())}
        onKeyDown={(event) => {
          const { key } = event;
          if (key === "Escape" && drag) {
            // Only the drag is cancelled, not a dialog around it.
            event.stopPropagation();
            setDrag(null);
            if (drag.handle.hasPointerCapture?.(drag.id)) drag.handle.releasePointerCapture(drag.id);
            onChange(drag.width);
          } else if (key === "ArrowLeft" || key === "ArrowRight") {
            change(shown + (key === "ArrowRight" ? step : -step) * signOf(event.currentTarget));
          } else if (key === "Home") change(smallest);
          else if (key === "End") change(most);
          else if (key === "Enter") change(initial());
          else return;
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          if (event.button !== 0 || drag) return;
          const handle = event.currentTarget;
          handle.focus({ preventScroll: true });
          handle.setPointerCapture?.(event.pointerId);
          setDrag({ handle, id: event.pointerId, x: event.clientX, width: shown, sign: signOf(handle) });
        }}
      />
    </div>
  );
}
