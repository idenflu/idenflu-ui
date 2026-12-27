import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { pulledValues, sameValues, valuesOf, type BarPart } from "./gantt-changes";
import type { TaskPlan, TaskValues } from "./gantt-model";

/** Pointer travel that turns a press on a bar into a change instead of a click. */
const threshold = 4;
/** Distance from the edge of the visible axis where a drag keeps scrolling, and the travel of one frame. */
const edge = 32;
const speed = 8;

export interface BarDrag {
  key: string;
  part: BarPart;
  values: TaskValues;
  /** Why the app does not take the values. */
  reason?: string;
}

interface Press {
  key: string;
  part: BarPart;
  /** Values the drag began with. Data that changes meanwhile ends it. */
  origin: TaskValues;
  startX: number;
  x: number;
  startScroll: number;
  events: AbortController;
  drag: BarDrag | null;
}

/** The visible part of the axis. `unit` is the width of one day and `sign` is -1 from right to left. */
export interface AxisView {
  box: HTMLDivElement;
  unit: number;
  sign: number;
  nameWidth: number;
  headHeight: number;
}

interface Options {
  view: () => AxisView | null;
  /** The task while it may change, otherwise undefined. */
  find: (key: string) => TaskPlan | undefined;
  check: (plan: TaskPlan, values: TaskValues, part: BarPart) => string | undefined;
  commit: (plan: TaskPlan, values: TaskValues, part: BarPart) => void;
  cancelled: (key: string, reason?: string) => void;
}

/**
 * Moving a bar, pulling one of its ends or its progress. Only the preview changes until the
 * release, so Escape and an interrupted press leave the data alone.
 */
export function useGanttDrag(options: Options) {
  const [drag, setDrag] = React.useState<BarDrag | null>(null);
  const press = React.useRef<Press | null>(null);
  const ignoreClick = React.useRef(false);
  const latest = React.useRef(options);
  latest.current = options;

  const end = () => {
    press.current?.events.abort();
    press.current = null;
  };
  useClientLayoutEffect(() => end, []);

  /** The click that follows the release of a drag must not select the row, any later one may. */
  const skipClick = () => {
    const doc = latest.current.view()?.box.ownerDocument;
    if (!doc) return;
    const events = new (doc.defaultView?.AbortController ?? AbortController)();
    const free = () => {
      events.abort();
      setTimeout(() => { ignoreClick.current = false; });
    };
    ignoreClick.current = true;
    for (const type of ["pointerup", "pointercancel"]) doc.addEventListener(type, free, { capture: true, signal: events.signal });
  };

  const cancel = (reason?: string) => {
    const key = press.current?.drag?.key;
    end();
    setDrag(null);
    if (key !== undefined) latest.current.cancelled(key, reason);
  };

  const follow = () => {
    const start = press.current, view = latest.current.view(), plan = start && latest.current.find(start.key);
    if (!start || !view || !plan || !view.unit) return;
    const { box, unit, sign } = view;
    const travel = sign * (start.x - start.startX + box.scrollLeft - start.startScroll);
    const values = pulledValues(plan, start.part, travel / unit);
    if (start.drag && sameValues(start.drag.values, values)) return;
    const reason = sameValues(values, plan) ? undefined : latest.current.check(plan, values, start.part);
    // A release can arrive before React has rendered the last pointer move.
    start.drag = { key: start.key, part: start.part, values, reason };
    setDrag(start.drag);
  };

  const drop = () => {
    const start = press.current, plan = start && latest.current.find(start.key);
    if (!start?.drag || !plan || start.drag.reason || sameValues(start.drag.values, plan)) {
      cancel(start?.drag?.reason);
      return;
    }
    const { values, part } = start.drag;
    end();
    setDrag(null);
    latest.current.commit(plan, values, part);
  };

  // New data for the task, a removed task or a chart that became read-only takes over from the pointer.
  const plan = drag ? options.find(drag.key) : undefined;
  const lost = !!drag && (!plan || !press.current || !sameValues(press.current.origin, plan));
  const handlers = React.useRef({ follow, cancel, drop });
  handlers.current = { follow, cancel, drop };
  useClientLayoutEffect(() => {
    if (!lost) return;
    skipClick();
    handlers.current.cancel();
  }, [lost]);

  const dragging = drag !== null;
  React.useEffect(() => {
    const box = latest.current.view()?.box, view = box?.ownerDocument.defaultView;
    if (!dragging || !box || !view) return;
    let frame = 0;
    const step = () => {
      const start = press.current, axis = latest.current.view();
      if (start && axis) {
        const area = box.getBoundingClientRect(), before = box.scrollLeft;
        const low = area.left + (axis.sign > 0 ? axis.nameWidth : 0), high = area.right - (axis.sign < 0 ? axis.nameWidth : 0);
        if (start.x < low + edge && start.x < start.startX) box.scrollLeft -= speed;
        else if (start.x > high - edge && start.x > start.startX) box.scrollLeft += speed;
        if (box.scrollLeft !== before) handlers.current.follow();
      }
      frame = view.requestAnimationFrame(step);
    };
    frame = view.requestAnimationFrame(step);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // A dialog around the chart stays open.
      event.preventDefault();
      event.stopPropagation();
      skipClick();
      handlers.current.cancel();
    };
    view.addEventListener("keydown", escape, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener("keydown", escape, true);
    };
  }, [dragging]);

  return {
    drag: lost ? null : drag,
    begin(event: React.PointerEvent<HTMLElement>, key: string, part: BarPart) {
      ignoreClick.current = false;
      const view = latest.current.view(), plan = latest.current.find(key);
      if (event.button !== 0 || press.current || !view || !plan) return;
      const owner = event.currentTarget, { pointerId } = event, doc = owner.ownerDocument;
      owner.setPointerCapture?.(pointerId);
      const events = new (doc.defaultView?.AbortController ?? AbortController)();
      const start: Press = {
        key, part, events, origin: valuesOf(plan), drag: null,
        startX: event.clientX, x: event.clientX, startScroll: view.box.scrollLeft,
      };
      press.current = start;
      // Capture is not always granted, so the document follows the pointer that began.
      const listeners = { capture: true, signal: events.signal };
      const interrupt = () => (start.drag ? handlers.current.cancel() : end());
      doc.addEventListener("pointermove", (next) => {
        if (next.pointerId !== pointerId) return;
        if (next.pointerType === "mouse" && next.buttons === 0) {
          interrupt();
          return;
        }
        start.x = next.clientX;
        if (!start.drag && Math.abs(start.x - start.startX) < threshold) return;
        handlers.current.follow();
      }, listeners);
      doc.addEventListener("pointerup", (next) => {
        if (next.pointerId !== pointerId) return;
        if (!start.drag) {
          end();
          return;
        }
        ignoreClick.current = true;
        handlers.current.drop();
        // The click of this press follows at once. A later one comes from the keyboard.
        setTimeout(() => { ignoreClick.current = false; });
      }, listeners);
      doc.addEventListener("pointercancel", (next) => {
        if (next.pointerId === pointerId) interrupt();
      }, listeners);
      doc.addEventListener("lostpointercapture", (next) => {
        if (next.pointerId === pointerId && next.target === owner) interrupt();
      }, listeners);
      doc.defaultView?.addEventListener("blur", interrupt, { signal: events.signal });
    },
    /** True for the click that ends a drag, which must not select the row. */
    endsDrag: () => ignoreClick.current,
  };
}
